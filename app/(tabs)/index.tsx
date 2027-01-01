import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ActivityCard } from '@/components/ActivityCard';
import { NotificationBell } from '@/components/NotificationsMenu';
import { ChallengeDeals } from '@/components/ChallengeDeals';
import { RankCard } from '@/components/RankCard';
import { RankUpModal } from '@/components/RankUpModal';
import { Screen } from '@/components/Screen';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { metersToKm } from '@/lib/format';
import { getTodayActivity, type HealthActivity } from '@/lib/health';
import { requestStepPermission } from '@/lib/steps';
import { getJoinedProgress, useChallengeStore } from '@/stores/challengeStore';
import { useAuthStore } from '@/stores/authStore';
import { useRunStore, useTotalKm } from '@/stores/runStore';
import { useSocialStore } from '@/stores/socialStore';
import { useT } from '@/lib/i18n';

export default function HomeScreen() {
  const t = useT();
  const profile = useAuthStore((s) => s.profile);
  const lastRankUp = useAuthStore((s) => s.lastRankUp);
  const clearRankUp = useAuthStore((s) => s.clearRankUp);
  const allChallenges = useChallengeStore((s) => s.challenges);
  const syncHealthProgress = useChallengeStore((s) => s.syncHealthProgress);
  const userId = useAuthStore((s) => s.sessionUserId) ?? 'demo-user';

  const hydrateSocial = useSocialStore((s) => s.hydrate);
  const getFeed = useSocialStore((s) => s.getFeed);
  const toggleLike = useSocialStore((s) => s.toggleLike);
  const likedPostIds = useSocialStore((s) => s.likedPostIds);
  const comments = useSocialStore((s) => s.comments);
  const followingIds = useSocialStore((s) => s.followingIds);

  const [today, setToday] = useState<HealthActivity>({ steps: 0, distanceMeters: 0 });
  const [, bump] = useState(0);

  const challenges = useMemo(
    () => allChallenges.filter((c) => c.is_active),
    [allChallenges],
  );

  const posts = useMemo(
    () => getFeed('all', userId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getFeed, userId, likedPostIds, comments, followingIds],
  );

  const xp = profile?.xp ?? 0;
  const totalKm = useTotalKm();

  useEffect(() => {
    void hydrateSocial();
  }, [hydrateSocial]);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        await requestStepPermission();
        setToday(await getTodayActivity());
        await syncHealthProgress(userId);
        bump((n) => n + 1);
      })();
    }, [syncHealthProgress, userId]),
  );

  const openRun = (treadmill: boolean) => {
    useRunStore.getState().setTreadmill(treadmill);
    router.push('/run/prepare');
  };

  return (
    <Screen tabInset>
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-bold uppercase tracking-widest text-primary">NomadRun</Text>
        <NotificationBell />
      </View>
      <Text className="mt-2 text-3xl font-black text-ink">{t('Hey {0}', [profile?.full_name?.split(' ')[0] ?? t('Runner')])}</Text>
      <Text className="mt-1 text-muted">{t('Posts + challenges · every km lifts your rank')}</Text>

      <View className="mt-5">
        <RankCard km={totalKm} xp={xp} streak={profile?.current_streak ?? 0} />
      </View>

      <View className="mt-4 flex-row gap-3">
        <GlassSurface radius={24} style={{ flex: 1 }}>
          <View className="p-4">
            <Text className="text-xs font-semibold uppercase text-muted">{t('Today steps')}</Text>
            <Text className="mt-1 text-2xl font-black text-ink">{today.steps.toLocaleString()}</Text>
          </View>
        </GlassSurface>
        <GlassSurface radius={24} style={{ flex: 1 }}>
          <View className="p-4">
            <Text className="text-xs font-semibold uppercase text-muted">{t('Today km')}</Text>
            <Text className="mt-1 text-2xl font-black text-ink">
              {metersToKm(today.distanceMeters, 1)}
            </Text>
          </View>
        </GlassSurface>
      </View>

      <Pressable
        onPress={() => openRun(false)}
        className="mt-6 items-center rounded-full bg-primary py-5"
      >
        <Text className="text-lg font-black text-bg">{t('Start Run')}</Text>
      </Pressable>

      <Pressable onPress={() => openRun(true)} className="mt-3">
        <GlassSurface radius={999}>
          <View className="items-center py-4">
            <Text className="text-base font-extrabold text-ink">{t('Treadmill')}</Text>
            <Text className="mt-1 text-xs text-muted">{t('No GPS needed · phone or Apple Watch steps')}</Text>
          </View>
        </GlassSurface>
      </Pressable>

      <Pressable onPress={() => router.push('/routes')} className="mt-3">
        <GlassSurface radius={999}>
          <View className="items-center py-4">
            <Text className="text-base font-extrabold text-ink">{t('Best road route')}</Text>
            <Text className="mt-1 text-xs text-muted">{t('Real streets · 5–20 km · Google Maps')}</Text>
          </View>
        </GlassSurface>
      </Pressable>

      <View className="mt-8 flex-row items-center justify-between">
        <Text className="text-lg font-extrabold text-ink">{t('Community posts')}</Text>
        <Pressable onPress={() => router.push('/(tabs)/community')}>
          <Text className="font-bold text-primary">{t('People →')}</Text>
        </Pressable>
      </View>
      <View className="mt-3 gap-3">
        {posts.slice(0, 4).map((post) => (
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

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">{t('Challenge deals')}</Text>
      <Text className="mb-4 text-sm text-muted">{t('Finish one → shop QR + XP.')}</Text>
      <ChallengeDeals
        challenges={challenges}
        progressOf={(id) => getJoinedProgress(id, userId)?.ratio ?? 0}
      />

      <RankUpModal rank={lastRankUp} onClose={clearRankUp} />
    </Screen>
  );
}
