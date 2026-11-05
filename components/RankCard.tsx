import { Text, View } from 'react-native';
import { RankBadge } from '@/components/RankBadge';
import { colors } from '@/constants/theme';
import { nextRank, progressToNextRank, rankFromXp } from '@/lib/ranks';

type Props = {
  xp: number;
  streak?: number;
};

export function RankCard({ xp, streak = 0 }: Props) {
  const rank = rankFromXp(xp);
  const next = nextRank(xp);
  const progress = progressToNextRank(xp);

  return (
    <View
      className="overflow-hidden rounded-3xl border p-4"
      style={{
        borderColor: rank.accent,
        backgroundColor: colors.surface,
      }}
    >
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
          <Text className="text-xs font-bold uppercase tracking-widest" style={{ color: rank.accent }}>
            Your rank
          </Text>
          <Text className="mt-1 text-2xl font-black text-ink">{rank.title}</Text>
          <Text className="mt-0.5 text-sm text-muted">{rank.subtitle}</Text>
          <Text className="mt-2 text-sm font-bold text-ink">
            {xp} XP
            {streak > 0 ? ` · ${streak} day streak` : ''}
          </Text>
        </View>
      </View>

      <View className="mt-4">
        <View className="mb-1.5 flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-muted">
            {next ? `Next: ${next.title}` : 'Max rank'}
          </Text>
          <Text className="text-xs font-bold" style={{ color: rank.accent }}>
            {next ? `${xp} / ${next.minXp}` : 'Legend'}
          </Text>
        </View>
        <View className="h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: colors.surface2 }}>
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
  );
}
