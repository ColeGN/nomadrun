import { Pressable, Text, View } from 'react-native';
import { useClerk, useUser } from '@clerk/expo';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { RankBadge } from '@/components/RankBadge';
import { RankCard } from '@/components/RankCard';
import { Screen } from '@/components/Screen';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { RunStatCard } from '@/components/ui/RunStatCard';
import { colors } from '@/constants/theme';
import { metersToKm } from '@/lib/format';
import { experienceLabel, RUN_TYPE_OPTIONS } from '@/lib/profileOptions';
import { RANK_TIERS } from '@/lib/ranks';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';
import { useT } from '@/lib/i18n';

export default function ProfileScreen() {
  const t = useT();
  const { signOut } = useClerk();
  const { user } = useUser();
  const profile = useAuthStore((s) => s.profile);
  const clearLocalSession = useAuthStore((s) => s.clearLocalSession);
  const history = useRunStore((s) => s.history);
  const rewards = useChallengeStore((s) => s.rewards);
  const participants = useChallengeStore((s) => s.participants);
  const completed = participants.filter((p) => p.status === 'completed').length;

  const localDistance = history.reduce((s, r) => s + r.distanceMeters, 0);
  const displayName = profile?.full_name || user?.fullName || 'Runner';
  const email = user?.primaryEmailAddress?.emailAddress;
  const avatarUrl = profile?.avatar_url || user?.imageUrl || null;
  const interests = profile?.interests ?? [];
  const runTypes = profile?.preferred_run_types ?? [];

  return (
    <Screen tabInset>
      <View className="flex-row items-end gap-4">
        <View
          style={{
            borderRadius: 999,
            borderWidth: 3,
            borderColor: 'rgba(255,255,255,0.85)',
            backgroundColor: 'rgba(255,255,255,0.2)',
          }}
        >
          <Avatar uri={avatarUrl} name={displayName} size={88} />
        </View>
        <View className="mb-1 flex-1">
          <Text className="text-xs font-bold uppercase tracking-widest" style={{ color: colors.primary }}>
            {profile?.city ?? t('Ulaanbaatar')}
          </Text>
          <Text className="mt-1 text-2xl font-black text-ink">{displayName}</Text>
          <Text className="mt-0.5 text-sm" style={{ color: 'rgba(244,245,247,0.82)' }}>
            @{profile?.username ?? 'runner'}
          </Text>
          {profile?.experience_level ? (
            <Text className="mt-1 text-sm font-semibold text-primary">
              {t(experienceLabel(profile.experience_level))}
            </Text>
          ) : null}
          {email ? <Text className="mt-1 text-xs text-muted">{email}</Text> : null}
        </View>
      </View>

      {profile?.bio ? (
        <Text className="mt-4 text-base leading-6 text-ink">{profile.bio}</Text>
      ) : (
        <Text className="mt-4 text-sm text-muted">{t('Add a short bio so the community knows what you run for.')}</Text>
      )}

      <View className="mt-5 flex-row gap-2">
        <GlassSurface radius={999} style={{ flex: 1 }}>
          <Pressable
            onPress={() => router.push('/profile/edit')}
            className="items-center px-5 py-3"
          >
            <Text className="font-extrabold text-ink">{t('Edit profile')}</Text>
          </Pressable>
        </GlassSurface>
        <GlassSurface radius={999} style={{ flex: 1 }}>
          <Pressable
            onPress={() => router.push('/profile/settings')}
            className="items-center px-5 py-3"
          >
            <Text className="font-extrabold text-ink">{t('Settings')}</Text>
          </Pressable>
        </GlassSurface>
      </View>

      {profile?.is_private ? (
        <Text className="mt-3 text-xs font-semibold text-secondary">{t('Private account on')}</Text>
      ) : null}

      {(interests.length > 0 || runTypes.length > 0) && (
        <View className="mt-8">
          <Text className="mb-3 text-lg font-extrabold text-ink">{t('Interests')}</Text>
          <View className="flex-row flex-wrap gap-2">
            {interests.map((interest) => (
              <Chip key={interest} label={t(interest)} tone="primary" />
            ))}
            {runTypes.map((rt) => (
              <Chip key={rt} label={t(RUN_TYPE_OPTIONS.find((o) => o.value === rt)?.label ?? rt)} tone="muted" />
            ))}
          </View>
        </View>
      )}

      <View className="mt-8">
        <Text className="mb-3 text-lg font-extrabold text-ink">{t('Training')}</Text>
        <GlassSurface radius={24}>
        <View className="p-4">
          <Row
            label={t('Weekly goal')}
            value={t('{0} km', [profile?.weekly_goal_km ?? 25])}
          />
          <Row
            label={t('Usual distance')}
            value={t('{0} km', [profile?.preferred_distance_km ?? 5])}
          />
          <Row
            label={t('Experience')}
            value={t(experienceLabel(profile?.experience_level ?? 'beginner'))}
            last
          />
        </View>
        </GlassSurface>
      </View>

      <View className="mt-8">
        <RankCard xp={profile?.xp ?? 0} streak={profile?.current_streak ?? 0} />
      </View>

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">{t('Rank badges')}</Text>
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {RANK_TIERS.map((tier) => {
          const unlocked = (profile?.rank_badges ?? []).includes(tier.id) || (profile?.xp ?? 0) >= tier.minXp;
          return (
            <View key={tier.id} style={{ width: '23%' }} className="items-center">
              <RankBadge rank={tier} size="md" locked={!unlocked} glass />
            </View>
          );
        })}
      </View>

      <View className="mt-8 flex-row gap-3">
        <RunStatCard
          label={t('Distance')}
          value={`${metersToKm((profile?.total_distance_meters ?? 0) + localDistance, 1)}`}
        />
        <RunStatCard label={t('Runs')} value={`${(profile?.total_runs ?? 0) + history.length}`} />
        <RunStatCard label={t('Done|challenges')} value={`${completed}`} />
      </View>
      <View className="mt-3 flex-row gap-3">
        <RunStatCard label={t('Streak')} value={`${profile?.current_streak ?? 0}`} />
        <RunStatCard label={t('Best streak')} value={`${profile?.longest_streak ?? 0}`} />
      </View>

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">{t('Unlocked deals')}</Text>
      {rewards.length === 0 ? (
        <Text className="text-sm text-muted">{t('Finish a challenge to unlock a shop QR.')}</Text>
      ) : (
        <View className="flex-row flex-wrap gap-2">
          {rewards.map((r) => (
            <GlassSurface key={r.id} radius={999}>
              <Pressable
                onPress={() => router.push(`/reward/${r.id}`)}
                className="px-3 py-2"
              >
                <Text className="text-xs font-bold text-primary">
                  {r.discount_percent ? `${r.discount_percent}% · ` : ''}
                  {t(r.reward_title)}
                </Text>
              </Pressable>
            </GlassSurface>
          ))}
        </View>
      )}

      <Pressable onPress={() => router.push('/history')} className="mt-8">
        <Text className="font-bold text-secondary">{t('View run history →')}</Text>
      </Pressable>

      <View className="mt-10">
        <GlassSurface radius={999}>
          <Pressable
            onPress={async () => {
              await signOut();
              await clearLocalSession();
              router.replace('/welcome');
            }}
            className="items-center px-5 py-4"
          >
            <Text className="text-base font-extrabold text-ink">{t('Log out')}</Text>
          </Pressable>
        </GlassSurface>
      </View>
    </Screen>
  );
}

function Chip({ label, tone }: { label: string; tone: 'primary' | 'muted' }) {
  return (
    <GlassSurface radius={999}>
      <View className="px-3 py-2">
        <Text
          className="text-xs font-bold capitalize"
          style={{ color: tone === 'primary' ? colors.primary : colors.ink }}
        >
          {label}
        </Text>
      </View>
    </GlassSurface>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View
      className="flex-row items-center justify-between py-3"
    >
      <Text className="text-muted">{label}</Text>
      <Text className="font-bold text-ink">{value}</Text>
    </View>
  );
}
