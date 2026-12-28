export type RankId = 'aravt' | 'zuut' | 'myangat' | 'tumen';

export type RankTier = {
  id: RankId;
  title: string;
  subtitle: string;
  /** Total distance needed. */
  minKm: number;
  /** Taken from the badge artwork in assets/badges. */
  accent: string;
  glow: string;
  badgeLabel: string;
};

/** Ranks by total distance run, named after the old Mongol army units of 10, 100, 1,000 and 10,000. */
export const RANK_TIERS: RankTier[] = [
  {
    id: 'aravt',
    title: 'Aravt',
    subtitle: 'Your first ten',
    minKm: 10,
    accent: '#F3B27C',
    glow: '#F3B27C33',
    badgeLabel: 'Aravt',
  },
  {
    id: 'zuut',
    title: 'Zuut',
    subtitle: 'One of the hundred',
    minKm: 100,
    accent: '#9CC3FF',
    glow: '#9CC3FF33',
    badgeLabel: 'Zuut',
  },
  {
    id: 'myangat',
    title: 'Myangat',
    subtitle: 'One of the thousand',
    minKm: 1000,
    accent: '#FFD978',
    glow: '#FFD97833',
    badgeLabel: 'Myangat',
  },
  {
    id: 'tumen',
    title: 'Tümen',
    subtitle: 'Ten thousand strong',
    minKm: 10000,
    accent: '#F2B632',
    glow: '#F2B63244',
    badgeLabel: 'Tümen',
  },
];

/** The highest rank reached, or null before the first one. */
export function rankFromKm(km: number): RankTier | null {
  return RANK_TIERS.filter((tier) => km >= tier.minKm).pop() ?? null;
}

export function nextRank(km: number): RankTier | null {
  return RANK_TIERS.find((tier) => km < tier.minKm) ?? null;
}

export function progressToNextRank(km: number): number {
  const next = nextRank(km);
  if (!next) return 1;
  const from = rankFromKm(km)?.minKm ?? 0;
  return Math.max(0, (km - from) / (next.minKm - from));
}

/** The highest rank passed by running from one total to another. */
export function rankUpBetween(prevKm: number, nextKm: number): RankTier | null {
  const reached = rankFromKm(nextKm);
  return reached && prevKm < reached.minKm ? reached : null;
}
