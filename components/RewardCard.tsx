import { router } from 'expo-router';
import { ShopDealCard } from '@/components/ShopDealCard';
import { shortDate } from '@/lib/format';
import type { Reward } from '@/types';

type Props = { reward: Reward };

export function RewardCard({ reward }: Props) {
  const badgeLabel =
    reward.discount_percent != null && reward.discount_percent > 0
      ? null
      : reward.is_redeemed
        ? 'REDEEMED'
        : 'FREE';

  return (
    <ShopDealCard
      imageUrl={reward.partner_image_url}
      title={reward.reward_title}
      description={
        reward.reward_description?.trim() ||
        `Show your QR at ${reward.partner_name} to redeem this reward.`
      }
      partnerName={reward.partner_name}
      discountPercent={reward.discount_percent}
      badgeLabel={badgeLabel}
      footer={
        reward.is_redeemed
          ? `Redeemed · ${reward.code}`
          : `Expires ${shortDate(reward.expires_at)} · ${reward.code}`
      }
      dimmed={reward.is_redeemed}
      onPress={() => router.push(`/reward/${reward.id}`)}
    />
  );
}
