import { estimateKcal } from '@/src/tracking/calculations/calories';
import { activeMs } from '@/src/tracking/calculations/clock';
import { averageSpeed, currentSpeed, speedToPace } from '@/src/tracking/calculations/pace';
import { applyGpsSample, emptyGpsState, type GpsState } from '@/src/tracking/gps/gpsFilter';
import type { TrackingProvider } from '@/src/tracking/interfaces/TrackingProvider';
import {
  applyMotionSample,
  cadence,
  emptyMotionState,
  estimatedDistance,
  estimatedSpeed,
  totalSteps,
  type MotionState,
} from '@/src/tracking/motion/motionReducer';
import { calibrateStride } from '@/src/tracking/motion/strideCalibration';
import type { WorkoutRepository } from '@/src/tracking/storage/workoutRepository';
import type {
  GpsSignal,
  MotionSample,
  RawSample,
  RoutePoint,
  StrideCalibration,
  TrackingMetrics,
  TrackingMode,
  TrackingPhase,
  Workout,
} from '@/src/tracking/types';
import { transition, type TrackingEvent } from './stateMachine';

const TICK_MS = 1000;
const HEARTBEAT_MS = 15_000;
const WEAK_ACCURACY_M = 25;
/** How long a closed app can be bridged with steps iOS recorded by itself. */
const MAX_BRIDGE_MS = 3 * 60 * 60 * 1000;
const STILL_MOVING_SPM = 60;

export type TrackingSnapshot = {
  phase: TrackingPhase;
  workout: Workout | null;
  metrics: TrackingMetrics | null;
  /** Accepted fixes only. The array is reused; `route.length` changes when it grows. */
  route: RoutePoint[];
  signal: GpsSignal;
  /** Something the runner should know, in plain words. */
  issue: string | null;
};

export type StartOptions = { weightKg?: number | null; context?: Record<string, unknown> };

type Deps = {
  gps: TrackingProvider;
  motion: TrackingProvider;
  repository: WorkoutRepository;
  createId: () => string;
  now?: () => number;
};

export class TrackingEngine {
  private phase: TrackingPhase = 'idle';
  private workout: Workout | null = null;
  private gpsState: GpsState = emptyGpsState;
  private motionState: MotionState = emptyMotionState;
  /** Calibration from before this workout, so correcting it twice does not count twice. */
  private calibration: StrideCalibration | null = null;
  private issues: Partial<Record<'provider' | 'storage', string>> = {};
  private listeners = new Set<(snapshot: TrackingSnapshot) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastHeartbeat = 0;
  private commands: Promise<unknown> = Promise.resolve();
  private writes: Promise<void> = Promise.resolve();
  private readonly now: () => number;

  constructor(private readonly deps: Deps) {
    this.now = deps.now ?? Date.now;
  }

