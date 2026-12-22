import { Image, Pressable, Text, View } from 'react-native';
import { BadgePill } from '@/components/ui/BadgePill';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { useT } from '@/lib/i18n';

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
  const t = useT();
  const badge =
    discountPercent != null && discountPercent > 0
      ? t('{0}% OFF', [discountPercent])
      : badgeLabel?.trim() || null;

  return (
    <Pressable onPress={onPress} disabled={!onPress} style={dimmed ? { opacity: 0.55 } : undefined}>
      <GlassSurface radius={24}>
      <View className="relative w-full" style={{ height: 200 }}>
        <Image
          source={{ uri: imageUrl || FALLBACK_IMAGE }}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        {badge ? (
          <View className="absolute left-3 top-3">
            <BadgePill label={badge} tone="secondary" />
          </View>
        ) : null}
        <View className="absolute bottom-3 right-3">
          <BadgePill label={partnerName} tone="muted" />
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
      </GlassSurface>
    </Pressable>
  );
}
