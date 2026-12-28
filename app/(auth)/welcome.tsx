import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Screen } from '@/components/Screen';
import { useT } from '@/lib/i18n';

export default function WelcomeScreen() {
  const t = useT();
  return (
    <Screen>
      <LanguageSwitcher />
      <View className="mt-10">
        <Text className="text-4xl font-black text-primary">NomadRun</Text>
        <Text className="mt-4 text-4xl font-black leading-tight text-ink">{t('Run. Earn.\nShare.')}</Text>
        <Text className="mt-4 text-base leading-6 text-muted">{t('GPS runs plus Apple Health / Health Connect steps and km for challenges. Join local challenges, unlock café discounts, and share your story.')}</Text>
      </View>

      <View className="mt-12 gap-3">
        <PrimaryButton label={t('Continue with Clerk')} onPress={() => router.push('/sign-in')} />
      </View>

      <Text className="mt-8 text-xs leading-5 text-muted">{t('Sign in with Apple, Google, or an email code. Location is requested when you start a run. Health access reads steps and distance for challenges.')}</Text>
    </Screen>
  );
}
