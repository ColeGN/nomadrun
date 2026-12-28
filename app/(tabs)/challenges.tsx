import { useCallback, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ChallengeCard } from '@/components/ChallengeCard';
import { ShopDealCard } from '@/components/ShopDealCard';
import { Screen } from '@/components/Screen';
import { GlassChip } from '@/components/ui/GlassChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { shortDate } from '@/lib/format';
import { getJoinedProgress, useChallengeStore } from '@/stores/challengeStore';
import { useAuthStore } from '@/stores/authStore';
import { useT } from '@/lib/i18n';

const FILTERS = ['All', '3K', '5K', '10K', 'Half Marathon', 'Streak', 'Steps'] as const;

export default function ChallengesScreen() {
  const t = useT();
  const challenges = useChallengeStore((s) => s.challenges);
  const rewards = useChallengeStore((s) => s.rewards);
  const syncHealthProgress = useChallengeStore((s) => s.syncHealthProgress);
  const userId = useAuthStore((s) => s.sessionUserId) ?? 'demo-user';
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  useFocusEffect(
    useCallback(() => {
      void syncHealthProgress(userId);
    }, [syncHealthProgress, userId]),
  );

  const filtered = useMemo(() => {
    if (filter === 'All') return challenges.filter((c) => c.is_active);
    if (filter === '3K') {
      return challenges.filter((c) => (c.required_distance_meters ?? 0) === 3000);
    }
    return challenges.filter((c) => c.filter_tag === filter && c.is_active);
  }, [challenges, filter]);

  const unlocked = rewards.filter((r) => !r.is_redeemed);

  return (
    <Screen tabInset>
      <Text className="text-3xl font-black text-ink">{t('Challenges')}</Text>
      <Text className="mt-2 text-muted">{t('Each challenge is a shop deal — photo, discount badge, description. Finish it to unlock the QR.')}</Text>

      <View className="mt-5 flex-row flex-wrap gap-2">
        {FILTERS.map((f) => (
          <GlassChip key={f} label={t(f)} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </View>

      <View className="mt-6 gap-4">
        {filtered.length === 0 ? (
          <EmptyState title={t('No challenges')} subtitle={t('Try another filter.')} />
        ) : (
          filtered.map((c) => (
            <ChallengeCard
              key={c.id}
              challenge={c}
              progress={getJoinedProgress(c.id, userId)?.ratio ?? 0}
              participants={80 + c.title.length}
            />
          ))
        )}
      </View>

      {unlocked.length > 0 ? (
        <View className="mt-10">
          <Text className="mb-3 text-lg font-extrabold text-ink">{t('Unlocked QR')}</Text>
          <View className="gap-4">
            {unlocked.map((r) => (
              <ShopDealCard
                key={r.id}
                imageUrl={r.partner_image_url}
                title={t(r.reward_title)}
                description={
                  t(r.reward_description?.trim() ?? '') || t('Show QR at {0} to redeem.', [r.partner_name])
                }
                partnerName={r.partner_name}
                discountPercent={r.discount_percent}
                badgeLabel={r.discount_percent ? null : t('UNLOCKED')}
                footer={t('Expires {0} · {1}', [shortDate(r.expires_at), r.code])}
                onPress={() => router.push(`/reward/${r.id}`)}
              />
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
