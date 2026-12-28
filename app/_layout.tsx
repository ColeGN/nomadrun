import { ClerkProvider, useAuth, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import '@/src/tracking/background/locationTask';
import '../global.css';

import { DarkTheme, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { BlurView } from 'expo-blur';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppBanner } from '@/components/ui/AppBanner';
import { FONT_FILES } from '@/constants/fonts';
import { colors } from '@/constants/theme';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';
import { useSocialStore } from '@/stores/socialStore';
import { useLanguageStore, useT } from '@/lib/i18n';

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

const bannerTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: 'transparent' },
};

if (!publishableKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Add it to .env for local runs. App Store builds need the production key in the EAS production environment.',
  );
}

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <RootNavigator />
    </ClerkProvider>
  );
}

function RootNavigator() {
  const t = useT();
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  const { isLoaded, isSignedIn, userId } = useAuth({ treatPendingAsSignedOut: false });
  const { user } = useUser();
  const hydrated = useAuthStore((s) => s.hydrated);
  const sessionUserId = useAuthStore((s) => s.sessionUserId);
  const profile = useAuthStore((s) => s.profile);
  const hydrateLanguage = useLanguageStore((s) => s.hydrate);
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const setClerkSession = useAuthStore((s) => s.setClerkSession);
  const hydrateRuns = useRunStore((s) => s.hydrate);
  const hydrateChallenges = useChallengeStore((s) => s.hydrate);
  const hydrateSocial = useSocialStore((s) => s.hydrate);
  const bindMe = useSocialStore((s) => s.bindMe);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void (async () => {
      await hydrateLanguage();
      await hydrateAuth();
      await hydrateRuns();
      await hydrateSocial();
    })();
  }, [hydrateLanguage, hydrateAuth, hydrateRuns, hydrateSocial]);

  const clerkName =
    user?.fullName ?? [user?.firstName, user?.lastName].filter(Boolean).join(' ') ?? null;
  const clerkUsername =
    user?.username ?? user?.primaryEmailAddress?.emailAddress?.split('@')[0] ?? null;
  const clerkImage = user?.imageUrl ?? null;

  useEffect(() => {
    if (!isLoaded) return;
    void (async () => {
      if (isSignedIn && userId) {
        await setClerkSession(userId, {
          full_name: clerkName,
          username: clerkUsername,
          image_url: clerkImage,
        });
      } else {
        await setClerkSession(null);
      }
    })();
  }, [isLoaded, isSignedIn, userId, clerkName, clerkUsername, clerkImage, setClerkSession]);

  useEffect(() => {
    if (sessionUserId) {
      void hydrateChallenges(sessionUserId);
      void bindMe(sessionUserId);
    }
  }, [sessionUserId, hydrateChallenges, bindMe]);

  useEffect(() => {
    if (!isLoaded || !hydrated) return;
    const root = String(segments[0] ?? '');
    const inAuth = root === '(auth)';

    if (!isSignedIn && !inAuth && root !== 'rail') {
      router.replace('/welcome' as never);
      return;
    }

    if (isSignedIn && inAuth) {
      const route = String((segments as string[])[1] ?? '');
      if (route === 'onboarding') return;
      const needsOnboarding = !profile?.full_name;
      router.replace((needsOnboarding ? '/onboarding' : '/(tabs)') as never);
    }
  }, [isLoaded, hydrated, isSignedIn, profile?.full_name, segments, router]);

  if (!isLoaded || !hydrated || !(fontsLoaded || fontError)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <AppBanner>
      <ThemeProvider value={bannerTheme}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: 'transparent' },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontWeight: '700' },
          headerBackground: () => (
            <BlurView
              intensity={40}
              tint="systemThinMaterialDark"
              blurMethod="dimezisBlurView"
              style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.08)' }]}
            />
          ),
          contentStyle: { backgroundColor: 'transparent' },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ title: t('Home'), headerShown: false }} />
        <Stack.Screen name="run/prepare" options={{ title: t('Start run') }} />
        <Stack.Screen name="routes/index" options={{ title: t('Find a route') }} />
        <Stack.Screen name="run/active" options={{ title: t('Live run'), presentation: 'fullScreenModal', headerShown: false }} />
        <Stack.Screen name="run/summary" options={{ title: t('Run summary') }} />
        <Stack.Screen name="history/index" options={{ title: t('Run history') }} />
        <Stack.Screen name="history/[id]" options={{ title: t('Run detail') }} />
        <Stack.Screen name="challenge/[id]" options={{ title: t('Challenge') }} />
        <Stack.Screen name="reward/[id]" options={{ title: t('Reward') }} />
        <Stack.Screen name="share/[runId]" options={{ title: t('Share story'), presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="profile/edit" options={{ title: t('Edit profile'), presentation: 'modal' }} />
        <Stack.Screen name="profile/settings" options={{ title: t('Settings') }} />
        <Stack.Screen name="post/[id]" options={{ title: t('Run post') }} />
        <Stack.Screen name="runner/[id]" options={{ title: t('Runner') }} />
        <Stack.Screen name="rail" options={{ title: t('The clothing rail'), headerShown: false }} />
        <Stack.Screen name="notifications" options={{ title: t('Notifications'), headerShown: false }} />
      </Stack>
      </ThemeProvider>
      </AppBanner>
    </GestureHandlerRootView>
  );
}
