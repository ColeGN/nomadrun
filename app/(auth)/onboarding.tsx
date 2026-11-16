import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { ChipSelect } from '@/components/ui/ChipSelect';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { colors } from '@/constants/theme';
import {
  DISTANCE_PRESETS_KM,
  EXPERIENCE_OPTIONS,
  INTEREST_OPTIONS,
} from '@/lib/profileOptions';
import { useAuthStore } from '@/stores/authStore';
import type { ExperienceLevel } from '@/types';

export default function OnboardingScreen() {
  const profile = useAuthStore((s) => s.profile);
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const [name, setName] = useState(profile?.full_name || 'Nomad Runner');
  const [city, setCity] = useState(profile?.city || 'Ulaanbaatar');
  const [goal, setGoal] = useState(String(profile?.weekly_goal_km || 25));
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [experience, setExperience] = useState<ExperienceLevel>(
    profile?.experience_level ?? 'beginner',
  );
  const [preferredDistance, setPreferredDistance] = useState(
    String(profile?.preferred_distance_km ?? 5),
  );
  const [loading, setLoading] = useState(false);
  const [permNote, setPermNote] = useState<string | null>(null);

  const finish = async () => {
    try {
      setLoading(true);
      const weekly = Number(goal) || 25;
      await completeOnboarding({
        full_name: name.trim(),
        city: city.trim() || 'Ulaanbaatar',
        weekly_goal_km: weekly,
        interests,
        experience_level: experience,
        preferred_distance_km: Number(preferredDistance) || 5,
      });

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
        Tell NomadRun who you are so challenges, goals, and community feed feel like yours.
      </Text>

      <View className="mt-8 gap-3">
        <Field label="Display name" value={name} onChangeText={setName} />
        <Field label="City" value={city} onChangeText={setCity} />
        <Field label="Weekly goal (km)" value={goal} onChangeText={setGoal} />
      </View>

      <Text className="mb-3 mt-8 text-base font-extrabold text-ink">What do you like?</Text>
      <ChipSelect
        options={INTEREST_OPTIONS.map((i) => ({ value: i, label: i }))}
        selected={interests}
        onChange={setInterests}
      />

      <Text className="mb-3 mt-8 text-base font-extrabold text-ink">Experience</Text>
      <ChipSelect
        multi={false}
        options={EXPERIENCE_OPTIONS.map((o) => ({
          value: o.value,
          label: o.label,
        }))}
        selected={[experience]}
        onChange={(next) => setExperience((next[0] as ExperienceLevel) || 'beginner')}
      />

      <Text className="mb-3 mt-8 text-base font-extrabold text-ink">Usual distance</Text>
      <ChipSelect
        multi={false}
        options={DISTANCE_PRESETS_KM.map((km) => ({
          value: String(km),
          label: `${km} km`,
        }))}
        selected={[preferredDistance]}
        onChange={(next) => setPreferredDistance(next[0] ?? '5')}
      />

      <View className="mt-8 gap-3">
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
      <GlassSurface radius={16}>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholderTextColor={colors.muted}
        className="px-4 py-3 text-ink"
        style={{ color: colors.ink }}
      />
      </GlassSurface>
    </View>
  );
}
