import { Text, View } from 'react-native';

type Props = { label: string; value: string; large?: boolean };

export function RunStatCard({ label, value, large }: Props) {
  return (
    <View className="flex-1 rounded-2xl border border-border bg-surface px-3 py-4">
      <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</Text>
      <Text
        className={`mt-1 font-extrabold text-ink ${large ? 'text-3xl' : 'text-xl'}`}
      >
        {value}
      </Text>
    </View>
  );
}
