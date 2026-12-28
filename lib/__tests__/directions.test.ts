import {
  advanceProgress,
  buildTurns,
  cumulativeMeters,
  estimateSteps,
  kmMarkersAlong,
  type OsrmStep,
} from '@/lib/directions';

const DEG = 180 / Math.PI / 6371000;
const at = (north: number, east = 0) => ({
  latitude: 47.9 + north * DEG,
  longitude: 106.9 + (east * DEG) / Math.cos((47.9 * Math.PI) / 180),
});
const step = (
  type: string,
  distance: number,
  extra: Partial<OsrmStep['maneuver']> = {},
  name = '',
): OsrmStep => ({ name, distance, maneuver: { type, location: [106.9, 47.9], ...extra } });

describe('buildTurns', () => {
  it('keeps short turns, merges street renames and finds the turnaround', () => {
    const turns = buildTurns([
      {
        steps: [
          step('depart', 100, { bearing_after: 0 }, 'A'),
          step('turn', 6, { modifier: 'left' }, 'B'),
          step('new name', 50, { modifier: 'straight' }, 'C'),
          step('arrive', 0, { bearing_before: 350 }),
        ],
      },
      { steps: [step('depart', 156, { bearing_after: 170 }), step('arrive', 0)] },
    ]);
    expect(turns.map((t) => [t.instruction, t.atMeters, t.distanceMeters])).toEqual([
      ['Start on A', 0, 100],
      ['Turn left on B', 100, 56],
      ['Turn around', 156, 156],
      ['Finish', 312, 0],
    ]);
  });
});

it('places km markers along the line', () => {
  const markers = kmMarkersAlong([at(0), at(2500), at(4100)], 2);
  expect(markers.map((m) => m.km)).toEqual([2, 4]);
  expect(markers[0].coordinate.latitude).toBeCloseTo(at(2000).latitude, 6);
});

describe('advanceProgress', () => {
  const line = [at(0), at(500), at(1000), at(500), at(0)];
  const cumulative = cumulativeMeters(line);
  const follow = (positions: ReturnType<typeof at>[]) =>
    positions.reduce(
      (p, position) => advanceProgress(line, cumulative, position, p.alongMeters),
      { alongMeters: 0, offRouteMeters: 0 },
    );
  const out = Array.from({ length: 101 }, (_, i) => at(i * 10, 4));

  it('tells the way out from the way back', () => {
    expect(follow(out.slice(0, 98)).alongMeters).toBeCloseTo(970, -1);
    expect(follow([...out, ...[...out].reverse()]).alongMeters).toBeCloseTo(2000, -1);
  });
  it('holds progress while off route', () => {
    const p = follow([...out.slice(0, 31), at(300, 120)]);
    expect(p.alongMeters).toBeCloseTo(300, -1);
    expect(p.offRouteMeters).toBeCloseTo(120, 0);
  });
  it('rejoins after a shortcut', () => {
    const l = [at(0), at(1000), at(1000, 1000), at(0, 1000)];
    expect(advanceProgress(l, cumulativeMeters(l), at(500, 1000), 100).alongMeters).toBeCloseTo(2500, -1);
  });
});

it('estimates steps from past runs, or a typical stride', () => {
  expect(estimateSteps(5000, [])).toBe(5000);
  expect(estimateSteps(5000, [{ distanceMeters: 1000, steps: 1250 }])).toBe(6300);
});
