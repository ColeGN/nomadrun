import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ActivityCard } from '@/components/ActivityCard';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { FollowButton, RunnerRow } from '@/components/RunnerRow';
import { Screen } from '@/components/Screen';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { experienceLabel } from '@/lib/profileOptions';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';
import { useSocialStore } from '@/stores/socialStore';
import type { LeaderboardMetric } from '@/types';

type Tab = 'feed' | 'board' | 'people';
type FeedFilter = 'all' | 'following';

const BOARD_METRICS: { key: LeaderboardMetric; label: string; unit: string }[] = [
  { key: 'weekly_km', label: 'Week km', unit: 'km' },
  { key: 'monthly_km', label: 'Month km', unit: 'km' },
  { key: 'streak', label: 'Streak', unit: 'days' },
  { key: 'challenges', label: 'Challenges', unit: '' },
];

export default function CommunityScreen() {
  const [tab, setTab] = useState<Tab>('feed');
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [metric, setMetric] = useState<LeaderboardMetric>('weekly_km');
  const [, bump] = useState(0);

  const profile = useAuthStore((s) => s.profile);
  const sessionUserId = useAuthStore((s) => s.sessionUserId);
  const history = useRunStore((s) => s.history);
  const completedChallenges = useChallengeStore(
    (s) => s.participants.filter((p) => p.status === 'completed').length,
  );

  const hydrate = useSocialStore((s) => s.hydrate);
  const bindMe = useSocialStore((s) => s.bindMe);
  const getFeed = useSocialStore((s) => s.getFeed);
  const toggleLike = useSocialStore((s) => s.toggleLike);
  const getPeople = useSocialStore((s) => s.getPeople);
  const isFollowing = useSocialStore((s) => s.isFollowing);
  const toggleFollow = useSocialStore((s) => s.toggleFollow);
  const getIncomingRequests = useSocialStore((s) => s.getIncomingRequests);
  const respondFriendRequest = useSocialStore((s) => s.respondFriendRequest);
  const getFriends = useSocialStore((s) => s.getFriends);
  const getLeaderboard = useSocialStore((s) => s.getLeaderboard);
  const getRunner = useSocialStore((s) => s.getRunner);
  const followingIds = useSocialStore((s) => s.followingIds);
  const friendRequests = useSocialStore((s) => s.friendRequests);
  const likedPostIds = useSocialStore((s) => s.likedPostIds);
  const comments = useSocialStore((s) => s.comments);

  const meId = sessionUserId ?? profile?.id ?? '';

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (meId) void bindMe(meId);
  }, [meId, bindMe]);

  const refresh = () => bump((n) => n + 1);

  const feed = useMemo(
    () => getFeed(feedFilter),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [feedFilter, followingIds, likedPostIds, comments, getFeed],
  );

  const people = getPeople();
  const incoming = meId ? getIncomingRequests(meId) : [];
  const friends = meId ? getFriends(meId) : [];

  const localKm = history.reduce((s, r) => s + r.distanceMeters, 0) / 1000;
  const board = getLeaderboard(metric, meId
    ? {
        id: meId,
        username: profile?.username ?? 'you',
        full_name: profile?.full_name ?? 'You',
        avatar_url: profile?.avatar_url ?? null,
        city: profile?.city,
        weekly_km: Math.max(localKm, (profile?.total_distance_meters ?? 0) / 1000 * 0.35),
        monthly_km: Math.max(localKm * 3, (profile?.total_distance_meters ?? 0) / 1000),
        streak: profile?.current_streak ?? 0,
        challenges: completedChallenges,
      }
    : undefined);

  const metricMeta = BOARD_METRICS.find((m) => m.key === metric)!;

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">Community</Text>
      <Text className="mt-2 text-muted">
        Follow runners, climb the board, and cheer on every finish.
      </Text>

      <View className="mt-5 flex-row gap-2">
        {(
          [
            ['feed', 'Feed'],
            ['board', 'Board'],
            ['people', 'People'],
          ] as const
        ).map(([key, label]) => (
          <Pressable
            key={key}
            onPress={() => setTab(key)}
            className="rounded-full px-4 py-2"
            style={{ backgroundColor: tab === key ? colors.primary : colors.surface }}
          >
            <Text
              style={{
                color: tab === key ? colors.bg : colors.ink,
                fontWeight: '800',
              }}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'feed' ? (
        <View className="mt-6">
          <View className="mb-4 flex-row gap-2">
            {(
              [
                ['all', 'Everyone'],
                ['following', 'Following'],
              ] as const
            ).map(([key, label]) => (
              <Pressable
                key={key}
                onPress={() => setFeedFilter(key)}
                className="rounded-full border px-3 py-1.5"
                style={{
                  borderColor: feedFilter === key ? colors.secondary : colors.border,
                  backgroundColor: feedFilter === key ? `${colors.secondary}22` : 'transparent',
                }}
              >
                <Text
                  style={{
                    color: feedFilter === key ? colors.secondary : colors.muted,
                    fontWeight: '700',
                    fontSize: 12,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          {feed.length === 0 ? (
            <EmptyState
              title="No runs from people you follow"
              subtitle="Find runners in People and tap Follow."
            />
          ) : (
            <View className="gap-3">
              {feed.map((post) => (
                <ActivityCard
                  key={post.id}
                  post={post}
                  onLike={async () => {
                    await toggleLike(post.id);
                    refresh();
                  }}
                  onShare={() => router.push(`/share/${post.id}`)}
                  onComment={() => router.push(`/post/${post.id}`)}
                />
              ))}
            </View>
          )}
        </View>
      ) : null}

      {tab === 'board' ? (
        <View className="mt-6">
          <View className="mb-4 flex-row flex-wrap gap-2">
            {BOARD_METRICS.map((m) => (
              <Pressable
                key={m.key}
                onPress={() => setMetric(m.key)}
                className="rounded-full px-3 py-2"
                style={{
                  backgroundColor: metric === m.key ? colors.secondary : colors.surface2,
                }}
              >
                <Text
                  style={{
                    color: metric === m.key ? colors.bg : colors.ink,
                    fontWeight: '800',
                    fontSize: 12,
                  }}
                >
                  {m.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View className="gap-2">
            {board.map((row) => {
              const isMe = row.user_id === meId;
              return (
                <Pressable
                  key={row.user_id}
                  onPress={() => {
                    if (!isMe) router.push(`/runner/${row.user_id}`);
                  }}
                  className="flex-row items-center gap-3 rounded-2xl border px-3 py-3"
                  style={{
                    borderColor: isMe ? colors.primary : colors.border,
                    backgroundColor: isMe ? `${colors.primary}14` : colors.surface,
                  }}
                >
                  <Text className="w-8 text-center font-black text-muted">#{row.rank}</Text>
                  <Avatar uri={row.avatar_url} name={row.full_name} size={40} />
                  <View className="flex-1">
                    <Text className="font-extrabold text-ink">
                      {row.full_name}
                      {isMe ? ' (you)' : ''}
                    </Text>
                    <Text className="text-xs text-muted">@{row.username}</Text>
                  </View>
                  <Text className="font-black text-primary">
                    {metric === 'weekly_km' || metric === 'monthly_km'
                      ? `${row.value.toFixed(1)} ${metricMeta.unit}`
                      : `${Math.round(row.value)}${metricMeta.unit ? ` ${metricMeta.unit}` : ''}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {tab === 'people' ? (
        <View className="mt-6 gap-6">
          {incoming.length > 0 ? (
            <View>
              <Text className="mb-3 text-lg font-extrabold text-ink">Friend requests</Text>
              <View className="gap-2">
                {incoming.map((req) => {
                  const runner = getRunner(req.from_user_id);
                  if (!runner) return null;
                  return (
                    <View key={req.id} className="gap-2">
                      <RunnerRow runner={runner} subtitle="Wants to be friends" />
                      <View className="flex-row gap-2">
                        <View className="flex-1">
                          <PrimaryButton
                            label="Accept"
                            onPress={async () => {
                              await respondFriendRequest(req.id, true);
                              refresh();
                            }}
                          />
                        </View>
                        <View className="flex-1">
                          <PrimaryButton
                            label="Decline"
                            variant="ghost"
                            onPress={async () => {
                              await respondFriendRequest(req.id, false);
                              refresh();
                            }}
                          />
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {friends.length > 0 ? (
            <View>
              <Text className="mb-3 text-lg font-extrabold text-ink">Friends</Text>
              <View className="gap-2">
                {friends.map((runner) => (
                  <RunnerRow key={runner.id} runner={runner} subtitle="Friends" />
                ))}
              </View>
            </View>
          ) : null}

          <View>
            <Text className="mb-3 text-lg font-extrabold text-ink">Discover runners</Text>
            <View className="gap-2">
              {people.map((runner) => (
                <RunnerRow
                  key={runner.id}
                  runner={runner}
                  subtitle={`${experienceLabel(runner.experience_level)} · ${runner.weekly_km.toFixed(0)} km this week`}
                  trailing={
                    <FollowButton
                      following={isFollowing(runner.id)}
                      onPress={async () => {
                        await toggleFollow(runner.id);
                        refresh();
                      }}
                    />
                  }
                />
              ))}
            </View>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
