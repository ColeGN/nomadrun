import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteMap } from '@/components/RouteMap';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { openRouteInGoogleMaps } from '@/lib/openMaps';

type LatLng = { latitude: number; longitude: number };

type Props = {
  visible: boolean;
  onClose: () => void;
  coordinates: LatLng[];
  title?: string;
  subtitle?: string;
  fitKey?: string | number;
};

export function FullRouteMapModal({
  visible,
  onClose,
  coordinates,
  title,
  subtitle,
  fitKey,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const mapHeight = Math.max(360, height - insets.top - insets.bottom - 160);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View className="flex-1 bg-bg" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View className="flex-row items-center justify-between px-5 py-3">
          <View className="flex-1 pr-3">
            <Text className="text-lg font-black text-ink" numberOfLines={1}>
              {title ?? 'Route map'}
            </Text>
            {subtitle ? (
              <Text className="mt-0.5 text-xs text-muted" numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          <Pressable
            onPress={onClose}
            className="rounded-full border border-border px-3 py-2"
            style={{ backgroundColor: colors.surface }}
          >
            <Text className="font-bold text-ink">Close</Text>
          </Pressable>
        </View>

        <View className="flex-1 px-3">
          <RouteMap
            plannedCoordinates={coordinates}
            height={mapHeight}
            interactive
            showUserLocation
            fitKey={fitKey ?? 'full'}
          />
        </View>

        <View className="gap-3 px-5 pb-4 pt-3">
          <PrimaryButton
            label="Open in Google Maps"
            variant="secondary"
            onPress={() => void openRouteInGoogleMaps(coordinates)}
          />
          <PrimaryButton label="Done" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
