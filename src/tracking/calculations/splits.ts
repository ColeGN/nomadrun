import type { RoutePoint, Segment } from '@/src/tracking/types';
import type { KmSplit } from '@/types';
import { activeMs } from './clock';

/** Active milliseconds between the workout start and `timestamp`. */
function activeAt(segments: Segment[], timestamp: number) {
  return activeMs(
    segments
      .filter((s) => s.startedAt <= timestamp)
      .map((s) => ({ ...s, endedAt: Math.min(s.endedAt ?? timestamp, timestamp) })),
    timestamp,
  );
}

/** Whole-kilometre splits in active time, interpolated between fixes. */
export function computeSplits(route: RoutePoint[], segments: Segment[]): KmSplit[] {
  const splits: KmSplit[] = [];
  let previousMs = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1];
    const b = route[i];
    while (b.cumulativeMeters >= (splits.length + 1) * 1000) {
      const target = (splits.length + 1) * 1000;
      const ratio = (target - a.cumulativeMeters) / (b.cumulativeMeters - a.cumulativeMeters);
      const from = activeAt(segments, a.timestamp);
      const crossedMs = from + ratio * (activeAt(segments, b.timestamp) - from);
      const seconds = (crossedMs - previousMs) / 1000;
      splits.push({ km: splits.length + 1, durationSeconds: seconds, paceSecondsPerKm: seconds });
      previousMs = crossedMs;
    }
  }
  return splits;
}
