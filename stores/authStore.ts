import { create } from 'zustand';
import { DEMO_PROFILE } from '@/lib/seed';
import { getDemoSession, setDemoSession } from '@/lib/storage';
import type { Profile } from '@/types';

type ClerkUserHint = {
  full_name?: string | null;
  username?: string | null;
  image_url?: string | null;
};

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
  }) => Promise<void>;
  clearLocalSession: () => Promise<void>;
};

function buildProfile(userId: string, hint?: ClerkUserHint, existing?: Profile | null): Profile {
  if (existing && existing.id === userId) {
    return {
      ...existing,
      full_name: existing.full_name || hint?.full_name || existing.full_name,
      username: existing.username || hint?.username || existing.username,
      avatar_url: existing.avatar_url ?? hint?.image_url ?? null,
    };
  }

  const name = hint?.full_name?.trim() || '';
  const username =
    hint?.username?.trim() ||
    name.toLowerCase().replace(/\s+/g, '_') ||
    'runner';

  return {
    ...DEMO_PROFILE,
    id: userId,
    full_name: name,
    username,
    avatar_url: hint?.image_url ?? null,
    total_distance_meters: 0,
    total_runs: 0,
    current_streak: 0,
    longest_streak: 0,
    created_at: new Date().toISOString(),
  };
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
    }
    set({ sessionUserId: userId, profile, demoMode: false });
  },

  completeOnboarding: async (input) => {
    const { sessionUserId, profile } = get();
    if (!sessionUserId || !profile) return;
    const next: Profile = {
      ...profile,
      ...input,
      username:
        profile.username && profile.username !== 'runner'
          ? profile.username
          : input.full_name.toLowerCase().replace(/\s+/g, '_') || 'runner',
    };
    await setDemoSession({ profile: next });
    set({ profile: next });
  },

  clearLocalSession: async () => {
    await setDemoSession(null);
    set({ sessionUserId: null, profile: null });
  },
}));
