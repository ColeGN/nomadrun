import { haversineMeters } from '@/lib/geo';
import { pushMark, type DistanceMark } from '@/src/tracking/calculations/pace';
import { segmentIndexAt } from '@/src/tracking/calculations/clock';
import type { GpsSample, RoutePoint, Segment } from '@/src/tracking/types';

const MAX_ACCURACY_M = 40;
/** Faster than any runner, so it must be a GPS jump. */
const MAX_SPEED_MPS = 12;
const MIN_MOVE_M = 3;
const MAX_MOVE_M = 10;
const STANDING_MPS = 0.3;
/** After this many jumps in a row the old position was the wrong one. */
const JUMPS_BEFORE_REANCHOR = 3;

export type GpsVerdict =
  | 'accepted'
  | 'invalid'
  | 'outside_segment'
  | 'duplicate'
  | 'inaccurate'
  | 'jump'
  | 'drift';

export type GpsState = {
  distanceMeters: number;
  route: RoutePoint[];
  marks: DistanceMark[];
  lastTimestamp: number;
  lastAccuracy: number | null;
  jumps: number;
};

export const emptyGpsState: GpsState = {
  distanceMeters: 0,
  route: [],
  marks: [],
  lastTimestamp: 0,
  lastAccuracy: null,
  jumps: 0,
};

function isValid(s: GpsSample) {
  return (
    Number.isFinite(s.timestamp) &&
    Math.abs(s.latitude) <= 90 &&
    Math.abs(s.longitude) <= 180 &&
    (s.accuracy == null || s.accuracy >= 0) // iOS reports invalid fixes as negative
  );
}

/**
 * Fold one raw fix into the measured route. Distance is added only between accepted fixes of
 * the same segment, so pauses, drift and jumps never count. The input state is not modified,
 * except that `route` is appended in place to keep long runs fast.
 */
export function applyGpsSample(
  state: GpsState,
  sample: GpsSample,
  segments: Segment[],
): { state: GpsState; verdict: GpsVerdict } {
  if (!isValid(sample)) return { state, verdict: 'invalid' };
  // Also drops cached fixes from before the start and anything recorded while paused.
  const segment = segmentIndexAt(segments, sample.timestamp);
  if (segment < 0) return { state, verdict: 'outside_segment' };
  if (sample.timestamp <= state.lastTimestamp) return { state, verdict: 'duplicate' };

  const seen = { ...state, lastTimestamp: sample.timestamp, lastAccuracy: sample.accuracy };
  if (sample.accuracy != null && sample.accuracy > MAX_ACCURACY_M) {
    return { state: seen, verdict: 'inaccurate' };
  }

  const accept = (addedMeters: number, restartMarks: boolean): GpsState => {
    const distanceMeters = state.distanceMeters + addedMeters;
    const { kind: _kind, ...fix } = sample;
    state.route.push({ ...fix, segment, cumulativeMeters: distanceMeters });
    const mark = { timestamp: sample.timestamp, meters: distanceMeters };
    return {
      ...seen,
      distanceMeters,
      route: state.route,
      marks: restartMarks ? [mark] : pushMark(state.marks, mark),
      jumps: 0,
    };
  };

  const anchor = state.route[state.route.length - 1];
  if (!anchor || anchor.segment !== segment) {
    return { state: accept(0, true), verdict: 'accepted' };
  }

  const meters = haversineMeters(anchor, sample);
  const seconds = (sample.timestamp - anchor.timestamp) / 1000;
  if (meters / seconds > MAX_SPEED_MPS) {
    const jumps = state.jumps + 1;
    if (jumps < JUMPS_BEFORE_REANCHOR) return { state: { ...seen, jumps }, verdict: 'jump' };
    // Carry on from the new position without counting the jump itself.
    return { state: accept(0, true), verdict: 'accepted' };
  }

  // Keep the anchor until movement clearly exceeds the noise, so slow movement still adds up.
  const accuracy = sample.accuracy ?? MIN_MOVE_M;
  const minMove = Math.min(MAX_MOVE_M, Math.max(MIN_MOVE_M, accuracy / 2));
  const standing =
    sample.speed != null && sample.speed >= 0 && sample.speed < STANDING_MPS && meters < accuracy;
  if (meters < minMove || standing) return { state: { ...seen, jumps: 0 }, verdict: 'drift' };

  return { state: accept(meters, false), verdict: 'accepted' };
}
