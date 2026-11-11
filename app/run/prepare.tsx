import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FullRouteMapModal } from '@/components/FullRouteMapModal';
import { RouteMap } from '@/components/RouteMap';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { colors } from '@/constants/theme';
import { openRouteInGoogleMaps } from '@/lib/openMaps';
import { estimateFinishMinutes } from '@/lib/routes';
import type { RunType } from '@/types';
import { useRunStore } from '@/stores/runStore';

const TYPES: { id: RunType; label: string; hint: string }[] = [
  { id: 'easy', label: 'Easy Run', hint: 'Conversational pace' },
  { id: 'tempo', label: 'Tempo', hint: 'Comfortably hard' },
  { id: 'long', label: 'Long Run', hint: 'Endurance miles' },
  { id: 'race', label: 'Race', hint: 'All-out effort' },
];

export default function PrepareRunScreen() {
  const runType = useRunStore((s) => s.runType);
  const setRunType = useRunStore((s) => s.setRunType);
  const plannedRoute = useRunStore((s) => s.plannedRoute);
  const setPlannedRoute = useRunStore((s) => s.setPlannedRoute);
  const start = useRunStore((s) => s.start);
  const error = useRunStore((s) => s.error);
  const [fullMap, setFullMap] = useState(false);

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">Choose run type</Text>
      <Text className="mt-2 text-muted">
        Running only. GPS tracks distance, pace, route, and calories inside NomadRun.
      </Text>

      <View className="mt-6 flex-row flex-wrap gap-3">
        {TYPES.map((t) => {
          const active = runType === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setRunType(t.id)}
              className="w-[47%] rounded-3xl border p-4"
              style={{
                backgroundColor: colors.surface,
                borderColor: active ? colors.primary : colors.border,
              }}
            >
              <Text className="text-base font-extrabold text-ink">{t.label}</Text>
              <Text className="mt-1 text-xs text-muted">{t.hint}</Text>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-8">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-lg font-extrabold text-ink">Planned route</Text>
          <Pressable onPress={() => router.push('/routes')}>
            <Text className="font-bold text-secondary">
              {plannedRoute ? 'Change' : 'Find on map'}
            </Text>
          </Pressable>
        </View>

        {plannedRoute ? (
          <View className="overflow-hidden rounded-3xl border border-border bg-surface">
            <RouteMap
              plannedCoordinates={plannedRoute.coordinates}
              height={220}
              interactive
              fitKey={plannedRoute.id}
            />
            <View className="p-4">
              <Text className="font-extrabold text-ink">{plannedRoute.title}</Text>
              <Text className="mt-1 text-sm text-muted">
                {plannedRoute.distanceKm.toFixed(1)} km · ~
                {estimateFinishMinutes(plannedRoute.distanceKm)} min ·{' '}
                {plannedRoute.area}
              </Text>
              <View className="mt-3 flex-row gap-2">
                <View className="flex-1">
                  <PrimaryButton
                    label="Google Maps"
                    variant="secondary"
                    onPress={() => void openRouteInGoogleMaps(plannedRoute.coordinates)}
                  />
                </View>
                <View className="flex-1">
                  <PrimaryButton
                    label="Full map"
                    variant="ghost"
                    onPress={() => setFullMap(true)}
                  />
                </View>
              </View>
              <Pressable onPress={() => setPlannedRoute(null)} className="mt-3">
                <Text className="text-sm font-semibold text-muted">Clear route</Text>
              </Pressable>
            </View>
            <FullRouteMapModal
              visible={fullMap}
              onClose={() => setFullMap(false)}
              coordinates={plannedRoute.coordinates}
              title={plannedRoute.title}
              subtitle={`${plannedRoute.distanceKm.toFixed(1)} km`}
              fitKey={plannedRoute.id}
            />
          </View>
        ) : (
          <Pressable
            onPress={() => router.push('/routes')}
            className="rounded-3xl border border-dashed border-border bg-surface px-4 py-6"
          >
            <Text className="text-center font-extrabold text-ink">
              Get a real road route
            </Text>
            <Text className="mt-2 text-center text-sm text-muted">
              Find the best 5–20 km path on actual streets (Google Maps–style), then run it.
            </Text>
          </Pressable>
        )}
      </View>

      {error ? <Text className="mt-4 text-sm text-danger">{error}</Text> : null}

      <View className="mt-8">
        <PrimaryButton
          label={plannedRoute ? 'Start this route' : 'Start GPS tracking'}
          onPress={async () => {
            try {
              await start();
              router.replace('/run/active');
            } catch {
              // error surfaced via store
            }
          }}
        />
      </View>
    </Screen>
  );
}
