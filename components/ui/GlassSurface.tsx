import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

type Props = {
  children: ReactNode;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  /** Extra tint for a selected row. No stroke. */
  wash?: string;
};

/**
 * Frosted surface. The blur samples whatever is behind it, so the panel
 * picks up the banner color instead of painting a fixed fill.
 */
export function GlassSurface({ children, radius = 24, style, wash }: Props) {
  return (
    <BlurView
      intensity={40}
      tint="systemThinMaterialDark"
      blurMethod="dimezisBlurView"
      style={[{ overflow: 'hidden', borderRadius: radius }, style]}
    >
      <View style={{ backgroundColor: wash ?? 'rgba(255,255,255,0.08)' }}>{children}</View>
    </BlurView>
  );
}
