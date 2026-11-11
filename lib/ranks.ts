import { colors } from '@/constants/theme';

export type RankId =
  | 'spark'
  | 'stride'
  | 'tempo'
  | 'summit'
  | 'nomad'
  | 'legend';

export type RankTier = {
  id: RankId;
  title: string;
  subtitle: string;
  minXp: number;
  accent: string;
  glow: string;
  badgeLabel: string;
  mark: string;
};

/** XP thresholds → rank. Crossing a tier unlocks that badge. */
export const RANK_TIERS: RankTier[] = [
  {
    id: 'spark',
    title: 'Spark',
    subtitle: 'Just laced up',
    minXp: 0,
    accent: colors.muted,
    glow: `${colors.muted}33`,
    badgeLabel: 'Spark',
    mark: '✦',
  },
  {
    id: 'stride',
    title: 'Stride',
    subtitle: 'Finding the rhythm',
    minXp: 100,
    accent: colors.primary,
    glow: `${colors.primary}33`,
    badgeLabel: 'Stride',
    mark: '➤',
  },
  {
    id: 'tempo',
    title: 'Tempo',
    subtitle: 'Comfortably hard',
    minXp: 300,
    accent: colors.secondary,
    glow: `${colors.secondary}33`,
    badgeLabel: 'Tempo',
    mark: '◈',
  },
  {
    id: 'summit',
    title: 'Summit',
    subtitle: 'Hills don’t scare you',
    minXp: 600,
    accent: colors.warn,
    glow: `${colors.warn}33`,
    badgeLabel: 'Summit',
    mark: '▲',
  },
  {
    id: 'nomad',
    title: 'Nomad',
    subtitle: 'City loops are home',
    minXp: 1000,
    accent: colors.primary,
    glow: `${colors.primary}55`,
    badgeLabel: 'Nomad',
    mark: '◎',
  },
  {
    id: 'legend',
    title: 'Legend',
    subtitle: 'UB’s brightest runner',
    minXp: 2000,
    accent: colors.danger,
    glow: `${colors.danger}44`,
    badgeLabel: 'Legend',
    mark: '★',
  },
];

export function rankFromXp(xp: number): RankTier {
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (xp >= tier.minXp) current = tier;
  }
  return current;
}

export function nextRank(xp: number): RankTier | null {
  const current = rankFromXp(xp);
  const idx = RANK_TIERS.findIndex((t) => t.id === current.id);
  return RANK_TIERS[idx + 1] ?? null;
}

export function progressToNextRank(xp: number): number {
  const current = rankFromXp(xp);
  const next = nextRank(xp);
  if (!next) return 1;
  const span = next.minXp - current.minXp;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (xp - current.minXp) / span));
}

export function badgesUnlockedAtXp(xp: number): RankId[] {
  return RANK_TIERS.filter((t) => t.minXp > 0 && xp >= t.minXp).map((t) => t.id);
}

export function newlyUnlockedBadges(prevXp: number, nextXp: number): RankTier[] {
  return RANK_TIERS.filter((t) => t.minXp > 0 && prevXp < t.minXp && nextXp >= t.minXp);
}
