import { Image, Pressable, Text, View } from 'react-native';
import { colors } from '@/constants/theme';

type Props = {
  imageUrl: string | null | undefined;
  title: string;
  description: string;
  partnerName: string;
  discountPercent?: number | null;
  /** Shown when there is no percent (e.g. Free). */
  badgeLabel?: string | null;
  footer?: string;
  dimmed?: boolean;
  onPress?: () => void;
};

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=900&q=80';

export function ShopDealCard({
  imageUrl,
  title,
  description,
  partnerName,
  discountPercent,
  badgeLabel,
  footer,
  dimmed,
  onPress,
}: Props) {
  const badge =
    discountPercent != null && discountPercent > 0
      ? `${discountPercent}% OFF`
      : badgeLabel?.trim() || null;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="overflow-hidden rounded-3xl border border-border bg-surface"
      style={dimmed ? { opacity: 0.55 } : undefined}
    >
      <View className="relative w-full" style={{ height: 200 }}>
        <Image
          source={{ uri: imageUrl || FALLBACK_IMAGE }}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 72,
            backgroundColor: 'transparent',
          }}
        />
        {badge ? (
          <View
            className="absolute left-3 top-3 rounded-full px-3 py-1.5"
            style={{ backgroundColor: colors.secondary }}
          >
            <Text style={{ color: colors.bg, fontWeight: '900', fontSize: 13 }}>{badge}</Text>
          </View>
        ) : null}
        <View
          className="absolute bottom-3 right-3 rounded-full px-3 py-1.5"
          style={{ backgroundColor: 'rgba(11,11,15,0.72)' }}
        >
          <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 11 }}>{partnerName}</Text>
        </View>
      </View>

      <View className="px-4 py-3.5">
        <Text className="text-lg font-extrabold text-ink">{title}</Text>
        <Text className="mt-1.5 text-sm leading-5 text-muted" numberOfLines={3}>
          {description}
        </Text>
        {footer ? (
          <Text className="mt-2 text-xs font-semibold text-secondary">{footer}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}
