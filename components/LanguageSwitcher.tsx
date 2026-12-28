import { View } from 'react-native';
import { GlassChip } from '@/components/ui/GlassChip';
import { useLanguageStore, type Language } from '@/lib/i18n';

// Each language is shown in its own name, so anyone can find theirs.
const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'mn', label: 'Монгол' },
  { value: 'en', label: 'English' },
];

export function LanguageSwitcher() {
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  return (
    <View className="flex-row gap-2">
      {LANGUAGES.map(({ value, label }) => (
        <GlassChip
          key={value}
          label={label}
          active={language === value}
          onPress={() => setLanguage(value)}
        />
      ))}
    </View>
  );
}
