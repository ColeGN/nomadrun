import { router } from 'expo-router';
import { ShopDealCard } from '@/components/ShopDealCard';
import { shortDate } from '@/lib/format';
import type { Reward } from '@/types';
import { useT } from '@/lib/i18n';

type Props = { reward: Reward };

export function RewardCard({ reward }: Props) {
  const t = useT();
  const badgeLabel =
    reward.discount_percent != null && reward.discount_percent > 0
      ? null
      : reward.is_redeemed
        ? t('REDEEMED')
        : t('FREE');

  return (
    <ShopDealCard
      imageUrl={reward.partner_image_url}
      title={t(reward.reward_title)}
      description={
        t(reward.reward_description?.trim() ?? '') || t('Show your QR at {0} to redeem this reward.', [reward.partner_name])
      }
      partnerName={reward.partner_name}
      discountPercent={reward.discount_percent}
      badgeLabel={badgeLabel}
      footer={
        reward.is_redeemed ? t('Redeemed · {0}', [reward.code]) : t('Expires {0} · {1}', [shortDate(reward.expires_at), reward.code])
      }
      dimmed={reward.is_redeemed}
      onPress={() => router.push(`/reward/${reward.id}`)}
    />
  );
}
