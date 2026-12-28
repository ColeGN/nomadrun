import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ActivityCard } from '@/components/ActivityCard';
import { Avatar } from '@/components/Avatar';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { shortDate } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import { useSocialStore } from '@/stores/socialStore';
import { useT } from '@/lib/i18n';

export default function PostDetailScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useAuthStore((s) => s.profile);
  const sessionUserId = useAuthStore((s) => s.sessionUserId);
  const getFeed = useSocialStore((s) => s.getFeed);
  const toggleLike = useSocialStore((s) => s.toggleLike);
  const getComments = useSocialStore((s) => s.getComments);
  const addComment = useSocialStore((s) => s.addComment);
  const likedPostIds = useSocialStore((s) => s.likedPostIds);
  const commentsState = useSocialStore((s) => s.comments);

  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [, bump] = useState(0);

  const meId = sessionUserId ?? profile?.id;
  const post = useMemo(
    () => getFeed('all', meId).find((p) => p.id === id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, likedPostIds, commentsState, getFeed, meId],
  );
  const comments = id ? getComments(id) : [];

  if (!post) {
    return (
      <Screen>
        <EmptyState title={t('Post not found')} subtitle={t('This run may have been removed.')} />
        <View className="mt-6">
          <PrimaryButton label={t('Back to community')} onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  const submit = async () => {
    if (!body.trim() || !sessionUserId || !profile) return;
    try {
      setSending(true);
      await addComment(post.id, body, {
        id: sessionUserId,
        username: profile.username,
        full_name: profile.full_name,
        avatar_url: profile.avatar_url,
      });
      setBody('');
      bump((n) => n + 1);
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <ActivityCard
        post={post}
        onLike={async () => {
          await toggleLike(post.id);
          bump((n) => n + 1);
        }}
        onShare={() => router.push(`/share/${post.id}`)}
      />

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">{t('Comments ({0})', [comments.length])}</Text>

      {comments.length === 0 ? (
        <EmptyState title={t('No comments yet')} subtitle={t('Be the first to cheer this run.')} />
      ) : (
        <View className="gap-3">
          {comments.map((c) => (
            <GlassSurface key={c.id} radius={16}>
            <View className="px-3 py-3">
              <Pressable
                onPress={() => router.push(`/runner/${c.user_id}`)}
                className="flex-row items-center gap-3"
              >
                <Avatar uri={c.author.avatar_url} name={c.author.full_name} size={36} />
                <View className="flex-1">
                  <Text className="font-bold text-ink">{c.author.full_name}</Text>
                  <Text className="text-xs text-muted">{shortDate(c.created_at)}</Text>
                </View>
              </Pressable>
              <Text className="mt-2 text-sm leading-5 text-ink">{c.body}</Text>
            </View>
            </GlassSurface>
          ))}
        </View>
      )}

      <View className="mt-6 gap-3">
        <Text className="text-xs font-semibold uppercase text-muted">{t('Add a comment')}</Text>
        <GlassSurface radius={16}>
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder={t('Nice pace — keep it up!')}
          placeholderTextColor={colors.muted}
          multiline
          className="px-4 py-3 text-ink"
          style={{ color: colors.ink, minHeight: 88, textAlignVertical: 'top' }}
        />
        </GlassSurface>
        <PrimaryButton
          label={t('Post comment')}
          onPress={submit}
          loading={sending}
          disabled={!body.trim()}
        />
      </View>
    </Screen>
  );
}
