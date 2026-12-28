import { useState, type ReactNode } from 'react';
import { Alert, Linking, Pressable, Switch, Text, View } from 'react-native';
import { useClerk, useUser } from '@clerk/expo';
import { useHostedAuth } from '@clerk/expo/hosted-auth';
import { router } from 'expo-router';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Screen } from '@/components/Screen';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { useAuthStore } from '@/stores/authStore';
import { useSocialStore } from '@/stores/socialStore';
import type { PostVisibility } from '@/types';
import { useT } from '@/lib/i18n';

const VISIBILITY: { value: PostVisibility; label: string; hint: string }[] = [
  { value: 'public', label: 'Public', hint: 'Anyone on NomadRun' },
  { value: 'followers', label: 'Followers', hint: 'People who follow you' },
  { value: 'friends', label: 'Friends', hint: 'Accepted friends only' },
  { value: 'private', label: 'Only me', hint: 'Hidden from the feed' },
];

export default function SettingsScreen() {
  const t = useT();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { startHostedAuth } = useHostedAuth();
  const profile = useAuthStore((s) => s.profile);
  const sessionUserId = useAuthStore((s) => s.sessionUserId);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const clearLocalSession = useAuthStore((s) => s.clearLocalSession);
  const setMyPrivacy = useSocialStore((s) => s.setMyPrivacy);

  const [isPrivate, setIsPrivate] = useState(profile?.is_private ?? false);
  const [visibility, setVisibility] = useState<PostVisibility>(
    profile?.default_post_visibility ?? 'public',
  );
  const [busy, setBusy] = useState(false);

  const savePrivacy = async (nextPrivate: boolean, nextVisibility: PostVisibility) => {
    setIsPrivate(nextPrivate);
    setVisibility(nextVisibility);
    await updateProfile({
      is_private: nextPrivate,
      default_post_visibility: nextVisibility,
    });
    const meId = sessionUserId ?? profile?.id;
    if (meId) await setMyPrivacy(meId, nextPrivate);
  };

  const openPasswordReset = async () => {
    Alert.alert(
      t('Reset password'),
      t('Clerk sign-in handles forgot password / email codes. Continue to the secure sign-in page?'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Open'),
          onPress: async () => {
            try {
              setBusy(true);
              await startHostedAuth({ mode: 'sign-in' });
            } catch (e) {
              Alert.alert(
                t('Could not open'),
                e instanceof Error ? e.message : t('Try again from the welcome screen.'),
              );
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  const openManageAccount = async () => {
    const email = user?.primaryEmailAddress?.emailAddress;
    Alert.alert(
      t('Manage account'),
      email ? t('Signed in as {0}. Open Clerk’s account page to change email, password, or connected Google.', [email]) : t('Open Clerk’s account page to manage email, password, or Google.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Open Clerk'),
          onPress: async () => {
            try {
              setBusy(true);
              await startHostedAuth({ mode: 'sign-in' });
            } catch {
              const portal = process.env.EXPO_PUBLIC_CLERK_ACCOUNT_URL;
              if (portal) await Linking.openURL(portal);
              else Alert.alert(t('Unavailable'), t('Could not open account management.'));
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  const deleteAccount = () => {
    Alert.alert(
      t('Delete account?'),
      t('This removes your Clerk account and clears local NomadRun data on this device. This cannot be undone.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Delete'),
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              if (user) await user.delete();
            } catch (e) {
              Alert.alert(
                t('Delete failed'),
                e instanceof Error ? e.message : t('Could not delete. Check Clerk Dashboard allows user self-deletion.'),
              );
              setBusy(false);
              return;
            }

            // Account is already gone — never treat signOut noise as a failed delete.
            try {
              await signOut();
            } catch {
              // ignore
            }
            try {
              await clearLocalSession();
            } catch {
              // ignore
            }
            router.replace('/welcome');
            setBusy(false);
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{t('Settings')}</Text>
      <Text className="mt-2 text-muted">{t('Privacy, posts, and account basics.')}</Text>

      <Section title={t('Language')}>
        <LanguageSwitcher />
      </Section>

      <Section title={t('Privacy')}>
        <GlassSurface radius={16}>
        <View className="flex-row items-center justify-between px-4 py-4">
          <View className="flex-1 pr-3">
            <Text className="font-extrabold text-ink">{t('Private account')}</Text>
            <Text className="mt-1 text-xs text-muted">{t('New followers need approval-style friend requests before they get closer access.')}</Text>
          </View>
          <Switch
            value={isPrivate}
            onValueChange={(v) => void savePrivacy(v, visibility)}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.ink}
          />
        </View>
        </GlassSurface>
      </Section>

      <Section title={t('Default post audience')}>
        <Text className="mb-3 text-sm text-muted">{t('Used when you save a run. You can still change it per post.')}</Text>
        <View className="gap-2">
          {VISIBILITY.map((opt) => {
            const active = visibility === opt.value;
            return (
              <Pressable key={opt.value} onPress={() => void savePrivacy(isPrivate, opt.value)}>
              <GlassSurface radius={16} wash={active ? 'rgba(124,255,79,0.18)' : undefined}>
              <View className="px-4 py-3">
                <Text className="font-extrabold text-ink">{t(opt.label)}</Text>
                <Text className="mt-0.5 text-xs text-muted">{t(opt.hint)}</Text>
              </View>
              </GlassSurface>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title={t('Data we use')}>
        <GlassSurface radius={16}>
          <View className="gap-3 px-4 py-4">
            <Text className="text-sm leading-5 text-ink">{t('Account name and email are stored with Clerk so you can sign in.')}</Text>
            <Text className="text-sm leading-5 text-ink">{t('Location is used only while a run is in progress, including if the screen locks, so distance and route can be recorded.')}</Text>
            <Text className="text-sm leading-5 text-ink">{t('Photos you pick are used for your profile picture and banner.')}</Text>
            <Text className="text-sm leading-5 text-ink">{t('Motion sensors count your steps for today, runs, and challenges.')}</Text>
            <Text className="text-sm leading-5 text-ink">{t('Apple Health is read for steps and walking or running distance. NomadRun does not write health data.')}</Text>
          </View>
        </GlassSurface>
      </Section>

      <Section title={t('Account')}>
        <View className="gap-3">
          <PrimaryButton
            label={t('Forgot / reset password')}
            variant="ghost"
            loading={busy}
            onPress={openPasswordReset}
          />
          <PrimaryButton
            label={t('Manage email & Google')}
            variant="ghost"
            loading={busy}
            onPress={openManageAccount}
          />
          <PrimaryButton
            label={t('Log out')}
            variant="ghost"
            onPress={async () => {
              await signOut();
              await clearLocalSession();
              router.replace('/welcome');
            }}
          />
          <PrimaryButton
            label={t('Delete account')}
            variant="danger"
            loading={busy}
            onPress={deleteAccount}
          />
        </View>
      </Section>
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
