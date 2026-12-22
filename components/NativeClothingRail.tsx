import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CLOTHING_RAIL, type ClothingPiece } from '@/components/clothingRailCatalog';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors } from '@/constants/theme';
import { useT } from '@/lib/i18n';

const SIDE_W = 92;
const FRONT_W = 156;
const PIECE_H = 300;

type Props = {
  onBack: () => void;
};

export function NativeClothingRail({ onBack }: Props) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [active, setActive] = useState<number | null>(null);
  const [open, setOpen] = useState<ClothingPiece | null>(null);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || open) return;
    const timer = setInterval(() => {
      setActive((current) => (current == null ? 0 : (current + 1) % CLOTHING_RAIL.length));
    }, 2600);
    return () => clearInterval(timer);
  }, [playing, open]);

  useEffect(() => {
    if (active == null) return;
    scrollRef.current?.scrollTo({ x: Math.max(0, active * (SIDE_W + 8) - 48), animated: true });
  }, [active]);

  const current = active == null ? null : CLOTHING_RAIL[active];

  function choose(index: number) {
    setPlaying(false);
    if (active === index) {
      setOpen(CLOTHING_RAIL[index] ?? null);
      return;
    }
    setActive(index);
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.back} accessibilityRole="button">
          <Text style={styles.backLabel}>{t('Back')}</Text>
        </Pressable>
        <Text style={styles.eyebrow}>{t('New season · Ten pieces on the rail')}</Text>
      </View>

      <Text style={styles.heading}>{t('A clothing rail you can handle, right in the app.')}</Text>

      <View style={[styles.stage, { minHeight: Math.min(420, height * 0.48) }]}>
        <View style={styles.rail} />
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {CLOTHING_RAIL.map((piece, index) => {
            const turned = active === index;
            const uri = turned ? piece.image : (piece.sideImage ?? piece.image);
            return (
              <Pressable
                key={piece.id}
                onPress={() => choose(index)}
                accessibilityRole="button"
                accessibilityLabel={t(piece.name)}
                style={[styles.piece, { width: turned ? FRONT_W : SIDE_W }]}
              >
                <View style={styles.hook} />
                <Image source={{ uri }} style={styles.photo} resizeMode="contain" />
                {piece.tag ? (
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>{piece.tag}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={[styles.caption, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Text style={styles.captionTitle}>{t(current ? current.name : 'Brush the rail')}</Text>
        <Text style={styles.captionBody}>
          {t(
            current?.description ??
              'Tap a piece to turn it around. Tap it again to see the back.',
          )}
        </Text>
        <View style={styles.action}>
          <PrimaryButton
            label={t('Shop the edit')}
            onPress={() => {
              setPlaying(false);
              const piece = current ?? CLOTHING_RAIL[0];
              if (!current) setActive(0);
              setOpen(piece ?? null);
            }}
          />
        </View>
      </View>

      <PieceDetail piece={open} onClose={() => setOpen(null)} />
    </View>
  );
}

function PieceDetail({ piece, onClose }: { piece: ClothingPiece | null; onClose: () => void }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [face, setFace] = useState<'front' | 'back'>('front');

  useEffect(() => {
    setFace('front');
  }, [piece?.id]);

  const uri = piece ? (face === 'back' ? (piece.backImage ?? piece.image) : piece.image) : undefined;

  return (
    <Modal visible={piece != null} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={[styles.detail, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        <Pressable onPress={onClose} style={styles.close} accessibilityRole="button">
          <Text style={styles.closeLabel}>{t('Close')}</Text>
        </Pressable>
        {uri ? <Image source={{ uri }} style={styles.detailPhoto} resizeMode="contain" /> : null}
        {piece ? (
          <View style={styles.detailCopy}>
            {piece.tag ? <Text style={styles.detailPrice}>{piece.tag}</Text> : null}
            <Text style={styles.detailTitle}>{t(piece.name)}</Text>
            {piece.description ? <Text style={styles.detailBody}>{t(piece.description)}</Text> : null}
            {piece.details && piece.details.length > 0 ? (
              <View style={styles.chips}>
                {piece.details.map((detail) => (
                  <View key={detail} style={styles.chip}>
                    <Text style={styles.chipText}>{t(detail)}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <View style={styles.faces}>
              <Pressable onPress={() => setFace('front')} style={styles.face}>
                <Text style={[styles.faceText, face === 'front' && styles.faceOn]}>{t('Front')}</Text>
              </Pressable>
              <Pressable onPress={() => setFace('back')} style={styles.face}>
                <Text style={[styles.faceText, face === 'back' && styles.faceOn]}>{t('Back|side')}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 8, gap: 14 },
  back: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backLabel: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  eyebrow: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  heading: {
    color: colors.ink,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    paddingHorizontal: 24,
    marginTop: 8,
  },
  stage: { flex: 1, justifyContent: 'center', marginTop: 12 },
  rail: {
    position: 'absolute',
    top: 28,
    left: 12,
    right: 12,
    height: 8,
    borderRadius: 8,
    backgroundColor: '#C9CCD4',
  },
  row: { paddingHorizontal: 16, alignItems: 'flex-start', paddingTop: 18 },
  piece: { height: PIECE_H, marginRight: 8 },
  hook: {
    alignSelf: 'center',
    width: 3,
    height: 16,
    borderRadius: 2,
    backgroundColor: '#9AA0AA',
  },
  photo: { width: '100%', height: PIECE_H - 36 },
  tag: {
    position: 'absolute',
    top: 28,
    left: 4,
    backgroundColor: colors.surface,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  tagText: { color: colors.ink, fontSize: 11, fontWeight: '800' },
  caption: { paddingHorizontal: 24, gap: 8 },
  captionTitle: { color: colors.ink, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  captionBody: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  action: { marginTop: 8 },
  detail: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20 },
  close: { alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 4 },
  closeLabel: { color: colors.muted, fontWeight: '700', fontSize: 15 },
  detailPhoto: { flex: 1, width: '100%' },
  detailCopy: { gap: 8, paddingTop: 8 },
  detailPrice: { color: colors.primary, fontWeight: '800', fontSize: 16, textAlign: 'center' },
  detailTitle: { color: colors.ink, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  detailBody: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 4 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: { color: colors.muted, fontSize: 12 },
  faces: { flexDirection: 'row', justifyContent: 'center', gap: 28, marginTop: 8 },
  face: { paddingVertical: 8 },
  faceText: { color: colors.muted, fontSize: 16, fontWeight: '700' },
  faceOn: { color: colors.ink },
});
