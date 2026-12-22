import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { colors } from '@/constants/theme';
import { clockLabel } from '@/lib/format';
import { getTodayActivity } from '@/lib/health';
import {
  buildNotices,
  filterNotices,
  timeAgoLabel,
  type AppNotice,
  type NoticeTab,
} from '@/lib/appNotifications';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';
import { useSocialStore } from '@/stores/socialStore';
import { useT } from '@/lib/i18n';

export function useAppNotices() {
  const t = useT();
  const profile = useAuthStore((s) => s.profile);
  const meId = useAuthStore((s) => s.sessionUserId) ?? profile?.id ?? 'demo-user';
  const history = useRunStore((s) => s.history);
  const rewards = useChallengeStore((s) => s.rewards);
  const comments = useSocialStore((s) => s.comments);
  const followingIds = useSocialStore((s) => s.followingIds);
  const friendRequests = useSocialStore((s) => s.friendRequests);
  const readIds = useSocialStore((s) => s.readNotificationIds);
  const getFeed = useSocialStore((s) => s.getFeed);
  const getPeople = useSocialStore((s) => s.getPeople);
  const markNotificationsRead = useSocialStore((s) => s.markNotificationsRead);
  const respondFriendRequest = useSocialStore((s) => s.respondFriendRequest);
  const [todayMeters, setTodayMeters] = useState(0);

  useEffect(() => {
    let live = true;
    getTodayActivity()
      .then((activity) => {
        if (live) setTodayMeters(activity.distanceMeters);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const items = useMemo(
    // Notices are written in the current language, so rebuild them when it changes.
    () =>
      buildNotices({
        meId,
        username: profile?.username ?? 'you',
        streak: profile?.current_streak ?? 0,
        todayMeters,
        runs: history,
        followingIds,
        people: getPeople(),
        feed: getFeed('all', meId),
        comments,
        requests: friendRequests,
        rewards,
        readIds,
      }),
    [
      meId,
      profile?.username,
      profile?.current_streak,
      todayMeters,
      history,
      followingIds,
      comments,
      friendRequests,
      rewards,
      readIds,
      getPeople,
      getFeed,
      t,
    ],
  );

  return {
    items,
    unread: items.filter((item) => item.unread).length,
    markRead: (id: string) => markNotificationsRead([id]),
    markAll: () => markNotificationsRead(items.map((item) => item.id)),
    respond: respondFriendRequest,
  };
}

export function NotificationBell() {
  const t = useT();
  const { unread } = useAppNotices();

  return (
    <Pressable
      onPress={() => router.push('/notifications')}
      accessibilityRole="button"
      accessibilityLabel={t('Notifications')}
      className="h-10 w-10 items-center justify-center"
    >
      <Ionicons name="notifications-outline" size={22} color={colors.ink} />
      {unread > 0 ? (
        <View className="absolute right-0 top-0 min-w-[18px] items-center rounded-full bg-primary px-1">
          <Text className="text-[10px] font-black text-bg">{unread > 9 ? '9+' : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function openNotice(notice: AppNotice, markRead: (id: string) => void) {
  markRead(notice.id);
  if (notice.route) router.push(notice.route as '/notifications');
}

export function NotificationsMenu() {
  const t = useT();
  const { items, markRead, markAll, respond } = useAppNotices();
  const [tab, setTab] = useState<NoticeTab>('all');
  const verified = items.filter((item) => item.kind === 'follow' || item.kind === 'like').length;
  const mentions = items.filter((item) => item.kind === 'mention').length;
  const visible = filterNotices(items, tab);

  return (
    <View>
      <View className="flex-row items-center justify-between">
        <Text className="text-xl font-black text-ink">{t('Your notifications')}</Text>
        <View className="flex-row">
          <Pressable
            onPress={() => markAll()}
            accessibilityLabel={t('Mark all read')}
            className="h-10 w-10 items-center justify-center"
          >
            <Ionicons name="checkmark-done-outline" size={22} color={colors.muted} />
          </Pressable>
          <Pressable
            onPress={() => router.push('/profile/settings')}
            accessibilityLabel={t('Notification settings')}
            className="h-10 w-10 items-center justify-center"
          >
            <Ionicons name="settings-outline" size={20} color={colors.muted} />
          </Pressable>
        </View>
      </View>

      <View className="mt-4 flex-row gap-2">
        <TabChip label={t('View all')} count={items.length} active={tab === 'all'} onPress={() => setTab('all')} />
        <TabChip label={t('Verified')} count={verified} active={tab === 'verified'} onPress={() => setTab('verified')} />
        <TabChip label={t('Mentions')} count={mentions} active={tab === 'mentions'} onPress={() => setTab('mentions')} />
      </View>

      <View className="mt-4">
        {visible.length === 0 ? (
          <View className="items-center py-16">
            <View className="rounded-full bg-surface p-4">
              <Ionicons name="notifications-off-outline" size={24} color={colors.muted} />
            </View>
            <Text className="mt-3 text-sm font-semibold text-muted">{t('No notifications yet.')}</Text>
          </View>
        ) : (
          visible.map((notice, index) => (
            <NoticeRow
              key={notice.id}
              notice={notice}
              divider={index < visible.length - 1}
              onOpen={() => openNotice(notice, markRead)}
              onAccept={
                notice.requestId
                  ? () => {
                      markRead(notice.id);
                      void respond(notice.requestId!, true);
                    }
                  : undefined
              }
              onDecline={
                notice.requestId
                  ? () => {
                      markRead(notice.id);
                      void respond(notice.requestId!, false);
                    }
                  : undefined
              }
            />
          ))
        )}
      </View>
    </View>
  );
}

function TabChip({
  label,
  count,
  active,
  onPress,
}: {
  label: string;
  count: number;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center gap-1.5 rounded-full px-3 py-2 ${active ? 'bg-ink' : 'bg-surface'}`}
    >
      <Text className={`text-xs font-bold ${active ? 'text-bg' : 'text-ink'}`}>{label}</Text>
      <View className="min-w-[18px] items-center rounded-full bg-surface-2 px-1">
        <Text className={`text-[10px] font-black ${active ? 'text-ink' : 'text-muted'}`}>{count}</Text>
      </View>
    </Pressable>
  );
}

function NoticeRow({
  notice,
  divider,
  onOpen,
  onAccept,
  onDecline,
}: {
  notice: AppNotice;
  divider: boolean;
  onOpen: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
}) {
  const t = useT();
  return (
    <View className={`flex-row gap-3 py-4 ${divider ? 'border-b border-dashed border-border' : ''}`}>
      <Avatar uri={notice.avatarUrl} name={notice.name} size={44} />
      <View className="flex-1">
        <Pressable onPress={onOpen}>
          <View className="flex-row items-start justify-between gap-2">
            <Text className="flex-1 text-sm text-ink">
              <Text className="font-bold">{notice.name}</Text>
              <Text className="text-muted"> {notice.action} </Text>
              {notice.target ? <Text className="font-bold">{notice.target}</Text> : null}
            </Text>
            {notice.unread ? <View className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary" /> : null}
          </View>
          <View className="mt-1 flex-row items-center justify-between">
            <Text className="text-xs text-muted">{clockLabel(notice.at)}</Text>
            <Text className="text-xs text-muted">{timeAgoLabel(notice.at)}</Text>
          </View>
          {notice.content ? (
            <View className="mt-2 rounded-xl bg-surface px-3 py-2">
              <Text className="text-sm text-ink">{notice.content}</Text>
            </View>
          ) : null}
        </Pressable>
        {onAccept && onDecline ? (
          <View className="mt-2 flex-row gap-2">
            <Pressable onPress={onDecline} className="rounded-full border border-border px-3 py-1.5">
              <Text className="text-xs font-bold text-ink">{t('Decline')}</Text>
            </Pressable>
            <Pressable onPress={onAccept} className="rounded-full bg-primary px-3 py-1.5">
              <Text className="text-xs font-bold text-bg">{t('Accept')}</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}
