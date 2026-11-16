import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { EmptyState } from '@/components/ui/EmptyState';
import { RouteMap } from '@/components/RouteMap';
import { formatDuration, formatPace, metersToKm, shortDate } from '@/lib/format';
import { useRunStore } from '@/stores/runStore';

export default function HistoryScreen() {
  const history = useRunStore((s) => s.history);

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">Run history</Text>
      <View className="mt-6 gap-3">
        {history.length === 0 ? (
          <EmptyState title="No runs yet" subtitle="Start your first GPS run." />
        ) : (
          history.map((run) => (
            <Pressable key={run.id} onPress={() => router.push(`/history/${run.id}`)}>
            <GlassSurface radius={24}>
            <View className="p-4">
              <Text className="font-extrabold text-ink">{run.title}</Text>
              <Text className="mt-1 text-xs text-muted">{shortDate(run.startedAt)}</Text>
              <Text className="mt-2 text-sm text-muted">
                {metersToKm(run.distanceMeters)} km · {formatDuration(run.durationSeconds)} ·{' '}
                {formatPace(run.averagePaceSecondsPerKm)}/km
              </Text>
              <View className="mt-3">
                <RouteMap points={run.gpsPoints} polyline={run.routePolyline} height={100} />
              </View>
            </View>
            </GlassSurface>
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}
