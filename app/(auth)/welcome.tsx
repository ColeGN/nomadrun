import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { isSupabaseConfigured } from '@/lib/supabase';

export default function WelcomeScreen() {
  return (
    <Screen>
      <View className="mt-10">
        <Text className="text-4xl font-black text-primary">NomadRun</Text>
        <Text className="mt-4 text-4xl font-black leading-tight text-ink">
          Run. Earn.{'\n'}Share.
        </Text>
        <Text className="mt-4 text-base leading-6 text-muted">
          Built-in GPS tracking for Ulaanbaatar runners. Join local challenges,
          unlock café discounts, and share your story — no Strava required.
        </Text>
      </View>

      <View className="mt-12 gap-3">
        {isSupabaseConfigured ? (
          <>
            <PrimaryButton label="Create account" onPress={() => router.push('/signup')} />
            <PrimaryButton
              label="Log in"
              variant="ghost"
              onPress={() => router.push('/login')}
            />
          </>
        ) : (
          <PrimaryButton
            label="Continue in demo mode"
            onPress={() => router.push('/onboarding')}
          />
        )}
      </View>

      <Text className="mt-8 text-xs leading-5 text-muted">
        Location access is used only to track your runs inside NomadRun. We never
        connect to Apple Health, Google Fit, or Strava.
      </Text>
    </Screen>
  );
}
