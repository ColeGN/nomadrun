import { useState } from 'react';
import { useAuth } from '@clerk/expo';
import { useHostedAuth } from '@clerk/expo/hosted-auth';
import { Redirect, router } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';

/**
 * Hosted Clerk Account Portal (works in Expo Go + dev builds).
 * Native AuthView requires a rebuilt binary with @clerk/expo-native-components pods.
 */
export default function SignInScreen() {
  const { isLoaded, isSignedIn } = useAuth({ treatPendingAsSignedOut: false });
  const { startHostedAuth } = useHostedAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (isSignedIn) {
    return <Redirect href="/(tabs)" />;
  }

  const openAuth = async (mode: 'sign-in' | 'sign-up') => {
    try {
      setLoading(true);
      setError(null);
      await startHostedAuth({ mode });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
      <Pressable onPress={() => router.back()} style={{ paddingHorizontal: 20, paddingVertical: 8 }}>
        <Text style={{ color: colors.muted, fontWeight: '600' }}>← Back</Text>
      </Pressable>

      <View style={{ flex: 1, paddingHorizontal: 24, justifyContent: 'center', gap: 12 }}>
        <Text style={{ color: colors.ink, fontSize: 32, fontWeight: '900' }}>Sign in</Text>
        <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 22, marginBottom: 12 }}>
          Continue with Google or an email code via Clerk. Enable those methods in the Clerk Dashboard.
        </Text>

        <PrimaryButton label="Sign in" onPress={() => openAuth('sign-in')} loading={loading} />
        <PrimaryButton
          label="Create account"
          variant="ghost"
          onPress={() => openAuth('sign-up')}
          loading={loading}
        />

        {error ? (
          <Text style={{ color: colors.danger, marginTop: 8, fontSize: 14 }}>{error}</Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
