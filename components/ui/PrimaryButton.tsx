import { ActivityIndicator, Pressable, Text } from 'react-native';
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

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className="items-center rounded-full px-5 py-4"
      style={{
        backgroundColor: bg,
        opacity: disabled || loading ? 0.5 : 1,
        borderWidth: variant === 'ghost' ? 1 : 0,
        borderColor: colors.border,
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
