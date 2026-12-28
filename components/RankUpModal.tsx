import { Modal, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { RankBadge } from '@/components/RankBadge';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import type { RankTier } from '@/lib/ranks';
import { useT } from '@/lib/i18n';

type Props = {
  /** The new rank, or null to stay hidden. */
  rank: RankTier | null;
  onClose: () => void;
};

export function RankUpModal({ rank, onClose }: Props) {
  const t = useT();
  if (!rank) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: 'rgba(11,11,15,0.82)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Pressable onPress={(e) => e.stopPropagation()} className="w-full">
        <GlassSurface radius={24}>
        <View className="items-center px-6 py-8">
          <Text
            className="text-xs font-bold uppercase tracking-[3px]"
            style={{ color: rank.accent }}
          >{t('Rank up')}</Text>
          <View className="mt-5">
            <RankBadge rank={rank} size="xl" showLabel={false} />
          </View>
          <Text className="mt-4 text-center text-3xl font-black text-ink">{t(rank.title)}</Text>
          <Text className="mt-2 text-center text-sm text-muted">{t(rank.subtitle)}</Text>
          <Text className="mt-4 text-center text-sm leading-5 text-ink">{t('You passed {0} km.', [rank.minKm.toLocaleString('en-US')])}</Text>
          <View className="mt-6 w-full">
            <PrimaryButton
              label={t('Share story card')}
              onPress={() => {
                onClose();
                router.push('/share/rank');
              }}
            />
            <View className="mt-3">
              <PrimaryButton label={t('Let’s go')} variant="ghost" onPress={onClose} />
            </View>
          </View>
        </View>
        </GlassSurface>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
