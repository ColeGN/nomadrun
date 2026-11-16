import { Text, View } from 'react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { colors } from '@/constants/theme';

type Props = { label: string; tone?: 'primary' | 'secondary' | 'muted' };

export function BadgePill({ label, tone = 'primary' }: Props) {
  const color =
    tone === 'primary' ? colors.primary : tone === 'secondary' ? colors.secondary : colors.ink;
  return (
    <GlassSurface radius={999} style={{ alignSelf: 'flex-start' }}>
      <View className="px-3 py-1.5">
        <Text style={{ color, fontWeight: '800', fontSize: 12 }}>{label}</Text>
      </View>
    </GlassSurface>
  );
}
