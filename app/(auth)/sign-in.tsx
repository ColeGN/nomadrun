import { useAuth } from '@clerk/expo';
import { AuthView } from '@clerk/expo/native-components';
import { Redirect, router } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';

/**
 * Clerk prebuilt AuthView (native). Shows Google + email code when those
 * strategies are enabled in the Clerk Dashboard.
 * Requires a development build — not Expo Go.
 */
export default function SignInScreen() {
  const { isLoaded, isSignedIn } = useAuth({ treatPendingAsSignedOut: false });

  if (!isLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (isSignedIn) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <Pressable onPress={() => router.back()} style={{ paddingHorizontal: 20, paddingVertical: 8 }}>
        <Text style={{ color: colors.muted, fontWeight: '600' }}>← Back</Text>
      </Pressable>
      <View style={{ flex: 1 }}>
        <AuthView mode="signInOrUp" />
      </View>
    </SafeAreaView>
  );
}
