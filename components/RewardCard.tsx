import { Pressable, Text } from 'react-native';
import { router } from 'expo-router';
import { BadgePill } from '@/components/ui/BadgePill';
import { shortDate } from '@/lib/format';
import type { Reward } from '@/types';

type Props = { reward: Reward };

export function RewardCard({ reward }: Props) {
  return (
    <Pressable
      onPress={() => router.push(`/reward/${reward.id}`)}
      className="rounded-3xl border border-border bg-surface p-4"
      style={reward.is_redeemed ? { opacity: 0.55 } : undefined}
    >
      <BadgePill
        label={reward.is_redeemed ? 'Redeemed' : 'Ready'}
        tone={reward.is_redeemed ? 'muted' : 'primary'}
      />
      <Text className="mt-2 text-lg font-extrabold text-ink">{reward.reward_title}</Text>
      <Text className="mt-1 text-sm text-muted">{reward.partner_name}</Text>
      <Text className="mt-2 text-xs font-semibold text-secondary">
        Expires {shortDate(reward.expires_at)} · {reward.code}
      </Text>
    </Pressable>
  );
}
