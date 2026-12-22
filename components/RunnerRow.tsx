import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { colors } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import type { FriendshipStatus, PublicRunner } from '@/types';

type Props = {
  runner: PublicRunner;
  subtitle?: string;
  trailing?: ReactNode;
  onPress?: () => void;
};

export function RunnerRow({ runner, subtitle, trailing, onPress }: Props) {
  return (
    <Pressable onPress={onPress ?? (() => router.push(`/runner/${runner.id}`))}>
    <GlassSurface radius={16}>
    <View className="flex-row items-center gap-3 px-3 py-3">
      <Avatar uri={runner.avatar_url} name={runner.full_name} size={48} />
      <View className="flex-1">
        <Text className="font-extrabold text-ink">{runner.full_name}</Text>
        <Text className="text-xs text-muted">
          @{runner.username} · {runner.city}
        </Text>
        {subtitle ? <Text className="mt-1 text-xs text-secondary">{subtitle}</Text> : null}
      </View>
      {trailing}
    </View>
    </GlassSurface>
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
  const t = useT();
  const label = followButtonLabel({ following, isPrivate, status });
  const muted = label === 'Following' || label === 'Requested';
  if (muted) {
    return (
      <Pressable onPress={onPress}>
        <GlassSurface radius={999}>
          <Text
            style={{
              color: colors.ink,
              fontWeight: '800',
              fontSize: 12,
              paddingHorizontal: 12,
              paddingVertical: 8,
            }}
          >
            {t(label)}
          </Text>
        </GlassSurface>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      className="rounded-full px-3 py-2"
      style={{ backgroundColor: colors.primary }}
    >
      <Text style={{ color: colors.bg, fontWeight: '800', fontSize: 12 }}>{t(label)}</Text>
    </Pressable>
  );
}
