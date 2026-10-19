import { Text, View } from 'react-native';
import { RewardCard } from '@/components/RewardCard';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { useChallengeStore } from '@/stores/challengeStore';

export default function RewardsScreen() {
  const rewards = useChallengeStore((s) => s.rewards);

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">Rewards wallet</Text>
      <Text className="mt-2 text-muted">
        Unique QR codes for partner cafés and shops. Single-use and time-limited.
      </Text>
      <View className="mt-6 gap-3">
        {rewards.length === 0 ? (
          <EmptyState
            title="No rewards yet"
            subtitle="Complete a challenge to unlock your first discount."
          />
        ) : (
          rewards.map((r) => <RewardCard key={r.id} reward={r} />)
        )}
      </View>
    </Screen>
  );
}
