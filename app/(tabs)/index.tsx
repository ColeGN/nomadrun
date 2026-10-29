import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ChallengeCard } from '@/components/ChallengeCard';
import { RewardCard } from '@/components/RewardCard';
import { Screen } from '@/components/Screen';
import { ActivityCard } from '@/components/ActivityCard';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { metersToKm } from '@/lib/format';
import { getTodayActivity, type HealthActivity } from '@/lib/health';
import { DEMO_FEED } from '@/lib/seed';
import { getJoinedProgress, useChallengeStore } from '@/stores/challengeStore';
import { useAuthStore } from '@/stores/authStore';

export default function HomeScreen() {
  const profile = useAuthStore((s) => s.profile);
  const challenges = useChallengeStore((s) => s.challenges);
  const rewards = useChallengeStore((s) => s.rewards);
  const syncHealthProgress = useChallengeStore((s) => s.syncHealthProgress);
  const userId = useAuthStore((s) => s.sessionUserId) ?? 'demo-user';
  const [today, setToday] = useState<HealthActivity>({ steps: 0, distanceMeters: 0 });

  const featured = challenges.find((c) => c.challenge_type === 'steps') ?? challenges[0];
  const featuredProgress = getJoinedProgress(featured.id, userId)?.ratio ?? 0;
  const openRewards = rewards.filter((r) => !r.is_redeemed).slice(0, 2);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        setToday(await getTodayActivity());
        await syncHealthProgress(userId);
      })();
    }, [syncHealthProgress, userId]),
  );

  return (
    <Screen>
      <Text className="text-sm font-bold uppercase tracking-widest text-primary">NomadRun</Text>
      <Text className="mt-2 text-3xl font-black text-ink">
        Hey {profile?.full_name?.split(' ')[0] ?? 'Runner'}
      </Text>
      <Text className="mt-1 text-muted">Ulaanbaatar · GPS + Health challenges</Text>

      <View className="mt-6 flex-row gap-3">
        <View className="flex-1 rounded-3xl border border-border bg-surface p-4">
          <Text className="text-xs font-semibold uppercase text-muted">Today steps</Text>
          <Text className="mt-1 text-2xl font-black text-ink">{today.steps.toLocaleString()}</Text>
        </View>
        <View className="flex-1 rounded-3xl border border-border bg-surface p-4">
          <Text className="text-xs font-semibold uppercase text-muted">Today km</Text>
          <Text className="mt-1 text-2xl font-black text-ink">
            {metersToKm(today.distanceMeters, 1)}
          </Text>
        </View>
      </View>

      <View className="mt-3 flex-row items-center gap-4 rounded-3xl border border-border bg-surface p-4">
        <ProgressRing
          progress={Math.min(1, (profile?.current_streak ?? 0) / 7)}
          label={`${profile?.current_streak ?? 0}`}
          sublabel="streak"
        />
        <View className="flex-1">
          <Text className="text-lg font-extrabold text-ink">Current streak</Text>
          <Text className="mt-1 text-sm text-muted">
            Longest {profile?.longest_streak ?? 0} days · Goal {profile?.weekly_goal_km ?? 25} km/week
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => router.push('/run/prepare')}
        className="mt-6 items-center rounded-full bg-primary py-5"
      >
        <Text className="text-lg font-black text-bg">Start Run</Text>
      </Pressable>

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">Featured challenge</Text>
      <ChallengeCard challenge={featured} progress={featuredProgress} participants={128} />

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">Challenges for you</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
        <View className="flex-row gap-3 px-1">
          {challenges.slice(0, 4).map((c) => (
            <View key={c.id} style={{ width: 280 }}>
              <ChallengeCard
                challenge={c}
                progress={getJoinedProgress(c.id, userId)?.ratio ?? 0}
              />
            </View>
          ))}
        </View>
      </ScrollView>

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">Your rewards</Text>
      <View className="gap-3">
        {openRewards.map((r) => (
          <RewardCard key={r.id} reward={r} />
        ))}
      </View>

      <View className="mt-8 flex-row items-center justify-between">
        <Text className="text-lg font-extrabold text-ink">Community pulse</Text>
        <Pressable onPress={() => router.push('/(tabs)/community')}>
          <Text className="font-bold text-primary">See all</Text>
        </Pressable>
      </View>
      <View className="mt-3">
        <ActivityCard post={DEMO_FEED[0]} />
      </View>
    </Screen>
  );
}
