import { Pressable, Text, View } from 'react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { colors } from '@/constants/theme';

type Option = { value: string; label: string; hint?: string };

type Props = {
  options: Option[];
  selected: string[];
  onChange: (next: string[]) => void;
  multi?: boolean;
};

export function ChipSelect({ options, selected, onChange, multi = true }: Props) {
  const toggle = (value: string) => {
    if (multi) {
      onChange(
        selected.includes(value)
          ? selected.filter((v) => v !== value)
          : [...selected, value],
      );
      return;
    }
    onChange([value]);
  };

  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((opt) => {
        const active = selected.includes(opt.value);
        const label = (
          <View className="px-3.5 py-2">
            <Text
              style={{
                color: active ? colors.bg : colors.ink,
                fontWeight: '700',
                fontSize: 13,
              }}
            >
              {opt.label}
            </Text>
            {opt.hint && active ? (
              <Text style={{ color: colors.bg, fontSize: 10, opacity: 0.7 }}>{opt.hint}</Text>
            ) : null}
          </View>
        );
        if (!active) {
          return (
            <Pressable key={opt.value} onPress={() => toggle(opt.value)}>
              <GlassSurface radius={999}>{label}</GlassSurface>
            </Pressable>
          );
        }
        return (
          <Pressable
            key={opt.value}
            onPress={() => toggle(opt.value)}
            className="rounded-full"
            style={{ backgroundColor: colors.primary }}
          >
            {label}
          </Pressable>
        );
      })}
    </View>
  );
}
