import { Modal, Pressable, Text, View } from 'react-native';
import { RankBadge } from '@/components/RankBadge';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { RANK_TIERS } from '@/lib/ranks';
import { useT } from '@/lib/i18n';

type Props = {
  visible: boolean;
  rankId: string;
  title: string;
  onClose: () => void;
};

export function RankUpModal({ visible, rankId, title, onClose }: Props) {
  const t = useT();
  const tier = RANK_TIERS.find((t) => t.id === rankId) ?? RANK_TIERS[0];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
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
          <View
            style={{
              position: 'absolute',
              top: -20,
              width: 160,
              height: 160,
              borderRadius: 80,
              backgroundColor: tier.glow,
            }}
          />
          <Text
            className="text-xs font-bold uppercase tracking-[3px]"
            style={{ color: tier.accent }}
          >{t('Rank up')}</Text>
          <View className="mt-5">
            <RankBadge rank={tier} size="lg" />
          </View>
          <Text className="mt-4 text-center text-3xl font-black text-ink">{title}</Text>
          <Text className="mt-2 text-center text-sm text-muted">{t(tier.subtitle)}</Text>
          <Text className="mt-4 text-center text-sm leading-5 text-ink">{t('New badge unlocked. Keep finishing challenges — the board notices.')}</Text>
          <View className="mt-6 w-full">
            <PrimaryButton label={t('Let’s go')} onPress={onClose} />
          </View>
        </View>
        </GlassSurface>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
