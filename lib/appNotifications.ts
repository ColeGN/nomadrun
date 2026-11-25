import type { FeedPost, FriendRequest, LocalRunDraft, PostComment, PublicRunner, Reward } from '@/types';

export type NoticeKind =
  | 'streak'
  | 'comment'
  | 'follow'
  | 'invitation'
  | 'like'
  | 'mention'
  | 'reward';

export type AppNotice = {
  id: string;
  kind: NoticeKind;
  name: string;
  avatarUrl: string | null;
  action: string;
  target?: string;
  content?: string;
  at: string;
  unread: boolean;
  requestId?: string;
  route?: string;
};

export type NoticeTab = 'all' | 'verified' | 'mentions';

type BuildInput = {
  meId: string;
  username: string;
  streak: number;
  todayMeters: number;
  runs: LocalRunDraft[];
  followingIds: string[];
  people: PublicRunner[];
  feed: FeedPost[];
  comments: PostComment[];
  requests: FriendRequest[];
  rewards: Reward[];
  readIds: string[];
};

function startOfToday() {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

export function movedToday(runs: LocalRunDraft[], todayMeters: number) {
  const start = startOfToday();
  const logged = runs.some((run) => new Date(run.endedAt || run.startedAt).getTime() >= start);
  return logged || todayMeters >= 500;
}

export function clockLabel(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function timeAgoLabel(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  const ahead = diff > 60_000;
  const mins = Math.max(0, Math.round(Math.abs(diff) / 60000));
  if (!ahead && mins < 1) return 'just now';
  if (mins < 60) return ahead ? `in ${mins}m` : `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return ahead ? `in ${hours}h` : `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (ahead) return days === 1 ? 'in 1 day' : `in ${days} days`;
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

function mentionsUser(body: string, username: string) {
  const handle = username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!handle) return false;
  return new RegExp(`(^|[^\\w@])@${handle}(?![\\w])`, 'i').test(body);
}

export function buildNotices(input: BuildInput): AppNotice[] {
  const read = new Set(input.readIds);
  const people = new Map(input.people.map((person) => [person.id, person]));
  const followed = new Set(input.followingIds);
  const active = movedToday(input.runs, input.todayMeters);
  const streakDays = Math.max(input.streak, active ? 1 : 0);
  const items: AppNotice[] = [];

  const today = new Date().toISOString().slice(0, 10);
  const streakId = `streak:${active ? 'safe' : 'open'}:${input.streak}:${today}`;
  items.push({
    id: streakId,
    kind: 'streak',
    name: 'NomadRun',
    avatarUrl: null,
    action: active
      ? `locked your ${streakDays}-day streak`
      : input.streak > 0
        ? `your ${input.streak}-day streak is still open`
        : 'a streak starts with one run',
    content: active
      ? 'You moved today. Show up again tomorrow and the flame stays lit.'
      : input.streak > 0
        ? 'A short run before midnight keeps it. Skip today and it resets to zero.'
        : 'Same rule as a language streak. Finish one run and day 1 is yours.',
    at: new Date().toISOString(),
    unread: !read.has(streakId) && !active,
    route: '/run/prepare',
  });

  for (const request of input.requests) {
    if (request.status !== 'pending') continue;
    if (request.to_user_id !== input.meId && request.to_user_id !== '__me__') continue;
    const person = people.get(request.from_user_id);
    const id = `invite:${request.id}`;
    items.push({
      id,
      kind: 'invitation',
      name: person?.full_name ?? 'A runner',
      avatarUrl: person?.avatar_url ?? null,
      action: 'asked to follow you',
      at: request.created_at,
      unread: !read.has(id),
      requestId: request.id,
      route: `/runner/${request.from_user_id}`,
    });
  }

  for (const id of input.followingIds) {
    const person = people.get(id);
    if (!person || person.current_streak <= 0) continue;
    const noticeId = `follow:${person.id}:${person.current_streak}`;
    items.push({
      id: noticeId,
      kind: 'follow',
      name: person.full_name,
      avatarUrl: person.avatar_url,
      action: 'is on a',
      target: `${person.current_streak}-day streak`,
      at: new Date(startOfToday()).toISOString(),
      unread: !read.has(noticeId),
      route: `/runner/${person.id}`,
    });
  }

  for (const post of input.feed) {
    if (!followed.has(post.user_id) || post.likes_count <= 0) continue;
    const author = people.get(post.user_id);
    const id = `like:${post.id}:${post.likes_count}`;
    items.push({
      id,
      kind: 'like',
      name: author?.full_name ?? post.profiles?.full_name ?? 'A runner',
      avatarUrl: author?.avatar_url ?? post.profiles?.avatar_url ?? null,
      action: 'picked up likes on',
      target: post.title,
      content: `${post.likes_count} likes`,
      at: post.created_at,
      unread: !read.has(id),
      route: `/post/${post.id}`,
    });
  }

  for (const comment of input.comments) {
    if (comment.user_id === input.meId) continue;
    const post = input.feed.find((item) => item.id === comment.post_id);
    if (!post) continue;
    const mine = post.user_id === input.meId;
    if (!mine && !followed.has(post.user_id)) continue;
    const isMention = mentionsUser(comment.body, input.username);
    const id = `${isMention ? 'mention' : 'comment'}:${comment.id}`;
    items.push({
      id,
      kind: isMention ? 'mention' : 'comment',
      name: comment.author.full_name,
      avatarUrl: comment.author.avatar_url,
      action: isMention ? 'mentioned you in' : 'commented on',
      target: post.title,
      content: comment.body,
      at: comment.created_at,
      unread: !read.has(id),
      route: `/post/${post.id}`,
    });
  }

  for (const reward of input.rewards) {
    if (reward.is_redeemed) continue;
    if (reward.user_id !== input.meId && reward.user_id !== 'demo-user') continue;
    const id = `reward:${reward.id}`;
    items.push({
      id,
      kind: 'reward',
      name: reward.partner_name,
      avatarUrl: reward.partner_image_url ?? null,
      action: 'unlocked',
      target: reward.reward_title,
      content: reward.reward_description ?? 'Show the code in the shop.',
      at: reward.earned_at,
      unread: !read.has(id),
      route: `/reward/${reward.id}`,
    });
  }

  const streak = items.filter((item) => item.kind === 'streak');
  const rest = items
    .filter((item) => item.kind !== 'streak')
    .sort((a, b) => +new Date(b.at) - +new Date(a.at));
  return [...streak, ...rest];
}

export function filterNotices(items: AppNotice[], tab: NoticeTab) {
  if (tab === 'verified') return items.filter((item) => item.kind === 'follow' || item.kind === 'like');
  if (tab === 'mentions') return items.filter((item) => item.kind === 'mention');
  return items;
}
