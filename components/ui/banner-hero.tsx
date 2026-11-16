import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Image, StyleSheet, Text, View } from 'react-native';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/constants/theme';
import type { BannerMediaKind, BannerStyle } from '@/types';

const BANNER_VIDEO =
  'https://cdn.21st.dev/assets/mirror/08/087016656d54314ba07a3fd493f37c05a648544cd7b22137373ad7dd104a4340.mp4';

const POSTER =
  'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=1400&q=80';

const SCRIM = [0, 0.08, 0.18, 0.38, 0.62, 0.88];

type Props = {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  /** Stretch to the parent. Profile content sits on top of the film. */
  fill?: boolean;
  /** Film, solid dark, or a flat color. */
  appearance?: BannerStyle;
  /** Hex used when `appearance` is `color`. */
  color?: string | null;
  /** Photo or video used when `appearance` is `upload`. */
  mediaUri?: string | null;
  mediaKind?: BannerMediaKind | null;
  /** Absolutely positioned overlay. The banner itself stays relative. */
  children?: ReactNode;
};

/** Full-bleed video banner. The film fills the card; there is no device frame. */
export function BannerHero({
  eyebrow,
  title,
  subtitle,
  fill = false,
  appearance = 'film',
  color,
  mediaUri,
  mediaKind,
  children,
}: Props) {
  const uploadedVideo = appearance === 'upload' && mediaKind === 'video' && mediaUri ? mediaUri : null;
  const uploadedImage = appearance === 'upload' && mediaKind !== 'video' && mediaUri ? mediaUri : null;
  const playsFilm = appearance === 'film' || Boolean(uploadedVideo);
  const [reduced, setReduced] = useState(false);
  const scale = useSharedValue(1.04);

  const player = useVideoPlayer(BANNER_VIDEO, (video) => {
    video.loop = true;
    video.muted = true;
    video.audioMixingMode = 'mixWithOthers';
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });

  useEffect(() => {
    void player.replaceAsync(uploadedVideo ?? BANNER_VIDEO);
  }, [player, uploadedVideo]);

  useEffect(() => {
    if (!playsFilm) {
      player.pause();
      return;
    }
    if (status !== 'error') player.play();
    else player.pause();
  }, [playsFilm, player, status]);

  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (alive) setReduced(value);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (reduced) {
      scale.value = 1;
      return;
    }
    scale.value = withRepeat(
      withTiming(1.12, { duration: 9000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [reduced, scale]);

  const filmStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <View
      className="overflow-hidden bg-surface"
      style={
        fill
          ? { position: 'relative', flex: 1 }
          : {
              position: 'relative',
              height: 360,
              borderBottomLeftRadius: 28,
              borderBottomRightRadius: 28,
            }
      }
    >
      {playsFilm || uploadedImage ? (
        <Animated.View style={[StyleSheet.absoluteFill, filmStyle]}>
          <Image
            source={{ uri: uploadedImage ?? POSTER }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
          {playsFilm && status !== 'error' ? (
            <VideoView
              player={player}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              nativeControls={false}
              fullscreenOptions={{ enable: false }}
            />
          ) : null}
        </Animated.View>
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: appearance === 'dark' ? colors.bg : color || colors.bg },
          ]}
        />
      )}

      <View
        pointerEvents="none"
        style={
          fill && (appearance === 'film' || appearance === 'upload')
            ? [StyleSheet.absoluteFill, { backgroundColor: 'rgba(11,11,15,0.42)' }]
            : fill && appearance === 'color'
              ? [StyleSheet.absoluteFill, { backgroundColor: 'rgba(11,11,15,0.28)' }]
              : fill
                ? { position: 'absolute', width: 0, height: 0 }
                : { position: 'absolute', left: 0, right: 0, bottom: 0, height: 180 }
        }
      >
        {fill
          ? null
          : SCRIM.map((opacity) => (
              <View key={opacity} style={{ flex: 1, backgroundColor: `rgba(11,11,15,${opacity})` }} />
            ))}
      </View>

      {children ?? (
        <View className="absolute bottom-5 left-5 right-5">
          {eyebrow ? (
            <Text className="text-xs font-bold uppercase tracking-widest" style={{ color: colors.primary }}>
              {eyebrow}
            </Text>
          ) : null}
          {title ? <Text className="mt-1 text-4xl font-black text-ink">{title}</Text> : null}
          {subtitle ? (
            <Text className="mt-1 text-sm" style={{ color: 'rgba(244,245,247,0.8)' }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}
