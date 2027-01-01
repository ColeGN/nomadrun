import type { StrideCalibration } from '@/src/tracking/types';

const MIN_STEPS = 300;
const MIN_STRIDE_M = 0.3;
export const MAX_STRIDE_M = 2.2;
/** Caps old data so the stride can still follow changes in form or fitness. */
const MAX_HISTORY_STEPS = 10_000;

/**
 * Learn stride length from a treadmill distance the runner typed in. Returns null when the
 * workout was too short or the result is not humanly plausible.
 */
export function calibrateStride(
  previous: StrideCalibration | null,
  steps: number,
  actualMeters: number,
  now: number,
): StrideCalibration | null {
  if (!(steps >= MIN_STEPS)) return null;
  const measured = actualMeters / steps;
  if (!(measured >= MIN_STRIDE_M && measured <= MAX_STRIDE_M)) return null;
  const weight = Math.min(previous?.steps ?? 0, MAX_HISTORY_STEPS);
  const strideMeters = ((previous?.strideMeters ?? 0) * weight + actualMeters) / (weight + steps);
  return { strideMeters, steps: weight + steps, updatedAt: now };
}
