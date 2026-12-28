import { useEffect, useMemo, type ReactNode } from 'react';
import { Image, StyleSheet, Text, View, type TextStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polyline, Rect, Stop } from 'react-native-svg';
import { BorderPattern, brand, Wordmark } from '@/components/brand';
import { SUNBURST_PATH } from '@/components/brandArt';
import { BADGE_ART } from '@/components/RankBadge';
import { fonts } from '@/constants/fonts';
import { formatDuration, formatPace, fullDate, metersToKm } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { isMapboxConfigured, staticSatellite } from '@/lib/mapbox';
import { nextRank, RANK_TIERS, rankFromKm, type RankId } from '@/lib/ranks';

export type StoryKind = 'route' | 'horse' | 'photo' | 'rank';

export type StoryRun = {
  title: string;
  date: string;
  distanceMeters: number;
  durationSeconds: number;
  paceSecondsPerKm: number;
  bestPaceSecondsPerKm: number;
  /** Null when the phone recorded no height. */
  climbMeters: number | null;
  route: { latitude: number; longitude: number }[];
};

export type StoryRunner = { name: string; totalKm: number };

type Props = {
  kind: StoryKind;
  /** The card is always 9:16. Every size below is from the 1080 × 1920 design. */
  width: number;
  runner: StoryRunner;
  run?: StoryRun;
  photoUri?: string | null;
  /** Called once the pictures are on screen, so the card can be captured. */
  onReady?: () => void;
};

const DARK = { background: brand.ink, text: brand.cream, label: '#C9C4B8', accent: brand.gold };
const THEMES = {
  route: DARK,
  horse: { background: brand.cream, text: brand.ink, label: '#5B564C', accent: brand.red },
  photo: { ...DARK, background: '#3D4A57', label: '#D8D3C6' },
  rank: DARK,
} as const;

/** Where the text blocks start, per design. */
const TOPS = {
  route: { title: 980, number: 330, stats: 1382, runner: 1574 },
  horse: { title: 1010, number: 320, stats: 1400, runner: 1590 },
  photo: { title: 1000, number: 320, stats: 1392, runner: 1580 },
} as const;

const MAP = { width: 1080, height: 1130 };
const MAP_PADDING = { top: 370, right: 90, bottom: 190, left: 90 };
const MINI_ROUTE = { left: 690, top: 690, width: 320, height: 270 };
const NO_PADDING = { top: 24, right: 24, bottom: 24, left: 24 };

/** Sun rays behind the badge, a dark shade of each badge's own color. */
const RAYS: Record<RankId, string> = {
  aravt: '#14463F',
  zuut: '#12316B',
  myangat: '#5E0F0B',
  tumen: '#7A1810',
};

export function StoryCard({ kind, width, runner, run, photoUri, onReady }: Props) {
  const t = useT();
  const theme = THEMES[kind];
  const k = width / 1080;
  const rank = rankFromKm(runner.totalKm);
  const waitsForPicture =
    (kind === 'route' && isMapboxConfigured) || (kind === 'photo' && Boolean(photoUri)) || kind === 'horse' || kind === 'rank';

  useEffect(() => {
    if (!waitsForPicture) onReady?.();
  }, [waitsForPicture, onReady]);

  return (
    <View style={{ width, height: (width * 16) / 9, backgroundColor: theme.background, overflow: 'hidden' }}>
      {kind === 'route' && run ? <RouteBackground k={k} run={run} onReady={onReady} /> : null}
      {kind === 'horse' ? <HorseBackground k={k} onReady={onReady} /> : null}
      {kind === 'photo' ? <PhotoBackground k={k} run={run} uri={photoUri} onReady={onReady} /> : null}
      {kind === 'rank' && rank ? (
        <>
          <Svg width={width} height={(width * 16) / 9} viewBox="0 0 1080 1920" style={StyleSheet.absoluteFill}>
            <G transform="translate(540 800)">
              <Path d={SUNBURST_PATH} fill={RAYS[rank.id]} />
            </G>
          </Svg>
          <Image
            source={BADGE_ART[rank.id]}
            onLoadEnd={onReady}
            style={{ position: 'absolute', left: 90 * k, top: 350 * k, width: 900 * k, height: 900 * k }}
          />
        </>
      ) : null}

      <Block k={k} top={250} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Wordmark size={38 * k} color={theme.text} />
        <Line k={k} size={38} height={48} font="bold" color={theme.text}>
          {fullDate(run?.date ?? new Date().toISOString())}
        </Line>
      </Block>

      {kind === 'rank' ? (
        rank ? (
          <>
            <Block k={k} top={1260}>
              <Line k={k} size={50} height={60} font="extrabold" color={theme.text} center>
                {t('{0} is now {1}', [runner.name, t(rank.title)])}
              </Line>
            </Block>
            <BigNumber k={k} top={1320} size={300} value={rank.minKm.toLocaleString('en-US')} theme={theme} center />
            <Block k={k} top={1662}>
              <Line k={k} size={44} height={54} font="bold" color={theme.text} center>
                {strandsText(rank.id, t)}
              </Line>
            </Block>
          </>
        ) : null
      ) : run ? (
        <>
          <Block k={k} top={TOPS[kind].title}>
            <Line k={k} size={50} height={60} font="extrabold" color={theme.text}>
              {t(run.title)}
            </Line>
          </Block>
          <BigNumber
            k={k}
            top={TOPS[kind].title + 60}
            size={TOPS[kind].number}
            value={metersToKm(run.distanceMeters)}
            theme={theme}
          />
          <Block k={k} top={TOPS[kind].stats} style={{ flexDirection: 'row', gap: 20 * k }}>
            <Stat k={k} theme={theme} label={t('Time')} value={formatDuration(run.durationSeconds)} />
            <Stat k={k} theme={theme} label={t('Pace, /km')} value={formatPace(run.paceSecondsPerKm)} />
            {run.climbMeters != null ? (
              <Stat k={k} theme={theme} label={t('Climb, m')} value={String(Math.round(run.climbMeters))} />
            ) : (
              <Stat k={k} theme={theme} label={t('Best, /km')} value={formatPace(run.bestPaceSecondsPerKm)} />
            )}
          </Block>
          <Runner k={k} top={TOPS[kind].runner} theme={theme} runner={runner} />
        </>
      ) : null}

      <View style={{ position: 'absolute', top: 1764 * k }}>
        <BorderPattern width={width} color={theme.accent} />
      </View>
      {kind === 'route' ? (
        // The map picture has its own credits turned off, so they must be here.
        <Block k={k} top={1882}>
          <Line k={k} size={20} height={26} font="semibold" color={theme.label} center>
            © Mapbox  © OpenStreetMap  © Maxar
          </Line>
        </Block>
      ) : null}
    </View>
  );
}

