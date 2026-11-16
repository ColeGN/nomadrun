import type { ReactNode } from 'react';
import { View } from 'react-native';
import { BannerHero } from '@/components/ui/banner-hero';
import { useAuthStore } from '@/stores/authStore';

/** One profile banner behind the whole app, so every screen shares it. */
export function AppBanner({ children }: { children: ReactNode }) {
  const profile = useAuthStore((s) => s.profile);

  return (
    <BannerHero
      fill
      appearance={profile?.banner_style ?? 'film'}
      color={profile?.banner_color}
      mediaUri={profile?.banner_media_uri}
      mediaKind={profile?.banner_media_kind}
    >
      <View style={{ flex: 1 }}>{children}</View>
    </BannerHero>
  );
}
