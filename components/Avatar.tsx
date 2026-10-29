import { Image, Pressable, Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import { initialsFromName } from '@/lib/profileOptions';

type Props = {
  uri?: string | null;
  name: string;
  size?: number;
  onPress?: () => void;
  editable?: boolean;
};

export function Avatar({ uri, name, size = 88, onPress, editable }: Props) {
  const content = uri ? (
    <Image
      source={{ uri }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
    />
  ) : (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.surface2,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: colors.primary, fontWeight: '800', fontSize: size * 0.28 }}>
        {initialsFromName(name)}
      </Text>
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable onPress={onPress} className="self-start">
      {content}
      {editable ? (
        <View
          className="absolute bottom-0 right-0 items-center justify-center rounded-full"
          style={{
            width: Math.max(28, size * 0.32),
            height: Math.max(28, size * 0.32),
            backgroundColor: colors.primary,
          }}
        >
          <Text style={{ color: colors.bg, fontSize: 12, fontWeight: '900' }}>✎</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
