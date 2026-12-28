import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/expo';
import { useSignInWithApple } from '@clerk/expo/apple';
import { useHostedAuth } from '@clerk/expo/hosted-auth';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Redirect, router } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { useT } from '@/lib/i18n';

/**
 * Hosted Clerk Account Portal (works in Expo Go + dev builds).
 * Native AuthView requires a rebuilt binary with @clerk/expo-native-components pods.
 */
export default function SignInScreen() {
  const t = useT();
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
      setError(e instanceof Error ? e.message : t('Sign-in failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
      <Pressable onPress={() => router.back()} style={{ paddingHorizontal: 20, paddingVertical: 8 }}>
        <Text style={{ color: colors.muted, fontWeight: '600' }}>{t('← Back')}</Text>
      </Pressable>

      <View style={{ flex: 1, paddingHorizontal: 24, justifyContent: 'center', gap: 12 }}>
        <Text style={{ color: colors.ink, fontSize: 32, fontWeight: '900' }}>{t('Sign in')}</Text>
        <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 22, marginBottom: 12 }}>{t('Continue with Apple, Google, or an email code. Enable those methods in the Clerk Dashboard.')}</Text>

        {Platform.OS === 'ios' ? <AppleSignInButton /> : null}
        <PrimaryButton label={t('Sign in')} onPress={() => openAuth('sign-in')} loading={loading} />
        <PrimaryButton
          label={t('Create account')}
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

function AppleSignInButton() {
  const t = useT();
  const { startAppleAuthenticationFlow } = useSignInWithApple();
  const [available, setAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    AppleAuthentication.isAvailableAsync().then(setAvailable).catch(() => setAvailable(false));
  }, []);

  if (!available) return null;

  const onPress = async () => {
    try {
      setError(null);
      const { createdSessionId, setActive } = await startAppleAuthenticationFlow();
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      }
    } catch (e) {
      const code = typeof e === 'object' && e && 'code' in e ? String(e.code) : '';
      if (code === 'ERR_REQUEST_CANCELED' || code === 'ERR_CANCELED') return;
      setError(e instanceof Error ? e.message : t('Apple sign-in failed'));
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
        cornerRadius={28}
        style={{ width: '100%', height: 52 }}
        onPress={onPress}
      />
      {error ? <Text style={{ color: colors.danger, fontSize: 14 }}>{error}</Text> : null}
    </View>
  );
}
