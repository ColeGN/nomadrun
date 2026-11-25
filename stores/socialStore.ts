import { create } from 'zustand';
import { DEMO_COMMENTS, DEMO_FEED, DEMO_RUNNERS } from '@/lib/seed';
import { getSocialState, setSocialState } from '@/lib/storage';
import type {
  FeedPost,
  FriendRequest,
  FriendshipStatus,
  LeaderboardEntry,
  LeaderboardMetric,
  PostComment,
  PublicRunner,
} from '@/types';

type PersistedSocial = {
  followingIds: string[];
  friendRequests: FriendRequest[];
  likedPostIds: string[];
  comments: PostComment[];
  feedOverrides: Record<string, Partial<Pick<FeedPost, 'likes_count' | 'liked_by_me' | 'comments_count'>>>;
  /** User ids that opted into a private account (includes the signed-in user when enabled). */
  privateUserIds: string[];
  readNotificationIds: string[];
};

type SocialState = {
  hydrated: boolean;
  followingIds: string[];
  friendRequests: FriendRequest[];
  likedPostIds: string[];
  comments: PostComment[];
  feedOverrides: PersistedSocial['feedOverrides'];
  privateUserIds: string[];
  readNotificationIds: string[];
  hydrate: () => Promise<void>;
  markNotificationsRead: (ids: string[]) => Promise<void>;
  bindMe: (meId: string) => Promise<void>;
  setMyPrivacy: (meId: string, isPrivate: boolean) => Promise<void>;
  isPrivateAccount: (userId: string) => boolean;
  canSeeRunnerActivity: (authorId: string, viewerId?: string) => boolean;
  getFeed: (filter?: 'all' | 'following', meId?: string) => FeedPost[];
  toggleLike: (postId: string) => Promise<void>;
  getComments: (postId: string) => PostComment[];
  addComment: (
    postId: string,
    body: string,
    author: { id: string; username: string; full_name: string; avatar_url: string | null },
  ) => Promise<void>;
  getRunner: (userId: string) => PublicRunner | undefined;
  getPeople: () => PublicRunner[];
  isFollowing: (userId: string) => boolean;
  toggleFollow: (
    userId: string,
    meId?: string,
  ) => Promise<'followed' | 'unfollowed' | 'requested' | 'cancelled'>;
  friendshipStatus: (userId: string, meId: string) => FriendshipStatus;
  sendFriendRequest: (toUserId: string, meId: string) => Promise<void>;
  respondFriendRequest: (requestId: string, accept: boolean) => Promise<void>;
  cancelFriendRequest: (toUserId: string, meId: string) => Promise<void>;
  unfriend: (userId: string, meId: string) => Promise<void>;
  getIncomingRequests: (meId: string) => FriendRequest[];
  getFriends: (meId: string) => PublicRunner[];
  getLeaderboard: (
    metric: LeaderboardMetric,
    me?: { id: string; username: string; full_name: string; avatar_url: string | null; city?: string; weekly_km?: number; monthly_km?: number; streak?: number; challenges?: number },
  ) => LeaderboardEntry[];
};

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function persist(get: () => SocialState) {
  const s = get();
  const payload: PersistedSocial = {
    followingIds: s.followingIds,
    friendRequests: s.friendRequests,
    likedPostIds: s.likedPostIds,
    comments: s.comments,
    feedOverrides: s.feedOverrides,
    privateUserIds: s.privateUserIds,
    readNotificationIds: s.readNotificationIds,
  };
  await setSocialState(payload);
}

function mergeSeedComments(stored: PostComment[] | undefined, seed: PostComment[]) {
  const list = stored ?? [];
  const seedById = new Map(seed.map((comment) => [comment.id, comment]));
  const kept = list.map((comment) => {
    const fresh = seedById.get(comment.id);
    if (!fresh || fresh.body === comment.body) return comment;
    return { ...comment, body: fresh.body };
  });
  const ids = new Set(kept.map((comment) => comment.id));
  const missing = seed.filter((comment) => !ids.has(comment.id));
  return missing.length ? [...missing, ...kept] : kept.length ? kept : seed;
}

