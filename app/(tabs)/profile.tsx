import { useClerk, useUser } from '@clerk/expo';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { RunStatCard } from '@/components/ui/RunStatCard';
import { metersToKm } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';

export default function ProfileScreen() {
  const { signOut } = useClerk();
  const { user } = useUser();
  const profile = useAuthStore((s) => s.profile);
  const clearLocalSession = useAuthStore((s) => s.clearLocalSession);
  const history = useRunStore((s) => s.history);
  const rewards = useChallengeStore((s) => s.rewards);
  const completed = useChallengeStore((s) =>
    s.participants.filter((p) => p.status === 'completed').length,
  );

  const localDistance = history.reduce((s, r) => s + r.distanceMeters, 0);
  const displayName = profile?.full_name || user?.fullName || 'Runner';
  const email = user?.primaryEmailAddress?.emailAddress;

  return (
    <Screen>
      <View className="mt-2">
        <Text className="text-3xl font-black text-ink">{displayName}</Text>
        <Text className="mt-1 text-muted">
          @{profile?.username ?? 'runner'} · {profile?.city ?? 'Ulaanbaatar'}
        </Text>
        {email ? <Text className="mt-1 text-sm text-muted">{email}</Text> : null}
      </View>

      <View className="mt-6 flex-row gap-3">
        <RunStatCard
          label="Distance"
          value={`${metersToKm((profile?.total_distance_meters ?? 0) + localDistance, 1)}`}
          large
        />
        <RunStatCard label="Runs" value={`${(profile?.total_runs ?? 0) + history.length}`} large />
      </View>
      <View className="mt-3 flex-row gap-3">
        <RunStatCard label="Streak" value={`${profile?.current_streak ?? 0}`} />
        <RunStatCard label="Best streak" value={`${profile?.longest_streak ?? 0}`} />
        <RunStatCard label="Challenges" value={`${completed}`} />
      </View>

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">Badges</Text>
      <View className="flex-row flex-wrap gap-2">
        {rewards.map((r) => (
          <View key={r.id} className="rounded-full bg-surface-2 px-3 py-2">
            <Text className="text-xs font-bold text-primary">{r.reward_title}</Text>
          </View>
        ))}
      </View>

      <Pressable onPress={() => router.push('/history')} className="mt-8">
        <Text className="font-bold text-secondary">View run history →</Text>
      </Pressable>

      <View className="mt-10">
        <PrimaryButton
          label="Log out"
          variant="ghost"
          onPress={async () => {
            await signOut();
            await clearLocalSession();
            router.replace('/welcome');
          }}
        />
      </View>
    </Screen>
  );
}
