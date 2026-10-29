import { Pressable, Text, View } from 'react-native';
import { useClerk, useUser } from '@clerk/expo';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { Screen } from '@/components/Screen';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { RunStatCard } from '@/components/ui/RunStatCard';
import { colors } from '@/constants/theme';
import { metersToKm } from '@/lib/format';
import { experienceLabel } from '@/lib/profileOptions';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';

export default function ProfileScreen() {
  const { signOut } = useClerk();
  const { user } = useUser();
  const profile = useAuthStore((s) => s.profile);
  const clearLocalSession = useAuthStore((s) => s.clearLocalSession);
  const history = useRunStore((s) => s.history);
  const rewards = useChallengeStore((s) => s.rewards);
  const completed = useChallengeStore((s) =>
    s.participants.filter((p) => p.status === 'completed').length,
  );

  const localDistance = history.reduce((s, r) => s + r.distanceMeters, 0);
  const displayName = profile?.full_name || user?.fullName || 'Runner';
  const email = user?.primaryEmailAddress?.emailAddress;
  const avatarUrl = profile?.avatar_url || user?.imageUrl || null;
  const interests = profile?.interests ?? [];
  const runTypes = profile?.preferred_run_types ?? [];

  return (
    <Screen>
      <View className="mt-2 flex-row items-start justify-between">
        <View className="flex-1 flex-row gap-4">
          <Avatar uri={avatarUrl} name={displayName} size={84} />
          <View className="flex-1 justify-center">
            <Text className="text-2xl font-black text-ink">{displayName}</Text>
            <Text className="mt-1 text-muted">
              @{profile?.username ?? 'runner'} · {profile?.city ?? 'Ulaanbaatar'}
            </Text>
            {profile?.experience_level ? (
              <Text className="mt-1 text-sm font-semibold text-primary">
                {experienceLabel(profile.experience_level)}
              </Text>
            ) : null}
            {email ? <Text className="mt-1 text-xs text-muted">{email}</Text> : null}
          </View>
        </View>
      </View>

      {profile?.bio ? (
        <Text className="mt-4 text-base leading-6 text-ink">{profile.bio}</Text>
      ) : (
        <Text className="mt-4 text-sm text-muted">
          Add a short bio so the community knows what you run for.
        </Text>
      )}

      <Pressable
        onPress={() => router.push('/profile/edit')}
        className="mt-5 items-center rounded-full border border-border bg-surface px-5 py-3"
      >
        <Text className="font-extrabold text-ink">Edit profile</Text>
      </Pressable>

      {(interests.length > 0 || runTypes.length > 0) && (
        <View className="mt-8">
          <Text className="mb-3 text-lg font-extrabold text-ink">Interests</Text>
          <View className="flex-row flex-wrap gap-2">
            {interests.map((interest) => (
              <Chip key={interest} label={interest} tone="primary" />
            ))}
            {runTypes.map((rt) => (
              <Chip key={rt} label={rt} tone="muted" />
            ))}
          </View>
        </View>
      )}

      <View className="mt-8">
        <Text className="mb-3 text-lg font-extrabold text-ink">Training</Text>
        <View className="rounded-3xl border border-border bg-surface p-4">
          <Row
            label="Weekly goal"
            value={`${profile?.weekly_goal_km ?? 25} km`}
          />
          <Row
            label="Usual distance"
            value={`${profile?.preferred_distance_km ?? 5} km`}
          />
          <Row
            label="Experience"
            value={experienceLabel(profile?.experience_level ?? 'beginner')}
            last
          />
        </View>
      </View>

      <View className="mt-8 flex-row gap-3">
        <RunStatCard
          label="Distance"
          value={`${metersToKm((profile?.total_distance_meters ?? 0) + localDistance, 1)}`}
          large
        />
        <RunStatCard label="Runs" value={`${(profile?.total_runs ?? 0) + history.length}`} large />
      </View>
      <View className="mt-3 flex-row gap-3">
        <RunStatCard label="Streak" value={`${profile?.current_streak ?? 0}`} />
        <RunStatCard label="Best streak" value={`${profile?.longest_streak ?? 0}`} />
        <RunStatCard label="Challenges" value={`${completed}`} />
      </View>

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">Badges</Text>
      {rewards.length === 0 ? (
        <Text className="text-sm text-muted">Finish a challenge to earn your first badge.</Text>
      ) : (
        <View className="flex-row flex-wrap gap-2">
          {rewards.map((r) => (
            <View key={r.id} className="rounded-full bg-surface-2 px-3 py-2">
              <Text className="text-xs font-bold text-primary">{r.reward_title}</Text>
            </View>
          ))}
        </View>
      )}

      <Pressable onPress={() => router.push('/history')} className="mt-8">
        <Text className="font-bold text-secondary">View run history →</Text>
      </Pressable>

      <View className="mt-10">
        <PrimaryButton
          label="Log out"
          variant="ghost"
          onPress={async () => {
            await signOut();
            await clearLocalSession();
            router.replace('/welcome');
          }}
        />
      </View>
    </Screen>
  );
}

function Chip({ label, tone }: { label: string; tone: 'primary' | 'muted' }) {
  return (
    <View
      className="rounded-full px-3 py-2"
      style={{
        backgroundColor: tone === 'primary' ? `${colors.primary}22` : colors.surface2,
        borderWidth: 1,
        borderColor: tone === 'primary' ? colors.primary : colors.border,
      }}
    >
      <Text
        className="text-xs font-bold capitalize"
        style={{ color: tone === 'primary' ? colors.primary : colors.muted }}
      >
        {label}
      </Text>
    </View>
  );
}

function Row({
  label,
  value,
  last,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View
      className="flex-row items-center justify-between py-3"
      style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }}
    >
      <Text className="text-muted">{label}</Text>
      <Text className="font-bold text-ink">{value}</Text>
    </View>
  );
}
