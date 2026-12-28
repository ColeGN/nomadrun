import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { colors } from '@/constants/theme';
import { useT } from '@/lib/i18n';

export default function TabsLayout() {
  const t = useT();
  return (
    <Tabs
      screenOptions={() => {
        return {
          headerShown: false,
          sceneStyle: { backgroundColor: 'transparent' },
          tabBarStyle: {
            position: 'absolute',
            backgroundColor: 'transparent',
            borderTopWidth: 0,
            elevation: 0,
            height: 88,
            paddingTop: 8,
          },
          tabBarBackground: () => (
            <BlurView
              intensity={40}
              tint="systemThinMaterialDark"
              blurMethod="dimezisBlurView"
              style={{
                flex: 1,
                backgroundColor: 'rgba(255,255,255,0.08)',
              }}
            />
          ),
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        };
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('Home'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={(color as string) || colors.muted} />
          ),
        }}
      />
      <Tabs.Screen
        name="community"
        options={{
          title: t('Community'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people-outline" size={size} color={(color as string) || colors.muted} />
          ),
        }}
      />
      <Tabs.Screen
        name="rewards"
        options={{
          title: t('Rewards'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="qr-code-outline" size={size} color={(color as string) || colors.muted} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('Profile'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={(color as string) || colors.muted} />
          ),
        }}
      />
      <Tabs.Screen
        name="challenges"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
