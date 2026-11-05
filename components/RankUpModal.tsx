import { Modal, Pressable, Text, View } from 'react-native';
import { RankBadge } from '@/components/RankBadge';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { RANK_TIERS } from '@/lib/ranks';

type Props = {
  visible: boolean;
  rankId: string;
  title: string;
  onClose: () => void;
};

export function RankUpModal({ visible, rankId, title, onClose }: Props) {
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
        <Pressable
          onPress={(e) => e.stopPropagation()}
          className="w-full items-center rounded-3xl border px-6 py-8"
          style={{
            backgroundColor: colors.surface,
            borderColor: tier.accent,
          }}
        >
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
          >
            Rank up
          </Text>
          <View className="mt-5">
            <RankBadge rank={tier} size="lg" />
          </View>
          <Text className="mt-4 text-center text-3xl font-black text-ink">{title}</Text>
          <Text className="mt-2 text-center text-sm text-muted">{tier.subtitle}</Text>
          <Text className="mt-4 text-center text-sm leading-5 text-ink">
            New badge unlocked. Keep finishing challenges — the board notices.
          </Text>
          <View className="mt-6 w-full">
            <PrimaryButton label="Let’s go" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
