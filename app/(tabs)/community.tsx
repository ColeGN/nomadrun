import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ActivityCard } from '@/components/ActivityCard';
import { Screen } from '@/components/Screen';
import { DEMO_FEED } from '@/lib/seed';
import type { FeedPost, LeaderboardEntry } from '@/types';

const LEADERBOARD: LeaderboardEntry[] = [
  { user_id: '1', username: 'saraa_runs', full_name: 'Saraa', avatar_url: null, value: 42.5, rank: 1 },
  { user_id: '2', username: 'bat_tempo', full_name: 'Bat', avatar_url: null, value: 38.1, rank: 2 },
  { user_id: '3', username: 'ub_runner', full_name: 'You', avatar_url: null, value: 36.2, rank: 3 },
];

export default function CommunityScreen() {
  const [tab, setTab] = useState<'feed' | 'board'>('feed');
  const [feed, setFeed] = useState<FeedPost[]>(DEMO_FEED);

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">Community</Text>
      <Text className="mt-2 text-muted">UB runners sharing runs, badges, and café wins.</Text>

      <View className="mt-5 flex-row gap-2">
        {(['feed', 'board'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            className="rounded-full px-4 py-2"
            style={{ backgroundColor: tab === t ? '#7CFF4F' : '#15161C' }}
          >
            <Text style={{ color: tab === t ? '#0B0B0F' : '#F4F5F7', fontWeight: '800' }}>
              {t === 'feed' ? 'Feed' : 'Leaderboard'}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'feed' ? (
        <View className="mt-6 gap-3">
          {feed.map((post) => (
            <ActivityCard
              key={post.id}
              post={post}
              onLike={() =>
                setFeed((prev) =>
                  prev.map((p) =>
                    p.id === post.id
                      ? {
                          ...p,
                          liked_by_me: !p.liked_by_me,
                          likes_count: p.liked_by_me ? p.likes_count - 1 : p.likes_count + 1,
                        }
                      : p,
                  ),
                )
              }
              onShare={() => router.push(`/share/${post.id}`)}
            />
          ))}
        </View>
      ) : (
        <View className="mt-6 gap-3">
          <Text className="font-bold text-secondary">Weekly distance (km)</Text>
          {LEADERBOARD.map((row) => (
            <View
              key={row.user_id}
              className="flex-row items-center justify-between rounded-2xl border border-border bg-surface px-4 py-4"
            >
              <Text className="font-extrabold text-ink">
                #{row.rank} {row.full_name}
              </Text>
              <Text className="font-black text-primary">{row.value.toFixed(1)} km</Text>
            </View>
          ))}
          <Text className="mt-2 text-xs text-muted">
            Also ranking monthly distance, challenges completed, and longest streak.
          </Text>
        </View>
      )}
    </Screen>
  );
}
