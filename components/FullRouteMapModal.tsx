import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteMap } from '@/components/RouteMap';
import { GlassSurface } from '@/components/ui/GlassSurface';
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

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={StyleSheet.absoluteFill}>
          <RouteMap
            plannedCoordinates={coordinates}
            height={height}
            interactive
            showUserLocation
            fitKey={fitKey ?? 'full'}
          />
        </View>
        <View
          pointerEvents="box-none"
          style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, justifyContent: 'space-between' }}
        >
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
            <Pressable onPress={onClose}>
              <GlassSurface radius={999}>
                <Text className="px-3 py-2 font-bold text-ink">Close</Text>
              </GlassSurface>
            </Pressable>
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
      </View>
    </Modal>
  );
}