type Theme = { text: string; label: string; accent: string };
type Translate = ReturnType<typeof useT>;

/** Each rank lights one more strand of the badge horse's mane. */
function strandsText(id: RankId, t: Translate) {
  const lit = RANK_TIERS.findIndex((tier) => tier.id === id) + 1;
  const left = RANK_TIERS.length - lit;
  if (!left) return t('All {0} strands lit', [lit]);
  return lit === 1 ? t('1 strand lit, {0} to go', [left]) : t('{0} strands lit, {1} to go', [lit, left]);
}

function Block({ k, top, style, children }: { k: number; top: number; style?: object; children: ReactNode }) {
  return <View style={[{ position: 'absolute', left: 64 * k, right: 64 * k, top: top * k }, style]}>{children}</View>;
}

function Line({
  k,
  size,
  height,
  font,
  color,
  center,
  children,
}: {
  k: number;
  size: number;
  height: number;
  font: keyof typeof fonts;
  color: string;
  center?: boolean;
  children: ReactNode;
}) {
  const style: TextStyle = {
    color,
    fontFamily: fonts[font],
    fontSize: size * k,
    lineHeight: height * k,
    textAlign: center ? 'center' : 'left',
    includeFontPadding: false,
  };
  return (
    <Text style={style} numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false}>
      {children}
    </Text>
  );
}

/** Anton is taller than the design's line boxes, which would cut it off, so let it overflow upwards instead. */
const numberOffset = (size: number, lineHeight: number) => (lineHeight - size * 1.505) / 2;

function BigNumber({
  k,
  top,
  size,
  value,
  theme,
  center,
}: {
  k: number;
  top: number;
  size: number;
  value: string;
  theme: Theme;
  center?: boolean;
}) {
  // "100.25" and longer would run off the card.
  const fit = !center && value.length > 5 ? size * (5.2 / value.length) : size;
  // Smaller numbers keep the same baseline.
  const baseline = numberOffset(size, size * 1.02) + (size - fit) * 1.176;
  const text = { fontFamily: fonts.number, includeFontPadding: false } as const;
  return (
    <Block
      k={k}
      top={top + baseline}
      style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: center ? 'center' : 'flex-start', gap: size * 0.07 * k }}
    >
      <Text allowFontScaling={false} style={[text, { color: theme.text, fontSize: fit * k }]}>
        {value}
      </Text>
      <Text allowFontScaling={false} style={[text, { color: theme.accent, fontSize: size * 0.36 * k }]}>
        KM
      </Text>
    </Block>
  );
}

