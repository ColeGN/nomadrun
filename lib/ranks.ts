import { colors } from '@/constants/theme';

export type RankId = 'aravt' | 'zuut' | 'myangat' | 'tumen';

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

/**
 * XP thresholds → rank, named after the old Mongol army units of 10, 100, 1,000 and 10,000.
 * Crossing a tier unlocks that badge.
 */
export const RANK_TIERS: RankTier[] = [
  {
    id: 'aravt',
    title: 'Aravt',
    subtitle: 'Your first ten',
    minXp: 0,
    accent: colors.primary,
    glow: `${colors.primary}33`,
    badgeLabel: 'Aravt',
    mark: '10',
  },
  {
    id: 'zuut',
    title: 'Zuut',
    subtitle: 'One of the hundred',
    minXp: 100,
    accent: colors.secondary,
    glow: `${colors.secondary}33`,
    badgeLabel: 'Zuut',
    mark: '100',
  },
  {
    id: 'myangat',
    title: 'Myangat',
    subtitle: 'One of the thousand',
    minXp: 1000,
    accent: colors.warn,
    glow: `${colors.warn}33`,
    badgeLabel: 'Myangat',
    mark: '1K',
  },
  {
    id: 'tumen',
    title: 'Tumen',
    subtitle: 'Ten thousand strong',
    minXp: 10000,
    accent: colors.danger,
    glow: `${colors.danger}44`,
    badgeLabel: 'Tumen',
    mark: '10K',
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
