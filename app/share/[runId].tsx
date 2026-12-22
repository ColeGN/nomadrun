import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { ShareCard } from '@/components/ShareCard';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { DEMO_FEED } from '@/lib/seed';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';
import type { LocalRunDraft } from '@/types';
import { useT } from '@/lib/i18n';

export default function ShareScreen() {
  const t = useT();
  const { runId } = useLocalSearchParams<{ runId: string }>();
  const historyRun = useRunStore((s) => s.history.find((r) => r.id === runId));
  const profile = useAuthStore((s) => s.profile);
  const rewards = useChallengeStore((s) => s.rewards);
  const cardRef = useRef<View | null>(null);
  const [busy, setBusy] = useState(false);

  const feedFallback = DEMO_FEED.find((f) => f.id === runId);
  const run: LocalRunDraft | null = historyRun
    ? historyRun
    : feedFallback
      ? {
          id: feedFallback.id,
          userId: feedFallback.user_id,
          title: feedFallback.title,
          runType: feedFallback.run_type,
          distanceMeters: feedFallback.distance_meters,
          durationSeconds: feedFallback.duration_seconds,
          movingDurationSeconds: feedFallback.duration_seconds,
          averagePaceSecondsPerKm: feedFallback.average_pace_seconds_per_km,
          bestPaceSecondsPerKm: feedFallback.best_pace_seconds_per_km,
          calories: feedFallback.calories,
          startedAt: feedFallback.started_at,
          endedAt: feedFallback.ended_at,
          routePolyline: feedFallback.route_polyline,
          gpsPoints: feedFallback.gps_points,
          splits: [],
          caption: feedFallback.caption ?? undefined,
          isPublic: true,
          visibility: 'public',
          synced: true,
          createdAt: feedFallback.created_at,
        }
      : null;

  if (!run) {
    return (
      <Screen>
        <Text className="text-xl font-bold text-ink">{t('Nothing to share')}</Text>
        <View className="mt-6">
          <PrimaryButton label={t('Done')} onPress={() => router.replace('/(tabs)')} />
        </View>
      </Screen>
    );
  }

  const reward = rewards[0];

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{t('Instagram Story')}</Text>
      <Text className="mt-2 text-muted">{t('Optional share. Weekly prize draw badge for story posters coming with live partners.')}</Text>

      <View className="mt-6 items-center">
        <ShareCard
          cardRef={cardRef}
          run={run}
          runnerName={profile?.full_name ?? 'Nomad Runner'}
          challengeName={reward ? t(reward.reward_title) : undefined}
          rewardLabel={reward ? `${reward.partner_name} · ${t(reward.reward_title)}` : undefined}
        />
      </View>

      <View className="mt-8 gap-3">
        <PrimaryButton
          label={t('Share story image')}
          loading={busy}
          onPress={async () => {
            try {
              setBusy(true);
              const uri = await captureRef(cardRef as never, {
                format: 'png',
                quality: 1,
                width: 1080,
                height: 1920,
              });
              if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, {
                  mimeType: 'image/png',
                  dialogTitle: t('Share to Instagram Stories'),
                });
              }
            } finally {
              setBusy(false);
            }
          }}
        />
        <PrimaryButton label={t('Skip for now')} variant="ghost" onPress={() => router.replace('/(tabs)')} />
      </View>
    </Screen>
  );
}
