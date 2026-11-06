import { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ActivityCard } from '@/components/ActivityCard';
import { Avatar } from '@/components/Avatar';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { RunStatCard } from '@/components/ui/RunStatCard';
import { colors } from '@/constants/theme';
import { experienceLabel } from '@/lib/profileOptions';
import { useAuthStore } from '@/stores/authStore';
import { useSocialStore } from '@/stores/socialStore';

export default function RunnerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const meId = useAuthStore((s) => s.sessionUserId) ?? '';
  const getRunner = useSocialStore((s) => s.getRunner);
  const getFeed = useSocialStore((s) => s.getFeed);
  const isFollowing = useSocialStore((s) => s.isFollowing);
  const toggleFollow = useSocialStore((s) => s.toggleFollow);
  const friendshipStatus = useSocialStore((s) => s.friendshipStatus);
  const sendFriendRequest = useSocialStore((s) => s.sendFriendRequest);
  const cancelFriendRequest = useSocialStore((s) => s.cancelFriendRequest);
  const unfriend = useSocialStore((s) => s.unfriend);
  const respondFriendRequest = useSocialStore((s) => s.respondFriendRequest);
  const getIncomingRequests = useSocialStore((s) => s.getIncomingRequests);
  const toggleLike = useSocialStore((s) => s.toggleLike);
  const canSeeRunnerActivity = useSocialStore((s) => s.canSeeRunnerActivity);
  const isPrivateAccount = useSocialStore((s) => s.isPrivateAccount);
  const followingIds = useSocialStore((s) => s.followingIds);
  const friendRequests = useSocialStore((s) => s.friendRequests);
  const privateUserIds = useSocialStore((s) => s.privateUserIds);
  const [, bump] = useState(0);

  const runner = id ? getRunner(id) : undefined;
  const canSee = id ? canSeeRunnerActivity(id, meId || undefined) : false;
  const posts = id
    ? getFeed('all', meId || undefined).filter((p) => p.user_id === id)
    : [];
  const following = id ? isFollowing(id) : false;
  const isPrivate = id ? isPrivateAccount(id) : false;
  void privateUserIds;
  const status = id && meId ? friendshipStatus(id, meId) : 'none';
  const incoming = meId && id
    ? getIncomingRequests(meId).find((r) => r.from_user_id === id)
    : undefined;

  // keep reactive deps
  void followingIds;
  void friendRequests;

  if (!runner) {
    return (
      <Screen>
        <EmptyState title="Runner not found" />
        <View className="mt-6">
          <PrimaryButton label="Back" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  const friendLabel =
    status === 'friends'
      ? 'Friends ✓'
      : status === 'pending_sent'
        ? 'Request sent'
        : status === 'pending_received'
          ? 'Accept request'
          : 'Add friend';

  const onFriendPress = async () => {
    if (!meId || !id) return;
    if (status === 'friends') {
      await unfriend(id, meId);
    } else if (status === 'pending_sent') {
      await cancelFriendRequest(id, meId);
    } else if (status === 'pending_received' && incoming) {
      await respondFriendRequest(incoming.id, true);
    } else {
      await sendFriendRequest(id, meId);
    }
    bump((n) => n + 1);
  };

  return (
    <Screen>
      <View className="flex-row items-start gap-4">
        <Avatar uri={runner.avatar_url} name={runner.full_name} size={88} />
        <View className="flex-1">
          <Text className="text-2xl font-black text-ink">{runner.full_name}</Text>
          <Text className="mt-1 text-muted">
            @{runner.username} · {runner.city}
          </Text>
          <Text className="mt-1 text-sm font-semibold text-primary">
            {experienceLabel(runner.experience_level)}
          </Text>
        </View>
      </View>

      {runner.bio ? (
        <Text className="mt-4 text-base leading-6 text-ink">{runner.bio}</Text>
      ) : null}

      {runner.interests.length > 0 ? (
        <View className="mt-4 flex-row flex-wrap gap-2">
          {runner.interests.map((interest) => (
            <View
              key={interest}
              className="rounded-full px-3 py-1.5"
              style={{ backgroundColor: `${colors.primary}22`, borderColor: colors.primary, borderWidth: 1 }}
            >
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                {interest}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {isPrivate ? (
        <Text className="mt-3 text-xs font-semibold text-secondary">Private account</Text>
      ) : null}

      <View className="mt-5 flex-row gap-2">
        <View className="flex-1">
          <PrimaryButton
            label={
              following
                ? 'Following'
                : isPrivate && status !== 'friends'
                  ? status === 'pending_sent'
                    ? 'Requested'
                    : 'Request'
                  : 'Follow'
            }
            variant={following ? 'ghost' : 'primary'}
            onPress={async () => {
              await toggleFollow(runner.id, meId || undefined);
              bump((n) => n + 1);
            }}
          />
        </View>
        <View className="flex-1">
          <PrimaryButton
            label={friendLabel}
            variant="secondary"
            onPress={onFriendPress}
          />
        </View>
      </View>

      {canSee ? (
        <>
          <View className="mt-6 flex-row gap-3">
            <RunStatCard label="Week" value={`${runner.weekly_km.toFixed(0)}`} large />
            <RunStatCard label="Streak" value={`${runner.current_streak}`} large />
          </View>
          <View className="mt-3 flex-row gap-3">
            <RunStatCard label="Month km" value={`${runner.monthly_km.toFixed(0)}`} />
            <RunStatCard label="Runs" value={`${runner.total_runs}`} />
            <RunStatCard label="Challenges" value={`${runner.challenges_completed}`} />
          </View>

          <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">Recent runs</Text>
          {posts.length === 0 ? (
            <EmptyState title="No public runs yet" />
          ) : (
            <View className="gap-3">
              {posts.map((post) => (
                <ActivityCard
                  key={post.id}
                  post={post}
                  onLike={async () => {
                    await toggleLike(post.id);
                    bump((n) => n + 1);
                  }}
                  onShare={() => router.push(`/share/${post.id}`)}
                  onComment={() => router.push(`/post/${post.id}`)}
                />
              ))}
            </View>
          )}
        </>
      ) : (
        <View className="mt-8">
          <EmptyState
            title="This account is private"
            subtitle="Follow/request access and get accepted to see their runs."
          />
        </View>
      )}
    </Screen>
  );
}
