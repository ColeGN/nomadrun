import { useCallback, useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { BadgePill } from '@/components/ui/BadgePill';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { metersToKm, shortDate } from '@/lib/format';
import { requestStepPermission } from '@/lib/steps';
import { isHealthBackedChallenge, requestHealthPermissions } from '@/lib/health';
import { getJoinedProgress, useChallengeStore } from '@/stores/challengeStore';
import { useAuthStore } from '@/stores/authStore';
import { useT } from '@/lib/i18n';

const FALLBACK =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=900&q=80';

export default function ChallengeDetailScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const challenge = useChallengeStore((s) => s.challenges.find((c) => c.id === id));
  const join = useChallengeStore((s) => s.join);
  const syncHealthProgress = useChallengeStore((s) => s.syncHealthProgress);
  const unlocked = useChallengeStore((s) =>
    s.rewards.find((r) => r.challenge_id === id && !r.is_redeemed),
  );
  const userId = useAuthStore((s) => s.sessionUserId) ?? 'demo-user';
  const progress = id ? getJoinedProgress(id, userId) : null;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const healthBacked = challenge ? isHealthBackedChallenge(challenge.challenge_type) : false;

  const refreshHealth = useCallback(async () => {
    if (!healthBacked) return;
    const { completed } = await syncHealthProgress(userId);
    if (completed.length) {
      setNote(t('Unlocked: {0}', [completed.map((c) => t(c.reward_title)).join(', ')]));
    }
  }, [healthBacked, syncHealthProgress, userId, t]);

  useFocusEffect(
    useCallback(() => {
      if (progress && healthBacked) {
        void refreshHealth();
      }
    }, [progress, healthBacked, refreshHealth]),
  );

  if (!challenge) {
    return (
      <Screen>
        <Text className="text-xl font-bold text-ink">{t('Challenge not found')}</Text>
      </Screen>
    );
  }

  const onJoin = async () => {
    try {
      setBusy(true);
      setNote(null);
      if (healthBacked) {
        const healthOk = await requestHealthPermissions();
        const stepsOk = await requestStepPermission();
        if (!healthOk && !stepsOk) {
          Alert.alert(
            t('Health access needed'),
            t('Allow steps and distance in Settings so this challenge can count from zero after you join.'),
          );
        }
      }
      join(challenge.id, userId);
      if (healthBacked) {
        await refreshHealth();
        setNote(t('Joined at 0. Walk or run — progress syncs from now.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const participant = progress?.participant;
  const progressLabel = (() => {
    if (!participant) return t('Not joined');
    if (challenge.challenge_type === 'steps') {
      return t('{0} / {1} steps', [
        participant.progress_steps.toLocaleString(),
        (challenge.required_steps ?? 0).toLocaleString(),
      ]);
    }
    if (challenge.challenge_type === 'total_distance') {
      return t('{0} / {1} km', [
        metersToKm(participant.progress_distance_meters, 1),
        metersToKm(challenge.required_distance_meters ?? 0, 1),
      ]);
    }
    return t(`Status: ${participant.status}`);
  })();

  const badge =
    challenge.discount_percent != null && challenge.discount_percent > 0
      ? t('{0}% OFF', [challenge.discount_percent])
      : t('FREE');

  return (
    <Screen>
      <GlassSurface radius={24}>
        <View style={{ height: 220, position: 'relative' }}>
          <Image
            source={{ uri: challenge.partner_image_url || FALLBACK }}
            style={{ width: '100%', height: '100%' }}
          />
          <View className="absolute left-3 top-3">
            <BadgePill label={badge} tone="secondary" />
          </View>
          <View className="absolute bottom-3 right-3">
            <BadgePill label={challenge.partner_name} tone="muted" />
          </View>
        </View>
        <View className="px-4 py-4">
          <Text className="text-2xl font-black text-ink">{t(challenge.reward_title)}</Text>
          <Text className="mt-1 text-sm text-muted">{t(challenge.title)}</Text>
          <Text className="mt-3 text-sm leading-5 text-ink">
            {t(challenge.reward_description || challenge.description)}
          </Text>
          <Text className="mt-3 text-sm font-bold text-primary">{t('+{0} XP when you finish', [challenge.xp_reward || 100])}</Text>
        </View>
      </GlassSurface>

      <View className="mt-6">
      <GlassSurface radius={24}>
      <View className="flex-row items-center gap-4 p-4">
        <ProgressRing
          progress={progress?.ratio ?? 0}
          label={`${Math.round((progress?.ratio ?? 0) * 100)}%`}
        />
        <View className="flex-1">
          <Text className="font-extrabold text-ink">{t('Your progress')}</Text>
          <Text className="mt-1 text-sm text-muted">{progressLabel}</Text>
          <Text className="mt-1 text-sm text-muted">{t('Ends {0}', [shortDate(challenge.end_date)])}</Text>
        </View>
      </View>
      </GlassSurface>
      </View>

      <View className="mt-6">
      <GlassSurface radius={24}>
      <View className="p-4">
        <Text className="font-extrabold text-ink">{t('How to unlock')}</Text>
        <Text className="mt-2 text-sm leading-5 text-muted">
          {t(challenge.description)}
          {'\n\n'}
          {healthBacked ? t('Progress starts at 0 when you join. Health steps/km after join count.') : t('Finish the GPS run goal in NomadRun to unlock the shop QR.')}
        </Text>
      </View>
      </GlassSurface>
      </View>

      {note ? <Text className="mt-4 text-sm text-secondary">{note}</Text> : null}

      <View className="mt-8 gap-3">
        {unlocked ? (
          <PrimaryButton
            label={t('Show unlock QR')}
            onPress={() => router.push(`/reward/${unlocked.id}`)}
          />
        ) : null}
        <PrimaryButton
          label={progress ? t('Joined') : t('Join challenge')}
          disabled={Boolean(progress) || busy}
          loading={busy && !progress}
          onPress={onJoin}
        />
        {progress && healthBacked ? (
          <PrimaryButton
            label={t('Sync Health progress')}
            variant="ghost"
            loading={busy}
            onPress={async () => {
              setBusy(true);
              try {
                await refreshHealth();
              } finally {
                setBusy(false);
              }
            }}
          />
        ) : null}
      </View>
    </Screen>
  );
}
