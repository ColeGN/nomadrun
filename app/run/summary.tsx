import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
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

export default function RunSummaryScreen() {
  const draft = useRunStore((s) => s.draft);
  const error = useRunStore((s) => s.error);
  const saveDraft = useRunStore((s) => s.saveDraft);
  const discard = useRunStore((s) => s.discard);
  const applyRun = useChallengeStore((s) => s.applyRun);
  const userId = useAuthStore((s) => s.sessionUserId) ?? 'demo-user';
  const [caption, setCaption] = useState('');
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
      <Text className="mt-2 text-muted">Check stats before saving. Incomplete runs stay local until you confirm.</Text>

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

      {status ? <Text className="mt-3 text-sm text-primary">{status}</Text> : null}
      {error ? <Text className="mt-3 text-sm text-danger">{error}</Text> : null}

      <View className="mt-6 gap-3">
        <PrimaryButton
          label="Save run"
          loading={saving}
          onPress={async () => {
            try {
              setSaving(true);
              const saved = await saveDraft({ caption, isPublic: true });
              const { completed, newRewards } = await applyRun(userId, saved);
              if (completed.length) {
                setStatus(
                  `Challenge complete: ${completed.map((c) => c.title).join(', ')}. Rewards unlocked: ${newRewards.length}`,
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
