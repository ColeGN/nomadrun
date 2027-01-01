import { useState, type ReactNode } from 'react';
import { Alert, Image, Platform, Pressable, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import { router } from 'expo-router';
import { Avatar } from '@/components/Avatar';
import { Screen } from '@/components/Screen';
import { ChipSelect } from '@/components/ui/ChipSelect';
import { GlassChip } from '@/components/ui/GlassChip';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import {
  DISTANCE_PRESETS_KM,
  EXPERIENCE_OPTIONS,
  INTEREST_OPTIONS,
  RUN_TYPE_OPTIONS,
} from '@/lib/profileOptions';
import { useAuthStore } from '@/stores/authStore';
import type { BannerMediaKind, BannerStyle, ExperienceLevel, RunType } from '@/types';
import { useT } from '@/lib/i18n';

const BANNER_COLORS = ['#163024', '#1A2744', '#3B1D2A', '#123E3A', '#3A2A12', '#2A1840'];
const MAX_BANNER_VIDEO_MS = 20_000;
const MAX_BANNER_VIDEO_BYTES = 30 * 1024 * 1024;
const MAX_BANNER_EDGE = 1920;
const FILM_POSTER =
  'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=1400&q=80';

export default function EditProfileScreen() {
  const t = useT();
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
  const [weight, setWeight] = useState(profile?.weight_kg ? String(profile.weight_kg) : '');
  const [bannerStyle, setBannerStyle] = useState<BannerStyle>(profile?.banner_style ?? 'film');
  const [bannerColor, setBannerColor] = useState(profile?.banner_color ?? BANNER_COLORS[0]);
  const [bannerUri, setBannerUri] = useState(profile?.banner_media_uri ?? null);
  const [bannerKind, setBannerKind] = useState<BannerMediaKind | null>(
    profile?.banner_media_kind ?? null,
  );
  const [saving, setSaving] = useState(false);

  const pickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(t('Photos needed'), t('Allow photo access to set your profile picture.'));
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

  const pickBanner = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(t('Photos needed'), t('Allow photo access to set your banner.'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.85,
      videoExportPreset: ImagePicker.VideoExportPreset.MediumQuality,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset?.uri) return;
    const kind: BannerMediaKind = asset.type === 'video' || asset.type === 'pairedVideo' ? 'video' : 'image';
    if (kind === 'video') {
      const tooLong = (asset.duration ?? 0) > MAX_BANNER_VIDEO_MS;
      const edge = Math.max(asset.width, asset.height);
      const tooHeavy =
        (asset.fileSize ?? 0) > MAX_BANNER_VIDEO_BYTES ||
        (Platform.OS !== 'ios' && edge > MAX_BANNER_EDGE);
      if (tooLong || tooHeavy) {
        Alert.alert(
          tooLong ? t('Clip too long') : t('Video too large'),
          t('Choose a clip that is 20 seconds or shorter and not a full-resolution video. It loops behind the whole app.'),
        );
        return;
      }
    }
    setBannerUri(asset.uri);
    setBannerKind(kind);
    setBannerStyle('upload');
  };

  const save = async () => {
    const name = fullName.trim();
    if (!name) {
      Alert.alert(t('Name required'), t('Add a display name so others know who you are.'));
      return;
    }
    const weightKg = weight.trim() ? Number(weight.replace(',', '.')) : null;
    if (weightKg != null && !(weightKg >= 20 && weightKg <= 300)) {
      Alert.alert(t('Check your weight'), t('Enter your weight in kilograms, or leave it empty.'));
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
        weight_kg: weightKg,
        banner_style: bannerStyle,
        banner_color: bannerColor,
        banner_media_uri: bannerUri,
        banner_media_kind: bannerKind,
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
        <Text className="mt-3 text-sm font-semibold text-secondary" onPress={pickAvatar}>{t('Change photo')}</Text>
      </View>

      <Section title={t('Banner')}>
        <BannerPreview
          style={bannerStyle}
          color={bannerColor}
          uri={bannerUri}
          kind={bannerKind}
        />
        <View className="mt-3 flex-row gap-2">
          {(
            [
              ['film', 'Film'],
              ['dark', 'Dark'],
              ['upload', 'Mine'],
            ] as const
          ).map(([style, label]) => {
            const active = bannerStyle === style;
            return (
              <GlassChip
                key={style}
                label={t(label)}
                active={active}
                style={{ flex: 1 }}
                onPress={() => {
                  if (style !== 'upload') {
                    setBannerStyle(style);
                    return;
                  }
                  if (bannerUri) setBannerStyle('upload');
                  void pickBanner();
                }}
              />
            );
          })}
        </View>
        <Text className="mb-2 mt-4 text-xs font-semibold uppercase text-muted">{t('Color')}</Text>
        <View className="flex-row gap-2">
          {BANNER_COLORS.map((hex) => {
            const active = bannerStyle === 'color' && bannerColor === hex;
            return (
              <Pressable
                key={hex}
                onPress={() => {
                  setBannerColor(hex);
                  setBannerStyle('color');
                }}
                accessibilityLabel={t('Banner color {0}', [hex])}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: hex,
                  borderWidth: 2,
                  borderColor: active ? colors.ink : colors.border,
                }}
              />
            );
          })}
        </View>
        <Text className="mt-3 text-xs text-muted">{t('Film is the default clip. Dark and a color replace it. Mine uses a photo or video from your library.')}</Text>
      </Section>

      <Section title={t('About you')}>
        <Field label={t('Display name')} value={fullName} onChangeText={setFullName} />
        <Field
          label={t('Username')}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        <Field label={t('City')} value={city} onChangeText={setCity} />
        <Field
          label={t('Bio')}
          value={bio}
          onChangeText={setBio}
          multiline
          placeholder={t('What keeps you lacing up?')}
        />
        <Field
          label={t('Weight (kg)')}
          value={weight}
          onChangeText={setWeight}
          keyboardType="numeric"
          placeholder={t('Only used to work out calories')}
        />
      </Section>

      <Section title={t('Interests')}>
        <ChipSelect
          options={INTEREST_OPTIONS.map((i) => ({ value: i, label: t(i) }))}
          selected={interests}
          onChange={setInterests}
        />
      </Section>

      <Section title={t('Preferred run types')}>
        <ChipSelect
          options={RUN_TYPE_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
          selected={runTypes}
          onChange={(next) => setRunTypes(next as RunType[])}
        />
      </Section>

      <Section title={t('Experience')}>
        <ChipSelect
          multi={false}
          options={EXPERIENCE_OPTIONS.map((o) => ({
            value: o.value,
            label: t(o.label),
            hint: t(o.hint),
          }))}
          selected={[experience]}
          onChange={(next) => setExperience((next[0] as ExperienceLevel) || 'beginner')}
        />
      </Section>

      <Section title={t('Goals')}>
        <Text className="mb-2 text-xs font-semibold uppercase text-muted">{t('Usual distance (km)')}</Text>
        <ChipSelect
          multi={false}
          options={DISTANCE_PRESETS_KM.map((km) => ({
            value: String(km),
            label: t('{0} km', [km]),
          }))}
          selected={[preferredDistance]}
          onChange={(next) => setPreferredDistance(next[0] ?? '5')}
        />
        <View className="mt-4">
          <Field
            label={t('Weekly goal (km)')}
            value={weeklyGoal}
            onChangeText={setWeeklyGoal}
            keyboardType="numeric"
          />
        </View>
      </Section>

      <View className="mt-6 gap-3">
        <PrimaryButton label={t('Save profile')} onPress={save} loading={saving} />
        <PrimaryButton label={t('Cancel')} variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

function BannerPreview({
  style,
  color,
  uri,
  kind,
}: {
  style: BannerStyle;
  color: string;
  uri: string | null;
  kind: BannerMediaKind | null;
}) {
  return (
    <View className="overflow-hidden rounded-3xl" style={{ height: 168, backgroundColor: colors.bg }}>
      {style === 'dark' || style === 'color' ? (
        <View style={{ flex: 1, backgroundColor: style === 'dark' ? colors.bg : color }} />
      ) : style === 'upload' && kind === 'video' && uri ? (
        <BannerVideo key={uri} uri={uri} />
      ) : (
        <Image
          source={{ uri: style === 'upload' && uri ? uri : FILM_POSTER }}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      )}
    </View>
  );
}

function BannerVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (video) => {
    video.loop = true;
    video.muted = true;
    video.audioMixingMode = 'mixWithOthers';
    video.play();
  });

  return (
    <VideoView
      player={player}
      style={{ width: '100%', height: '100%' }}
      contentFit="cover"
      nativeControls={false}
      fullscreenOptions={{ enable: false }}
    />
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
      <GlassSurface radius={16}>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={colors.muted}
        multiline={props.multiline}
        autoCapitalize={props.autoCapitalize ?? 'sentences'}
        keyboardType={props.keyboardType ?? 'default'}
        className="px-4 py-3 text-ink"
        style={{
          color: colors.ink,
          minHeight: props.multiline ? 96 : undefined,
          textAlignVertical: props.multiline ? 'top' : 'center',
        }}
      />
      </GlassSurface>
    </View>
  );
}
