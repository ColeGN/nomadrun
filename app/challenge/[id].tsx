import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { metersToKm, shortDate } from '@/lib/format';
import { isHealthBackedChallenge, requestHealthPermissions } from '@/lib/health';
import { getJoinedProgress, useChallengeStore } from '@/stores/challengeStore';
import { useAuthStore } from '@/stores/authStore';

export default function ChallengeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const challenge = useChallengeStore((s) => s.challenges.find((c) => c.id === id));
  const join = useChallengeStore((s) => s.join);
  const syncHealthProgress = useChallengeStore((s) => s.syncHealthProgress);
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
            'Allow steps and distance in Settings so this challenge can count from zero after you join. GPS challenges still work without Health.',
          );
        }
      }
      join(challenge.id, userId);
      if (healthBacked) {
        await refreshHealth();
        setNote('Joined at 0. Walk or run — Health progress syncs from now.');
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

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{challenge.title}</Text>
      <Text className="mt-2 text-muted">{challenge.description}</Text>

      <View className="mt-6 flex-row items-center gap-4 rounded-3xl border border-border bg-surface p-4">
        <ProgressRing progress={progress?.ratio ?? 0} label={`${Math.round((progress?.ratio ?? 0) * 100)}%`} />
        <View className="flex-1">
          <Text className="font-extrabold text-ink">Your progress</Text>
          <Text className="mt-1 text-sm text-muted">{progressLabel}</Text>
          <Text className="mt-1 text-sm text-muted">Ends {shortDate(challenge.end_date)}</Text>
        </View>
      </View>

      <View className="mt-6 rounded-3xl border border-border bg-surface p-4">
        <Text className="font-extrabold text-primary">{challenge.reward_title}</Text>
        <Text className="mt-1 text-sm text-muted">{challenge.reward_description}</Text>
        <Text className="mt-3 text-sm text-ink">Partner: {challenge.partner_name}</Text>
      </View>

      <View className="mt-6 rounded-3xl border border-border bg-surface p-4">
        <Text className="font-extrabold text-ink">Rules</Text>
        <Text className="mt-2 text-sm leading-5 text-muted">
          {healthBacked
            ? 'Progress starts at 0 when you join. Apple Health / Health Connect steps and walking-running distance after join count toward this challenge. Pre-join history is ignored.'
            : 'Running-only GPS activities recorded in NomadRun count. One run applies once per challenge. Impossible speeds and tiny GPS tracks are rejected. Rewards are single-use QR codes that expire.'}
        </Text>
      </View>

      {note ? <Text className="mt-4 text-sm text-secondary">{note}</Text> : null}

      <View className="mt-8 gap-3">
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
