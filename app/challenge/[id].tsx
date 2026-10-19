import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { shortDate } from '@/lib/format';
import { getJoinedProgress, useChallengeStore } from '@/stores/challengeStore';
import { useAuthStore } from '@/stores/authStore';

export default function ChallengeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const challenge = useChallengeStore((s) => s.challenges.find((c) => c.id === id));
  const join = useChallengeStore((s) => s.join);
  const userId = useAuthStore((s) => s.sessionUserId) ?? 'demo-user';
  const progress = id ? getJoinedProgress(id, userId) : null;

  if (!challenge) {
    return (
      <Screen>
        <Text className="text-xl font-bold text-ink">Challenge not found</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{challenge.title}</Text>
      <Text className="mt-2 text-muted">{challenge.description}</Text>

      <View className="mt-6 flex-row items-center gap-4 rounded-3xl border border-border bg-surface p-4">
        <ProgressRing progress={progress?.ratio ?? 0} label={`${Math.round((progress?.ratio ?? 0) * 100)}%`} />
        <View className="flex-1">
          <Text className="font-extrabold text-ink">Your progress</Text>
          <Text className="mt-1 text-sm text-muted">
            Status: {progress?.participant.status ?? 'Not joined'}
          </Text>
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
          Running-only GPS activities recorded in NomadRun count. One run applies once per
          challenge. Impossible speeds and tiny GPS tracks are rejected. Rewards are single-use
          QR codes that expire.
        </Text>
      </View>

      <View className="mt-8">
        <PrimaryButton
          label={progress ? 'Joined' : 'Join challenge'}
          disabled={Boolean(progress)}
          onPress={() => join(challenge.id, userId)}
        />
      </View>
    </Screen>
  );
}
