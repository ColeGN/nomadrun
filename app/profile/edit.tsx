import { useState, type ReactNode } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { Screen } from '@/components/Screen';
import { ChipSelect } from '@/components/ui/ChipSelect';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import {
  DISTANCE_PRESETS_KM,
  EXPERIENCE_OPTIONS,
  INTEREST_OPTIONS,
  RUN_TYPE_OPTIONS,
} from '@/lib/profileOptions';
import { useAuthStore } from '@/stores/authStore';
import type { ExperienceLevel, RunType } from '@/types';

export default function EditProfileScreen() {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [city, setCity] = useState(profile?.city ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? null);
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [runTypes, setRunTypes] = useState<RunType[]>(profile?.preferred_run_types ?? ['easy']);
  const [experience, setExperience] = useState<ExperienceLevel>(
    profile?.experience_level ?? 'beginner',
  );
  const [preferredDistance, setPreferredDistance] = useState(
    String(profile?.preferred_distance_km ?? 5),
  );
  const [weeklyGoal, setWeeklyGoal] = useState(String(profile?.weekly_goal_km ?? 25));
  const [saving, setSaving] = useState(false);

  const pickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Photos needed', 'Allow photo access to set your profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setAvatarUrl(result.assets[0].uri);
    }
  };

  const save = async () => {
    const name = fullName.trim();
    if (!name) {
      Alert.alert('Name required', 'Add a display name so others know who you are.');
      return;
    }
    try {
      setSaving(true);
      const cleanUsername =
        username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_') ||
        name.toLowerCase().replace(/\s+/g, '_');
      await updateProfile({
        full_name: name,
        username: cleanUsername,
        city: city.trim() || 'Ulaanbaatar',
        bio: bio.trim(),
        avatar_url: avatarUrl,
        interests,
        preferred_run_types: runTypes.length ? runTypes : ['easy'],
        experience_level: experience,
        preferred_distance_km: Number(preferredDistance) || 5,
        weekly_goal_km: Number(weeklyGoal) || 25,
      });
      router.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View className="items-center py-2">
        <Avatar
          uri={avatarUrl}
          name={fullName || 'Runner'}
          size={104}
          editable
          onPress={pickAvatar}
        />
        <Text className="mt-3 text-sm font-semibold text-secondary" onPress={pickAvatar}>
          Change photo
        </Text>
      </View>

      <Section title="About you">
        <Field label="Display name" value={fullName} onChangeText={setFullName} />
        <Field
          label="Username"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        <Field label="City" value={city} onChangeText={setCity} />
        <Field
          label="Bio"
          value={bio}
          onChangeText={setBio}
          multiline
          placeholder="What keeps you lacing up?"
        />
      </Section>

      <Section title="Interests">
        <ChipSelect
          options={INTEREST_OPTIONS.map((i) => ({ value: i, label: i }))}
          selected={interests}
          onChange={setInterests}
        />
      </Section>

      <Section title="Preferred run types">
        <ChipSelect
          options={RUN_TYPE_OPTIONS}
          selected={runTypes}
          onChange={(next) => setRunTypes(next as RunType[])}
        />
      </Section>

      <Section title="Experience">
        <ChipSelect
          multi={false}
          options={EXPERIENCE_OPTIONS.map((o) => ({
            value: o.value,
            label: o.label,
            hint: o.hint,
          }))}
          selected={[experience]}
          onChange={(next) => setExperience((next[0] as ExperienceLevel) || 'beginner')}
        />
      </Section>

      <Section title="Goals">
        <Text className="mb-2 text-xs font-semibold uppercase text-muted">
          Usual distance (km)
        </Text>
        <ChipSelect
          multi={false}
          options={DISTANCE_PRESETS_KM.map((km) => ({
            value: String(km),
            label: `${km} km`,
          }))}
          selected={[preferredDistance]}
          onChange={(next) => setPreferredDistance(next[0] ?? '5')}
        />
        <View className="mt-4">
          <Field
            label="Weekly goal (km)"
            value={weeklyGoal}
            onChangeText={setWeeklyGoal}
            keyboardType="numeric"
          />
        </View>
      </Section>

      <View className="mt-6 gap-3">
        <PrimaryButton label="Save profile" onPress={save} loading={saving} />
        <PrimaryButton label="Cancel" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mt-8">
      <Text className="mb-3 text-lg font-extrabold text-ink">{title}</Text>
      {children}
    </View>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
  autoCapitalize?: 'none' | 'sentences';
  keyboardType?: 'default' | 'numeric';
}) {
  return (
    <View className="mb-3">
      <Text className="mb-2 text-xs font-semibold uppercase text-muted">{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={colors.muted}
        multiline={props.multiline}
        autoCapitalize={props.autoCapitalize ?? 'sentences'}
        keyboardType={props.keyboardType ?? 'default'}
        className="rounded-2xl border border-border bg-surface px-4 py-3 text-ink"
        style={{
          color: colors.ink,
          minHeight: props.multiline ? 96 : undefined,
          textAlignVertical: props.multiline ? 'top' : 'center',
        }}
      />
    </View>
  );
}
