import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FullRouteMapModal } from '@/components/FullRouteMapModal';
import { RouteMap } from '@/components/RouteMap';
import { Screen } from '@/components/Screen';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { openRouteInGoogleMaps } from '@/lib/openMaps';
import { findBestRoadRoutes, resolveStartPoint } from '@/lib/routing';
import {
  DISTANCE_FILTERS_KM,
  estimateFinishMinutes,
  type SuggestedRoute,
} from '@/lib/routes';
import { useRunStore } from '@/stores/runStore';

export default function ExploreRoutesScreen() {
  const setPlannedRoute = useRunStore((s) => s.setPlannedRoute);
  const plannedRoute = useRunStore((s) => s.plannedRoute);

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
      Alert.alert('Route not found', message);
    } finally {
      setLoading(false);
    }
  }, []);

  const useRoute = (route: SuggestedRoute) => {
    setPlannedRoute(route);
    router.push('/run/prepare');
  };

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">Best road route</Text>
      <Text className="mt-2 text-muted">
        Pick a distance. NomadRun searches real streets and paths — like Google Maps —
        and ranks the best runnable loop or out-and-back.
      </Text>

      <Text className="mb-2 mt-6 text-xs font-semibold uppercase text-muted">
        How far do you want to run?
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {DISTANCE_FILTERS_KM.map((km) => {
          const active = targetKm === km;
          return (
            <Pressable
              key={km}
              onPress={() => setTargetKm(km)}
              className="rounded-full px-3.5 py-2"
              style={{
                backgroundColor: active ? colors.primary : colors.surface2,
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.border,
              }}
            >
              <Text
                style={{
                  color: active ? colors.bg : colors.ink,
                  fontWeight: '800',
                  fontSize: 13,
                }}
              >
                {km} km
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-5">
        <PrimaryButton
          label={loading ? 'Searching roads…' : `Find best ${targetKm} km route`}
          onPress={() => void findRoutes(targetKm)}
          loading={loading}
          disabled={loading}
        />
      </View>

      {loading ? (
        <View className="mt-8 items-center gap-3 py-10">
          <ActivityIndicator color={colors.primary} size="large" />
          <Text className="text-center text-sm text-muted">
            Checking road loops and out-and-backs near you…
          </Text>
        </View>
      ) : null}

      {error && !loading ? (
        <Text className="mt-4 text-sm text-danger">{error}</Text>
      ) : null}

      {selected && !loading ? (
        <View className="mt-6">
          <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-sm font-bold text-muted">Preview</Text>
            <View className="flex-row gap-3">
              <Pressable onPress={() => setMapWide((v) => !v)}>
                <Text className="font-bold text-secondary">
                  {mapWide ? 'Compact map' : 'Wider map'}
                </Text>
              </Pressable>
              <Pressable onPress={() => setFullMap(true)}>
                <Text className="font-bold text-primary">Full screen</Text>
              </Pressable>
            </View>
          </View>

          <RouteMap
            plannedCoordinates={selected.coordinates}
            height={mapWide ? 480 : 300}
            interactive
            showUserLocation
            fitKey={`${selected.id}-${mapWide ? 'wide' : 'std'}`}
          />

          <View className="mt-3 flex-row gap-2">
            <View className="flex-1">
              <PrimaryButton
                label="Open in Google Maps"
                variant="secondary"
                onPress={() => void openRouteInGoogleMaps(selected.coordinates)}
              />
            </View>
            <View className="flex-1">
              <PrimaryButton label="Full map" variant="ghost" onPress={() => setFullMap(true)} />
            </View>
          </View>

          <View className="mt-4 rounded-3xl border border-border bg-surface p-4">
            <Text className="text-xs font-bold uppercase tracking-widest text-primary">
              Best match
            </Text>
            <Text className="mt-1 text-xl font-black text-ink">{selected.title}</Text>
            <Text className="mt-1 text-sm text-muted">
              {selected.distanceKm.toFixed(1)} km on roads · ~
              {estimateFinishMinutes(selected.distanceKm)} min · {selected.area}
            </Text>
            <Text className="mt-2 text-sm leading-5 text-ink">{selected.description}</Text>
            <View className="mt-3 flex-row flex-wrap gap-2">
              {selected.tags.map((t) => (
                <Chip key={t} label={t} />
              ))}
            </View>
          </View>

          {selected.steps && selected.steps.length > 0 ? (
            <View className="mt-6">
              <Text className="mb-3 text-lg font-extrabold text-ink">Directions</Text>
              <View className="overflow-hidden rounded-3xl border border-border bg-surface">
                {selected.steps.slice(0, 10).map((step, i) => (
                  <View
                    key={`${step.instruction}-${i}`}
                    className="flex-row gap-3 border-b border-border px-4 py-3"
                    style={{
                      borderBottomWidth: i === Math.min(9, selected.steps!.length - 1) ? 0 : 1,
                    }}
                  >
                    <Text className="w-6 font-black text-primary">{i + 1}</Text>
                    <View className="flex-1">
                      <Text className="font-semibold capitalize text-ink">
                        {step.instruction}
                      </Text>
                      <Text className="mt-0.5 text-xs text-muted">
                        {(step.distanceMeters / 1000).toFixed(2)} km
                        {step.name ? ` · ${step.name}` : ''}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View className="mt-5 gap-3">
            <PrimaryButton label="Run this route" onPress={() => useRoute(selected)} />
            <PrimaryButton
              label="Navigate in Google Maps"
              variant="secondary"
              onPress={() => void openRouteInGoogleMaps(selected.coordinates)}
            />
          </View>

          <FullRouteMapModal
            visible={fullMap}
            onClose={() => setFullMap(false)}
            coordinates={selected.coordinates}
            title={selected.title}
            subtitle={`${selected.distanceKm.toFixed(1)} km · ${selected.area}`}
            fitKey={selected.id}
          />

          {alternatives.length > 0 ? (
            <View className="mt-8">
              <Text className="mb-3 text-lg font-extrabold text-ink">Other road options</Text>
              <View className="gap-2">
                {[best!, ...alternatives].map((route) => {
                  const active = route.id === selected.id;
                  return (
                    <Pressable
                      key={route.id}
                      onPress={() => setSelectedId(route.id)}
                      className="rounded-2xl border px-4 py-3"
                      style={{
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? `${colors.primary}14` : colors.surface,
                      }}
                    >
                      <View className="flex-row items-center justify-between">
                        <Text className="flex-1 font-extrabold text-ink">{route.title}</Text>
                        <Text className="font-black text-primary">
                          {route.distanceKm.toFixed(1)} km
                        </Text>
                      </View>
                      <Text className="mt-1 text-xs text-muted">
                        {route.tags.join(' · ')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {!selected && !loading ? (
        <View className="mt-10 rounded-3xl border border-dashed border-border bg-surface px-5 py-8">
          <Text className="text-center text-base font-extrabold text-ink">
            Example: best 20 km around you
          </Text>
          <Text className="mt-2 text-center text-sm leading-5 text-muted">
            We call a road router, try many loop and out-and-back shapes on real streets,
            then pick the path closest to your target distance — then draw it on the map.
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <View
      className="rounded-full px-2.5 py-1"
      style={{
        backgroundColor: `${colors.secondary}22`,
        borderWidth: 1,
        borderColor: colors.secondary,
      }}
    >
      <Text style={{ color: colors.secondary, fontWeight: '700', fontSize: 11 }}>{label}</Text>
    </View>
  );
}
