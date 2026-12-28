import fs from 'fs';
import path from 'path';
import { CLOTHING_RAIL } from '@/components/clothingRailCatalog';
import { turnText } from '@/lib/directions';
import { decodePolyline, distanceFromPoints, elevationGain } from '@/lib/geo';
import { formatMeters, shortDate } from '@/lib/format';
import { translate as t, useLanguageStore } from '@/lib/i18n';
import { mn } from '@/lib/mn';
import { EXPERIENCE_OPTIONS, INTEREST_OPTIONS, RUN_TYPE_OPTIONS } from '@/lib/profileOptions';
import { nextRank, progressToNextRank, RANK_TIERS, rankFromKm, rankUpBetween } from '@/lib/ranks';
import { DEMO_FEED, SEED_CHALLENGES } from '@/lib/seed';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const root = path.join(__dirname, '../..');
const sources = ['app', 'components', 'lib', 'src'].flatMap((dir) =>
  (fs.readdirSync(path.join(root, dir), { recursive: true }) as string[])
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__'))
    .map((f) => fs.readFileSync(path.join(root, dir, f), 'utf8')),
);

it('has Mongolian for every text in the code', () => {
  const used = sources.flatMap((source) =>
    [...source.matchAll(/\b(?:t|translate)\(\s*'((?:\\.|[^'\\])*)'/g)].map((m) =>
      m[1].replace(/\\n/g, '\n').replace(/\\(.)/g, '$1'),
    ),
  );
  expect(used.length).toBeGreaterThan(200);
  expect([...new Set(used)].filter((text) => !mn[text])).toEqual([]);
});

it('has Mongolian for the built-in content', () => {
  const content = [
    ...RANK_TIERS.flatMap((r) => [r.title, r.subtitle]),
    ...SEED_CHALLENGES.flatMap((c) => [c.title, c.description, c.reward_title, c.reward_description]),
    ...DEMO_FEED.flatMap((p) => [p.title, p.caption]),
    ...CLOTHING_RAIL.flatMap((p) => [p.name, p.description, ...(p.details ?? [])]),
    ...INTEREST_OPTIONS,
    ...EXPERIENCE_OPTIONS.flatMap((o) => [o.label, o.hint]),
    ...RUN_TYPE_OPTIONS.flatMap((o) => [o.label, `${o.label} run`]),
  ];
  expect(content.filter((text) => text && !mn[text])).toEqual([]);
});

it('keeps every filled-in value in the Mongolian text', () => {
  const slots = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join();
  expect(Object.entries(mn).filter(([en, text]) => slots(en) !== slots(text))).toEqual([]);
});

it('switches language', () => {
  const turn = { instruction: 'Turn left on A', distanceMeters: 5, name: 'A', direction: 'left' } as const;
  useLanguageStore.getState().setLanguage('mn');
  expect(t('Best 5 km road loop')).toBe('Шилдэг 5 км тойрог зам');
  expect(t('My own title 7')).toBe('My own title 7');
  expect(turnText(turn, t)).toBe('Зүүн тийш эргэ · A');
  expect(formatMeters(1400)).toBe('1.4 км');
  expect(shortDate('2026-12-22T12:00:00')).toBe('12-р сарын 22');
  useLanguageStore.getState().setLanguage('en');
  expect(t('Back|side')).toBe('Back');
  expect(turnText(turn, t)).toBe('Turn left on A');
  expect(shortDate('2026-12-22T12:00:00')).toBe('Dec 22');
});

it('ranks by km', () => {
  const ranks = [0, 9.99, 10, 99, 100, 999, 1000, 9999, 10000].map((km) => rankFromKm(km)?.title);
  expect(ranks).toEqual([undefined, undefined, 'Aravt', 'Aravt', 'Zuut', 'Zuut', 'Myangat', 'Myangat', 'Tümen']);
  expect(nextRank(0)?.title).toBe('Aravt');
  expect(nextRank(10000)).toBeNull();
  expect(progressToNextRank(5)).toBe(0.5);
  expect(progressToNextRank(55)).toBe(0.5);
  expect(rankUpBetween(8, 12)?.title).toBe('Aravt');
  expect(rankUpBetween(12, 20)).toBeNull();
  expect(rankUpBetween(5, 120)?.title).toBe('Zuut');
});

it('sample runs match their route, time and pace', () => {
  for (const post of DEMO_FEED) {
    const route = decodePolyline(post.route_polyline).map((p) => ({ ...p, altitude: null, speed: null, accuracy: null, timestamp: 0 }));
    const drawn = distanceFromPoints(route);
    expect(Math.abs(drawn - post.distance_meters) / post.distance_meters).toBeLessThan(0.03);
    expect(Math.abs((post.duration_seconds * 1000) / post.distance_meters - post.average_pace_seconds_per_km)).toBeLessThan(1);
  }
});

it('adds up climbs and ignores GPS noise', () => {
  const at = (heights: (number | null)[]) =>
    heights.map((altitude) => ({ altitude, latitude: 0, longitude: 0, speed: null, accuracy: null, timestamp: 0 }));
  expect(elevationGain(at([null, null, null]))).toBeNull();
  expect(elevationGain(at([10, 12, 10, 11, 9, 12]))).toBe(0);
  expect(elevationGain(at([0, 10, 20, 5, 15]))).toBe(30);
  expect(elevationGain(at([0, 3, 6, 9, 7, 12]))).toBe(12);
});
