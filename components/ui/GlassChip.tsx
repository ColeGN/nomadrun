import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { colors } from '@/constants/theme';

type Props = {
  label: string;
  active?: boolean;
  onPress?: () => void;
  activeColor?: string;
  style?: StyleProp<ViewStyle>;
};

/** Filter chip. Selected stays the accent; the rest frosts over the banner. */
export function GlassChip({ label, active, onPress, activeColor, style }: Props) {
  const accent = activeColor ?? colors.primary;
  const text = (
    <Text
      style={{
        color: active ? colors.bg : colors.ink,
        fontWeight: '800',
        fontSize: 13,
        textAlign: 'center',
      }}
    >
      {label}
    </Text>
  );

  if (active) {
    return (
      <Pressable
        onPress={onPress}
        style={[{ backgroundColor: accent, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }, style]}
      >
        {text}
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onPress} style={style}>
      <GlassSurface radius={999}>
        <Text
          style={{
            color: colors.ink,
            fontWeight: '800',
            fontSize: 13,
            textAlign: 'center',
            paddingHorizontal: 14,
            paddingVertical: 8,
          }}
        >
          {label}
        </Text>
      </GlassSurface>
    </Pressable>
  );
}
