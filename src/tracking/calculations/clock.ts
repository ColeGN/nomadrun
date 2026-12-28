import type { Segment } from '@/src/tracking/types';

export function activeMs(segments: Segment[], now: number) {
  return segments.reduce((sum, s) => sum + Math.max(0, (s.endedAt ?? now) - s.startedAt), 0);
}

/** The segment that was recording at `timestamp`, or -1 if none was. */
export function segmentIndexAt(segments: Segment[], timestamp: number) {
  for (let i = segments.length - 1; i >= 0; i--) {
    const s = segments[i];
    if (timestamp >= s.startedAt && (s.endedAt == null || timestamp <= s.endedAt)) return i;
  }
  return -1;
}
