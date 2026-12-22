import { StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { RANK_TIERS, rankFromXp, type RankId, type RankTier } from '@/lib/ranks';

type Props = {
  rank?: RankTier;
  xp?: number;
  rankId?: RankId | string;
  size?: 'sm' | 'md' | 'lg';
  locked?: boolean;
  /** Translucent disc so the badge takes on the color behind it. */
  glass?: boolean;
};

export function RankBadge({ rank, xp, rankId, size = 'md', locked, glass = true }: Props) {
  const t = useT();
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
          overflow: 'hidden',
          backgroundColor: glass ? 'transparent' : muted ? colors.surface2 : tier.glow,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {glass ? (
          <BlurView
            intensity={36}
            tint="systemThinMaterialDark"
            blurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <Text
          style={{
            color: muted ? colors.muted : tier.accent,
            fontSize: markSize,
            fontWeight: '900',
            zIndex: 1,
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
          {t(tier.badgeLabel)}
        </Text>
      ) : null}
    </View>
  );
}
