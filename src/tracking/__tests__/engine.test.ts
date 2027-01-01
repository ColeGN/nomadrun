import type { DatabaseSync as NodeDatabase } from 'node:sqlite';
import { TrackingEngine } from '@/src/tracking/engine/TrackingEngine';
import { transition } from '@/src/tracking/engine/stateMachine';
import type {
  ProviderCallbacks,
  ProviderReadiness,
  TrackingProvider,
} from '@/src/tracking/interfaces/TrackingProvider';
import { calibrateStride } from '@/src/tracking/motion/strideCalibration';
import { migrate, type Database } from '@/src/tracking/storage/database';
import { WorkoutRepository } from '@/src/tracking/storage/workoutRepository';
import type { GpsSample, MotionSample, RawSample } from '@/src/tracking/types';

const { DatabaseSync } = (
  process as unknown as { getBuiltinModule(id: string): { DatabaseSync: typeof NodeDatabase } }
).getBuiltinModule('node:sqlite');

/** The real SQL, run by Node's own SQLite. */
function openTestDatabase() {
  const raw = new DatabaseSync(':memory:');
  const db = {
    execAsync: async (sql: string) => raw.exec(sql),
    runAsync: async (sql: string, params: never[] = []) => raw.prepare(sql).run(...params),
    getAllAsync: async (sql: string, params: never[] = []) => raw.prepare(sql).all(...params),
    getFirstAsync: async (sql: string, params: never[] = []) =>
      raw.prepare(sql).get(...params) ?? null,
  } as unknown as Database;
  return { raw, db };
}

class FakeProvider implements TrackingProvider {
  callbacks: ProviderCallbacks | null = null;
  readiness: ProviderReadiness = { ready: true };
  failStart = false;
  starts = 0;
  history: (from: number, to: number) => RawSample[] = () => [];
  prepare = async () => this.readiness;
  start = async (_from: number, callbacks: ProviderCallbacks) => {
    if (this.failStart) throw new Error('sensor failed');
    this.starts++;
    this.callbacks = callbacks;
  };
  stop = async () => {
    this.callbacks = null;
  };
  backfill = async (from: number, to: number) => this.history(from, to);
  emit(...samples: RawSample[]) {
    this.callbacks?.onSamples(samples);
  }
}

let now: number;
let gps: FakeProvider;
let motion: FakeProvider;
let raw: NodeDatabase;
let repository: WorkoutRepository;
let engine: TrackingEngine;
let ids: number;

const T0 = 1_800_000_000_000;
const makeEngine = () =>
  new TrackingEngine({ gps, motion, repository, createId: () => `w${++ids}`, now: () => now });
const fix = (meters: number): GpsSample => ({
  kind: 'gps',
  timestamp: now,
  latitude: 47.9 + (meters / 6371000) * (180 / Math.PI),
  longitude: 106.9,
  altitude: null,
  speed: 4,
  accuracy: 5,
});
const reading = (from: number, steps: number, distanceMeters: number | null = null): MotionSample => ({
  kind: 'motion', from, timestamp: now, steps, distanceMeters, cadenceSpm: 170,
});
/** Run at 4 m/s, one fix a second. */
function jog(seconds: number, startMeters: number) {
  for (let i = 0; i < seconds; i++) {
    now += 1000;
    gps.emit(fix(startMeters + (i + 1) * 4));
  }
}
const metrics = () => engine.snapshot().metrics!;

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  now = T0;
  ids = 0;
  gps = new FakeProvider();
  motion = new FakeProvider();
  const test = openTestDatabase();
  raw = test.raw;
  repository = new WorkoutRepository(async () => {
    await migrate(test.db);
    return test.db;
  });
  engine = makeEngine();
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('state machine', () => {
  it('allows only sensible transitions', () => {
    expect(transition('idle', 'start')).toBe('starting');
    expect(transition('running', 'pause')).toBe('paused');
    expect(transition('paused', 'resume')).toBe('running');
    expect(transition('paused', 'pause')).toBeNull();
    expect(transition('idle', 'stop')).toBeNull();
    expect(transition('running', 'start')).toBeNull();
  });
});

