import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
import { turnText, type RouteTurn, type TurnDirection } from '@/lib/directions';
import { formatMeters } from '@/lib/format';
import { useT } from '@/lib/i18n';

const ROTATION: Partial<Record<TurnDirection, number>> = {
  'slight left': -45,
  left: -90,
  'sharp left': -135,
  'slight right': 45,
  right: 90,
  'sharp right': 135,
  uturn: 180,
};

export function TurnIcon({ direction, size = 20 }: { direction?: TurnDirection; size?: number }) {
  if (direction === 'start') return <Ionicons name="play" size={size} color={colors.primary} />;
  if (direction === 'finish') return <Ionicons name="flag" size={size} color={colors.secondary} />;
  const rotate = `${(direction && ROTATION[direction]) ?? 0}deg`;
  return (
    <Ionicons name="arrow-up" size={size} color={colors.primary} style={{ transform: [{ rotate }] }} />
  );
}

type Props = {
  turns: RouteTurn[];
  selectedIndex?: number | null;
  onSelect?: (index: number) => void;
};

export function TurnList({ turns, selectedIndex, onSelect }: Props) {
  const t = useT();
  return (
    <>
      {turns.map((turn, i) => (
        <Pressable
          key={i}
          disabled={!onSelect || !turn.coordinate}
          onPress={() => onSelect?.(i)}
          accessibilityRole={onSelect ? 'button' : undefined}
          style={i === selectedIndex ? { backgroundColor: 'rgba(124,255,79,0.18)' } : undefined}
        >
          <View className="flex-row items-center gap-3 px-4 py-3">
            <Text className="w-7 font-black text-muted">{i + 1}</Text>
            <TurnIcon direction={turn.direction} />
            <View className="flex-1">
              <Text className="font-semibold text-ink">{turnText(turn, t)}</Text>
              {turn.distanceMeters > 0 ? (
                <Text className="mt-0.5 text-xs text-muted">{t('Then run {0}', [formatMeters(turn.distanceMeters)])}</Text>
              ) : null}
            </View>
            {turn.atMeters != null ? (
              <Text className="text-xs font-bold text-muted">{formatMeters(turn.atMeters)}</Text>
            ) : null}
          </View>
        </Pressable>
      ))}
    </>
  );
}
