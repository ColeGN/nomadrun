import { create } from 'zustand';
import { DEMO_PROFILE } from '@/lib/seed';
import { getDemoSession, setDemoSession } from '@/lib/storage';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Profile } from '@/types';

type AuthState = {
  hydrated: boolean;
  sessionUserId: string | null;
  profile: Profile | null;
  demoMode: boolean;
  hydrate: () => Promise<void>;
  signUp: (email: string, password: string, meta: { full_name: string; username: string }) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  continueDemo: (fullName: string, weeklyGoalKm: number) => Promise<void>;
  completeOnboarding: (input: { full_name: string; city: string; weekly_goal_km: number }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  hydrated: false,
  sessionUserId: null,
  profile: null,
  demoMode: !isSupabaseConfigured,

  hydrate: async () => {
    if (!isSupabaseConfigured) {
      const demo = await getDemoSession<{ profile: Profile }>();
      set({
        hydrated: true,
        demoMode: true,
        sessionUserId: demo?.profile.id ?? null,
        profile: demo?.profile ?? null,
      });
      return;
    }

    const sb = getSupabase()!;
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user.id ?? null;
    set({ sessionUserId: uid, demoMode: false });
    if (uid) await get().refreshProfile();
    set({ hydrated: true });

    sb.auth.onAuthStateChange(async (_event, session) => {
      const id = session?.user.id ?? null;
      set({ sessionUserId: id });
      if (id) await get().refreshProfile();
      else set({ profile: null });
    });
  },

  signUp: async (email, password, meta) => {
    const sb = getSupabase();
    if (!sb) throw new Error('Configure Supabase to sign up.');
    const { error } = await sb.auth.signUp({
      email,
      password,
      options: { data: meta },
    });
    if (error) throw error;
  },

  signIn: async (email, password) => {
    const sb = getSupabase();
    if (!sb) throw new Error('Configure Supabase to sign in.');
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
  },

  continueDemo: async (fullName, weeklyGoalKm) => {
    const profile: Profile = {
      ...DEMO_PROFILE,
      full_name: fullName || DEMO_PROFILE.full_name,
      weekly_goal_km: weeklyGoalKm,
    };
    await setDemoSession({ profile });
    set({ sessionUserId: profile.id, profile, demoMode: true });
  },

  completeOnboarding: async (input) => {
    const { profile, demoMode, sessionUserId } = get();
    if (demoMode && profile) {
      const next = { ...profile, ...input };
      await setDemoSession({ profile: next });
      set({ profile: next });
      return;
    }
    const sb = getSupabase();
    if (!sb || !sessionUserId) return;
    const { error } = await sb
      .from('profiles')
      .update(input)
      .eq('id', sessionUserId);
    if (error) throw error;
    await get().refreshProfile();
  },

  signOut: async () => {
    if (get().demoMode) {
      await setDemoSession(null);
      set({ sessionUserId: null, profile: null });
      return;
    }
    await getSupabase()?.auth.signOut();
    set({ sessionUserId: null, profile: null });
  },

  refreshProfile: async () => {
    const sb = getSupabase();
    const uid = get().sessionUserId;
    if (!sb || !uid) return;
    const { data } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (data) set({ profile: data as Profile });
  },
}));
