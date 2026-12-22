import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FullRouteMapModal } from '@/components/FullRouteMapModal';
import { RouteMap } from '@/components/RouteMap';
import { TurnList } from '@/components/TurnList';
import { Screen } from '@/components/Screen';
import { BadgePill } from '@/components/ui/BadgePill';
import { GlassChip } from '@/components/ui/GlassChip';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { estimateSteps } from '@/lib/directions';
import { openRouteInGoogleMaps } from '@/lib/openMaps';
import { findBestRoadRoutes, resolveStartPoint } from '@/lib/routing';
import {
  DISTANCE_FILTERS_KM,
  estimateFinishMinutes,
  type SuggestedRoute,
} from '@/lib/routes';
import { useRunStore } from '@/stores/runStore';
import { useT } from '@/lib/i18n';

export default function ExploreRoutesScreen() {
  const t = useT();
  const setPlannedRoute = useRunStore((s) => s.setPlannedRoute);
  const plannedRoute = useRunStore((s) => s.plannedRoute);

  const history = useRunStore((s) => s.history);
  const [allTurns, setAllTurns] = useState(false);
  const [targetKm, setTargetKm] = useState(20);
  const [loading, setLoading] = useState(false);
  const [best, setBest] = useState<SuggestedRoute | null>(plannedRoute);
  const [alternatives, setAlternatives] = useState<SuggestedRoute[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(plannedRoute?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [mapWide, setMapWide] = useState(false);
  const [fullMap, setFullMap] = useState(false);

  const selected =
    [best, ...alternatives].find((r) => r?.id === selectedId) ?? best ?? null;

  const findRoutes = useCallback(async (km: number) => {
    try {
      setLoading(true);
      setError(null);
      const origin = await resolveStartPoint();
      const result = await findBestRoadRoutes(origin, km);
      setBest(result.best);
      setAlternatives(result.alternatives);
      setSelectedId(result.best.id);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Routing failed. Check your connection.';
      setError(message);
      Alert.alert(t('Route not found'), t(message));
    } finally {
      setLoading(false);
    }
  }, [t]);

  const useRoute = (route: SuggestedRoute) => {
    setPlannedRoute(route);
    router.push('/run/prepare');
  };

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{t('Best road route')}</Text>
      <Text className="mt-2 text-muted">{t('Pick a distance. NomadRun searches real streets and paths — like Google Maps — and ranks the best runnable loop or out-and-back.')}</Text>

      <Text className="mb-2 mt-6 text-xs font-semibold uppercase text-muted">{t('How far do you want to run?')}</Text>
      <View className="flex-row flex-wrap gap-2">
        {DISTANCE_FILTERS_KM.map((km) => {
          const active = targetKm === km;
          return (
            <GlassChip
              key={km}
              label={t('{0} km', [km])}
              active={active}
              onPress={() => setTargetKm(km)}
            />
          );
        })}
      </View>

      <View className="mt-5">
        <PrimaryButton
          label={loading ? t('Searching roads…') : t('Find best {0} km route', [targetKm])}
          onPress={() => void findRoutes(targetKm)}
          loading={loading}
          disabled={loading}
        />
      </View>

      {loading ? (
        <View className="mt-8 items-center gap-3 py-10">
          <ActivityIndicator color={colors.primary} size="large" />
          <Text className="text-center text-sm text-muted">{t('Checking road loops and out-and-backs near you…')}</Text>
        </View>
      ) : null}

      {error && !loading ? (
        <Text className="mt-4 text-sm text-danger">{t(error)}</Text>
      ) : null}

      {selected && !loading ? (
        <View className="mt-6">
          <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-sm font-bold text-muted">{t('Preview')}</Text>
            <View className="flex-row gap-3">
              <Pressable onPress={() => setMapWide((v) => !v)}>
                <Text className="font-bold text-secondary">
                  {mapWide ? t('Compact map') : t('Wider map')}
                </Text>
              </Pressable>
              <Pressable onPress={() => setFullMap(true)}>
                <Text className="font-bold text-primary">{t('Full screen')}</Text>
              </Pressable>
            </View>
          </View>

          <RouteMap
            plannedCoordinates={selected.coordinates}
            height={mapWide ? 480 : 300}
            interactive
            showUserLocation
            kmMarkers="auto"
          />

          <View className="mt-3 flex-row gap-2">
            <View className="flex-1">
              <PrimaryButton
                label={t('Open in Google Maps')}
                variant="secondary"
                onPress={() => void openRouteInGoogleMaps(selected.coordinates)}
              />
            </View>
            <View className="flex-1">
              <PrimaryButton label={t('Full map')} variant="ghost" onPress={() => setFullMap(true)} />
            </View>
          </View>

          <View className="mt-4">
          <GlassSurface radius={24}>
          <View className="p-4">
            <Text className="text-xs font-bold uppercase tracking-widest text-primary">{t('Best match')}</Text>
            <Text className="mt-1 text-xl font-black text-ink">{t(selected.title)}</Text>
            <Text className="mt-1 text-sm text-muted">{t('{0} km on roads · ~{1} min · ~{2} steps · {3}', [selected.distanceKm.toFixed(1), estimateFinishMinutes(selected.distanceKm), estimateSteps(selected.distanceKm * 1000, history).toLocaleString(), t(selected.area)])}</Text>
            <Text className="mt-2 text-sm leading-5 text-ink">{t(selected.description)}</Text>
            <View className="mt-3 flex-row flex-wrap gap-2">
              {selected.tags.map((tag) => (
                <Chip key={tag} label={t(tag)} />
              ))}
            </View>
          </View>
          </GlassSurface>
          </View>

          {selected.steps && selected.steps.length > 0 ? (
            <View className="mt-6">
              <Text className="mb-3 text-lg font-extrabold text-ink">{t('Directions')}</Text>
              <GlassSurface radius={24}>
                <TurnList turns={allTurns ? selected.steps : selected.steps.slice(0, 8)} />
              </GlassSurface>
              {selected.steps.length > 8 ? (
                <Pressable onPress={() => setAllTurns((v) => !v)} className="mt-3">
                  <Text className="text-center font-bold text-secondary">
                    {allTurns ? t('Show less') : t('Show all {0} directions', [selected.steps.length])}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View className="mt-5 gap-3">
            <PrimaryButton label={t('Run this route')} onPress={() => useRoute(selected)} />
            <PrimaryButton
              label={t('Navigate in Google Maps')}
              variant="secondary"
              onPress={() => void openRouteInGoogleMaps(selected.coordinates)}
            />
          </View>

          <FullRouteMapModal
            visible={fullMap}
            onClose={() => setFullMap(false)}
            coordinates={selected.coordinates}
            title={t(selected.title)}
            subtitle={t('{0} km · {1}', [selected.distanceKm.toFixed(1), t(selected.area)])}
            turns={selected.steps}
          />

          {alternatives.length > 0 ? (
            <View className="mt-8">
              <Text className="mb-3 text-lg font-extrabold text-ink">{t('Other road options')}</Text>
              <View className="gap-2">
                {[best!, ...alternatives].map((route) => {
                  const active = route.id === selected.id;
                  return (
                    <Pressable key={route.id} onPress={() => setSelectedId(route.id)}>
                    <GlassSurface radius={16} wash={active ? 'rgba(124,255,79,0.18)' : undefined}>
                    <View className="px-4 py-3">
                      <View className="flex-row items-center justify-between">
                        <Text className="flex-1 font-extrabold text-ink">{t(route.title)}</Text>
                        <Text className="font-black text-primary">{t('{0} km', [route.distanceKm.toFixed(1)])}</Text>
                      </View>
                      <Text className="mt-1 text-xs text-muted">
                        {route.tags.map((tag) => t(tag)).join(' · ')}
                      </Text>
                    </View>
                    </GlassSurface>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {!selected && !loading ? (
        <View className="mt-10">
        <GlassSurface radius={24}>
        <View className="px-5 py-8">
          <Text className="text-center text-base font-extrabold text-ink">{t('Example: best 20 km around you')}</Text>
          <Text className="mt-2 text-center text-sm leading-5 text-muted">{t('We call a road router, try many loop and out-and-back shapes on real streets, then pick the path closest to your target distance — then draw it on the map.')}</Text>
        </View>
        </GlassSurface>
        </View>
      ) : null}
    </Screen>
  );
}

function Chip({ label }: { label: string }) {
  return <BadgePill label={label} tone="secondary" />;
}
