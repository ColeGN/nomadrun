import { Text, View } from 'react-native';
import { RankBadge } from '@/components/RankBadge';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { nextRank, progressToNextRank, rankFromXp } from '@/lib/ranks';
import { useT } from '@/lib/i18n';

type Props = {
  xp: number;
  streak?: number;
};

export function RankCard({ xp, streak = 0 }: Props) {
  const t = useT();
  const rank = rankFromXp(xp);
  const next = nextRank(xp);
  const progress = progressToNextRank(xp);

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
          backgroundColor: rank.glow,
        }}
      />
      <View className="flex-row items-center gap-4">
        <RankBadge rank={rank} size="lg" />
        <View className="flex-1">
          <Text className="text-xs font-bold uppercase tracking-widest" style={{ color: rank.accent }}>{t('Your rank')}</Text>
          <Text className="mt-1 text-2xl font-black text-ink">{t(rank.title)}</Text>
          <Text className="mt-0.5 text-sm text-muted">{t(rank.subtitle)}</Text>
          <Text className="mt-2 text-sm font-bold text-ink">{t('{0} XP{1}', [xp, streak > 0 ? t(' · {0} day streak', [streak]) : ''])}</Text>
        </View>
      </View>

      <View className="mt-4">
        <View className="mb-1.5 flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-muted">
            {next ? t('Next: {0}', [t(next.title)]) : t('Max rank')}
          </Text>
          <Text className="text-xs font-bold" style={{ color: rank.accent }}>
            {next ? `${xp} / ${next.minXp}` : t(rank.title)}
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
              backgroundColor: rank.accent,
            }}
          />
        </View>
      </View>
    </View>
    </GlassSurface>
  );
}
