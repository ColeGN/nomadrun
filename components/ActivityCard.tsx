import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { BadgePill } from '@/components/ui/BadgePill';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { formatDuration, formatPace, metersToKm, shortDate } from '@/lib/format';
import type { FeedPost } from '@/types';
import { useT } from '@/lib/i18n';

type Props = {
  post: FeedPost;
  onLike?: () => void;
  onShare?: () => void;
  onComment?: () => void;
};

export function ActivityCard({ post, onLike, onShare, onComment }: Props) {
  const t = useT();
  const openPost = () => router.push(`/post/${post.id}`);
  const openRunner = () => {
    if (post.user_id) router.push(`/runner/${post.user_id}`);
  };

  return (
    <GlassSurface radius={24}>
    <View className="p-4">
      <Pressable onPress={openRunner} className="mb-3 flex-row items-center gap-3">
        <Avatar
          uri={post.profiles?.avatar_url}
          name={post.profiles?.full_name ?? 'Runner'}
          size={40}
        />
        <View className="flex-1">
          <Text className="font-extrabold text-ink">{post.profiles?.full_name ?? t('Runner')}</Text>
          <Text className="text-xs text-muted">
            @{post.profiles?.username ?? 'runner'} · {shortDate(post.created_at)}
          </Text>
        </View>
      </Pressable>

      <Pressable onPress={openPost}>
        <Text className="text-lg font-extrabold text-ink">{t(post.title)}</Text>
        <View className="mt-3 flex-row gap-4">
          <Stat label={t('Dist')} value={t('{0} km', [metersToKm(post.distance_meters)])} />
          <Stat label={t('Time')} value={formatDuration(post.duration_seconds)} />
          <Stat label={t('Pace')} value={t('{0}/km', [formatPace(post.average_pace_seconds_per_km)])} />
        </View>
        {post.caption ? (
          <Text className="mt-3 text-sm text-ink">{post.caption}</Text>
        ) : null}
        <View className="mt-3 flex-row flex-wrap gap-2">
          {post.challenge_badges.map((b) => (
            <BadgePill key={b} label={t(b)} tone="secondary" />
          ))}
        </View>
      </Pressable>

      <View className="mt-4 flex-row gap-5">
        <Pressable onPress={onLike}>
          <Text className="font-bold text-primary">
            {post.liked_by_me ? '♥' : '♡'} {post.likes_count}
          </Text>
        </Pressable>
        <Pressable onPress={onComment ?? openPost}>
          <Text className="font-bold text-ink">{t('Comment {0}', [post.comments_count])}</Text>
        </Pressable>
        <Pressable onPress={onShare}>
          <Text className="font-bold text-secondary">{t('Share')}</Text>
        </Pressable>
      </View>
    </View>
    </GlassSurface>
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
