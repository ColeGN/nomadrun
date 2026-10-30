import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { colors } from '@/constants/theme';
import type { PublicRunner } from '@/types';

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

export function FollowButton({
  following,
  onPress,
}: {
  following: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="rounded-full px-3 py-2"
      style={{
        backgroundColor: following ? colors.surface2 : colors.primary,
        borderWidth: 1,
        borderColor: following ? colors.border : colors.primary,
      }}
    >
      <Text
        style={{
          color: following ? colors.ink : colors.bg,
          fontWeight: '800',
          fontSize: 12,
        }}
      >
        {following ? 'Following' : 'Follow'}
      </Text>
    </Pressable>
  );
}
