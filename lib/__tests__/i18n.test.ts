import fs from 'fs';
import path from 'path';
import { CLOTHING_RAIL } from '@/components/clothingRailCatalog';
import { turnText } from '@/lib/directions';
import { formatMeters, shortDate } from '@/lib/format';
import { translate as t, useLanguageStore } from '@/lib/i18n';
import { mn } from '@/lib/mn';
import { EXPERIENCE_OPTIONS, INTEREST_OPTIONS, RUN_TYPE_OPTIONS } from '@/lib/profileOptions';
import { nextRank, RANK_TIERS, rankFromXp } from '@/lib/ranks';
import { SEED_CHALLENGES } from '@/lib/seed';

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

it('ranks by tens', () => {
  const ranks = [0, 99, 100, 999, 1000, 9999, 10000].map((xp) => rankFromXp(xp).title);
  expect(ranks).toEqual(['Aravt', 'Aravt', 'Zuut', 'Zuut', 'Myangat', 'Myangat', 'Tumen']);
  expect(nextRank(10000)).toBeNull();
});
