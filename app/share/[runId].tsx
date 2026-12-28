import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, Linking, PixelRatio, Platform, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { StoryCard, type StoryKind, type StoryRun, type StoryRunner } from '@/components/StoryCard';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { decodePolyline, elevationGain } from '@/lib/geo';
import { useT } from '@/lib/i18n';
import { rankFromKm } from '@/lib/ranks';
import { DEMO_FEED } from '@/lib/seed';
import { useAuthStore } from '@/stores/authStore';
import { useRunStore, useTotalKm } from '@/stores/runStore';
import { useSocialStore } from '@/stores/socialStore';

/** Instagram stories are 1080 × 1920 pixels. The card is drawn at that size and only looks smaller on screen. */
const CARD_WIDTH = 1080 / PixelRatio.get();
const CARD_HEIGHT = 1920 / PixelRatio.get();

const KINDS: { value: StoryKind; label: string }[] = [
  { value: 'route', label: 'Route' },
  { value: 'horse', label: 'Horse' },
  { value: 'photo', label: 'Photo' },
  { value: 'rank', label: 'Rank' },
];

/** The run and who ran it. The id `rank` shares only the rank. */
function useStory(id: string | undefined): { run?: StoryRun; runner: StoryRunner; photoUri?: string } | null {
  const own = useRunStore((s) => s.history.find((r) => r.id === id));
  const profile = useAuthStore((s) => s.profile);
  const totalKm = useTotalKm();
  const getRunner = useSocialStore((s) => s.getRunner);

  return useMemo(() => {
    const me = { name: profile?.full_name?.split(' ')[0] || 'Nomad', totalKm };
    if (id === 'rank') return { runner: me };
    if (own) {
      return {
        runner: me,
        photoUri: own.photoUri,
        run: {
          title: own.title,
          date: own.startedAt,
          distanceMeters: own.distanceMeters,
          durationSeconds: own.durationSeconds,
          paceSecondsPerKm: own.averagePaceSecondsPerKm,
          bestPaceSecondsPerKm: own.bestPaceSecondsPerKm,
          climbMeters: elevationGain(own.gpsPoints),
          route: own.gpsPoints.length > 1 ? own.gpsPoints : decodePolyline(own.routePolyline),
        },
      };
    }
    const post = DEMO_FEED.find((p) => p.id === id);
    if (!post) return null;
    return {
      runner: { name: post.profiles?.full_name ?? 'Nomad', totalKm: getRunner(post.user_id)?.total_km ?? 0 },
      run: {
        title: post.title,
        date: post.started_at,
        distanceMeters: post.distance_meters,
        durationSeconds: post.duration_seconds,
        paceSecondsPerKm: post.average_pace_seconds_per_km,
        bestPaceSecondsPerKm: post.best_pace_seconds_per_km,
        climbMeters: post.elevation_gain_meters ?? null,
        route: decodePolyline(post.route_polyline),
      },
    };
  }, [id, own, profile?.full_name, totalKm, getRunner]);
}

