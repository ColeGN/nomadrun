import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { colors } from '@/constants/theme';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';

export default function OnboardingScreen() {
  const continueDemo = useAuthStore((s) => s.continueDemo);
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const [name, setName] = useState('Nomad Runner');
  const [city, setCity] = useState('Ulaanbaatar');
  const [goal, setGoal] = useState('25');
  const [loading, setLoading] = useState(false);
  const [permNote, setPermNote] = useState<string | null>(null);

  const finish = async () => {
    try {
      setLoading(true);
      const weekly = Number(goal) || 25;
      if (!isSupabaseConfigured) {
        await continueDemo(name.trim(), weekly);
      } else {
        await completeOnboarding({
          full_name: name.trim(),
          city: city.trim() || 'Ulaanbaatar',
          weekly_goal_km: weekly,
        });
      }

      const fg = await Location.requestForegroundPermissionsAsync();
      if (fg.status !== 'granted') {
        setPermNote('You can enable location later in Settings before starting a run.');
      } else {
        await Location.requestBackgroundPermissionsAsync();
        setPermNote('Location ready — GPS will keep tracking with the screen locked.');
      }
      router.replace('/(tabs)');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Text className="mt-6 text-3xl font-black text-ink">Set up your run profile</Text>
      <Text className="mt-2 text-muted">
        NomadRun records every run with on-device GPS. We ask for location so distance,
        pace, and route stay accurate — including when your phone is locked.
      </Text>

      <View className="mt-8 gap-3">
        <Field label="Display name" value={name} onChangeText={setName} />
        <Field label="City" value={city} onChangeText={setCity} />
        <Field label="Weekly goal (km)" value={goal} onChangeText={setGoal} />
        {permNote ? <Text className="text-sm text-secondary">{permNote}</Text> : null}
        <PrimaryButton label="Start running" onPress={finish} loading={loading} />
      </View>
    </Screen>
  );
}

function Field(props: { label: string; value: string; onChangeText: (v: string) => void }) {
  return (
    <View>
      <Text className="mb-2 text-xs font-semibold uppercase text-muted">{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholderTextColor={colors.muted}
        className="rounded-2xl border border-border bg-surface px-4 py-3 text-ink"
        style={{ color: colors.ink }}
      />
    </View>
  );
}
