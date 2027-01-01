import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { RouteMap } from '@/components/RouteMap';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { RunStatCard } from '@/components/ui/RunStatCard';
import { Screen } from '@/components/Screen';
import { formatDuration, formatPace, metersToKm, shortDate } from '@/lib/format';
import { useRunStore } from '@/stores/runStore';
import { useT } from '@/lib/i18n';

export default function RunDetailScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const run = useRunStore((s) => s.history.find((r) => r.id === id));

  if (!run) {
    return (
      <Screen>
        <Text className="text-xl font-bold text-ink">{t('Run not found')}</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{t(run.title)}</Text>
      <Text className="mt-1 text-muted">{shortDate(run.startedAt)}</Text>

      <View className="mt-6 flex-row gap-3">
        <RunStatCard label={t('Distance')} value={t('{0} km', [metersToKm(run.distanceMeters)])} />
        <RunStatCard label={t('Time')} value={formatDuration(run.durationSeconds)} />
      </View>
      <View className="mt-3 flex-row gap-3">
        <RunStatCard label={t('Avg pace')} value={t('{0}/km', [formatPace(run.averagePaceSecondsPerKm)])} />
        {run.treadmill ? null : (
          <RunStatCard label={t('Best')} value={t('{0}/km', [formatPace(run.bestPaceSecondsPerKm)])} />
        )}
        <RunStatCard label={t('Cal')} value={`${run.calories}`} />
      </View>

      {run.steps != null ? (
        <View className="mt-3 flex-row gap-3">
          <RunStatCard label={t('Steps')} value={run.steps.toLocaleString()} />
        </View>
      ) : null}

      {run.treadmill ? null : (
      <>
      <View className="mt-6">
        <RouteMap points={run.gpsPoints} polyline={run.routePolyline} height={240} interactive kmMarkers="auto" />
      </View>

      <Text className="mb-2 mt-6 font-bold text-ink">{t('Splits')}</Text>
      {run.splits.map((s) => (
        <Text key={s.km} className="text-muted">{t('Km {0}: {1}/km', [s.km, formatPace(s.paceSecondsPerKm)])}</Text>
      ))}
      </>
      )}

      {run.caption ? <Text className="mt-4 text-ink">{run.caption}</Text> : null}

      <View className="mt-8">
        <PrimaryButton label={t('Share to Instagram')} onPress={() => router.push(`/share/${run.id}`)} />
      </View>
    </Screen>
  );
}
