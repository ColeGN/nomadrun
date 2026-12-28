import { router } from 'expo-router';
import { OfferCarousel } from '@/components/ui/offer-carousel';
import { shortDate } from '@/lib/format';
import { useT } from '@/lib/i18n';
import type { Challenge } from '@/types';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=900&q=80';

type Props = {
  challenges: Challenge[];
  /** 0 to 1 for a joined challenge. */
  progressOf: (challengeId: string) => number;
};

export function ChallengeDeals({ challenges, progressOf }: Props) {
  const t = useT();
  return (
    <OfferCarousel
      offers={challenges.map((c) => {
        const discount = c.discount_percent ? t('{0}% OFF', [c.discount_percent]) : t('FREE');
        const xp = `+${c.xp_reward || 100} XP`;
        const progress = Math.round(Math.min(1, progressOf(c.id)) * 100);
        return {
          id: c.id,
          imageSrc: c.partner_image_url || FALLBACK_IMAGE,
          tag: `${discount} · ${t(c.title)}`,
          title: t(c.reward_title),
          description: t(c.reward_description || c.description),
          brandLogoSrc: c.partner_logo_url,
          brandName: c.partner_name,
          note:
            progress > 0
              ? `${xp}${t(' · {0}% done', [progress])}`
              : t('{0} · until {1}', [xp, shortDate(c.end_date)]),
          onPress: () => router.push(`/challenge/${c.id}`),
        };
      })}
    />
  );
}
