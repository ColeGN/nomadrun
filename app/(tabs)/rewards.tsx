import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ShopDealCard } from '@/components/ShopDealCard';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { shortDate } from '@/lib/format';
import { useChallengeStore } from '@/stores/challengeStore';

export default function RewardsScreen() {
  const rewards = useChallengeStore((s) => s.rewards);
  const open = rewards.filter((r) => !r.is_redeemed);
  const used = rewards.filter((r) => r.is_redeemed);

  return (
    <Screen tabInset>
      <Text className="text-3xl font-black text-ink">Rewards</Text>
      <Text className="mt-2 text-muted">
        Your unlocked shop QRs. Finish a challenge on Home to earn a deal + XP.
      </Text>

      <Pressable onPress={() => router.push('/rail')} className="mt-5">
        <GlassSurface radius={24}>
          <View className="px-4 py-4">
            <Text className="text-xs font-bold uppercase tracking-widest text-primary">Shop</Text>
            <Text className="mt-1 text-lg font-black text-ink">The clothing rail</Text>
            <Text className="mt-1 text-sm text-muted">
              Brush the hangers, turn a piece, and open it to see the back.
            </Text>
          </View>
        </GlassSurface>
      </Pressable>

      <Text className="mb-3 mt-8 text-lg font-extrabold text-ink">Ready to redeem</Text>
      <View className="gap-4">
        {open.length === 0 ? (
          <EmptyState
            title="No rewards yet"
            subtitle="Complete a challenge from the Home feed."
          />
        ) : (
          open.map((r) => (
            <ShopDealCard
              key={r.id}
              imageUrl={r.partner_image_url}
              title={r.reward_title}
              description={
                r.reward_description?.trim() ||
                `Show your QR at ${r.partner_name} to redeem.`
              }
              partnerName={r.partner_name}
              discountPercent={r.discount_percent}
              badgeLabel={r.discount_percent ? null : 'UNLOCKED'}
              footer={`Expires ${shortDate(r.expires_at)} · ${r.code}`}
              onPress={() => router.push(`/reward/${r.id}`)}
            />
          ))
        )}
      </View>

      {used.length > 0 ? (
        <View className="mt-10">
          <Text className="mb-3 text-lg font-extrabold text-ink">Redeemed</Text>
          <View className="gap-4">
            {used.map((r) => (
              <ShopDealCard
                key={r.id}
                imageUrl={r.partner_image_url}
                title={r.reward_title}
                description={`Redeemed at ${r.partner_name}`}
                partnerName={r.partner_name}
                discountPercent={r.discount_percent}
                badgeLabel="USED"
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
