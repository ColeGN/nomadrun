import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { BadgePill } from '@/components/ui/BadgePill';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { RankBadge } from '@/components/RankBadge';
import { RunPoster } from '@/components/RunPoster';
import { shortDate } from '@/lib/format';
import { rankFromKm } from '@/lib/ranks';
import { useSocialStore } from '@/stores/socialStore';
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
  const runner = useSocialStore((s) => s.getRunner)(post.user_id);
  const rank = runner ? rankFromKm(runner.total_km) : null;
  const openPost = () => router.push(`/post/${post.id}`);
  const openRunner = () => {
    if (post.user_id) router.push(`/runner/${post.user_id}`);
  };

  return (
    <GlassSurface radius={24}>
    <View className="p-3">
      <Pressable onPress={openRunner} className="mb-3 flex-row items-center gap-3">
        <Avatar
          uri={post.profiles?.avatar_url}
          name={post.profiles?.full_name ?? 'Runner'}
          size={40}
        />
        <View className="flex-1">
          <Text className="font-extrabold text-ink">{post.profiles?.full_name ?? t('Runner')}</Text>
          <Text className="text-xs text-muted">
            {rank ? t(rank.title) : `@${post.profiles?.username ?? 'runner'}`} · {shortDate(post.created_at)}
          </Text>
        </View>
        {rank ? <RankBadge rank={rank} size="sm" /> : null}
      </Pressable>

      <Pressable onPress={openPost}>
        <RunPoster post={post} />
        {post.caption ? <Text className="mt-3 text-sm text-ink">{t(post.caption)}</Text> : null}
        {post.challenge_badges.length ? (
          <View className="mt-3 flex-row flex-wrap gap-2">
            {post.challenge_badges.map((b) => (
              <BadgePill key={b} label={t(b)} tone="secondary" />
            ))}
          </View>
        ) : null}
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
