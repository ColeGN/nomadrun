import type { GpsPoint, LocalRunDraft } from '@/types';

const MIN_POINTS = 8;
const MIN_DISTANCE_M = 200;
const MAX_AVG_SPEED_MPS = 6.5; // ~23.4 km/h — elite sprint average ceiling for sustained run
const MIN_AVG_SPEED_MPS = 1.2; // ~4.3 km/h — below walking for "running"

export type ValidationResult =
  | { ok: true }
  | { ok: false; reason: string };

/** `points` and `distanceMeters` come from the tracking engine, already filtered. */
export function validateRunGps(
  points: GpsPoint[],
  distanceMeters: number,
  durationSeconds: number,
): ValidationResult {
  if (points.length < MIN_POINTS) {
    return { ok: false, reason: 'Too few GPS points. Keep running with a clearer sky view.' };
  }
  if (distanceMeters < MIN_DISTANCE_M) {
    return { ok: false, reason: 'Run is too short to save as a valid activity.' };
  }
  const avgSpeed = distanceMeters / Math.max(durationSeconds, 1);
  if (avgSpeed > MAX_AVG_SPEED_MPS) {
    return { ok: false, reason: 'Impossible average speed detected. Run rejected.' };
  }
  if (avgSpeed < MIN_AVG_SPEED_MPS && distanceMeters > 1000) {
    return { ok: false, reason: 'Average speed looks like walking. NomadRun is running-only.' };
  }
  return { ok: true };
}

export function isDuplicateRun(
  candidate: Pick<LocalRunDraft, 'startedAt' | 'endedAt' | 'distanceMeters'>,
  existing: Pick<LocalRunDraft, 'startedAt' | 'endedAt' | 'distanceMeters'>[],
) {
  return existing.some((run) => {
    const startDelta = Math.abs(
      new Date(run.startedAt).getTime() - new Date(candidate.startedAt).getTime(),
    );
    const distDelta = Math.abs(run.distanceMeters - candidate.distanceMeters);
    return startDelta < 90_000 && distDelta < 80;
  });
}
