import { Image, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { Screen } from '@/components/Screen';
import { BadgePill } from '@/components/ui/BadgePill';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { shortDate } from '@/lib/format';
import { getSupabase } from '@/lib/supabase';
import { useChallengeStore } from '@/stores/challengeStore';
import { useT } from '@/lib/i18n';

const FALLBACK =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=900&q=80';

export default function RewardDetailScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const reward = useChallengeStore((s) => s.rewards.find((r) => r.id === id));
  const challenge = useChallengeStore((s) =>
    reward ? s.challenges.find((c) => c.id === reward.challenge_id) : undefined,
  );

  if (!reward) {
    return (
      <Screen>
        <Text className="text-xl font-bold text-ink">{t('Reward not found')}</Text>
      </Screen>
    );
  }

  const image =
    reward.partner_image_url || challenge?.partner_image_url || FALLBACK;
  const discount = reward.discount_percent ?? challenge?.discount_percent ?? null;
  const badge =
    discount != null && discount > 0
      ? t('{0}% OFF', [discount])
      : reward.is_redeemed
        ? t('REDEEMED')
        : t('FREE');

  return (
    <Screen>
      <GlassSurface radius={24}>
        <View style={{ height: 220, position: 'relative' }}>
          <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} />
          <View className="absolute left-3 top-3">
            <BadgePill label={badge} tone="secondary" />
          </View>
        </View>
        <View className="px-4 py-4">
          <Text className="text-2xl font-black text-ink">{t(reward.reward_title)}</Text>
          <Text className="mt-1 text-muted">{reward.partner_name}</Text>
          <Text className="mt-3 text-sm leading-5 text-ink">
            {t(
              reward.reward_description ||
                challenge?.reward_description ||
                'Show this QR at the partner shop to redeem.',
            )}
          </Text>
        </View>
      </GlassSurface>

      <View className="mt-8">
      <GlassSurface radius={24}>
      <View className="items-center p-6">
        <QRCode value={reward.qr_payload} size={200} backgroundColor={colors.surface} color={colors.ink} />
        <Text className="mt-4 font-black tracking-widest text-primary">{reward.code}</Text>
        <Text className="mt-2 text-xs text-muted">
          {reward.is_redeemed ? t('Redeemed') : t('Expires {0}', [shortDate(reward.expires_at)])}
        </Text>
      </View>
      </GlassSurface>
      </View>

      <View className="mt-6">
      <GlassSurface radius={24}>
      <View className="p-4">
        <Text className="font-extrabold text-ink">{t('How to redeem')}</Text>
        <Text className="mt-2 text-sm leading-5 text-muted">{t('1. Open this screen at the partner counter.\n2. Let staff scan the QR (or show the code).\n3. Staff marks it redeemed — single use only.')}</Text>
      </View>
      </GlassSurface>
      </View>

      {!reward.is_redeemed ? (
        <View className="mt-6">
          <PrimaryButton
            label={t('Mark redeemed (partner demo)')}
            variant="secondary"
            onPress={async () => {
              const sb = getSupabase();
              if (sb) {
                await sb.rpc('redeem_reward', { p_code: reward.code });
              }
              useChallengeStore.setState((s) => ({
                rewards: s.rewards.map((r) =>
                  r.id === reward.id
                    ? { ...r, is_redeemed: true, redeemed_at: new Date().toISOString() }
                    : r,
                ),
              }));
            }}
          />
        </View>
      ) : null}
    </Screen>
  );
}
