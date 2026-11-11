import { router } from 'expo-router';
import { ShopDealCard } from '@/components/ShopDealCard';
import { shortDate } from '@/lib/format';
import type { Challenge } from '@/types';

type Props = {
  challenge: Challenge;
  progress?: number;
  participants?: number;
};

export function ChallengeCard({ challenge, progress = 0, participants = 0 }: Props) {
  const progressBit =
    progress > 0 ? ` · ${Math.round(Math.min(1, progress) * 100)}% done` : '';
  const peopleBit = participants ? ` · ${participants} runners` : '';
  const xpBit = ` · +${challenge.xp_reward || 100} XP`;

  return (
    <ShopDealCard
      imageUrl={challenge.partner_image_url}
      title={challenge.reward_title}
      description={challenge.reward_description || challenge.description}
      partnerName={challenge.partner_name}
      discountPercent={challenge.discount_percent}
      badgeLabel={challenge.discount_percent ? null : 'FREE'}
      footer={`${challenge.title} · ends ${shortDate(challenge.end_date)}${xpBit}${progressBit}${peopleBit}`}
      onPress={() => router.push(`/challenge/${challenge.id}`)}
    />
  );
}
