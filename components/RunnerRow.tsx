import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { colors } from '@/constants/theme';
import type { FriendshipStatus, PublicRunner } from '@/types';

type Props = {
  runner: PublicRunner;
  subtitle?: string;
  trailing?: ReactNode;
  onPress?: () => void;
};

export function RunnerRow({ runner, subtitle, trailing, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress ?? (() => router.push(`/runner/${runner.id}`))}
      className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface px-3 py-3"
    >
      <Avatar uri={runner.avatar_url} name={runner.full_name} size={48} />
      <View className="flex-1">
        <Text className="font-extrabold text-ink">{runner.full_name}</Text>
        <Text className="text-xs text-muted">
          @{runner.username} · {runner.city}
        </Text>
        {subtitle ? <Text className="mt-1 text-xs text-secondary">{subtitle}</Text> : null}
      </View>
      {trailing}
    </Pressable>
  );
}

export function followButtonLabel(input: {
  following: boolean;
  isPrivate: boolean;
  status: FriendshipStatus;
}): 'Following' | 'Requested' | 'Accept' | 'Request' | 'Follow' {
  if (input.following) return 'Following';
  if (input.isPrivate && input.status !== 'friends') {
    if (input.status === 'pending_sent') return 'Requested';
    if (input.status === 'pending_received') return 'Accept';
    return 'Request';
  }
  return 'Follow';
}

export function FollowButton({
  following,
  isPrivate = false,
  status = 'none',
  onPress,
}: {
  following: boolean;
  isPrivate?: boolean;
  status?: FriendshipStatus;
  onPress: () => void;
}) {
  const label = followButtonLabel({ following, isPrivate, status });
  const muted = label === 'Following' || label === 'Requested';
  return (
    <Pressable
      onPress={onPress}
      className="rounded-full px-3 py-2"
      style={{
        backgroundColor: muted ? colors.surface2 : colors.primary,
        borderWidth: 1,
        borderColor: muted ? colors.border : colors.primary,
      }}
    >
      <Text
        style={{
          color: muted ? colors.ink : colors.bg,
          fontWeight: '800',
          fontSize: 12,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
