import { useCallback, useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { colors } from '@/constants/theme';
import { metersToKm, shortDate } from '@/lib/format';
import { isHealthBackedChallenge, requestHealthPermissions } from '@/lib/health';
import { getJoinedProgress, useChallengeStore } from '@/stores/challengeStore';
import { useAuthStore } from '@/stores/authStore';

const FALLBACK =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=900&q=80';

export default function ChallengeDetailScreen() {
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
      setNote(`Unlocked: ${completed.map((c) => c.reward_title).join(', ')}`);
    }
  }, [healthBacked, syncHealthProgress, userId]);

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
        <Text className="text-xl font-bold text-ink">Challenge not found</Text>
      </Screen>
    );
  }

  const onJoin = async () => {
    try {
      setBusy(true);
      setNote(null);
      if (healthBacked) {
        const ok = await requestHealthPermissions();
        if (!ok) {
          Alert.alert(
            'Health access needed',
            'Allow steps and distance in Settings so this challenge can count from zero after you join.',
          );
        }
      }
      join(challenge.id, userId);
      if (healthBacked) {
        await refreshHealth();
        setNote('Joined at 0. Walk or run — progress syncs from now.');
      }
    } finally {
      setBusy(false);
    }
  };

  const participant = progress?.participant;
  const progressLabel = (() => {
    if (!participant) return 'Not joined';
    if (challenge.challenge_type === 'steps') {
      return `${participant.progress_steps.toLocaleString()} / ${(challenge.required_steps ?? 0).toLocaleString()} steps`;
    }
    if (challenge.challenge_type === 'total_distance') {
      return `${metersToKm(participant.progress_distance_meters, 1)} / ${metersToKm(challenge.required_distance_meters ?? 0, 1)} km`;
    }
    return `Status: ${participant.status}`;
  })();

  const badge =
    challenge.discount_percent != null && challenge.discount_percent > 0
      ? `${challenge.discount_percent}% OFF`
      : 'FREE';

  return (
    <Screen>
      <View className="overflow-hidden rounded-3xl border border-border">
        <View style={{ height: 220, position: 'relative' }}>
          <Image
            source={{ uri: challenge.partner_image_url || FALLBACK }}
            style={{ width: '100%', height: '100%' }}
          />
          <View
            className="absolute left-3 top-3 rounded-full px-3 py-1.5"
            style={{ backgroundColor: colors.secondary }}
          >
            <Text style={{ color: colors.bg, fontWeight: '900', fontSize: 14 }}>{badge}</Text>
          </View>
          <View
            className="absolute bottom-3 right-3 rounded-full px-3 py-1.5"
            style={{ backgroundColor: 'rgba(11,11,15,0.72)' }}
          >
            <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 11 }}>
              {challenge.partner_name}
            </Text>
          </View>
        </View>
        <View className="bg-surface px-4 py-4">
          <Text className="text-2xl font-black text-ink">{challenge.reward_title}</Text>
          <Text className="mt-1 text-sm text-muted">{challenge.title}</Text>
          <Text className="mt-3 text-sm leading-5 text-ink">
            {challenge.reward_description || challenge.description}
          </Text>
          <Text className="mt-3 text-sm font-bold text-primary">
            +{challenge.xp_reward || 100} XP when you finish
          </Text>
        </View>
      </View>

      <View className="mt-6 flex-row items-center gap-4 rounded-3xl border border-border bg-surface p-4">
        <ProgressRing
          progress={progress?.ratio ?? 0}
          label={`${Math.round((progress?.ratio ?? 0) * 100)}%`}
        />
        <View className="flex-1">
          <Text className="font-extrabold text-ink">Your progress</Text>
          <Text className="mt-1 text-sm text-muted">{progressLabel}</Text>
          <Text className="mt-1 text-sm text-muted">Ends {shortDate(challenge.end_date)}</Text>
        </View>
      </View>

      <View className="mt-6 rounded-3xl border border-border bg-surface p-4">
        <Text className="font-extrabold text-ink">How to unlock</Text>
        <Text className="mt-2 text-sm leading-5 text-muted">
          {challenge.description}
          {'\n\n'}
          {healthBacked
            ? 'Progress starts at 0 when you join. Health steps/km after join count.'
            : 'Finish the GPS run goal in NomadRun to unlock the shop QR.'}
        </Text>
      </View>

      {note ? <Text className="mt-4 text-sm text-secondary">{note}</Text> : null}

      <View className="mt-8 gap-3">
        {unlocked ? (
          <PrimaryButton
            label="Show unlock QR"
            onPress={() => router.push(`/reward/${unlocked.id}`)}
          />
        ) : null}
        <PrimaryButton
          label={progress ? 'Joined' : 'Join challenge'}
          disabled={Boolean(progress) || busy}
          loading={busy && !progress}
          onPress={onJoin}
        />
        {progress && healthBacked ? (
          <PrimaryButton
            label="Sync Health progress"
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
