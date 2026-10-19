import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BadgePill } from '@/components/ui/BadgePill';
import { formatDuration, formatPace, metersToKm, shortDate } from '@/lib/format';
import type { FeedPost } from '@/types';

type Props = {
  post: FeedPost;
  onLike?: () => void;
  onShare?: () => void;
};

export function ActivityCard({ post, onLike, onShare }: Props) {
  return (
    <View className="rounded-3xl border border-border bg-surface p-4">
      <Pressable onPress={() => router.push(`/history/${post.id}`)}>
        <Text className="text-sm font-semibold text-muted">
          {post.profiles?.full_name ?? 'Runner'} · {shortDate(post.created_at)}
        </Text>
        <Text className="mt-1 text-lg font-extrabold text-ink">{post.title}</Text>
        <View className="mt-3 flex-row gap-4">
          <Stat label="Dist" value={`${metersToKm(post.distance_meters)} km`} />
          <Stat label="Time" value={formatDuration(post.duration_seconds)} />
          <Stat label="Pace" value={`${formatPace(post.average_pace_seconds_per_km)}/km`} />
        </View>
        {post.caption ? (
          <Text className="mt-3 text-sm text-ink">{post.caption}</Text>
        ) : null}
        <View className="mt-3 flex-row flex-wrap gap-2">
          {post.challenge_badges.map((b) => (
            <BadgePill key={b} label={b} tone="secondary" />
          ))}
        </View>
      </Pressable>
      <View className="mt-4 flex-row gap-4">
        <Pressable onPress={onLike}>
          <Text className="font-bold text-primary">
            {post.liked_by_me ? '♥' : '♡'} {post.likes_count}
          </Text>
        </Pressable>
        <Pressable onPress={onShare}>
          <Text className="font-bold text-secondary">Share</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text className="text-[10px] uppercase text-muted">{label}</Text>
      <Text className="font-bold text-ink">{value}</Text>
    </View>
  );
}
