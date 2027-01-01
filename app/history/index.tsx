import { FlatList, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { EmptyState } from '@/components/ui/EmptyState';
import { RouteMap } from '@/components/RouteMap';
import { formatDuration, formatPace, metersToKm, shortDate } from '@/lib/format';
import { useRunStore } from '@/stores/runStore';
import { useT } from '@/lib/i18n';

export default function HistoryScreen() {
  const t = useT();
  const history = useRunStore((s) => s.history);

  return (
    <Screen scroll={false} style={{ paddingBottom: 0 }}>
      {/* Each row holds a live map, so only keep the ones near the screen. */}
      <FlatList
        data={history}
        keyExtractor={(run) => run.id}
        initialNumToRender={4}
        windowSize={3}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingBottom: 40 }}
        ListHeaderComponent={
          <Text className="mb-3 text-3xl font-black text-ink">{t('Run history')}</Text>
        }
        ListEmptyComponent={<EmptyState title={t('No runs yet')} subtitle={t('Start your first GPS run.')} />}
        renderItem={({ item: run }) => (
          <Pressable onPress={() => router.push(`/history/${run.id}`)}>
            <GlassSurface radius={24}>
              <View className="p-4">
                <Text className="font-extrabold text-ink">{t(run.title)}</Text>
                <Text className="mt-1 text-xs text-muted">{shortDate(run.startedAt)}</Text>
                <Text className="mt-2 text-sm text-muted">{t('{0} km · {1} · {2}/km', [metersToKm(run.distanceMeters), formatDuration(run.durationSeconds), formatPace(run.averagePaceSecondsPerKm)])}</Text>
                {run.treadmill ? null : (
                  <View className="mt-3">
                    <RouteMap points={run.gpsPoints} polyline={run.routePolyline} height={100} />
                  </View>
                )}
              </View>
            </GlassSurface>
          </Pressable>
        )}
      />
    </Screen>
  );
}
