import { useAuth } from '@clerk/expo';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { colors } from '@/constants/theme';
import { useAuthStore } from '@/stores/authStore';

export default function Index() {
  const { isLoaded, isSignedIn } = useAuth({ treatPendingAsSignedOut: false });
  const profile = useAuthStore((s) => s.profile);

  if (!isLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!isSignedIn) return <Redirect href="/welcome" />;
  if (!profile?.full_name) return <Redirect href="/onboarding" />;
  return <Redirect href="/(tabs)" />;
}
