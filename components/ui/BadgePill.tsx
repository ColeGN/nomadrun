import { Text, View } from 'react-native';
import { colors } from '@/constants/theme';

type Props = { label: string; tone?: 'primary' | 'secondary' | 'muted' };

export function BadgePill({ label, tone = 'primary' }: Props) {
  const color =
    tone === 'primary' ? colors.primary : tone === 'secondary' ? colors.secondary : colors.muted;
  return (
    <View
      className="self-start rounded-full px-3 py-1"
      style={{ backgroundColor: `${color}22` }}
    >
      <Text style={{ color, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </View>
  );
}
