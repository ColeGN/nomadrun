import { create } from 'zustand';
import { rankUpBetween, type RankTier } from '@/lib/ranks';
import { DEMO_PROFILE } from '@/lib/seed';
import { getDemoSession, setDemoSession } from '@/lib/storage';
import type {
  BannerMediaKind,
  BannerStyle,
  ExperienceLevel,
  PostVisibility,
  Profile,
  RunType,
} from '@/types';

type ClerkUserHint = {
  full_name?: string | null;
  username?: string | null;
  image_url?: string | null;
};

export type ProfileUpdates = Partial<{
  full_name: string;
  username: string;
  city: string;
  avatar_url: string | null;
  bio: string;
  interests: string[];
  preferred_run_types: RunType[];
  experience_level: ExperienceLevel;
  preferred_distance_km: number;
  weekly_goal_km: number;
  weight_kg: number | null;
  is_private: boolean;
  default_post_visibility: PostVisibility;
  banner_style: BannerStyle;
  banner_color: string | null;
  banner_media_uri: string | null;
  banner_media_kind: BannerMediaKind | null;
  xp: number;
}>;

type AuthState = {
  hydrated: boolean;
  sessionUserId: string | null;
  profile: Profile | null;
  demoMode: boolean;
  hydrate: () => Promise<void>;
  setClerkSession: (userId: string | null, hint?: ClerkUserHint) => Promise<void>;
  completeOnboarding: (input: {
    full_name: string;
    city: string;
    weekly_goal_km: number;
    interests?: string[];
    experience_level?: ExperienceLevel;
    preferred_distance_km?: number;
    preferred_run_types?: RunType[];
    bio?: string;
  }) => Promise<void>;
  updateProfile: (updates: ProfileUpdates) => Promise<void>;
  addXp: (amount: number) => Promise<void>;
  /** Shows the rank-up screen when a run takes the total past a rank. */
  checkRankUp: (prevKm: number, nextKm: number) => void;
  lastRankUp: RankTier | null;
  clearRankUp: () => void;
  clearLocalSession: () => Promise<void>;
};

function normalizeProfile(raw: Partial<Profile> & Pick<Profile, 'id'>): Profile {
  return {
    ...DEMO_PROFILE,
    ...raw,
    bio: raw.bio ?? '',
    interests: Array.isArray(raw.interests) ? raw.interests : DEMO_PROFILE.interests,
    preferred_run_types: Array.isArray(raw.preferred_run_types)
      ? raw.preferred_run_types
      : DEMO_PROFILE.preferred_run_types,
    experience_level: raw.experience_level ?? DEMO_PROFILE.experience_level,
    preferred_distance_km: raw.preferred_distance_km ?? DEMO_PROFILE.preferred_distance_km,
    weekly_goal_km: raw.weekly_goal_km ?? DEMO_PROFILE.weekly_goal_km,
    weight_kg: raw.weight_kg ?? null,
    is_private: raw.is_private ?? false,
    default_post_visibility: raw.default_post_visibility ?? 'public',
    banner_style: raw.banner_style ?? 'film',
    banner_color: raw.banner_color ?? null,
    banner_media_uri: raw.banner_media_uri ?? null,
    banner_media_kind: raw.banner_media_kind ?? null,
    xp: typeof raw.xp === 'number' ? raw.xp : DEMO_PROFILE.xp,
    avatar_url: raw.avatar_url ?? null,
  };
}

function buildProfile(userId: string, hint?: ClerkUserHint, existing?: Profile | null): Profile {
  if (existing && existing.id === userId) {
    return normalizeProfile({
      ...existing,
      full_name: existing.full_name || hint?.full_name || existing.full_name,
      username: existing.username || hint?.username || existing.username,
      avatar_url: existing.avatar_url ?? hint?.image_url ?? null,
    });
  }

  const name = hint?.full_name?.trim() || '';
  const username =
    hint?.username?.trim() ||
    name.toLowerCase().replace(/\s+/g, '_') ||
    'runner';

  return normalizeProfile({
    ...DEMO_PROFILE,
    id: userId,
    full_name: name,
    username,
    avatar_url: hint?.image_url ?? null,
    bio: '',
    interests: [],
    preferred_run_types: ['easy'],
    experience_level: 'beginner',
    preferred_distance_km: 5,
    xp: 0,
    total_distance_meters: 0,
    total_runs: 0,
    current_streak: 0,
    longest_streak: 0,
    created_at: new Date().toISOString(),
  });
}

export const useAuthStore = create<AuthState>((set, get) => ({
  hydrated: false,
  sessionUserId: null,
  profile: null,
  demoMode: false,
  lastRankUp: null,

  hydrate: async () => {
    set({ hydrated: true });
  },

  setClerkSession: async (userId, hint) => {
    if (!userId) {
      if (get().sessionUserId == null && get().profile == null) return;
      set({ sessionUserId: null, profile: null, demoMode: false });
      return;
    }

    const stored = await getDemoSession<{ profile: Profile }>();
    const profile = buildProfile(userId, hint, stored?.profile ?? null);
    const prev = get().profile;
    const sameSession =
      get().sessionUserId === userId &&
      prev?.id === profile.id &&
      prev.full_name === profile.full_name &&
      prev.username === profile.username &&
      prev.avatar_url === profile.avatar_url &&
      prev.is_private === profile.is_private &&
      prev.default_post_visibility === profile.default_post_visibility;

    if (!stored?.profile || stored.profile.id !== userId || !stored.profile.full_name) {
      await setDemoSession({ profile });
    } else if (
      stored.profile.is_private !== profile.is_private ||
      stored.profile.default_post_visibility !== profile.default_post_visibility ||
      !Array.isArray(stored.profile.interests)
    ) {
      await setDemoSession({ profile });
    }

    if (sameSession) return;
    set({ sessionUserId: userId, profile, demoMode: false });
  },

  completeOnboarding: async (input) => {
    const { sessionUserId, profile } = get();
    if (!sessionUserId || !profile) return;
    const next = normalizeProfile({
      ...profile,
      ...input,
      username:
        profile.username && profile.username !== 'runner'
          ? profile.username
          : input.full_name.toLowerCase().replace(/\s+/g, '_') || 'runner',
    });
    await setDemoSession({ profile: next });
    set({ profile: next });
  },

  updateProfile: async (updates) => {
    const { sessionUserId, profile } = get();
    if (!sessionUserId || !profile) return;
    const next = normalizeProfile({ ...profile, ...updates });
    await setDemoSession({ profile: next });
    set({ profile: next });
  },

  addXp: async (amount) => {
    const { sessionUserId, profile } = get();
    if (!sessionUserId || !profile || amount <= 0) return;
    const next = normalizeProfile({ ...profile, xp: profile.xp + amount });
    await setDemoSession({ profile: next });
    set({ profile: next });
  },

  checkRankUp: (prevKm, nextKm) => {
    const rank = rankUpBetween(prevKm, nextKm);
    if (rank) set({ lastRankUp: rank });
  },

  clearRankUp: () => set({ lastRankUp: null }),

  clearLocalSession: async () => {
    await setDemoSession(null);
    set({ sessionUserId: null, profile: null, lastRankUp: null });
  },
}));