describe('outdoor runs', () => {
  it('measures distance and keeps time and distance out of pauses', async () => {
    await engine.start('outdoor', { weightKg: 70 });
    expect(metrics().distanceMeters).toBeNull();
    expect(engine.snapshot().signal).toBe('searching');
    gps.emit(fix(0));
    jog(100, 0);
    expect(engine.snapshot().signal).toBe('good');
    expect(metrics().currentPaceSecondsPerKm).toBeCloseTo(250, 0);

    await engine.pause();
    expect(gps.callbacks).toBeNull();
    expect(metrics().currentPaceSecondsPerKm).toBeNull();
    now += 60_000;
    expect(metrics().durationSeconds).toBe(100);

    await engine.resume();
    gps.emit(fix(1000)); // moved 600 m while paused
    jog(50, 1000);
    const { metrics: final, phase } = await engine.stop();
    expect(phase).toBe('finished');
    expect(final).toMatchObject({
      durationSeconds: 150, elapsedSeconds: 210, distanceSource: 'gps', isDistanceEstimated: false,
    });
    expect(final!.distanceMeters).toBeCloseTo(600, 0);
    expect(final!.averagePaceSecondsPerKm).toBeCloseTo(250, 0);
    now += 60_000;
    expect(metrics()).toMatchObject({ durationSeconds: 150, elapsedSeconds: 210 });
  });

  it('counts steps without letting them change the distance', async () => {
    await engine.start('outdoor');
    gps.emit(fix(0));
    now += 10_000;
    gps.emit(fix(40));
    motion.emit(reading(T0, 30, 999));
    expect(metrics().steps).toBe(30);
    expect(metrics().distanceMeters).toBeCloseTo(40, 0);
  });

  it('explains a missing permission and leaves nothing behind', async () => {
    gps.readiness = { ready: false, reason: 'Location permission is required' };
    await expect(engine.start('outdoor')).rejects.toThrow('Location permission');
    expect(engine.snapshot()).toMatchObject({
      phase: 'idle', workout: null, issue: 'Location permission is required',
    });
    expect(await repository.loadUnfinished()).toBeNull();
  });

  it('cleans up when the sensor fails to start, and can start again', async () => {
    gps.failStart = true;
    await expect(engine.start('outdoor')).rejects.toThrow('sensor failed');
    expect(await repository.loadUnfinished()).toBeNull();
    gps.failStart = false;
    await engine.start('outdoor');
    expect(engine.snapshot().phase).toBe('running');
  });

  it('stays paused when resuming fails', async () => {
    await engine.start('outdoor');
    now += 5000;
    await engine.pause();
    gps.failStart = true;
    await expect(engine.resume()).rejects.toThrow('sensor failed');
    now += 5000;
    expect(engine.snapshot().phase).toBe('paused');
    expect(metrics().durationSeconds).toBe(5);
  });

  it('runs double taps one at a time', async () => {
    const results = await Promise.allSettled([engine.start('outdoor'), engine.start('outdoor')]);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
    expect(gps.starts).toBe(1);
    expect(engine.snapshot().phase).toBe('running');
  });
});

describe('treadmill runs', () => {
  it('estimates from the pedometer and never double counts overlapping readings', async () => {
    await engine.start('indoor');
    expect(gps.starts).toBe(0);
    now += 60_000;
    motion.emit(reading(T0, 170, 150));
    motion.emit(reading(T0, 170, 150));
    expect(metrics()).toMatchObject({
      steps: 170, distanceMeters: 150, cadenceSpm: 170,
      distanceSource: 'pedometer_estimated', isDistanceEstimated: true, caloriesKcal: null,
    });
    motion.history = (from) => [reading(from, 180, 158)];
    await engine.pause();
    expect(metrics().steps).toBe(180);
    now += 60_000;
    motion.history = () => [];
    await engine.resume();
    const second = now;
    now += 30_000;
    motion.emit(reading(second, 85, 75));
    expect(metrics()).toMatchObject({ steps: 265, distanceMeters: 233 });
  });

  it('reports unknown distance when there is no estimate to use', async () => {
    await engine.start('indoor');
    now += 60_000;
    motion.emit(reading(T0, 170));
    expect(metrics()).toMatchObject({ steps: 170, distanceMeters: null });
  });

  it('catches up on steps taken while the app was suspended', async () => {
    await engine.start('indoor');
    now += 600_000;
    motion.history = (from) => [reading(from, 1700, 1500)];
    await engine.refresh();
    expect(metrics()).toMatchObject({ steps: 1700, distanceMeters: 1500, durationSeconds: 600 });
  });

  it('corrects the distance, learns stride and uses it next time', async () => {
    await engine.start('indoor');
    now += 600_000;
    motion.emit(reading(T0, 1700, 1500));
    await expect(engine.correctDistance(1870)).rejects.toThrow('finished');
    await engine.stop();
    await expect(engine.correctDistance(0)).rejects.toThrow('greater than zero');
    await engine.correctDistance(9999999); // implausible: corrected, but not learned from
    expect(await repository.loadCalibration()).toBeNull();
    expect(await engine.correctDistance(1870)).toBe(true);
    expect(metrics()).toMatchObject({
      distanceMeters: 1870, distanceSource: 'manual_corrected', isDistanceEstimated: false,
    });

    await engine.start('indoor');
    const from = now;
    now += 60_000;
    motion.emit(reading(from, 100, 50));
    expect(metrics().distanceMeters).toBeCloseTo(110, 5);
  });

  it('takes steps a watch counted when the phone counted fewer', async () => {
    await engine.start('indoor');
    now += 600_000;
    motion.emit(reading(T0, 20, 15));
    const watch = reading(T0, 1700, 1500);
    expect(await engine.addSteps('w1', [watch])).toBe(false); // still running
    await engine.stop();
    expect(await engine.addSteps('other', [watch])).toBe(false);
    expect(await engine.addSteps('w1', [watch])).toBe(true);
    expect(metrics()).toMatchObject({ steps: 1700, distanceMeters: 1500 });
    expect(await engine.addSteps('w1', [reading(T0, 900, 800)])).toBe(false);
    expect(metrics()).toMatchObject({ steps: 1700, distanceMeters: 1500 });
  });

  it('weights calibration by steps and rejects short runs', () => {
    const a = calibrateStride(null, 1000, 1000, 1)!;
    expect(calibrateStride(a, 1000, 1200, 2)!.strideMeters).toBeCloseTo(1.1);
    expect(calibrateStride(a, 100, 120, 2)).toBeNull();
  });
});

