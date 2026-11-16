import { Text, View } from 'react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';

type Props = { label: string; value: string; large?: boolean };

export function RunStatCard({ label, value, large }: Props) {
  return (
    <GlassSurface radius={16} style={{ flex: 1 }}>
      <View className="px-3 py-4">
        <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</Text>
        <Text className={`mt-1 font-extrabold text-ink ${large ? 'text-3xl' : 'text-xl'}`}>
          {value}
        </Text>
      </View>
    </GlassSurface>
  );
}