function seedPrivateIds() {
  return DEMO_RUNNERS.filter((r) => r.is_private).map((r) => r.id);
}

function buildFeed(
  likedPostIds: string[],
  comments: PostComment[],
  overrides: PersistedSocial['feedOverrides'],
): FeedPost[] {
  return DEMO_FEED.map((post) => {
    const count = comments.filter((c) => c.post_id === post.id).length;
    const liked = likedPostIds.includes(post.id);
    const baseLiked = post.liked_by_me;
    let likes = post.likes_count;
    if (liked && !baseLiked) likes += 1;
    if (!liked && baseLiked) likes = Math.max(0, likes - 1);
    const over = overrides[post.id];
    return {
      ...post,
      liked_by_me: liked,
      likes_count: over?.likes_count ?? likes,
      comments_count: over?.comments_count ?? count,
    };
  });
}

export const useSocialStore = create<SocialState>((set, get) => ({
  hydrated: false,
  followingIds: ['u2'],
  friendRequests: [
    {
      id: 'fr-seed-1',
      from_user_id: 'u4',
      to_user_id: '__me__',
      created_at: new Date(Date.now() - 3600000).toISOString(),
      status: 'pending',
    },
  ],
  likedPostIds: DEMO_FEED.filter((p) => p.liked_by_me).map((p) => p.id),
  comments: DEMO_COMMENTS,
  feedOverrides: {},
  privateUserIds: seedPrivateIds(),
  readNotificationIds: [],

  hydrate: async () => {
    const stored = await getSocialState<PersistedSocial>();
    if (stored) {
      set({
        followingIds: stored.followingIds ?? ['u2'],
        friendRequests: stored.friendRequests ?? [],
        likedPostIds: stored.likedPostIds ?? [],
        comments: mergeSeedComments(stored.comments, DEMO_COMMENTS),
        feedOverrides: stored.feedOverrides ?? {},
        privateUserIds: Array.from(
          new Set([...(stored.privateUserIds ?? []), ...seedPrivateIds()]),
        ),
        readNotificationIds: stored.readNotificationIds ?? [],
        hydrated: true,
      });
      return;
    }
    set({ hydrated: true });
    await persist(get);
  },

  markNotificationsRead: async (ids) => {
    if (!ids.length) return;
    const readNotificationIds = Array.from(new Set([...get().readNotificationIds, ...ids]));
    set({ readNotificationIds });
    await persist(get);
  },

  bindMe: async (meId) => {
    const current = get().friendRequests;
    if (!current.some((r) => r.to_user_id === '__me__')) return;
    const friendRequests = current.map((r) =>
      r.to_user_id === '__me__' ? { ...r, to_user_id: meId } : r,
    );
    set({ friendRequests });
    await persist(get);
  },

  setMyPrivacy: async (meId, isPrivate) => {
    const setIds = new Set(get().privateUserIds);
    if (isPrivate) setIds.add(meId);
    else setIds.delete(meId);
    set({ privateUserIds: Array.from(setIds) });
    await persist(get);
  },

  isPrivateAccount: (userId) => {
    const runner = DEMO_RUNNERS.find((r) => r.id === userId);
    return Boolean(runner?.is_private) || get().privateUserIds.includes(userId);
  },

  canSeeRunnerActivity: (authorId, viewerId) => {
    if (!viewerId) return !get().isPrivateAccount(authorId);
    if (authorId === viewerId) return true;
    if (!get().isPrivateAccount(authorId)) return true;
    if (get().followingIds.includes(authorId)) return true;
    return get().friendshipStatus(authorId, viewerId) === 'friends';
  },

  getFeed: (filter = 'all', meId?: string) => {
    const { followingIds, likedPostIds, comments, feedOverrides } = get();
    let feed = buildFeed(likedPostIds, comments, feedOverrides).map((p) => ({
      ...p,
      visibility: p.visibility ?? (p.is_public ? ('public' as const) : ('private' as const)),
    }));

    feed = feed.filter((p) => {
      const visibility = p.visibility ?? 'public';
      // Own posts: author always sees them (including private).
      if (meId && p.user_id === meId) return true;
      // No viewer → only truly public posts from public accounts.
      if (!meId) {
        return visibility === 'public' && !get().isPrivateAccount(p.user_id);
      }
      // Private accounts: followers/friends only, regardless of post audience.
      if (get().isPrivateAccount(p.user_id) && !get().canSeeRunnerActivity(p.user_id, meId)) {
        return false;
      }
      if (visibility === 'public') return true;
      if (visibility === 'private') return false;
      if (visibility === 'followers') return followingIds.includes(p.user_id);
      if (visibility === 'friends') {
        return get().friendshipStatus(p.user_id, meId) === 'friends';
      }
      return false;
    });

    if (filter === 'following') {
      return feed.filter((p) => followingIds.includes(p.user_id));
    }
    return feed;
  },

  toggleLike: async (postId) => {
    const { likedPostIds } = get();
    const next = likedPostIds.includes(postId)
      ? likedPostIds.filter((id) => id !== postId)
      : [...likedPostIds, postId];
    set({ likedPostIds: next });
    await persist(get);
  },

  getComments: (postId) =>
    get()
      .comments.filter((c) => c.post_id === postId)
      .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at)),

  addComment: async (postId, body, author) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    const comment: PostComment = {
      id: uid('cmt'),
      post_id: postId,
      user_id: author.id,
      body: trimmed,
      created_at: new Date().toISOString(),
      author: {
        username: author.username,
        full_name: author.full_name,
        avatar_url: author.avatar_url,
      },
    };
    const comments = [...get().comments, comment];
    const feedOverrides = {
      ...get().feedOverrides,
      [postId]: {
        ...get().feedOverrides[postId],
        comments_count: comments.filter((c) => c.post_id === postId).length,
      },
    };
    set({ comments, feedOverrides });
    await persist(get);
  },

  getRunner: (userId) => DEMO_RUNNERS.find((r) => r.id === userId),

  getPeople: () => DEMO_RUNNERS,

  isFollowing: (userId) => get().followingIds.includes(userId),

  toggleFollow: async (userId, meId) => {
    const { followingIds } = get();
    if (followingIds.includes(userId)) {
      set({ followingIds: followingIds.filter((id) => id !== userId) });
      await persist(get);
      return 'unfollowed';
    }

    // Private accounts require a friend request before follow access.
    if (get().isPrivateAccount(userId) && meId) {
      const status = get().friendshipStatus(userId, meId);
      if (status === 'friends') {
        set({ followingIds: [...followingIds, userId] });
        await persist(get);
        return 'followed';
      }
      // They already asked: accepting grants friendship and follows them.
      if (status === 'pending_received') {
        const incoming = get()
          .getIncomingRequests(meId)
          .find((r) => r.from_user_id === userId);
        if (incoming) {
          await get().respondFriendRequest(incoming.id, true);
          return 'followed';
        }
      }
      if (status === 'pending_sent') {
        await get().cancelFriendRequest(userId, meId);
        return 'cancelled';
      }
      await get().sendFriendRequest(userId, meId);
      return 'requested';
    }

    set({ followingIds: [...followingIds, userId] });
    await persist(get);
    return 'followed';
  },

  friendshipStatus: (userId, meId) => {
    const reqs = get().friendRequests.filter((r) => r.status === 'pending' || r.status === 'accepted');
    const accepted = reqs.find(
      (r) =>
        r.status === 'accepted' &&
        ((r.from_user_id === meId && r.to_user_id === userId) ||
          (r.from_user_id === userId && r.to_user_id === meId)),
    );
    if (accepted) return 'friends';
    const sent = reqs.find(
      (r) => r.status === 'pending' && r.from_user_id === meId && r.to_user_id === userId,
    );
    if (sent) return 'pending_sent';
    const received = reqs.find(
      (r) =>
        r.status === 'pending' &&
        r.from_user_id === userId &&
        (r.to_user_id === meId || r.to_user_id === '__me__'),
    );
    if (received) return 'pending_received';
    return 'none';
  },

  sendFriendRequest: async (toUserId, meId) => {
    const status = get().friendshipStatus(toUserId, meId);
    if (status !== 'none') return;
    const req: FriendRequest = {
      id: uid('fr'),
      from_user_id: meId,
      to_user_id: toUserId,
      created_at: new Date().toISOString(),
      status: 'pending',
    };
    set({ friendRequests: [...get().friendRequests, req] });
    await persist(get);
  },

  respondFriendRequest: async (requestId, accept) => {
    const friendRequests = get().friendRequests.map((r) =>
      r.id === requestId
        ? { ...r, status: accept ? ('accepted' as const) : ('declined' as const) }
        : r,
    );
    const req = get().friendRequests.find((r) => r.id === requestId);
    let followingIds = get().followingIds;
    if (accept && req) {
      const other = req.from_user_id;
      if (!followingIds.includes(other)) followingIds = [...followingIds, other];
    }
    set({ friendRequests, followingIds });
    await persist(get);
  },

  cancelFriendRequest: async (toUserId, meId) => {
    const friendRequests = get().friendRequests.map((r) =>
      r.status === 'pending' && r.from_user_id === meId && r.to_user_id === toUserId
        ? { ...r, status: 'declined' as const }
        : r,
    );
    set({ friendRequests });
    await persist(get);
  },

  unfriend: async (userId, meId) => {
    const friendRequests = get().friendRequests.map((r) => {
      const pair =
        (r.from_user_id === meId && r.to_user_id === userId) ||
        (r.from_user_id === userId && (r.to_user_id === meId || r.to_user_id === '__me__'));
      if (pair && r.status === 'accepted') return { ...r, status: 'declined' as const };
      return r;
    });
    set({ friendRequests });
    await persist(get);
  },

  getIncomingRequests: (meId) =>
    get().friendRequests.filter(
      (r) =>
        r.status === 'pending' &&
        (r.to_user_id === meId || r.to_user_id === '__me__'),
    ),

  getFriends: (meId) => {
    const accepted = get().friendRequests.filter((r) => r.status === 'accepted');
    const ids = new Set<string>();
    for (const r of accepted) {
      const a = r.from_user_id === '__me__' ? meId : r.from_user_id;
      const b = r.to_user_id === '__me__' ? meId : r.to_user_id;
      if (a === meId) ids.add(b);
      if (b === meId) ids.add(a);
    }
    ids.delete(meId);
    return DEMO_RUNNERS.filter((r) => ids.has(r.id));
  },

  getLeaderboard: (metric, me) => {
    const rows: {
      user_id: string;
      username: string;
      full_name: string;
      avatar_url: string | null;
      city?: string;
      value: number;
    }[] = DEMO_RUNNERS.map((r) => ({
      user_id: r.id,
      username: r.username,
      full_name: r.full_name,
      avatar_url: r.avatar_url,
      city: r.city,
      value:
        metric === 'weekly_km'
          ? r.weekly_km
          : metric === 'monthly_km'
            ? r.monthly_km
            : metric === 'streak'
              ? r.current_streak
              : r.challenges_completed,
    }));

    if (me) {
      const myValue =
        metric === 'weekly_km'
          ? me.weekly_km ?? 0
          : metric === 'monthly_km'
            ? me.monthly_km ?? 0
            : metric === 'streak'
              ? me.streak ?? 0
              : me.challenges ?? 0;
      rows.push({
        user_id: me.id,
        username: me.username,
        full_name: me.full_name,
        avatar_url: me.avatar_url,
        city: me.city,
        value: myValue,
      });
    }

    return rows
      .sort((a, b) => b.value - a.value)
      .map((row, i) => ({ ...row, rank: i + 1 }));
  },
}));
