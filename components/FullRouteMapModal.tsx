import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULT_ROUTE_EDGE_PADDING, RouteMap, type RouteMapEdgePadding } from '@/components/RouteMap';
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
  const [headerBottom, setHeaderBottom] = useState<number | null>(null);
  const [footerHeight, setFooterHeight] = useState<number | null>(null);
  // Title bar and action buttons sit on the map, so the camera inset is that
  // chrome plus the usual pin clearance. Null until both bands have laid out,
  // otherwise the first fit still uses the 36px default and crops the course.
  const edgePadding: RouteMapEdgePadding | null =
    headerBottom == null || footerHeight == null
      ? null
      : {
          top: headerBottom + DEFAULT_ROUTE_EDGE_PADDING.top,
          right: DEFAULT_ROUTE_EDGE_PADDING.right,
          bottom: footerHeight + insets.bottom + DEFAULT_ROUTE_EDGE_PADDING.bottom,
          left: DEFAULT_ROUTE_EDGE_PADDING.left,
        };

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
            edgePadding={edgePadding}
          />
        </View>
        <View
          pointerEvents="box-none"
          style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, justifyContent: 'space-between' }}
        >
          <View
            className="flex-row items-center justify-between px-5 py-3"
            onLayout={(event) => {
              const { y, height: bandHeight } = event.nativeEvent.layout;
              if (bandHeight <= 0) return;
              const next = Math.round(y + bandHeight);
              setHeaderBottom((current) => (current === next ? current : next));
            }}
          >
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

          <View
            className="gap-3 px-5 pb-4 pt-3"
            onLayout={(event) => {
              const bandHeight = event.nativeEvent.layout.height;
              if (bandHeight <= 0) return;
              const next = Math.round(bandHeight);
              setFooterHeight((current) => (current === next ? current : next));
            }}
          >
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
