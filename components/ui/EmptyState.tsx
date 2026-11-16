import { Text, View } from 'react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';

type Props = { title: string; subtitle?: string };

export function EmptyState({ title, subtitle }: Props) {
  return (
    <GlassSurface radius={24}>
      <View className="items-center px-6 py-10">
        <Text className="text-center text-lg font-bold text-ink">{title}</Text>
        {subtitle ? (
          <Text className="mt-2 text-center text-sm text-muted">{subtitle}</Text>
        ) : null}
      </View>
    </GlassSurface>
  );
}
