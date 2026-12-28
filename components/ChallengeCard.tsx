import { router } from 'expo-router';
import { ShopDealCard } from '@/components/ShopDealCard';
import { shortDate } from '@/lib/format';
import type { Challenge } from '@/types';
import { useT } from '@/lib/i18n';

type Props = {
  challenge: Challenge;
  progress?: number;
  participants?: number;
};

export function ChallengeCard({ challenge, progress = 0, participants = 0 }: Props) {
  const t = useT();
  const progressBit =
    progress > 0 ? t(' · {0}% done', [Math.round(Math.min(1, progress) * 100)]) : '';
  const peopleBit = participants ? t(' · {0} runners', [participants]) : '';
  const xpBit = ` · +${challenge.xp_reward || 100} XP`;

  return (
    <ShopDealCard
      imageUrl={challenge.partner_image_url}
      title={t(challenge.reward_title)}
      description={t(challenge.reward_description || challenge.description)}
      partnerName={challenge.partner_name}
      discountPercent={challenge.discount_percent}
      badgeLabel={challenge.discount_percent ? null : t('FREE')}
      footer={t('{0} · ends {1}{2}{3}{4}', [t(challenge.title), shortDate(challenge.end_date), xpBit, progressBit, peopleBit])}
      onPress={() => router.push(`/challenge/${challenge.id}`)}
    />
  );
}
