import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FullRouteMapModal } from '@/components/FullRouteMapModal';
import { RouteMap } from '@/components/RouteMap';
import { GlassChip } from '@/components/ui/GlassChip';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { estimateSteps } from '@/lib/directions';
import { openRouteInGoogleMaps } from '@/lib/openMaps';
import { estimateFinishMinutes } from '@/lib/routes';
import type { RunType } from '@/types';
import { useRunStore } from '@/stores/runStore';
import { useT } from '@/lib/i18n';

const TYPES: { id: RunType; label: string; hint: string }[] = [
  { id: 'easy', label: 'Easy Run', hint: 'Conversational pace' },
  { id: 'tempo', label: 'Tempo', hint: 'Comfortably hard' },
  { id: 'long', label: 'Long Run', hint: 'Endurance miles' },
  { id: 'race', label: 'Race', hint: 'All-out effort' },
];

export default function PrepareRunScreen() {
  const t = useT();
  const runType = useRunStore((s) => s.runType);
  const setRunType = useRunStore((s) => s.setRunType);
  const treadmill = useRunStore((s) => s.treadmill);
  const setTreadmill = useRunStore((s) => s.setTreadmill);
  const plannedRoute = useRunStore((s) => s.plannedRoute);
  const setPlannedRoute = useRunStore((s) => s.setPlannedRoute);
  const start = useRunStore((s) => s.start);
  const error = useRunStore((s) => s.error);
  const unfinished = useRunStore((s) => s.phase === 'running' || s.phase === 'paused');
  const history = useRunStore((s) => s.history);
  const [fullMap, setFullMap] = useState(false);

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{t('Choose run type')}</Text>
      <Text className="mt-2 text-muted">
        {treadmill
          ? t('Distance comes from your steps, so keep your phone on you or wear your Apple Watch. You can enter the treadmill distance at the end.')
          : t('Running only. GPS tracks distance, pace, route, and calories inside NomadRun.')}
      </Text>

      {unfinished ? null : (
        <View className="mt-6 flex-row gap-3">
          <GlassChip label={t('Outdoor')} active={!treadmill} onPress={() => setTreadmill(false)} style={{ flex: 1 }} />
          <GlassChip label={t('Treadmill')} active={treadmill} onPress={() => setTreadmill(true)} style={{ flex: 1 }} />
        </View>
      )}

      <View className="mt-6 flex-row flex-wrap gap-3">
        {TYPES.map((type) => {
          const active = runType === type.id;
          return (
            <Pressable key={type.id} onPress={() => setRunType(type.id)} className="w-[47%]">
            <GlassSurface radius={24} wash={active ? 'rgba(124,255,79,0.18)' : undefined}>
            <View className="p-4">
              <Text className="text-base font-extrabold text-ink">{t(type.label)}</Text>
              <Text className="mt-1 text-xs text-muted">{t(type.hint)}</Text>
            </View>
            </GlassSurface>
            </Pressable>
          );
        })}
      </View>

      {treadmill ? null : (
      <View className="mt-8">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-lg font-extrabold text-ink">{t('Planned route')}</Text>
          <Pressable onPress={() => router.push('/routes')}>
            <Text className="font-bold text-secondary">
              {plannedRoute ? t('Change') : t('Find on map')}
            </Text>
          </Pressable>
        </View>

        {plannedRoute ? (
          <GlassSurface radius={24}>
            <RouteMap
              plannedCoordinates={plannedRoute.coordinates}
              height={220}
              interactive
              kmMarkers="auto"
            />
            <View className="p-4">
              <Text className="font-extrabold text-ink">{t(plannedRoute.title)}</Text>
              <Text className="mt-1 text-sm text-muted">{t('{0} km · ~{1} min · ~{2} steps · {3}', [plannedRoute.distanceKm.toFixed(1), estimateFinishMinutes(plannedRoute.distanceKm), estimateSteps(plannedRoute.distanceKm * 1000, history).toLocaleString(), t(plannedRoute.area)])}</Text>
              <View className="mt-3 flex-row gap-2">
                <View className="flex-1">
                  <PrimaryButton
                    label={t('Google Maps')}
                    variant="secondary"
                    onPress={() => void openRouteInGoogleMaps(plannedRoute.coordinates)}
                  />
                </View>
                <View className="flex-1">
                  <PrimaryButton
                    label={t('Full map')}
                    variant="ghost"
                    onPress={() => setFullMap(true)}
                  />
                </View>
              </View>
              <Pressable onPress={() => setPlannedRoute(null)} className="mt-3">
                <Text className="text-sm font-semibold text-muted">{t('Clear route')}</Text>
              </Pressable>
            </View>
            <FullRouteMapModal
              visible={fullMap}
              onClose={() => setFullMap(false)}
              coordinates={plannedRoute.coordinates}
              title={t(plannedRoute.title)}
              subtitle={t('{0} km', [plannedRoute.distanceKm.toFixed(1)])}
              turns={plannedRoute.steps}
            />
          </GlassSurface>
        ) : (
          <Pressable onPress={() => router.push('/routes')}>
          <GlassSurface radius={24}>
          <View className="px-4 py-6">
            <Text className="text-center font-extrabold text-ink">{t('Get a real road route')}</Text>
            <Text className="mt-2 text-center text-sm text-muted">{t('Find the best 5–20 km path on actual streets (Google Maps–style), then run it.')}</Text>
          </View>
          </GlassSurface>
          </Pressable>
        )}
      </View>
      )}

      {error ? <Text className="mt-4 text-sm text-danger">{t(error)}</Text> : null}

      <View className="mt-8">
        <PrimaryButton
          label={
            unfinished
              ? t('Continue unfinished run')
              : treadmill
                ? t('Start treadmill run')
                : plannedRoute
                  ? t('Start this route')
                  : t('Start GPS tracking')
          }
          onPress={async () => {
            if (unfinished) {
              router.replace('/run/active');
              return;
            }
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
