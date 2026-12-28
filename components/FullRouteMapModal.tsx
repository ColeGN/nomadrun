import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULT_ROUTE_EDGE_PADDING, RouteMap, type RouteMapEdgePadding } from '@/components/RouteMap';
import { TurnList } from '@/components/TurnList';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import type { RouteTurn } from '@/lib/directions';
import { openRouteInGoogleMaps } from '@/lib/openMaps';
import { useT } from '@/lib/i18n';

type LatLng = { latitude: number; longitude: number };

type Props = {
  visible: boolean;
  onClose: () => void;
  coordinates: LatLng[];
  title?: string;
  subtitle?: string;
  turns?: RouteTurn[];
};

export function FullRouteMapModal({
  visible,
  onClose,
  coordinates,
  title,
  subtitle,
  turns,
}: Props) {
  const t = useT();
  const [selection, setSelection] = useState<{ turns?: RouteTurn[]; index: number } | null>(null);
  // A selection belongs to one route, so it is ignored once another route is shown.
  const selected = selection && selection.turns === turns ? selection.index : null;
  const turnCoordinates = useMemo(
    () => turns?.flatMap((t) => (t.coordinate ? [t.coordinate] : [])),
    [turns],
  );
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [headerBottom, setHeaderBottom] = useState(0);
  const [footerHeight, setFooterHeight] = useState(0);
  // The title bar and the buttons sit on the map, so keep the route clear of both.
  const edgePadding: RouteMapEdgePadding = {
    ...DEFAULT_ROUTE_EDGE_PADDING,
    top: headerBottom + DEFAULT_ROUTE_EDGE_PADDING.top,
    bottom: footerHeight + insets.bottom + DEFAULT_ROUTE_EDGE_PADDING.bottom,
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
            edgePadding={edgePadding}
            kmMarkers="every"
            turnCoordinates={turnCoordinates}
            focus={selected == null ? null : turns?.[selected]?.coordinate}
          />
        </View>
        {/* Keeps the title and status bar readable over satellite photos. */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: headerBottom,
            backgroundColor: `${colors.bg}D9`,
          }}
        />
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
                {title ?? t('Route map')}
              </Text>
              {subtitle ? (
                <Text className="mt-0.5 text-xs text-muted" numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable onPress={onClose}>
              <GlassSurface radius={999}>
                <Text className="px-3 py-2 font-bold text-ink">{t('Close')}</Text>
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
            {selected != null ? (
              <Pressable onPress={() => setSelection(null)} className="self-end">
                <GlassSurface radius={999}>
                  <Text className="px-3 py-2 font-bold text-ink">{t('Show whole route')}</Text>
                </GlassSurface>
              </Pressable>
            ) : null}
            {turns?.length ? (
              <View
                className="overflow-hidden rounded-2xl"
                style={{ height: height * 0.28, backgroundColor: colors.surface }}
              >
                <ScrollView>
                  <TurnList
                    turns={turns}
                    selectedIndex={selected}
                    onSelect={(index) => setSelection({ turns, index })}
                  />
                </ScrollView>
              </View>
            ) : null}
            <View className="flex-row gap-3">
              <View className="flex-1">
                <PrimaryButton
                  label={t('Google Maps')}
                  variant="secondary"
                  onPress={() => void openRouteInGoogleMaps(coordinates)}
                />
              </View>
              <View className="flex-1">
                <PrimaryButton label={t('Done')} onPress={onClose} />
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
