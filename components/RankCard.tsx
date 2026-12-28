import { Text, View } from 'react-native';
import { RankBadge } from '@/components/RankBadge';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { RANK_TIERS, nextRank, progressToNextRank, rankFromKm } from '@/lib/ranks';
import { useT } from '@/lib/i18n';

type Props = {
  /** Total distance run. */
  km: number;
  xp: number;
  streak?: number;
};

export function RankCard({ km, xp, streak = 0 }: Props) {
  const t = useT();
  const rank = rankFromKm(km);
  const next = nextRank(km);
  const progress = progressToNextRank(km);
  // Before the first badge, show the one to aim for.
  const shown = rank ?? RANK_TIERS[0];
  // Rounded down, so it never shows 10 km before the badge is earned.
  const ran = Math.floor(km * 10) / 10;

  return (
    <GlassSurface radius={24}>
    <View className="overflow-hidden p-4">
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -40,
          right: -30,
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: shown.glow,
        }}
      />
      <View className="flex-row items-center gap-4">
        <RankBadge rank={shown} size="lg" locked={!rank} showLabel={false} />
        <View className="flex-1">
          <Text className="text-xs font-bold uppercase tracking-widest" style={{ color: shown.accent }}>{t('Your rank')}</Text>
          <Text className="mt-1 text-2xl font-black text-ink">{rank ? t(rank.title) : t('No rank yet')}</Text>
          <Text className="mt-0.5 text-sm text-muted">{rank ? t(rank.subtitle) : t('Run 10 km to earn your first badge')}</Text>
          <Text className="mt-2 text-sm font-bold text-ink">{t('{0} km · {1} XP{2}', [ran, xp, streak > 0 ? t(' · {0} day streak', [streak]) : ''])}</Text>
        </View>
      </View>

      <View className="mt-4">
        <View className="mb-1.5 flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-muted">
            {next ? t('Next: {0}', [t(next.title)]) : t('Max rank')}
          </Text>
          <Text className="text-xs font-bold" style={{ color: shown.accent }}>
            {next ? t('{0} / {1} km', [ran, next.minKm.toLocaleString('en-US')]) : t('{0} km', [ran])}
          </Text>
        </View>
        <View
          className="h-2.5 overflow-hidden rounded-full"
          style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
        >
          <View
            style={{
              width: `${Math.round(progress * 100)}%`,
              height: '100%',
              borderRadius: 999,
              backgroundColor: shown.accent,
            }}
          />
        </View>
      </View>
    </View>
    </GlassSurface>
  );
}