export default function ShareScreen() {
  const t = useT();
  const { runId, from } = useLocalSearchParams<{ runId: string; from?: string }>();
  const story = useStory(runId);
  const card = useRef<ComponentRef<typeof View>>(null);
  const [picked, setPicked] = useState<StoryKind | null>(null);
  const [pickedPhoto, setPickedPhoto] = useState<string | null>(null);
  const [readyKey, setReadyKey] = useState('');
  const [busy, setBusy] = useState<'share' | 'save' | null>(null);
  const [saved, setSaved] = useState(false);
  const [space, setSpace] = useState({ width: 0, height: 0 });

  const available = KINDS.filter(({ value }) => {
    if (value === 'rank') return Boolean(story && rankFromKm(story.runner.totalKm));
    if (value === 'route') return (story?.run?.route.length ?? 0) > 1;
    return Boolean(story?.run);
  });
  const kind = picked ?? available[0]?.value;
  const photoUri = pickedPhoto ?? story?.photoUri ?? null;

  // Loading a different picture makes the card not ready again.
  const pictureKey = `${kind}:${kind === 'photo' ? photoUri : ''}`;
  const onReady = useCallback(() => setReadyKey(pictureKey), [pictureKey]);
  const ready = readyKey === pictureKey;

  // After saving a run, going back would reopen the finished run.
  const close = () => (from === 'run' || !router.canGoBack() ? router.replace('/(tabs)') : router.back());

  if (!story || !kind) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: 20 }}>
        <Text className="text-xl font-bold text-ink">{t('Nothing to share')}</Text>
        <View className="mt-6">
          <PrimaryButton label={t('Close')} onPress={close} />
        </View>
      </SafeAreaView>
    );
  }

  const choosePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!result.canceled) {
      setSaved(false);
      setPickedPhoto(result.assets[0].uri);
    }
  };

  const withPicture = async (action: 'share' | 'save', use: (uri: string) => Promise<void>) => {
    try {
      setBusy(action);
      await use(
        await captureRef(card, { format: 'png', quality: 1, width: CARD_WIDTH, height: CARD_HEIGHT }),
      );
    } catch (e) {
      console.warn('NomadRun could not make the story picture', e);
      Alert.alert(t('That did not work'), t('Please try again.'));
    } finally {
      setBusy(null);
    }
  };

  /** Adds the picture to Photos once. False when the runner did not allow it. */
  const addToPhotos = async (uri: string) => {
    if (saved) return true;
    // Loaded here so an app built before this was added can still open the screen.
    const { Asset, requestPermissionsAsync } =
      require('expo-media-library') as typeof import('expo-media-library');
    if (!(await requestPermissionsAsync(true)).granted) return false;
    await Asset.create(uri);
    setSaved(true);
    return true;
  };

  const shareMenu = (uri: string) =>
    Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: t('Share to Instagram Stories') });

  const share = () =>
    withPicture('share', async (uri) => {
      // Instagram is often missing from the iPhone share menu when it is given a file,
      // so there the story goes through Photos instead.
      const inPhotos = Platform.OS === 'ios' && (await addToPhotos(uri).catch(() => false));
      if (!inPhotos) return shareMenu(uri);
      Alert.alert(
        t('Your story is in Photos'),
        t('In Instagram, open the gallery at the bottom left and pick the newest picture.'),
        [
          { text: t('Cancel'), style: 'cancel' },
          {
            text: t('Open Instagram'),
            // Fails when Instagram is not installed.
            onPress: () => void Linking.openURL('instagram://story-camera').catch(() => shareMenu(uri)),
          },
        ],
      );
    });

  const save = () =>
    withPicture('save', async (uri) => {
      if (await addToPhotos(uri)) return;
      Alert.alert(t('Photos needed'), t('Allow NomadRun to add photos in Settings to save your story.'));
    });

  const scale = Math.min(space.width / CARD_WIDTH, space.height / CARD_HEIGHT);
  const needsPhoto = kind === 'photo' && !photoUri;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16 }} edges={['top', 'bottom']}>
      <View className="flex-row items-center justify-between pb-3 pt-4">
        <Text className="text-3xl font-black text-ink">{t(story.run ? 'Share your run' : 'Share your rank')}</Text>
        <Pressable onPress={close} hitSlop={12} accessibilityRole="button">
          <Text className="text-lg font-extrabold text-primary">{t('Close')}</Text>
        </Pressable>
      </View>

      <View
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        onLayout={(e) => setSpace(e.nativeEvent.layout)}
      >
        {scale > 0 ? (
          <Pressable
            disabled={kind !== 'photo'}
            onPress={choosePhoto}
            style={{
              width: CARD_WIDTH * scale,
              height: CARD_HEIGHT * scale,
              borderRadius: 18,
              overflow: 'hidden',
            }}
          >
            <View style={{ transform: [{ scale }], transformOrigin: 'top left', width: CARD_WIDTH, height: CARD_HEIGHT }}>
              <View ref={card} collapsable={false}>
                <StoryCard
                  key={pictureKey}
                  kind={kind}
                  width={CARD_WIDTH}
                  runner={story.runner}
                  run={story.run}
                  photoUri={photoUri}
                  onReady={onReady}
                />
              </View>
            </View>
          </Pressable>
        ) : null}
      </View>

      {available.length > 1 ? (
        <View className="mt-3 flex-row gap-2">
          {available.map(({ value, label }) => {
            const active = value === kind;
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setSaved(false);
                  setPicked(value);
                }}
                style={{
                  flex: 1,
                  minHeight: 46,
                  borderRadius: 23,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? colors.primary : 'rgba(255,255,255,0.14)',
                }}
              >
                <Text style={{ color: active ? colors.bg : colors.ink, fontSize: 15, fontWeight: '800' }}>
                  {t(label)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View className="mb-2 mt-3 gap-3">
        {needsPhoto ? (
          <PrimaryButton label={t('Choose a photo')} onPress={choosePhoto} />
        ) : (
          <>
            <PrimaryButton
              label={t('Instagram story')}
              loading={busy === 'share'}
              disabled={!ready || busy !== null}
              onPress={share}
            />
            <PrimaryButton
              label={saved ? t('Saved to Photos') : t('Save picture')}
              variant="ghost"
              loading={busy === 'save'}
              disabled={!ready || busy !== null || saved}
              onPress={save}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
