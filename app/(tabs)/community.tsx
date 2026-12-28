import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { FollowButton, RunnerRow } from '@/components/RunnerRow';
import { Screen } from '@/components/Screen';
import { GlassChip } from '@/components/ui/GlassChip';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { experienceLabel } from '@/lib/profileOptions';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';
import { useSocialStore } from '@/stores/socialStore';
import type { LeaderboardMetric } from '@/types';
import { useT } from '@/lib/i18n';

type Tab = 'people' | 'board';

const BOARD_METRICS: { key: LeaderboardMetric; label: string; unit: string }[] = [
  { key: 'weekly_km', label: 'Week km', unit: 'km' },
  { key: 'monthly_km', label: 'Month km', unit: 'km' },
  { key: 'streak', label: 'Streak', unit: 'days' },
  { key: 'challenges', label: 'Challenges', unit: '' },
];

export default function CommunityScreen() {
  const t = useT();
  const [tab, setTab] = useState<Tab>('people');
  const [metric, setMetric] = useState<LeaderboardMetric>('weekly_km');
  const [, bump] = useState(0);

  const profile = useAuthStore((s) => s.profile);
  const sessionUserId = useAuthStore((s) => s.sessionUserId);
  const history = useRunStore((s) => s.history);
  const participants = useChallengeStore((s) => s.participants);

  const hydrate = useSocialStore((s) => s.hydrate);
  const bindMe = useSocialStore((s) => s.bindMe);
  const getPeople = useSocialStore((s) => s.getPeople);
  const isFollowing = useSocialStore((s) => s.isFollowing);
  const isPrivateAccount = useSocialStore((s) => s.isPrivateAccount);
  const friendshipStatus = useSocialStore((s) => s.friendshipStatus);
  const toggleFollow = useSocialStore((s) => s.toggleFollow);
  const getIncomingRequests = useSocialStore((s) => s.getIncomingRequests);
  const respondFriendRequest = useSocialStore((s) => s.respondFriendRequest);
  const getFriends = useSocialStore((s) => s.getFriends);
  const getLeaderboard = useSocialStore((s) => s.getLeaderboard);
  const getRunner = useSocialStore((s) => s.getRunner);
  const followingIds = useSocialStore((s) => s.followingIds);
  const friendRequests = useSocialStore((s) => s.friendRequests);

  const meId = sessionUserId ?? profile?.id ?? '';
  const refresh = () => bump((n) => n + 1);
  void followingIds;
  void friendRequests;

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (meId) void bindMe(meId);
  }, [meId, bindMe]);

  const people = getPeople();
  const incoming = meId ? getIncomingRequests(meId) : [];
  const friends = meId ? getFriends(meId) : [];
  const completedChallenges = useMemo(
    () => participants.filter((p) => p.status === 'completed').length,
    [participants],
  );

  const localKm = history.reduce((s, r) => s + r.distanceMeters, 0) / 1000;
  const board = getLeaderboard(
    metric,
    meId
      ? {
          id: meId,
          username: profile?.username ?? 'you',
          full_name: profile?.full_name ?? 'You',
          avatar_url: profile?.avatar_url ?? null,
          city: profile?.city,
          weekly_km: Math.max(localKm, ((profile?.total_distance_meters ?? 0) / 1000) * 0.35),
          monthly_km: Math.max(localKm * 3, (profile?.total_distance_meters ?? 0) / 1000),
          streak: profile?.current_streak ?? 0,
          challenges: completedChallenges,
        }
      : undefined,
  );
  const metricMeta = BOARD_METRICS.find((m) => m.key === metric)!;

  return (
    <Screen tabInset>
      <Text className="text-3xl font-black text-ink">{t('Community')}</Text>
      <Text className="mt-2 text-muted">{t('People and rankings. Run posts live on Home with your challenge feed.')}</Text>

      <View className="mt-5 flex-row gap-2">
        {(
          [
            ['people', 'People'],
            ['board', 'Board'],
          ] as const
        ).map(([key, label]) => (
          <GlassChip
            key={key}
            label={t(label)}
            active={tab === key}
            onPress={() => setTab(key)}
          />
        ))}
      </View>

      {tab === 'people' ? (
        <View className="mt-6 gap-6">
          {incoming.length > 0 ? (
            <View>
              <Text className="mb-3 text-lg font-extrabold text-ink">{t('Friend requests')}</Text>
              <View className="gap-2">
                {incoming.map((req) => {
                  const runner = getRunner(req.from_user_id);
                  if (!runner) return null;
                  return (
                    <View key={req.id} className="gap-2">
                      <RunnerRow runner={runner} subtitle={t('Wants to be friends')} />
                      <View className="flex-row gap-2">
                        <View className="flex-1">
                          <PrimaryButton
                            label={t('Accept')}
                            onPress={async () => {
                              await respondFriendRequest(req.id, true);
                              refresh();
                            }}
                          />
                        </View>
                        <View className="flex-1">
                          <PrimaryButton
                            label={t('Decline')}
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
              <Text className="mb-3 text-lg font-extrabold text-ink">{t('Friends')}</Text>
              <View className="gap-2">
                {friends.map((runner) => (
                  <RunnerRow key={runner.id} runner={runner} subtitle={t('Friends')} />
                ))}
              </View>
            </View>
          ) : null}

          <View>
            <Text className="mb-3 text-lg font-extrabold text-ink">{t('Discover runners')}</Text>
            {people.length === 0 ? (
              <EmptyState title={t('No runners yet')} />
            ) : (
              <View className="gap-2">
                {people.map((runner) => (
                  <RunnerRow
                    key={runner.id}
                    runner={runner}
                    subtitle={t('{0} · {1} km this week', [t(experienceLabel(runner.experience_level)), runner.weekly_km.toFixed(0)])}
                    trailing={
                      <FollowButton
                        following={isFollowing(runner.id)}
                        isPrivate={isPrivateAccount(runner.id)}
                        status={meId ? friendshipStatus(runner.id, meId) : 'none'}
                        onPress={async () => {
                          await toggleFollow(runner.id, meId || undefined);
                          refresh();
                        }}
                      />
                    }
                  />
                ))}
              </View>
            )}
          </View>
        </View>
      ) : null}

      {tab === 'board' ? (
        <View className="mt-6">
          <View className="mb-4 flex-row flex-wrap gap-2">
            {BOARD_METRICS.map((m) => (
              <GlassChip
                key={m.key}
                label={t(m.label)}
                active={metric === m.key}
                activeColor={colors.secondary}
                onPress={() => setMetric(m.key)}
              />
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
                >
                <GlassSurface radius={16} wash={isMe ? 'rgba(124,255,79,0.18)' : undefined}>
                <View className="flex-row items-center gap-3 px-3 py-3">
                  <Text className="w-8 text-center font-black text-muted">#{row.rank}</Text>
                  <Avatar uri={row.avatar_url} name={row.full_name} size={40} />
                  <View className="flex-1">
                    <Text className="font-extrabold text-ink">
                      {row.full_name}
                      {isMe ? t(' (you)') : ''}
                    </Text>
                    <Text className="text-xs text-muted">@{row.username}</Text>
                  </View>
                  <Text className="font-black text-primary">
                    {metric === 'weekly_km' || metric === 'monthly_km' ? `${row.value.toFixed(1)} ${t(metricMeta.unit)}` : `${Math.round(row.value)}${metricMeta.unit ? ` ${t(metricMeta.unit)}` : ''}`}
                  </Text>
                </View>
                </GlassSurface>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
