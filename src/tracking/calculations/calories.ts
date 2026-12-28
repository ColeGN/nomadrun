const WALK_RUN_BOUNDARY_MPS = 2;

/**
 * Estimated gross energy from the ACSM walking and running equations on level ground.
 * Null without a weight or a measured speed, rather than assuming either.
 */
export function estimateKcal(
  weightKg: number | null,
  averageSpeedMps: number | null,
  activeSeconds: number,
): number | null {
  if (weightKg == null || averageSpeedMps == null) return null;
  const metersPerMinute = averageSpeedMps * 60;
  const cost = averageSpeedMps < WALK_RUN_BOUNDARY_MPS ? 0.1 : 0.2;
  const vo2 = cost * metersPerMinute + 3.5; // ml of O2 per kg per minute
  return ((vo2 * weightKg) / 1000) * 5 * (activeSeconds / 60);
}
