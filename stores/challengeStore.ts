import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { challengeProgressRatio, evaluateChallengeProgress } from '@/lib/challenges';
import { DEMO_REWARDS, SEED_CHALLENGES } from '@/lib/seed';
import { getLocalRuns } from '@/lib/storage';
import type { Challenge, ChallengeParticipant, LocalRunDraft, Reward } from '@/types';

type ChallengeState = {
  challenges: Challenge[];
  participants: ChallengeParticipant[];
  rewards: Reward[];
  hydrate: (userId: string) => Promise<void>;
  join: (challengeId: string, userId: string) => void;
  applyRun: (userId: string, run: LocalRunDraft) => Promise<{ completed: Challenge[]; newRewards: Reward[] }>;
};

export const useChallengeStore = create<ChallengeState>((set, get) => ({
  challenges: SEED_CHALLENGES,
  participants: [],
  rewards: DEMO_REWARDS,

  hydrate: async (userId) => {
    // Demo/local: keep seed challenges; ensure demo reward belongs to user
    set((s) => ({
      rewards: s.rewards.map((r) => ({ ...r, user_id: userId })),
    }));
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
      status: 'joined',
    };
    set((s) => ({ participants: [...s.participants, participant] }));
  },

  applyRun: async (userId, run) => {
    const runs = await getLocalRuns();
    const completed: Challenge[] = [];
    const newRewards: Reward[] = [];

    const nextParticipants = get().participants.map((p) => {
      if (p.user_id !== userId || p.status === 'completed') return p;
      const challenge = get().challenges.find((c) => c.id === p.challenge_id);
      if (!challenge || !challenge.is_active) return p;

      const result = evaluateChallengeProgress(challenge, p, runs, run);
      if (result.completed) {
        completed.push(challenge);
        const code = `NR-${challenge.filter_tag}-${Crypto.randomUUID().slice(0, 8).toUpperCase()}`;
        const reward: Reward = {
          id: Crypto.randomUUID(),
          challenge_id: challenge.id,
          user_id: userId,
          code,
          qr_payload: `nomadrun:reward:${userId}:${challenge.id}:${code}`,
          discount_percent: challenge.discount_percent,
          partner_name: challenge.partner_name,
          reward_title: challenge.reward_title,
          expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
          is_redeemed: false,
          redeemed_at: null,
        };
        newRewards.push(reward);
      }
      return {
        ...p,
        progress_distance_meters: result.progress_distance_meters,
        progress_run_count: result.progress_run_count,
        status: result.status,
      };
    });

    set((s) => ({
      participants: nextParticipants,
      rewards: [...newRewards, ...s.rewards],
    }));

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