describe('interruption', () => {
  it('restores a killed run from raw samples, paused at the last sign of life', async () => {
    await engine.start('outdoor', { context: { runType: 'tempo' } });
    gps.emit(fix(0));
    jog(100, 0);
    await Promise.resolve(engine.refresh()); // flush commands
    const before = metrics().distanceMeters!;
    await (engine as unknown as { writes: Promise<void> }).writes;

    now += 3_600_000;
    engine = makeEngine();
    expect(await engine.recover()).toBe(true);
    expect(engine.snapshot()).toMatchObject({
      phase: 'paused', workout: { context: { runType: 'tempo' } },
    });
    expect(metrics().distanceMeters).toBeCloseTo(before, 6);
    expect(metrics().durationSeconds).toBe(100);

    await engine.resume();
    gps.emit(fix(5000));
    jog(10, 5000);
    expect(metrics().distanceMeters).toBeCloseTo(before + 40, 0);
    await engine.stop();
    expect(await makeEngine().recover()).toBe(false);
  });

  it('bridges a treadmill run only if the runner kept moving', async () => {
    const interrupted = async (stepsPerMinute: number) => {
      engine = makeEngine();
      await engine.start('indoor');
      const startedAt = now;
      now += 60_000;
      motion.emit(reading(startedAt, 170, 150));
      await (engine as unknown as { writes: Promise<void> }).writes;
      now += 600_000;
      motion.history = (from, to) => {
        const steps = (stepsPerMinute * (to - from)) / 60_000;
        return [{ ...reading(from, steps, steps * 0.9), timestamp: to }];
      };
      engine = makeEngine();
      await engine.recover();
      const { durationSeconds } = metrics();
      await engine.discard();
      return durationSeconds;
    };
    expect(await interrupted(170)).toBe(660);
    expect(await interrupted(5)).toBe(60);
  });

  it('keeps every raw fix, including ones the filter rejects', async () => {
    await engine.start('outdoor');
    gps.emit(fix(0));
    now += 1000;
    gps.emit({ ...fix(4), accuracy: 200 });
    now += 1000;
    gps.emit(fix(900));
    await engine.stop();
    expect(engine.snapshot().route).toHaveLength(1);
    expect(raw.prepare('SELECT count(*) AS n FROM raw_gps_samples').get()).toEqual({ n: 3 });
  });

  it('deletes a discarded run with its samples', async () => {
    await engine.start('outdoor');
    gps.emit(fix(0));
    await engine.discard();
    expect(engine.snapshot()).toMatchObject({ phase: 'idle', workout: null });
    expect(raw.prepare('SELECT count(*) AS n FROM raw_gps_samples').get()).toEqual({ n: 0 });
  });

  it('keeps tracking and warns when saving fails', async () => {
    await engine.start('outdoor');
    jest.spyOn(repository, 'appendSamples').mockRejectedValue(new Error('disk full'));
    gps.emit(fix(0));
    jog(10, 0);
    await engine.pause();
    await (engine as unknown as { writes: Promise<void> }).writes;
    expect(metrics().distanceMeters).toBeCloseTo(40, 0);
    expect(engine.snapshot().issue).toMatch(/Could not save/);
  });
});
