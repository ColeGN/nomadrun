import { useEffect, useState } from 'react';
import { isRunningInExpoGo } from 'expo';
import { useKeepAwake } from 'expo-keep-awake';
import { Platform, Text, View } from 'react-native';
import { router } from 'expo-router';
import { NextTurnBanner } from '@/components/NextTurnBanner';
import { RouteMap } from '@/components/RouteMap';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { formatDuration, formatPace, metersToKm } from '@/lib/format';
import { useRunStore } from '@/stores/runStore';
import { useT } from '@/lib/i18n';

export default function ActiveRunScreen() {
  const t = useT();
  const phase = useRunStore((s) => s.phase);
  const points = useRunStore((s) => s.points);
  const steps = useRunStore((s) => s.steps);
  const error = useRunStore((s) => s.error);
  const poorSignal = useRunStore((s) => s.poorSignal);
  const pause = useRunStore((s) => s.pause);
  const resume = useRunStore((s) => s.resume);
  const stopToReview = useRunStore((s) => s.stopToReview);
  const liveStats = useRunStore((s) => s.liveStats);
  const treadmill = useRunStore((s) => s.treadmill);
  const plannedRoute = useRunStore((s) => s.plannedRoute);
  const [, tick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const stats = liveStats();
  // Only iOS keeps counting steps for a locked phone.
  const needsScreenOn = isRunningInExpoGo() || (treadmill && Platform.OS !== 'ios');

  return (
    <Screen scroll={false} style={{ justifyContent: 'space-between', paddingBottom: 24 }}>
      {phase === 'running' && needsScreenOn ? <KeepScreenOn /> : null}
      <View>
        <Text className="text-center text-xs font-bold uppercase tracking-widest text-primary">
          {phase === 'paused' ? t('Paused') : treadmill ? t('Treadmill') : t('Live run')}
        </Text>
        <Text className="mt-4 text-center text-6xl font-black text-ink">
          {treadmill && stats.distanceMeters === 0 ? '–' : metersToKm(stats.distanceMeters)}
        </Text>
        <Text className="text-center text-muted">{t('kilometers')}</Text>

        <View className="mt-6 flex-row justify-between">
          <LiveStat label={t('Time')} value={formatDuration(stats.durationSeconds)} />
          <LiveStat label={t('Pace')} value={formatPace(stats.currentPace)} />
          <LiveStat label={t('Avg')} value={formatPace(stats.averagePace)} />
          <LiveStat label={t('Steps')} value={steps == null ? '–' : steps.toLocaleString()} />
          <LiveStat label={t('Cal')} value={`${stats.calories}`} />
        </View>

        {error ? (
          <Text className="mt-3 text-center text-sm text-danger">{t(error)}</Text>
        ) : treadmill ? (
          <Text className="mt-3 text-center text-sm text-muted">{t('Estimated from the steps your phone counts. Apple Watch steps are added when you finish.')}</Text>
        ) : points.length === 0 && phase === 'running' ? (
          <Text className="mt-3 text-center text-sm text-warn">{t('Searching for GPS… go outside with a clear view of the sky.')}</Text>
        ) : poorSignal ? (
          <Text className="mt-3 text-center text-sm text-warn">{t('Weak GPS — keep moving, tracking continues.')}</Text>
        ) : null}

        {treadmill ? null : (
        <View className="mt-6">
          {plannedRoute ? <NextTurnBanner route={plannedRoute} points={points} /> : null}
          <RouteMap
            points={points}
            plannedCoordinates={plannedRoute?.coordinates}
            height={plannedRoute ? 190 : 220}
            kmMarkers="auto"
            showUserLocation
          />
          {plannedRoute ? (
            <Text className="mt-2 text-center text-xs text-muted">{t('Following {0} ({1} km)', [t(plannedRoute.title), plannedRoute.distanceKm.toFixed(1)])}</Text>
          ) : null}
        </View>
        )}
      </View>

      <View className="gap-3">
        {phase === 'running' ? (
          <PrimaryButton label={t('Pause')} variant="ghost" onPress={pause} />
        ) : (
          <PrimaryButton label={t('Resume')} variant="secondary" onPress={resume} />
        )}
        <PrimaryButton
          label={t('Stop & review')}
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

/** For when a locked phone would stop recording: GPS in Expo Go, and treadmill steps on Android. */
function KeepScreenOn() {
  useKeepAwake();
  return null;
}

function LiveStat({ label, value }: { label: string; value: string }) {
  return (
    <View className="items-center">
      <Text className="text-[10px] uppercase text-muted">{label}</Text>
      <Text className="text-lg font-black text-ink">{value}</Text>
    </View>
  );
}