function Stat({ k, theme, label, value }: { k: number; theme: Theme; label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Line k={k} size={38} height={48} font="bold" color={theme.label}>
        {label}
      </Line>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        allowFontScaling={false}
        style={{
          marginTop: (4 + numberOffset(100, 115)) * k,
          color: theme.text,
          fontFamily: fonts.number,
          fontSize: 100 * k,
          includeFontPadding: false,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

function Runner({ k, top, theme, runner }: { k: number; top: number; theme: Theme; runner: StoryRunner }) {
  const t = useT();
  const rank = rankFromKm(runner.totalKm);
  const next = nextRank(runner.totalKm);
  return (
    <Block k={k} top={top} style={{ flexDirection: 'row', alignItems: 'center', gap: 24 * k }}>
      {rank ? <Image source={BADGE_ART[rank.id]} style={{ width: 132 * k, height: 132 * k }} /> : null}
      <View style={{ flex: 1 }}>
        <Line k={k} size={46} height={56} font="black" color={theme.text}>
          {rank ? `${t(rank.title)}, ${runner.name}` : runner.name}
        </Line>
        <Line k={k} size={36} height={46} font="semibold" color={theme.label}>
          {next
            ? t('{0} km to {1}', [Math.ceil(next.minKm - runner.totalKm).toLocaleString('en-US'), t(next.title)])
            : t('Max rank')}
        </Line>
      </View>
    </Block>
  );
}

type ShadeProps = {
  id: string;
  k: number;
  top: number;
  height: number;
  /** Position from top to bottom, and how dark it is there. Both 0 to 1. */
  stops: [number, number][];
};

function Shade({ id, k, top, height, stops }: ShadeProps) {
  return (
    <Svg width={1080 * k} height={height * k} style={{ position: 'absolute', top: top * k }}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map(([offset, opacity]) => (
            <Stop key={offset} offset={offset} stopColor={brand.ink} stopOpacity={opacity} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

function RouteLine({ points, width, dot }: { points: { x: number; y: number }[]; width: number; dot: number }) {
  const line = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return (
    <>
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Polyline points={line} stroke={brand.ink} strokeWidth={width * 1.9} />
        <Polyline points={line} stroke={brand.gold} strokeWidth={width} />
      </G>
      <Circle cx={points[0].x} cy={points[0].y} r={dot} fill="#FFFFFF" stroke={brand.ink} strokeWidth={dot * 0.48} />
    </>
  );
}

function RouteBackground({ k, run, onReady }: { k: number; run: StoryRun; onReady?: () => void }) {
  // Half size at @2x gives exactly the 1080 pixels of the finished story.
  const map = useMemo(() => {
    const half = Object.fromEntries(Object.entries(MAP_PADDING).map(([side, v]) => [side, v / 2]));
    return staticSatellite(
      run.route,
      { width: MAP.width / 2, height: MAP.height / 2 },
      half as typeof MAP_PADDING,
      { credits: false },
    );
  }, [run.route]);
  return (
    <>
      {isMapboxConfigured ? (
        <Image
          source={{ uri: map.uri }}
          onLoadEnd={onReady}
          style={{ position: 'absolute', width: MAP.width * k, height: MAP.height * k }}
        />
      ) : null}
      <Shade id="top" k={k} top={0} height={480} stops={[[0, 0.88], [0.55, 0.72], [1, 0]]} />
      <Shade id="bottom" k={k} top={MAP.height - 330} height={331} stops={[[0, 0], [0.82, 1], [1, 1]]} />
      <Svg
        width={MAP.width * k}
        height={MAP.height * k}
        viewBox={`0 0 ${MAP.width / 2} ${MAP.height / 2}`}
        style={{ position: 'absolute' }}
      >
        <RouteLine points={map.points} width={9.5} dot={13.5} />
      </Svg>
    </>
  );
}

function HorseBackground({ k, onReady }: { k: number; onReady?: () => void }) {
  return (
    <>
      <View
        style={{
          position: 'absolute',
          left: 260 * k,
          top: 372 * k,
          width: 600 * k,
          height: 600 * k,
          borderRadius: 300 * k,
          backgroundColor: brand.gold,
        }}
      />
      <Image
        source={require('@/assets/stories/horse.webp')}
        onLoadEnd={onReady}
        style={{ position: 'absolute', left: 40 * k, top: 360 * k, width: 1000 * k, height: 652 * k }}
      />
    </>
  );
}

function PhotoBackground({
  k,
  run,
  uri,
  onReady,
}: {
  k: number;
  run?: StoryRun;
  uri?: string | null;
  onReady?: () => void;
}) {
  const t = useT();
  const route = run?.route;
  const mini = useMemo(
    () => (route && route.length > 1 ? staticSatellite(route, MINI_ROUTE, NO_PADDING).points : null),
    [route],
  );
  return (
    <>
      {uri ? (
        <Image source={{ uri }} onLoadEnd={onReady} resizeMode="cover" style={StyleSheet.absoluteFill} />
      ) : (
        <Block k={k} top={600}>
          <Line k={k} size={46} height={56} font="bold" color="#FFFFFF" center>
            {t('Your run photo')}
          </Line>
        </Block>
      )}
      <Shade id="photoTop" k={k} top={0} height={460} stops={[[0, 0.8], [1, 0]]} />
      <Shade id="photoBottom" k={k} top={760} height={1164} stops={[[0, 0], [0.4, 0.9], [1, 1]]} />
      {mini ? (
        <Svg
          width={MINI_ROUTE.width * k}
          height={MINI_ROUTE.height * k}
          viewBox={`0 0 ${MINI_ROUTE.width} ${MINI_ROUTE.height}`}
          style={{ position: 'absolute', left: MINI_ROUTE.left * k, top: MINI_ROUTE.top * k }}
        >
          <RouteLine points={mini} width={11} dot={14} />
        </Svg>
      ) : null}
    </>
  );
}
