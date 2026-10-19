import { Text, View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import type { RunType } from '@/types';
import { useRunStore } from '@/stores/runStore';

const TYPES: { id: RunType; label: string; hint: string }[] = [
  { id: 'easy', label: 'Easy Run', hint: 'Conversational pace' },
  { id: 'tempo', label: 'Tempo', hint: 'Comfortably hard' },
  { id: 'long', label: 'Long Run', hint: 'Endurance miles' },
  { id: 'race', label: 'Race', hint: 'All-out effort' },
];

export default function PrepareRunScreen() {
  const runType = useRunStore((s) => s.runType);
  const setRunType = useRunStore((s) => s.setRunType);
  const start = useRunStore((s) => s.start);
  const error = useRunStore((s) => s.error);

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">Choose run type</Text>
      <Text className="mt-2 text-muted">
        Running only. GPS tracks distance, pace, route, and calories inside NomadRun.
      </Text>

      <View className="mt-6 flex-row flex-wrap gap-3">
        {TYPES.map((t) => {
          const active = runType === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setRunType(t.id)}
              className="w-[47%] rounded-3xl border p-4"
              style={{
                backgroundColor: '#15161C',
                borderColor: active ? '#7CFF4F' : '#2A2B36',
              }}
            >
              <Text className="text-base font-extrabold text-ink">{t.label}</Text>
              <Text className="mt-1 text-xs text-muted">{t.hint}</Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <Text className="mt-4 text-sm text-danger">{error}</Text> : null}

      <View className="mt-8">
        <PrimaryButton
          label="Start GPS tracking"
          onPress={async () => {
            try {
              await start();
              router.replace('/run/active');
            } catch {
              // error surfaced via store
            }
          }}
        />
      </View>
    </Screen>
  );
}
