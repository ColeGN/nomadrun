import { Text, View } from 'react-native';

type Props = { title: string; subtitle?: string };

export function EmptyState({ title, subtitle }: Props) {
  return (
    <View className="items-center rounded-3xl border border-border bg-surface px-6 py-10">
      <Text className="text-center text-lg font-bold text-ink">{title}</Text>
      {subtitle ? (
        <Text className="mt-2 text-center text-sm text-muted">{subtitle}</Text>
      ) : null}
    </View>
  );
}
