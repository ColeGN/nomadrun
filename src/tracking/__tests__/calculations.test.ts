import { activeMs, segmentIndexAt } from '@/src/tracking/calculations/clock';
import { estimateKcal } from '@/src/tracking/calculations/calories';
import { averageSpeed, currentSpeed, pushMark, speedToPace } from '@/src/tracking/calculations/pace';
import { computeSplits } from '@/src/tracking/calculations/splits';
import { applyGpsSample, emptyGpsState, type GpsState } from '@/src/tracking/gps/gpsFilter';
import type { GpsSample, Segment } from '@/src/tracking/types';

const T0 = 1_800_000_000_000;
const fix = (sec: number, meters: number, extra: Partial<GpsSample> = {}): GpsSample => ({
  kind: 'gps',
  timestamp: T0 + sec * 1000,
  latitude: 47.9 + (meters / 6371000) * (180 / Math.PI),
  longitude: 106.9,
  altitude: null,
  speed: 3,
  accuracy: 5,
  ...extra,
});
const open: Segment[] = [{ startedAt: T0, endedAt: null }];
function run(samples: GpsSample[], segments = open) {
  let state: GpsState = { ...emptyGpsState, route: [] };
  const verdicts = samples.map((s) => {
    const r = applyGpsSample(state, s, segments);
    state = r.state;
    return r.verdict;
  });
  return { state, verdicts };
}

describe('GPS filter', () => {
  it('measures a steady run', () => {
    const { state } = run(Array.from({ length: 401 }, (_, i) => fix(i, i * 3.2)));
    expect(state.distanceMeters).toBeCloseTo(1280, 0);
    expect(speedToPace(currentSpeed(state.marks, T0 + 400_000))).toBeCloseTo(312.5, 0);
  });
  it('ignores duplicates, stale, invalid and inaccurate fixes', () => {
    const { state, verdicts } = run([
      fix(-5, 0),
      fix(0, 0, { accuracy: 90 }),
      fix(1, 0),
      fix(2, 6),
      fix(2, 6),
      fix(1, 0),
      fix(3, 9, { accuracy: -1 }),
      fix(4, 12, { latitude: NaN }),
    ]);
    expect(verdicts).toEqual([
      'outside_segment', 'inaccurate', 'accepted', 'accepted',
      'duplicate', 'duplicate', 'invalid', 'invalid',
    ]);
    expect(state.distanceMeters).toBeCloseTo(6, 3);
  });
  it('adds nothing while standing still', () => {
    const samples = Array.from({ length: 300 }, (_, i) =>
      fix(i, 4 * Math.sin(i), { speed: 0, accuracy: 8 }));
    expect(run(samples).state.distanceMeters).toBe(0);
  });
  it('still counts slow movement', () => {
    const { state } = run(Array.from({ length: 201 }, (_, i) => fix(i, i * 0.8, { speed: 0.8 })));
    expect(state.distanceMeters).toBeGreaterThan(155);
  });
  it('drops a single jump and carries on', () => {
    const { state, verdicts } = run([fix(0, 0), fix(1, 4), fix(2, 500), fix(3, 12), fix(4, 16)]);
    expect(verdicts[2]).toBe('jump');
    expect(state.distanceMeters).toBeCloseTo(16, 3);
  });
  it('re-anchors after repeated jumps without counting them', () => {
    const { state } = run([fix(0, 0), fix(1, 900), fix(2, 903), fix(3, 906), fix(4, 910)]);
    expect(state.distanceMeters).toBeCloseTo(4, 3);
  });
  it('does not count movement during a pause', () => {
    const segments = [
      { startedAt: T0, endedAt: T0 + 10_000 },
      { startedAt: T0 + 60_000, endedAt: null },
    ];
    const { state } = run([fix(0, 0), fix(10, 30), fix(30, 200), fix(60, 400), fix(70, 430)], segments);
    expect(state.distanceMeters).toBeCloseTo(60, 3);
    expect(state.route.map((p) => p.segment)).toEqual([0, 0, 1, 1]);
  });
});

describe('clock, pace, calories and splits', () => {
  it('excludes pauses from active time', () => {
    const segments = [{ startedAt: 0, endedAt: 1000 }, { startedAt: 5000, endedAt: null }];
    expect(activeMs(segments, 7000)).toBe(3000);
    expect(segmentIndexAt(segments, 3000)).toBe(-1);
    expect(segmentIndexAt(segments, 6000)).toBe(1);
  });
  it('reports unknown rather than zero', () => {
    expect(currentSpeed([], 0)).toBeNull();
    expect(averageSpeed(5, 10)).toBeNull();
    expect(speedToPace(null)).toBeNull();
    expect(estimateKcal(null, 3, 600)).toBeNull();
  });
  it('drops current speed when movement stops', () => {
    let marks = pushMark([], { timestamp: 0, meters: 0 });
    marks = pushMark(marks, { timestamp: 10_000, meters: 30 });
    expect(currentSpeed(marks, 11_000)).toBeCloseTo(3);
    expect(currentSpeed(marks, 30_000)).toBeNull();
  });
  it('matches the ACSM running equation', () => {
    // 200 m/min: VO2 = 43.5 ml/kg/min -> 15.2 kcal/min at 70 kg
    expect(estimateKcal(70, 200 / 60, 60)).toBeCloseTo(15.2, 1);
  });
  it('computes splits in active time', () => {
    const segments = [
      { startedAt: T0, endedAt: T0 + 200_000 },
      { startedAt: T0 + 500_000, endedAt: null },
    ];
    const samples = [
      ...Array.from({ length: 201 }, (_, i) => fix(i, i * 4)),
      ...Array.from({ length: 101 }, (_, i) => fix(500 + i, 800 + i * 4)),
    ];
    const { state } = run(samples, segments);
    const splits = computeSplits(state.route, segments);
    expect(splits).toHaveLength(1);
    expect(splits[0].durationSeconds).toBeCloseTo(250, 0);
  });
});
