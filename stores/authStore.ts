import { create } from 'zustand';
import { DEMO_PROFILE } from '@/lib/seed';
import { getDemoSession, setDemoSession } from '@/lib/storage';
import type { ExperienceLevel, Profile, RunType } from '@/types';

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

  hydrate: async () => {
    set({ hydrated: true });
  },

  setClerkSession: async (userId, hint) => {
    if (!userId) {
      set({ sessionUserId: null, profile: null, demoMode: false });
      return;
    }

    const stored = await getDemoSession<{ profile: Profile }>();
    const profile = buildProfile(userId, hint, stored?.profile ?? null);
    if (!stored?.profile || stored.profile.id !== userId || !stored.profile.full_name) {
      await setDemoSession({ profile });
    } else if (stored.profile.id === userId) {
      // Persist normalized fields for older local profiles missing bio/interests.
      await setDemoSession({ profile });
    }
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

  clearLocalSession: async () => {
    await setDemoSession(null);
    set({ sessionUserId: null, profile: null });
  },
}));
