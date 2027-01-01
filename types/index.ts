export type RunType = 'easy' | 'tempo' | 'long' | 'race';

export type ChallengeType =
  | 'single_distance'
  | 'total_distance'
  | 'streak'
  | 'pace'
  | 'steps';

export type ParticipantStatus = 'joined' | 'completed' | 'expired';

export type GpsPoint = {
  latitude: number;
  longitude: number;
  altitude: number | null;
  speed: number | null;
  accuracy: number | null;
  timestamp: number;
};

export type KmSplit = {
  km: number;
  durationSeconds: number;
  paceSecondsPerKm: number;
};

export type LocalRunDraft = {
  id: string;
  userId: string | null;
  title: string;
  runType: RunType;
  /** Run on a treadmill: distance comes from steps or the machine, and there is no route. */
  treadmill?: boolean;
  distanceMeters: number;
  steps?: number;
  durationSeconds: number;
  movingDurationSeconds: number;
  averagePaceSecondsPerKm: number;
  bestPaceSecondsPerKm: number;
  calories: number;
  startedAt: string;
  endedAt: string;
  routePolyline: string;
  gpsPoints: GpsPoint[];
  splits: KmSplit[];
  photoUri?: string;
  caption?: string;
  isPublic: boolean;
  visibility: PostVisibility;
  synced: boolean;
  createdAt: string;
};

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced' | 'elite';

/** Who can see a run post. */
export type PostVisibility = 'public' | 'followers' | 'friends' | 'private';

/** Profile cover: stock film, solid dark, a chosen color, or an uploaded photo/video. */
export type BannerStyle = 'film' | 'dark' | 'color' | 'upload';

export type BannerMediaKind = 'image' | 'video';

export type Profile = {
  id: string;
  username: string;
  full_name: string;
  city: string;
  avatar_url: string | null;
  bio: string;
  interests: string[];
  preferred_run_types: RunType[];
  experience_level: ExperienceLevel;
  preferred_distance_km: number;
  weekly_goal_km: number;
  /** For calories. Null until the runner enters it. */
  weight_kg: number | null;
  /** If true, only approved followers/friends see profile activity. */
  is_private: boolean;
  /** Default audience when saving a run. */
  default_post_visibility: PostVisibility;
  /** Profile banner treatment. */
  banner_style: BannerStyle;
  /** Used when `banner_style` is `color`. */
  banner_color: string | null;
  /** Local photo or video used when `banner_style` is `upload`. */
  banner_media_uri: string | null;
  banner_media_kind: BannerMediaKind | null;
  /** Experience points earned from completed challenges. */
  xp: number;
  total_distance_meters: number;
  total_runs: number;
  current_streak: number;
  longest_streak: number;
  created_at: string;
};

export type Challenge = {
  id: string;
  title: string;
  description: string;
  challenge_type: ChallengeType;
  required_distance_meters: number | null;
  required_run_count: number | null;
  required_steps: number | null;
  required_max_duration_seconds: number | null;
  required_max_average_pace_seconds_per_km: number | null;
  start_date: string;
  end_date: string;
  reward_title: string;
  reward_description: string;
  discount_percent: number | null;
  partner_name: string;
  partner_logo_url: string | null;
  /** Shop / offer photo shown on deal cards. */
  partner_image_url: string | null;
  /** XP awarded when the challenge is completed. */
  xp_reward: number;
  max_participants: number | null;
  is_active: boolean;
  filter_tag: string;
};

export type ChallengeParticipant = {
  id: string;
  challenge_id: string;
  user_id: string;
  joined_at: string;
  progress_distance_meters: number;
  progress_run_count: number;
  progress_steps: number;
  status: ParticipantStatus;
};

export type Reward = {
  id: string;
  challenge_id: string;
  user_id: string;
  code: string;
  qr_payload: string;
  discount_percent: number | null;
  partner_name: string;
  partner_image_url?: string | null;
  reward_title: string;
  reward_description?: string | null;
  earned_at: string;
  expires_at: string;
  is_redeemed: boolean;
  redeemed_at: string | null;
};

export type RunRecord = {
  id: string;
  user_id: string;
  title: string;
  run_type: RunType;
  distance_meters: number;
  duration_seconds: number;
  average_pace_seconds_per_km: number;
  best_pace_seconds_per_km: number;
  calories: number;
  started_at: string;
  ended_at: string;
  route_polyline: string;
  gps_points: GpsPoint[];
  photo_url: string | null;
  caption: string | null;
  is_public: boolean;
  created_at: string;
  profiles?: Pick<Profile, 'username' | 'full_name' | 'avatar_url' | 'city'>;
};

export type FeedPost = RunRecord & {
  likes_count: number;
  liked_by_me: boolean;
  comments_count: number;
  challenge_badges: string[];
  elevation_gain_meters?: number;
  visibility?: PostVisibility;
};

export type LeaderboardMetric = 'weekly_km' | 'monthly_km' | 'streak' | 'challenges';

export type LeaderboardEntry = {
  user_id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  value: number;
  rank: number;
  city?: string;
};

export type PublicRunner = {
  id: string;
  username: string;
  full_name: string;
  city: string;
  avatar_url: string | null;
  bio: string;
  interests: string[];
  experience_level: ExperienceLevel;
  weekly_km: number;
  monthly_km: number;
  current_streak: number;
  challenges_completed: number;
  total_runs: number;
  /** All distance ever run, which decides the rank. */
  total_km: number;
  /** Private accounts only share activity with followers/friends. */
  is_private?: boolean;
};

export type FriendshipStatus = 'none' | 'pending_sent' | 'pending_received' | 'friends';

export type FriendRequest = {
  id: string;
  from_user_id: string;
  to_user_id: string;
  created_at: string;
  status: 'pending' | 'accepted' | 'declined';
};

export type PostComment = {
  id: string;
  post_id: string;
  user_id: string;
  body: string;
  created_at: string;
  author: Pick<Profile, 'username' | 'full_name' | 'avatar_url'>;
};
