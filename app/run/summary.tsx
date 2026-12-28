import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { RouteMap } from '@/components/RouteMap';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { RunStatCard } from '@/components/ui/RunStatCard';
import { GlassChip } from '@/components/ui/GlassChip';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { Screen } from '@/components/Screen';
import { colors } from '@/constants/theme';
import { formatDuration, formatPace, metersToKm } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';
import type { PostVisibility } from '@/types';
import { useT } from '@/lib/i18n';

const VISIBILITY: { value: PostVisibility; label: string }[] = [
  { value: 'public', label: 'Public' },
  { value: 'followers', label: 'Followers' },
  { value: 'friends', label: 'Friends' },
  { value: 'private', label: 'Only me' },
];

export default function RunSummaryScreen() {
  const t = useT();
  const draft = useRunStore((s) => s.draft);
  const error = useRunStore((s) => s.error);
  const saveDraft = useRunStore((s) => s.saveDraft);
  const discard = useRunStore((s) => s.discard);
  const applyRun = useChallengeStore((s) => s.applyRun);
  const profile = useAuthStore((s) => s.profile);
  const userId = useAuthStore((s) => s.sessionUserId) ?? 'demo-user';
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>(
    profile?.default_post_visibility ?? 'public',
  );
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  if (!draft) {
    return (
      <Screen>
        <Text className="text-2xl font-black text-ink">{t('No run to review')}</Text>
        {error ? <Text className="mt-3 text-danger">{t(error)}</Text> : null}
        <View className="mt-6">
          <PrimaryButton label={t('Back home')} onPress={() => router.replace('/(tabs)')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{t('Review run')}</Text>
      <Text className="mt-2 text-muted">{t('Check stats before saving. Choose who can see this post.')}</Text>

      <View className="mt-6 flex-row gap-3">
        <RunStatCard label={t('Distance')} value={t('{0} km', [metersToKm(draft.distanceMeters)])} large />
        <RunStatCard label={t('Time')} value={formatDuration(draft.durationSeconds)} large />
      </View>
      <View className="mt-3 flex-row gap-3">
        <RunStatCard label={t('Avg pace')} value={t('{0}/km', [formatPace(draft.averagePaceSecondsPerKm)])} />
        <RunStatCard label={t('Best')} value={t('{0}/km', [formatPace(draft.bestPaceSecondsPerKm)])} />
        <RunStatCard label={t('Cal')} value={`${draft.calories}`} />
      </View>
      {draft.steps != null ? (
        <View className="mt-3 flex-row gap-3">
          <RunStatCard label={t('Steps')} value={draft.steps.toLocaleString()} />
        </View>
      ) : null}

      <View className="mt-6">
        <RouteMap points={draft.gpsPoints} polyline={draft.routePolyline} height={200} interactive kmMarkers="auto" />
      </View>

      <Text className="mb-2 mt-6 text-sm font-bold text-ink">{t('Splits')}</Text>
      {draft.splits.length === 0 ? (
        <Text className="text-muted">{t('Under 1 km — no full splits yet.')}</Text>
      ) : (
        draft.splits.map((s) => (
          <Text key={s.km} className="text-sm text-muted">{t('Km {0}: {1}/km', [s.km, formatPace(s.paceSecondsPerKm)])}</Text>
        ))
      )}

      <Text className="mb-2 mt-6 text-xs font-semibold uppercase text-muted">{t('Caption')}</Text>
      <GlassSurface radius={16}>
      <TextInput
        value={caption}
        onChangeText={setCaption}
        placeholder={t('How did it feel?')}
        placeholderTextColor={colors.muted}
        className="px-4 py-3 text-ink"
        style={{ color: colors.ink }}
      />
      </GlassSurface>

      <Text className="mb-2 mt-6 text-xs font-semibold uppercase text-muted">{t('Who can see this')}</Text>
      <View className="flex-row flex-wrap gap-2">
        {VISIBILITY.map((opt) => {
          const active = visibility === opt.value;
          return (
            <GlassChip
              key={opt.value}
              label={t(opt.label)}
              active={active}
              onPress={() => setVisibility(opt.value)}
            />
          );
        })}
      </View>

      {status ? <Text className="mt-3 text-sm text-primary">{status}</Text> : null}
      {error ? <Text className="mt-3 text-sm text-danger">{t(error)}</Text> : null}

      <View className="mt-6 gap-3">
        <PrimaryButton
          label={t('Save run')}
          loading={saving}
          onPress={async () => {
            try {
              setSaving(true);
              const saved = await saveDraft({
                caption,
                visibility,
                isPublic: visibility === 'public',
              });
              const { completed, newRewards } = await applyRun(userId, saved);
              if (completed.length) {
                const xpGain = completed.reduce((s, c) => s + (c.xp_reward || 100), 0);
                setStatus(
                  t('Challenge done · +{0} XP · {1} reward QR unlocked', [xpGain, newRewards.length]),
                );
              }
              router.replace(`/share/${saved.id}?from=run`);
            } catch (e) {
              setStatus(t(e instanceof Error ? e.message : 'Save failed'));
            } finally {
              setSaving(false);
            }
          }}
        />
        <PrimaryButton
          label={t('Discard')}
          variant="ghost"
          onPress={async () => {
            await discard();
            router.replace('/(tabs)');
          }}
        />
      </View>
    </Screen>
  );
}