  subscribe(listener: (snapshot: TrackingSnapshot) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  snapshot(): TrackingSnapshot {
    return {
      phase: this.phase,
      workout: this.workout,
      metrics: this.metrics(),
      route: this.gpsState.route,
      signal: this.signal(),
      issue: this.issues.storage ?? this.issues.provider ?? null,
    };
  }

  start(mode: TrackingMode, options: StartOptions = {}) {
    return this.command(async () => {
      this.move('start');
      this.load(null);
      this.issues = {};
      this.notify();
      try {
        const primary = this.primary(mode);
        const readiness = await primary.prepare(true);
        if (!readiness.ready) throw new Error(readiness.reason);
        const countSteps = mode === 'outdoor' && (await this.stepsReady(true));
        this.calibration = await this.deps.repository.loadCalibration();

        const startedAt = this.now();
        const workout: Workout = {
          id: this.deps.createId(),
          mode,
          status: 'running',
          startedAt,
          endedAt: null,
          lastActiveAt: startedAt,
          segments: [{ startedAt, endedAt: null }],
          weightKg: options.weightKg ?? null,
          strideMeters: mode === 'indoor' ? (this.calibration?.strideMeters ?? null) : null,
          correctedDistanceMeters: null,
          context: options.context ?? {},
        };
        await this.deps.repository.save(workout);
        this.load(workout);
        try {
          await this.startProvider(primary, startedAt);
        } catch (e) {
          await primary.stop().catch(() => {});
          this.load(null);
          await this.deps.repository.delete(workout.id);
          throw e;
        }
        if (countSteps) await this.startSteps(startedAt);
        this.move('started');
        this.startTimer();
      } catch (e) {
        this.move('startFailed');
        this.issues.provider = messageOf(e);
        throw e;
      } finally {
        this.notify();
      }
    });
  }

  pause() {
    return this.command(async () => {
      this.move('pause');
      await this.endSegment('paused');
    });
  }

  resume() {
    return this.command(async () => {
      if (!transition(this.phase, 'resume')) throw new Error(`Cannot resume while ${this.phase}`);
      const workout = this.current();
      delete this.issues.provider;
      const primary = this.primary(workout.mode);
      try {
        const readiness = await primary.prepare(true);
        if (!readiness.ready) throw new Error(readiness.reason);
        const startedAt = this.now();
        const before = workout.segments;
        this.workout = {
          ...workout,
          status: 'running',
          lastActiveAt: startedAt,
          segments: [...before, { startedAt, endedAt: null }],
        };
        try {
          await this.startProvider(primary, startedAt);
        } catch (e) {
          await primary.stop().catch(() => {});
          this.workout = workout;
          throw e;
        }
        if (workout.mode === 'outdoor' && (await this.stepsReady(false))) {
          await this.startSteps(startedAt);
        }
        this.move('resume');
        this.persist();
        this.startTimer();
      } catch (e) {
        this.issues.provider = messageOf(e);
        throw e;
      } finally {
        this.notify();
      }
    });
  }

  /** Finish and return the workout. Everything recorded is in the database when this resolves. */
  stop() {
    return this.command(async () => {
      const wasRunning = this.phase === 'running';
      this.move('stop');
      if (wasRunning) {
        await this.endSegment('finished');
      } else {
        this.workout = { ...this.current(), status: 'finished', endedAt: this.now() };
        this.persist();
      }
      await this.writes;
      this.notify();
      return this.snapshot();
    });
  }

  /** Delete the current workout and its samples. */
  discard() {
    return this.command(async () => {
      const id = this.workout?.id;
      this.stopTimer();
      await this.stopProviders();
      this.clear();
      await this.writes;
      if (id) await this.deps.repository.delete(id);
    });
  }

  /** Forget a finished workout but keep it in the database. */
  reset() {
    return this.command(async () => {
      if (this.phase !== 'finished') return;
      this.clear();
    });
  }

  /**
   * Replace the estimated distance of a finished treadmill workout with the one on the machine,
   * and learn stride length from it. Returns false when it was unsuitable for calibration.
   */
  correctDistance(meters: number) {
    return this.command(async () => {
      const workout = this.current();
      if (this.phase !== 'finished' || workout.mode !== 'indoor') {
        throw new Error('Only a finished treadmill workout can be corrected.');
      }
      if (!Number.isFinite(meters) || meters <= 0) {
        throw new Error('Enter a distance greater than zero.');
      }
      const next = calibrateStride(
        this.calibration,
        totalSteps(this.motionState) ?? 0,
        meters,
        this.now(),
      );
      const corrected = { ...workout, correctedDistanceMeters: meters };
      await this.deps.repository.save(corrected);
      if (next) await this.deps.repository.saveCalibration(next);
      this.workout = corrected;
      this.notify();
      return next != null;
    });
  }

  /**
   * Add step totals another device counted during a finished treadmill workout. Each `from` must
   * be the start of a segment. The higher total per segment wins. Returns whether any was used.
   */
  addSteps(workoutId: string, samples: MotionSample[]) {
    return this.command(async () => {
      const workout = this.workout;
      if (this.phase !== 'finished' || workout?.id !== workoutId || workout.mode !== 'indoor') {
        return false;
      }
      const better = samples.filter(
        (s) => s.steps > (this.motionState.bySegment[s.from]?.steps ?? 0),
      );
      if (!better.length) return false;
      this.write(() => this.deps.repository.appendSamples(workout.id, better));
      better.forEach((s) => this.apply(s));
      this.notify();
      return true;
    });
  }

  /**
   * Load a workout that was cut off when the app closed. It comes back paused, because time
   * that was not recorded must not be counted. Returns whether there was one.
   */
  recover() {
    return this.command(async () => {
      if (this.phase !== 'idle') return false;
      const saved = await this.deps.repository.loadUnfinished();
      if (!saved) return false;
      // Android may have kept the location service alive without the app.
      await this.stopProviders();
      const samples = await this.deps.repository.loadSamples(saved.id);
      this.calibration = await this.deps.repository.loadCalibration();

      const open = saved.segments[saved.segments.length - 1];
      let bridge: RawSample[] = [];
      let segments = saved.segments;
      let lastActiveAt = saved.lastActiveAt;
      if (open && open.endedAt == null) {
        lastActiveAt = samples.reduce((t, s) => Math.max(t, s.timestamp), lastActiveAt);
        if (saved.mode === 'indoor') lastActiveAt = await this.bridgeUntil(lastActiveAt);
        bridge = await this.backfill(open.startedAt, lastActiveAt);
        segments = [...saved.segments.slice(0, -1), { ...open, endedAt: lastActiveAt }];
      }
      this.move('recover');
      this.load({ ...saved, status: 'paused', segments, lastActiveAt });
      samples.forEach((s) => this.apply(s));
      this.record(bridge);
      this.persist();
      this.notify();
      return true;
    });
  }

  /** Call when the app returns to the foreground. */
  refresh() {
    return this.command(async () => {
      if (this.phase !== 'running') return;
      const workout = this.current();
      const readiness = await this.primary(workout.mode).prepare(false);
      if (!readiness.ready) this.issues.provider = readiness.reason;
      // Step updates stop while iOS suspends the app, but iOS keeps counting.
      const segment = workout.segments[workout.segments.length - 1];
      this.record(await this.backfill(segment.startedAt, this.now()));
      this.notify();
    });
  }

  private metrics(): TrackingMetrics | null {
    const w = this.workout;
    if (!w) return null;
    const now = this.now();
    const live = this.phase === 'running';
    const outdoor = w.mode === 'outdoor';
    const durationSeconds = activeMs(w.segments, now) / 1000;
    const estimate = outdoor ? null : estimatedDistance(this.motionState, w.strideMeters);
    // Until a first fix there is no measured distance, which is different from zero.
    const measured = this.gpsState.route.length ? this.gpsState.distanceMeters : null;
    const distanceMeters = outdoor ? measured : (w.correctedDistanceMeters ?? estimate);
    const speed = !live
      ? null
      : outdoor
        ? currentSpeed(this.gpsState.marks, now)
        : estimatedSpeed(this.motionState, w.strideMeters, now);
    const average = averageSpeed(distanceMeters, durationSeconds);
    return {
      distanceMeters,
      distanceSource: outdoor
        ? 'gps'
        : w.correctedDistanceMeters != null
          ? 'manual_corrected'
          : 'pedometer_estimated',
      isDistanceEstimated: !outdoor && w.correctedDistanceMeters == null,
      durationSeconds,
      elapsedSeconds: ((w.endedAt ?? now) - w.startedAt) / 1000,
      currentPaceSecondsPerKm: speedToPace(speed),
      averagePaceSecondsPerKm: speedToPace(average),
      currentSpeedMps: speed,
      averageSpeedMps: average,
      steps: totalSteps(this.motionState),
      cadenceSpm: live ? cadence(this.motionState, now) : null,
      caloriesKcal: estimateKcal(w.weightKg, average, durationSeconds),
    };
  }

  private signal(): GpsSignal {
    const w = this.workout;
    if (w?.mode !== 'outdoor' || this.phase !== 'running') return 'none';
    const { route, lastAccuracy } = this.gpsState;
    if (route[route.length - 1]?.segment !== w.segments.length - 1) return 'searching';
    return lastAccuracy != null && lastAccuracy > WEAK_ACCURACY_M ? 'weak' : 'good';
  }

  /** Save raw samples, then fold them into the metrics. */
  private record(samples: RawSample[]) {
    const workout = this.workout;
    if (!workout || !samples.length || this.phase === 'finished') return;
    this.write(() => this.deps.repository.appendSamples(workout.id, samples));
    samples.forEach((s) => this.apply(s));
  }

  private apply(sample: RawSample) {
    const { segments } = this.current();
    if (sample.kind === 'gps') {
      this.gpsState = applyGpsSample(this.gpsState, sample, segments).state;
    } else {
      this.motionState = applyMotionSample(this.motionState, sample, segments);
    }
  }

  private async endSegment(status: 'paused' | 'finished') {
    const at = this.now();
    const workout = this.current();
    const open = workout.segments[workout.segments.length - 1];
    this.workout = {
      ...workout,
      lastActiveAt: at,
      segments: [...workout.segments.slice(0, -1), { ...open, endedAt: at }],
    };
    this.stopTimer();
    this.notify();
    await this.stopProviders();
    // Live step updates lag by a few seconds; ask for the final count.
    const final = await this.backfill(open.startedAt, at);
    this.write(() => this.deps.repository.appendSamples(workout.id, final));
    final.forEach((s) => this.apply(s));
    this.workout = {
      ...this.current(),
      status,
      endedAt: status === 'finished' ? at : null,
    };
    this.persist();
    this.notify();
  }

  private async backfill(from: number, to: number): Promise<RawSample[]> {
    try {
      if (!(await this.stepsReady(false))) return [];
      return await this.deps.motion.backfill(from, to);
    } catch (e) {
      console.warn('NomadRun step history unavailable', e);
      return [];
    }
  }

  /** Extend a treadmill workout to now if iOS recorded the runner moving the whole time. */
  private async bridgeUntil(lastActiveAt: number) {
    const now = this.now();
    const gap = now - lastActiveAt;
    if (gap <= 0 || gap > MAX_BRIDGE_MS) return lastActiveAt;
    const steps = (await this.backfill(lastActiveAt, now)).reduce(
      (n, s) => (s.kind === 'motion' ? n + s.steps : n),
      0,
    );
    return steps / (gap / 60_000) >= STILL_MOVING_SPM ? now : lastActiveAt;
  }

  private primary(mode: TrackingMode) {
    return mode === 'outdoor' ? this.deps.gps : this.deps.motion;
  }

  private startProvider(provider: TrackingProvider, segmentStartedAt: number) {
    return provider.start(segmentStartedAt, {
      onSamples: (samples) => {
        this.record(samples);
        this.notify();
      },
      onIssue: (message) => {
        if (message) this.issues.provider = message;
        else delete this.issues.provider;
        this.notify();
      },
    });
  }

  private async stepsReady(prompt: boolean) {
    try {
      return (await this.deps.motion.prepare(prompt)).ready;
    } catch {
      return false;
    }
  }

  /** Outdoor steps are a bonus and never affect distance, so failure does not stop the run. */
  private async startSteps(segmentStartedAt: number) {
    try {
      await this.startProvider(this.deps.motion, segmentStartedAt);
    } catch (e) {
      console.warn('NomadRun step counting unavailable', e);
    }
  }

  private async stopProviders() {
    for (const provider of [this.deps.gps, this.deps.motion]) {
      try {
        await provider.stop();
      } catch (e) {
        console.warn('NomadRun could not stop a sensor', e);
      }
    }
  }

  private startTimer() {
    this.stopTimer();
    this.lastHeartbeat = this.now();
    this.timer = setInterval(() => {
      const now = this.now();
      if (this.workout && now - this.lastHeartbeat >= HEARTBEAT_MS) {
        this.lastHeartbeat = now;
        this.workout = { ...this.workout, lastActiveAt: now };
        this.persist();
      }
      this.notify();
    }, TICK_MS);
  }

  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private load(workout: Workout | null) {
    this.workout = workout;
    this.gpsState = { ...emptyGpsState, route: [] };
    this.motionState = emptyMotionState;
  }

  private clear() {
    if (this.phase !== 'idle') this.move('reset');
    this.load(null);
    this.issues = {};
    this.notify();
  }

  private current(): Workout {
    if (!this.workout) throw new Error('No workout in progress');
    return this.workout;
  }

  private move(event: TrackingEvent) {
    const next = transition(this.phase, event);
    if (!next) throw new Error(`Cannot ${event} while ${this.phase}`);
    this.phase = next;
  }

  /** Run commands one at a time, so a double tap cannot interleave them. */
  private command<T>(run: () => Promise<T>): Promise<T> {
    const result = this.commands.then(run);
    this.commands = result.catch(() => {});
    return result;
  }

  private persist() {
    const workout = this.workout;
    if (workout) this.write(() => this.deps.repository.save(workout));
  }

  private write(run: () => Promise<void>) {
    // The warning stays for the whole run: a later success does not bring lost samples back.
    this.writes = this.writes.then(run).catch((e) => {
      console.warn('NomadRun could not save tracking data', e);
      this.issues.storage = 'Could not save part of this run. Check free storage.';
    });
  }

  private notify() {
    const snapshot = this.snapshot();
    this.listeners.forEach((listener) => listener(snapshot));
  }
}

function messageOf(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}
