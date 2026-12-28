import { Image, Text, View, type ImageSourcePropType } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import type { RankId, RankTier } from '@/lib/ranks';

export const BADGE_ART: Record<RankId, ImageSourcePropType> = {
  aravt: require('@/assets/badges/aravt.png'),
  zuut: require('@/assets/badges/zuut.png'),
  myangat: require('@/assets/badges/myangat.png'),
  tumen: require('@/assets/badges/tumen.png'),
};

const SIZES = { sm: 40, md: 80, lg: 104, xl: 208 } as const;

type Props = {
  rank: RankTier;
  size?: keyof typeof SIZES;
  locked?: boolean;
  /** Rank name under the badge. Turn off where the name is already beside it. */
  showLabel?: boolean;
};

export function RankBadge({ rank, size = 'md', locked = false, showLabel = true }: Props) {
  const t = useT();
  const dim = SIZES[size];

  return (
    <View className="items-center">
      <View style={{ width: dim, height: dim, alignItems: 'center', justifyContent: 'center' }}>
        <Image
          source={BADGE_ART[rank.id]}
          accessibilityLabel={t(rank.badgeLabel)}
          resizeMode="contain"
          style={{ width: dim, height: dim, opacity: locked ? 0.3 : 1 }}
        />
        {locked ? (
          <View style={{ position: 'absolute' }}>
            <Ionicons name="lock-closed" size={Math.round(dim * 0.28)} color={colors.ink} />
          </View>
        ) : null}
      </View>
      {showLabel && size !== 'sm' ? (
        <Text
          className="mt-1.5 text-center font-extrabold"
          style={{ color: locked ? colors.muted : rank.accent, fontSize: size === 'md' ? 12 : 14 }}
        >
          {t(rank.badgeLabel)}
        </Text>
      ) : null}
    </View>
  );
}
