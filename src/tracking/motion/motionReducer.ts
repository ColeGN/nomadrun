import { currentSpeed, pushMark, type DistanceMark } from '@/src/tracking/calculations/pace';
import type { MotionSample, Segment } from '@/src/tracking/types';

const CADENCE_FRESH_MS = 12_000;

export type MotionState = {
  /** Highest reading per segment, keyed by segment start. */
  bySegment: Record<number, { steps: number; distanceMeters: number | null }>;
  /** Total steps over time, for current pace and cadence. */
  stepMarks: DistanceMark[];
  latest: MotionSample | null;
};

export const emptyMotionState: MotionState = { bySegment: {}, stepMarks: [], latest: null };

/**
 * Readings are running totals for a segment, so the highest one replaces the previous. Live
 * updates and backfills can therefore overlap without counting a step twice.
 */
export function applyMotionSample(
  state: MotionState,
  sample: MotionSample,
  segments: Segment[],
): MotionState {
  const segment = segments.find((s) => s.startedAt === sample.from);
  if (!segment || !(sample.steps >= 0)) return state;
  if (segment.endedAt != null && sample.timestamp > segment.endedAt) return state;

  const previous = state.bySegment[sample.from];
  if (previous && sample.steps < previous.steps) return state;
  const distances = [previous?.distanceMeters, sample.distanceMeters].filter((d) => d != null);
  const bySegment = {
    ...state.bySegment,
    [sample.from]: {
      steps: sample.steps,
      distanceMeters: distances.length ? Math.max(...distances) : null,
    },
  };
  const next = { ...state, bySegment };
  if (state.latest && sample.timestamp <= state.latest.timestamp) return next;
  const mark = { timestamp: sample.timestamp, meters: totalSteps(next) ?? 0 };
  const sameSegment = state.latest?.from === sample.from;
  return {
    ...next,
    latest: sample,
    stepMarks: sameSegment ? pushMark(state.stepMarks, mark) : [mark],
  };
}

export function totalSteps(state: Pick<MotionState, 'bySegment'>): number | null {
  const all = Object.values(state.bySegment);
  return all.length ? all.reduce((sum, s) => sum + s.steps, 0) : null;
}

/** Calibrated stride when there is one, otherwise Apple's estimate, otherwise unknown. */
export function estimatedDistance(state: MotionState, strideMeters: number | null): number | null {
  const steps = totalSteps(state);
  if (steps == null) return null;
  if (strideMeters != null) return steps * strideMeters;
  const all = Object.values(state.bySegment);
  if (all.some((s) => s.distanceMeters == null && s.steps > 0)) return null;
  return all.reduce((sum, s) => sum + (s.distanceMeters ?? 0), 0);
}

function stepsPerSecond(state: MotionState, now: number) {
  return currentSpeed(state.stepMarks, now);
}

export function cadence(state: MotionState, now: number): number | null {
  const { latest } = state;
  if (latest?.cadenceSpm != null && now - latest.timestamp <= CADENCE_FRESH_MS) {
    return latest.cadenceSpm;
  }
  const rate = stepsPerSecond(state, now);
  return rate == null ? null : rate * 60;
}

export function estimatedSpeed(
  state: MotionState,
  strideMeters: number | null,
  now: number,
): number | null {
  const steps = totalSteps(state);
  const meters = estimatedDistance(state, strideMeters);
  const rate = stepsPerSecond(state, now);
  if (!steps || meters == null || rate == null) return null;
  return rate * (meters / steps);
}
