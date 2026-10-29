import { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ChallengeCard } from '@/components/ChallengeCard';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { getJoinedProgress, useChallengeStore } from '@/stores/challengeStore';
import { useAuthStore } from '@/stores/authStore';

const FILTERS = ['All', '3K', '5K', '10K', 'Half Marathon', 'Streak', 'Steps'] as const;

export default function ChallengesScreen() {
  const challenges = useChallengeStore((s) => s.challenges);
  const syncHealthProgress = useChallengeStore((s) => s.syncHealthProgress);
  const userId = useAuthStore((s) => s.sessionUserId) ?? 'demo-user';
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  useFocusEffect(
    useCallback(() => {
      void syncHealthProgress(userId);
    }, [syncHealthProgress, userId]),
  );

  const filtered = useMemo(() => {
    if (filter === 'All') return challenges.filter((c) => c.is_active);
    if (filter === '3K') {
      return challenges.filter((c) => (c.required_distance_meters ?? 0) === 3000);
    }
    return challenges.filter((c) => c.filter_tag === filter && c.is_active);
  }, [challenges, filter]);

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">Challenges</Text>
      <Text className="mt-2 text-muted">
        Join GPS or Health challenges. Health ones start at 0 when you join, then count steps/km.
      </Text>

      <View className="mt-5 flex-row flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            className="rounded-full px-3 py-2"
            style={{
              backgroundColor: filter === f ? '#7CFF4F' : '#15161C',
              borderWidth: 1,
              borderColor: '#2A2B36',
            }}
          >
            <Text
              style={{
                color: filter === f ? '#0B0B0F' : '#F4F5F7',
                fontWeight: '700',
                fontSize: 12,
              }}
            >
              {f}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="mt-6 gap-3">
        {filtered.length === 0 ? (
          <EmptyState title="No challenges" subtitle="Try another filter." />
        ) : (
          filtered.map((c) => (
            <ChallengeCard
              key={c.id}
              challenge={c}
              progress={getJoinedProgress(c.id, userId)?.ratio ?? 0}
              participants={80 + c.title.length}
            />
          ))
        )}
      </View>
    </Screen>
  );
}
