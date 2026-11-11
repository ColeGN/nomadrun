import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { RouteMap } from '@/components/RouteMap';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { RunStatCard } from '@/components/ui/RunStatCard';
import { Screen } from '@/components/Screen';
import { colors } from '@/constants/theme';
import { formatDuration, formatPace, metersToKm } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';
import type { PostVisibility } from '@/types';

const VISIBILITY: { value: PostVisibility; label: string }[] = [
  { value: 'public', label: 'Public' },
  { value: 'followers', label: 'Followers' },
  { value: 'friends', label: 'Friends' },
  { value: 'private', label: 'Only me' },
];

export default function RunSummaryScreen() {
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
        <Text className="text-2xl font-black text-ink">No run to review</Text>
        {error ? <Text className="mt-3 text-danger">{error}</Text> : null}
        <View className="mt-6">
          <PrimaryButton label="Back home" onPress={() => router.replace('/(tabs)')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">Review run</Text>
      <Text className="mt-2 text-muted">
        Check stats before saving. Choose who can see this post.
      </Text>

      <View className="mt-6 flex-row gap-3">
        <RunStatCard label="Distance" value={`${metersToKm(draft.distanceMeters)} km`} large />
        <RunStatCard label="Time" value={formatDuration(draft.durationSeconds)} large />
      </View>
      <View className="mt-3 flex-row gap-3">
        <RunStatCard label="Avg pace" value={`${formatPace(draft.averagePaceSecondsPerKm)}/km`} />
        <RunStatCard label="Best" value={`${formatPace(draft.bestPaceSecondsPerKm)}/km`} />
        <RunStatCard label="Cal" value={`${draft.calories}`} />
      </View>

      <View className="mt-6">
        <RouteMap points={draft.gpsPoints} polyline={draft.routePolyline} height={200} interactive />
      </View>

      <Text className="mb-2 mt-6 text-sm font-bold text-ink">Splits</Text>
      {draft.splits.length === 0 ? (
        <Text className="text-muted">Under 1 km — no full splits yet.</Text>
      ) : (
        draft.splits.map((s) => (
          <Text key={s.km} className="text-sm text-muted">
            Km {s.km}: {formatPace(s.paceSecondsPerKm)}/km
          </Text>
        ))
      )}

      <Text className="mb-2 mt-6 text-xs font-semibold uppercase text-muted">Caption</Text>
      <TextInput
        value={caption}
        onChangeText={setCaption}
        placeholder="How did it feel?"
        placeholderTextColor={colors.muted}
        className="rounded-2xl border border-border bg-surface px-4 py-3 text-ink"
        style={{ color: colors.ink }}
      />

      <Text className="mb-2 mt-6 text-xs font-semibold uppercase text-muted">Who can see this</Text>
      <View className="flex-row flex-wrap gap-2">
        {VISIBILITY.map((opt) => {
          const active = visibility === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => setVisibility(opt.value)}
              className="rounded-full px-3.5 py-2"
              style={{
                backgroundColor: active ? colors.primary : colors.surface2,
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.border,
              }}
            >
              <Text
                style={{
                  color: active ? colors.bg : colors.ink,
                  fontWeight: '800',
                  fontSize: 13,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {status ? <Text className="mt-3 text-sm text-primary">{status}</Text> : null}
      {error ? <Text className="mt-3 text-sm text-danger">{error}</Text> : null}

      <View className="mt-6 gap-3">
        <PrimaryButton
          label="Save run"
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
                  `Challenge done · +${xpGain} XP · ${newRewards.length} reward QR unlocked`,
                );
              }
              router.replace(`/share/${saved.id}`);
            } catch (e) {
              setStatus(e instanceof Error ? e.message : 'Save failed');
            } finally {
              setSaving(false);
            }
          }}
        />
        <PrimaryButton
          label="Discard"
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
