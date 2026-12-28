const WINDOW_MS = 20_000;
const MIN_WINDOW_MS = 5_000;
const MIN_WINDOW_METERS = 5;
const STALE_MS = 12_000;
/** Below this an average is mostly noise. */
const MIN_AVERAGE_METERS = 20;

export type DistanceMark = { timestamp: number; meters: number };

/** Add a mark and drop the ones that have left the rolling window. */
export function pushMark(marks: DistanceMark[], mark: DistanceMark): DistanceMark[] {
  return [...marks.filter((m) => m.timestamp >= mark.timestamp - WINDOW_MS), mark];
}

/** Speed over the last ~20 s. Null when there is too little recent movement to tell. */
export function currentSpeed(marks: DistanceMark[], now: number): number | null {
  if (marks.length < 2) return null;
  const first = marks[0];
  const last = marks[marks.length - 1];
  if (now - last.timestamp > STALE_MS) return null;
  const ms = last.timestamp - first.timestamp;
  const meters = last.meters - first.meters;
  if (ms < MIN_WINDOW_MS || meters < MIN_WINDOW_METERS) return null;
  return meters / (ms / 1000);
}

export function averageSpeed(meters: number | null, activeSeconds: number): number | null {
  if (meters == null || meters < MIN_AVERAGE_METERS || activeSeconds <= 0) return null;
  return meters / activeSeconds;
}

export function speedToPace(mps: number | null): number | null {
  return mps == null || mps <= 0 ? null : 1000 / mps;
}
