import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { colors } from '@/constants/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
};

export function PrimaryButton({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
}: Props) {
  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'secondary'
        ? colors.secondary
        : variant === 'danger'
          ? colors.danger
          : 'transparent';
  const text =
    variant === 'primary' || variant === 'secondary' ? colors.bg : colors.ink;

  if (variant === 'ghost') {
    return (
      <Pressable onPress={onPress} disabled={disabled || loading} style={{ opacity: disabled || loading ? 0.5 : 1 }}>
        <GlassSurface radius={999}>
          <View className="items-center px-5 py-4">
            {loading ? (
              <ActivityIndicator color={colors.ink} />
            ) : (
              <Text style={{ color: colors.ink, fontWeight: '800', fontSize: 16 }}>{label}</Text>
            )}
          </View>
        </GlassSurface>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className="items-center rounded-full px-5 py-4"
      style={{
        backgroundColor: bg,
        opacity: disabled || loading ? 0.5 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator color={text} />
      ) : (
        <Text style={{ color: text, fontWeight: '800', fontSize: 16 }}>{label}</Text>
      )}
    </Pressable>
  );
}
