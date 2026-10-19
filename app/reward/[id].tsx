import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { Screen } from '@/components/Screen';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { shortDate } from '@/lib/format';
import { getSupabase } from '@/lib/supabase';
import { useChallengeStore } from '@/stores/challengeStore';

export default function RewardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const reward = useChallengeStore((s) => s.rewards.find((r) => r.id === id));

  if (!reward) {
    return (
      <Screen>
        <Text className="text-xl font-bold text-ink">Reward not found</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Text className="text-3xl font-black text-ink">{reward.reward_title}</Text>
      <Text className="mt-2 text-muted">{reward.partner_name}</Text>

      <View className="mt-8 items-center rounded-3xl border border-border bg-surface p-6">
        <QRCode value={reward.qr_payload} size={200} backgroundColor={colors.surface} color={colors.ink} />
        <Text className="mt-4 font-black tracking-widest text-primary">{reward.code}</Text>
        <Text className="mt-2 text-xs text-muted">
          {reward.is_redeemed ? 'Redeemed' : `Expires ${shortDate(reward.expires_at)}`}
        </Text>
      </View>

      <View className="mt-6 rounded-3xl border border-border bg-surface p-4">
        <Text className="font-extrabold text-ink">How to redeem</Text>
        <Text className="mt-2 text-sm leading-5 text-muted">
          1. Open this screen at the partner counter.{'\n'}
          2. Let staff scan the QR (or show the code).{'\n'}
          3. Staff marks it redeemed — single use only.
        </Text>
      </View>

      {!reward.is_redeemed ? (
        <View className="mt-6">
          <PrimaryButton
            label="Mark redeemed (partner demo)"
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
