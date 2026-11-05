import { Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import { RANK_TIERS, rankFromXp, type RankId, type RankTier } from '@/lib/ranks';

type Props = {
  rank?: RankTier;
  xp?: number;
  rankId?: RankId | string;
  size?: 'sm' | 'md' | 'lg';
  locked?: boolean;
};

export function RankBadge({ rank, xp, rankId, size = 'md', locked }: Props) {
  const tier =
    rank ??
    (rankId ? RANK_TIERS.find((t) => t.id === rankId) : undefined) ??
    (typeof xp === 'number' ? rankFromXp(xp) : RANK_TIERS[0]);

  if (!tier) return null;

  const dim = size === 'lg' ? 72 : size === 'sm' ? 40 : 56;
  const markSize = size === 'lg' ? 26 : size === 'sm' ? 14 : 20;
  const muted = locked || false;

  return (
    <View className="items-center">
      <View
        style={{
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          backgroundColor: muted ? colors.surface2 : tier.glow,
          borderWidth: 2,
          borderColor: muted ? colors.border : tier.accent,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            color: muted ? colors.muted : tier.accent,
            fontSize: markSize,
            fontWeight: '900',
          }}
        >
          {tier.mark}
        </Text>
      </View>
      {size !== 'sm' ? (
        <Text
          className="mt-1.5 text-center font-extrabold"
          style={{ color: muted ? colors.muted : tier.accent, fontSize: size === 'lg' ? 14 : 12 }}
        >
          {tier.badgeLabel}
        </Text>
      ) : null}
    </View>
  );
}
