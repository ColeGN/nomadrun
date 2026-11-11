import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { RouteMap } from '@/components/RouteMap';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { formatDuration, formatPace, metersToKm } from '@/lib/format';
import { useRunStore } from '@/stores/runStore';

export default function ActiveRunScreen() {
  const phase = useRunStore((s) => s.phase);
  const points = useRunStore((s) => s.points);
  const poorSignal = useRunStore((s) => s.poorSignal);
  const pause = useRunStore((s) => s.pause);
  const resume = useRunStore((s) => s.resume);
  const stopToReview = useRunStore((s) => s.stopToReview);
  const liveStats = useRunStore((s) => s.liveStats);
  const plannedRoute = useRunStore((s) => s.plannedRoute);
  const [, tick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const stats = liveStats();

  return (
    <Screen scroll={false} style={{ justifyContent: 'space-between', paddingBottom: 24 }}>
      <View>
        <Text className="text-center text-xs font-bold uppercase tracking-widest text-primary">
          {phase === 'paused' ? 'Paused' : 'Live run'}
        </Text>
        <Text className="mt-4 text-center text-6xl font-black text-ink">
          {metersToKm(stats.distanceMeters)}
        </Text>
        <Text className="text-center text-muted">kilometers</Text>

        <View className="mt-6 flex-row justify-between">
          <LiveStat label="Time" value={formatDuration(stats.durationSeconds)} />
          <LiveStat label="Pace" value={formatPace(stats.currentPace)} />
          <LiveStat label="Avg" value={formatPace(stats.averagePace)} />
          <LiveStat label="Cal" value={`${stats.calories}`} />
        </View>

        {poorSignal ? (
          <Text className="mt-3 text-center text-sm text-warn">
            Weak GPS — keep moving, tracking continues.
          </Text>
        ) : null}

        <View className="mt-6">
          <RouteMap
            points={points}
            plannedCoordinates={plannedRoute?.coordinates}
            height={220}
            showUserLocation
            fitKey={plannedRoute?.id ?? 'live'}
          />
          {plannedRoute ? (
            <Text className="mt-2 text-center text-xs text-muted">
              Following {plannedRoute.title} ({plannedRoute.distanceKm.toFixed(1)} km)
            </Text>
          ) : null}
        </View>
      </View>

      <View className="gap-3">
        {phase === 'running' ? (
          <PrimaryButton label="Pause" variant="ghost" onPress={pause} />
        ) : (
          <PrimaryButton label="Resume" variant="secondary" onPress={resume} />
        )}
        <PrimaryButton
          label="Stop & review"
          variant="danger"
          onPress={async () => {
            await stopToReview();
            router.replace('/run/summary');
          }}
        />
      </View>
    </Screen>
  );
}

function LiveStat({ label, value }: { label: string; value: string }) {
  return (
    <View className="items-center">
      <Text className="text-[10px] uppercase text-muted">{label}</Text>
      <Text className="text-lg font-black text-ink">{value}</Text>
    </View>
  );
}
