import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { countsForChallenges } from '@/lib/antiCheat';
import {
  challengeProgressRatio,
  evaluateChallengeProgress,
  evaluateHealthProgress,
} from '@/lib/challenges';
import { getActivitySince, isHealthBackedChallenge } from '@/lib/health';
import { DEMO_REWARDS, SEED_CHALLENGES } from '@/lib/seed';
import { getLocalRuns } from '@/lib/storage';
import { useAuthStore } from '@/stores/authStore';
import type { Challenge, ChallengeParticipant, LocalRunDraft, Reward } from '@/types';

async function grantXpForCompleted(completed: Challenge[]) {
  const total = completed.reduce((sum, c) => sum + (c.xp_reward || 100), 0);
  if (total > 0) await useAuthStore.getState().addXp(total);
  return total;
}

type ChallengeState = {
  challenges: Challenge[];
  participants: ChallengeParticipant[];
  rewards: Reward[];
  hydrate: (userId: string) => Promise<void>;
  join: (challengeId: string, userId: string) => void;
  applyRun: (userId: string, run: LocalRunDraft) => Promise<{ completed: Challenge[]; newRewards: Reward[] }>;
  syncHealthProgress: (userId: string) => Promise<{ completed: Challenge[]; newRewards: Reward[] }>;
};

function makeReward(challenge: Challenge, userId: string): Reward {
  const code = `NR-${challenge.filter_tag}-${Crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  return {
    id: Crypto.randomUUID(),
    challenge_id: challenge.id,
    user_id: userId,
    code,
    qr_payload: `nomadrun:reward:${userId}:${challenge.id}:${code}`,
    discount_percent: challenge.discount_percent,
    partner_name: challenge.partner_name,
    partner_image_url: challenge.partner_image_url,
    reward_title: challenge.reward_title,
    reward_description: challenge.reward_description,
    earned_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
    is_redeemed: false,
    redeemed_at: null,
  };
}

export const useChallengeStore = create<ChallengeState>((set, get) => ({
  challenges: SEED_CHALLENGES,
  participants: [],
  rewards: DEMO_REWARDS,

  hydrate: async (userId) => {
    const { rewards } = get();
    if (rewards.every((r) => r.user_id === userId)) return;
    set({
      rewards: rewards.map((r) => ({ ...r, user_id: userId })),
    });
  },

  join: (challengeId, userId) => {
    const exists = get().participants.some(
      (p) => p.challenge_id === challengeId && p.user_id === userId,
    );
    if (exists) return;
    const participant: ChallengeParticipant = {
      id: Crypto.randomUUID(),
      challenge_id: challengeId,
      user_id: userId,
      joined_at: new Date().toISOString(),
      progress_distance_meters: 0,
      progress_run_count: 0,
      progress_steps: 0,
      status: 'joined',
    };
    set((s) => ({ participants: [...s.participants, participant] }));
  },

  applyRun: async (userId, run) => {
    const runs = (await getLocalRuns()).filter(countsForChallenges);
    const newRun = countsForChallenges(run) ? run : undefined;
    const completed: Challenge[] = [];
    const newRewards: Reward[] = [];

    const nextParticipants = get().participants.map((p) => {
      if (p.user_id !== userId || p.status === 'completed') return p;
      const challenge = get().challenges.find((c) => c.id === p.challenge_id);
      if (!challenge || !challenge.is_active) return p;
      if (isHealthBackedChallenge(challenge.challenge_type)) return p;

      const result = evaluateChallengeProgress(challenge, p, runs, newRun);
      if (result.completed) {
        completed.push(challenge);
        newRewards.push(makeReward(challenge, userId));
      }
      return {
        ...p,
        progress_distance_meters: result.progress_distance_meters,
        progress_run_count: result.progress_run_count,
        progress_steps: result.progress_steps,
        status: result.status,
      };
    });

    set((s) => ({
      participants: nextParticipants,
      rewards: [...newRewards, ...s.rewards],
    }));

    await grantXpForCompleted(completed);
    return { completed, newRewards };
  },

  syncHealthProgress: async (userId) => {
    const completed: Challenge[] = [];
    const newRewards: Reward[] = [];
    const participants = get().participants.filter(
      (p) => p.user_id === userId && p.status === 'joined',
    );

    const nextParticipants = [...get().participants];

    for (const p of participants) {
      const challenge = get().challenges.find((c) => c.id === p.challenge_id);
      if (!challenge || !challenge.is_active) continue;
      if (!isHealthBackedChallenge(challenge.challenge_type)) continue;

      const activity = await getActivitySince(new Date(p.joined_at), countsForChallenges);
      const result = evaluateHealthProgress(challenge, p, activity);
      const idx = nextParticipants.findIndex((x) => x.id === p.id);
      if (idx < 0) continue;

      if (result.completed) {
        completed.push(challenge);
        newRewards.push(makeReward(challenge, userId));
      }

      nextParticipants[idx] = {
        ...p,
        progress_distance_meters: result.progress_distance_meters,
        progress_run_count: result.progress_run_count,
        progress_steps: result.progress_steps,
        status: result.status,
      };
    }

    set((s) => ({
      participants: nextParticipants,
      rewards: [...newRewards, ...s.rewards],
    }));

    await grantXpForCompleted(completed);
    return { completed, newRewards };
  },
}));

export function getJoinedProgress(challengeId: string, userId: string) {
  const { participants, challenges } = useChallengeStore.getState();
  const p = participants.find((x) => x.challenge_id === challengeId && x.user_id === userId);
  const c = challenges.find((x) => x.id === challengeId);
  if (!p || !c) return null;
  return { participant: p, ratio: challengeProgressRatio(c, p) };
}
