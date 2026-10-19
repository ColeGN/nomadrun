import Svg, { Circle } from 'react-native-svg';
import { Text, View } from 'react-native';
import { colors } from '@/constants/theme';

type Props = {
  progress: number;
  size?: number;
  label?: string;
  sublabel?: string;
};

export function ProgressRing({ progress, size = 88, label, sublabel }: Props) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, progress));

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.border}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - pct)}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      {label ? (
        <Text className="text-sm font-extrabold text-ink">{label}</Text>
      ) : null}
      {sublabel ? <Text className="text-[10px] text-muted">{sublabel}</Text> : null}
    </View>
  );
}
