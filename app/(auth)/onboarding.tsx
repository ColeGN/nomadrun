import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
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
import { useT } from '@/lib/i18n';

export default function OnboardingScreen() {
  const t = useT();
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
      router.replace('/(tabs)');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Text className="mt-6 text-3xl font-black text-ink">{t('Set up your run profile')}</Text>
      <Text className="mt-2 text-muted">{t('Tell NomadRun who you are so challenges, goals, and community feed feel like yours.')}</Text>

      <View className="mt-8 gap-3">
        <Field label={t('Display name')} value={name} onChangeText={setName} />
        <Field label={t('City')} value={city} onChangeText={setCity} />
        <Field label={t('Weekly goal (km)')} value={goal} onChangeText={setGoal} />
      </View>

      <Text className="mb-3 mt-8 text-base font-extrabold text-ink">{t('What do you like?')}</Text>
      <ChipSelect
        options={INTEREST_OPTIONS.map((i) => ({ value: i, label: t(i) }))}
        selected={interests}
        onChange={setInterests}
      />

      <Text className="mb-3 mt-8 text-base font-extrabold text-ink">{t('Experience')}</Text>
      <ChipSelect
        multi={false}
        options={EXPERIENCE_OPTIONS.map((o) => ({
          value: o.value,
          label: t(o.label),
        }))}
        selected={[experience]}
        onChange={(next) => setExperience((next[0] as ExperienceLevel) || 'beginner')}
      />

      <Text className="mb-3 mt-8 text-base font-extrabold text-ink">{t('Usual distance')}</Text>
      <ChipSelect
        multi={false}
        options={DISTANCE_PRESETS_KM.map((km) => ({
          value: String(km),
          label: t('{0} km', [km]),
        }))}
        selected={[preferredDistance]}
        onChange={(next) => setPreferredDistance(next[0] ?? '5')}
      />

      <View className="mt-8 gap-3">
        <PrimaryButton label={t('Start running')} onPress={finish} loading={loading} />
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
