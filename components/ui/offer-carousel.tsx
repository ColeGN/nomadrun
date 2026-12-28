import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/Avatar';
import { colors } from '@/constants/theme';

export type Offer = {
  id: string;
  imageSrc: string;
  tag: string;
  title: string;
  description: string;
  /** Shows the brand's initials when missing. */
  brandLogoSrc?: string | null;
  brandName: string;
  /** Small line under the brand name. */
  note?: string;
  onPress: () => void;
};

const CARD_WIDTH = 300;
const CARD_HEIGHT = 380;
const IMAGE_HEIGHT = 170;
const GAP = 16;
/** Side padding of `Screen`. Cards slide under it to the edge of the phone. */
const SCREEN_PADDING = 20;

function OfferCard({ offer }: { offer: Offer }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      onPress={offer.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${offer.title}, ${offer.tag}, ${offer.brandName}`}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      // Not a style function: NativeWind drops those.
      style={{
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: colors.surface,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      }}
    >
      <Image
        source={{ uri: offer.imageSrc }}
        style={{ width: '100%', height: IMAGE_HEIGHT }}
        resizeMode="cover"
      />
      <View className="flex-1 justify-between p-4">
        <View className="gap-1.5">
          <View className="flex-row items-center gap-2">
            <Ionicons name="pricetag-outline" size={14} color={colors.primary} />
            <Text className="flex-1 text-xs text-muted" numberOfLines={1}>
              {offer.tag}
            </Text>
          </View>
          <Text className="text-lg font-extrabold leading-6 text-ink" numberOfLines={2}>
            {offer.title}
          </Text>
          <Text className="text-sm leading-5 text-muted" numberOfLines={2}>
            {offer.description}
          </Text>
        </View>

        <View className="flex-row items-center gap-3 border-t border-border pt-3">
          <Avatar uri={offer.brandLogoSrc} name={offer.brandName} size={32} />
          <View className="flex-1">
            <Text className="text-xs font-bold text-ink" numberOfLines={1}>
              {offer.brandName}
            </Text>
            {offer.note ? (
              <Text className="text-xs text-muted" numberOfLines={1}>
                {offer.note}
              </Text>
            ) : null}
          </View>
          <View className="h-8 w-8 items-center justify-center rounded-full bg-secondary">
            <Ionicons name="arrow-forward" size={16} color={colors.bg} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** Offers in one row. Swipe sideways; each swipe stops on a card. */
export function OfferCarousel({ offers }: { offers: Offer[] }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={CARD_WIDTH + GAP}
      decelerationRate="fast"
      style={{ marginHorizontal: -SCREEN_PADDING }}
      contentContainerStyle={{ gap: GAP, paddingHorizontal: SCREEN_PADDING }}
    >
      {offers.map((offer) => (
        <OfferCard key={offer.id} offer={offer} />
      ))}
    </ScrollView>
  );
}
