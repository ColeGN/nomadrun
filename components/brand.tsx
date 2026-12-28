import { Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { BORDER_PATTERN_PATH, HORSE_PATH } from '@/components/brandArt';
import { fonts } from '@/constants/fonts';

/** Colors of the story card design, also used on the badges. */
export const brand = {
  gold: '#F2B632',
  cream: '#FBF5E8',
  ink: '#111111',
  red: '#C4261A',
} as const;

/** Horse head and "NomadRun". `size` is the text size. */
export function Wordmark({ size, color }: { size: number; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.53 }}>
      <Svg width={size * 2.63} height={size * 2.105} viewBox="0 0 120 96">
        <Path d={HORSE_PATH} fill={color} fillRule="evenodd" />
      </Svg>
      <Text style={{ color, fontFamily: fonts.wordmark, fontSize: size, letterSpacing: size * -0.03 }}>
        NomadRun
      </Text>
    </View>
  );
}

/** Mongolian border pattern between two lines, as wide as `width`. */
export function BorderPattern({ width, color }: { width: number; color: string }) {
  return (
    <Svg width={width} height={(width * 110) / 1080} viewBox="0 1230 1080 110" preserveAspectRatio="none">
      <Rect y={1230} width={1080} height={7} fill={color} />
      <Path d={BORDER_PATTERN_PATH} fill="none" stroke={color} strokeWidth={6.3} />
      <Rect y={1333} width={1080} height={7} fill={color} />
    </Svg>
  );
}
