import { Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { NotificationsMenu } from '@/components/NotificationsMenu';
import { Screen } from '@/components/Screen';
import { colors } from '@/constants/theme';
import { useT } from '@/lib/i18n';

function leave() {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/');
}

export default function NotificationsScreen() {
  const t = useT();
  return (
    <Screen>
      <Pressable onPress={leave} className="mb-4 flex-row items-center gap-1">
        <Ionicons name="chevron-back" size={20} color={colors.ink} />
        <Text className="text-base font-bold text-ink">{t('Back')}</Text>
      </Pressable>
      <NotificationsMenu />
    </Screen>
  );
}
