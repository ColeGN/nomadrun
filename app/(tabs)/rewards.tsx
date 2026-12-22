import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ShopDealCard } from '@/components/ShopDealCard';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { shortDate } from '@/lib/format';
import { useChallengeStore } from '@/stores/challengeStore';
import { useT } from '@/lib/i18n';

export default function RewardsScreen() {
  const t = useT();
  const rewards = useChallengeStore((s) => s.rewards);
  const open = rewards.filter((r) => !r.is_redeemed);
  const used = rewards.filter((r) => r.is_redeemed);

  return (
    <Screen tabInset>
      <Text className="text-3xl font-black text-ink">{t('Rewards')}</Text>
      <Text className="mt-2 text-muted">{t('Your unlocked shop QRs. Finish a challenge on Home to earn a deal + XP.')}</Text>

      <Pressable onPress={() => router.push('/rail')} className="mt-5">
        <GlassSurface radius={24}>
          <View className="px-4 py-4">
            <Text className="text-xs font-bold uppercase tracking-widest text-primary">{t('Shop')}</Text>
            <Text className="mt-1 text-lg font-black text-ink">{t('The clothing rail')}</Text>
            <Text className="mt-1 text-sm text-muted">{t('Tap a piece on the rail, then open it to see the back.')}</Text>
          </View>
        </GlassSurface>
      </Pressable>

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">{t('Ready to redeem')}</Text>
      <View className="gap-4">
        {open.length === 0 ? (
          <EmptyState
            title={t('No rewards yet')}
            subtitle={t('Complete a challenge from the Home feed.')}
          />
        ) : (
          open.map((r) => (
            <ShopDealCard
              key={r.id}
              imageUrl={r.partner_image_url}
              title={t(r.reward_title)}
              description={
                t(r.reward_description?.trim() ?? '') || t('Show your QR at {0} to redeem.', [r.partner_name])
              }
              partnerName={r.partner_name}
              discountPercent={r.discount_percent}
              badgeLabel={r.discount_percent ? null : t('UNLOCKED')}
              footer={t('Expires {0} · {1}', [shortDate(r.expires_at), r.code])}
              onPress={() => router.push(`/reward/${r.id}`)}
            />
          ))
        )}
      </View>

      {used.length > 0 ? (
        <View className="mt-10">
          <Text className="mb-3 text-lg font-extrabold text-ink">{t('Redeemed')}</Text>
          <View className="gap-4">
            {used.map((r) => (
              <ShopDealCard
                key={r.id}
                imageUrl={r.partner_image_url}
                title={t(r.reward_title)}
                description={t('Redeemed at {0}', [r.partner_name])}
                partnerName={r.partner_name}
                discountPercent={r.discount_percent}
                badgeLabel={t('USED')}
                footer={r.code}
                dimmed
                onPress={() => router.push(`/reward/${r.id}`)}
              />
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
