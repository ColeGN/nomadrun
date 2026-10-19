import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { RouteMap } from '@/components/RouteMap';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { RunStatCard } from '@/components/ui/RunStatCard';
import { Screen } from '@/components/Screen';
import { formatDuration, formatPace, metersToKm, shortDate } from '@/lib/format';
import { useRunStore } from '@/stores/runStore';

export default function RunDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const run = useRunStore((s) => s.history.find((r) => r.id === id));

  if (!run) {
    return (
      <Screen>
        <Text className="text-xl font-bold text-ink">Run not found</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{run.title}</Text>
      <Text className="mt-1 text-muted">{shortDate(run.startedAt)}</Text>

      <View className="mt-6 flex-row gap-3">
        <RunStatCard label="Distance" value={`${metersToKm(run.distanceMeters)} km`} />
        <RunStatCard label="Time" value={formatDuration(run.durationSeconds)} />
      </View>
      <View className="mt-3 flex-row gap-3">
        <RunStatCard label="Avg pace" value={`${formatPace(run.averagePaceSecondsPerKm)}/km`} />
        <RunStatCard label="Best" value={`${formatPace(run.bestPaceSecondsPerKm)}/km`} />
        <RunStatCard label="Cal" value={`${run.calories}`} />
      </View>

      <View className="mt-6">
        <RouteMap points={run.gpsPoints} polyline={run.routePolyline} height={240} interactive />
      </View>

      <Text className="mb-2 mt-6 font-bold text-ink">Splits</Text>
      {run.splits.map((s) => (
        <Text key={s.km} className="text-muted">
          Km {s.km}: {formatPace(s.paceSecondsPerKm)}/km
        </Text>
      ))}

      {run.caption ? <Text className="mt-4 text-ink">{run.caption}</Text> : null}

      <View className="mt-8">
        <PrimaryButton label="Share to Instagram" onPress={() => router.push(`/share/${run.id}`)} />
      </View>
    </Screen>
  );
}
