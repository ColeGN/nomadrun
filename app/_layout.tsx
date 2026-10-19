import '@/lib/locationTask';
import '../global.css';

import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { colors } from '@/constants/theme';
import { useAuthStore } from '@/stores/authStore';
import { useChallengeStore } from '@/stores/challengeStore';
import { useRunStore } from '@/stores/runStore';

export default function RootLayout() {
  const hydrated = useAuthStore((s) => s.hydrated);
  const sessionUserId = useAuthStore((s) => s.sessionUserId);
  const profile = useAuthStore((s) => s.profile);
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydrateRuns = useRunStore((s) => s.hydrate);
  const hydrateChallenges = useChallengeStore((s) => s.hydrate);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void (async () => {
      await hydrateAuth();
      await hydrateRuns();
    })();
  }, [hydrateAuth, hydrateRuns]);

  useEffect(() => {
    if (sessionUserId) void hydrateChallenges(sessionUserId);
  }, [sessionUserId, hydrateChallenges]);

  useEffect(() => {
    if (!hydrated) return;
    const root = String(segments[0] ?? '');
    const inAuth = root === '(auth)';
    if (!sessionUserId && !inAuth) {
      router.replace('/welcome' as never);
      return;
    }
    if (sessionUserId && inAuth) {
      const needsOnboarding = !profile?.full_name;
      router.replace((needsOnboarding ? '/onboarding' : '/(tabs)') as never);
    }
  }, [hydrated, sessionUserId, profile?.full_name, segments, router]);

  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="run/prepare" options={{ title: 'Start run' }} />
        <Stack.Screen name="run/active" options={{ title: 'Live run', presentation: 'fullScreenModal', headerShown: false }} />
        <Stack.Screen name="run/summary" options={{ title: 'Run summary' }} />
        <Stack.Screen name="history/index" options={{ title: 'Run history' }} />
        <Stack.Screen name="history/[id]" options={{ title: 'Run detail' }} />
        <Stack.Screen name="challenge/[id]" options={{ title: 'Challenge' }} />
        <Stack.Screen name="reward/[id]" options={{ title: 'Reward' }} />
        <Stack.Screen name="share/[runId]" options={{ title: 'Share story', presentation: 'modal' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
