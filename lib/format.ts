export function metersToKm(meters: number, digits = 2) {
  return (meters / 1000).toFixed(digits);
}

export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function formatPace(secondsPerKm: number) {
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0 || secondsPerKm > 3600) {
    return '–:––';
  }
  const m = Math.floor(secondsPerKm / 60);
  const s = Math.round(secondsPerKm % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function estimateCalories(distanceMeters: number, durationSeconds: number) {
  // Rough MET estimate for running (~9.8 MET at moderate effort)
  const hours = durationSeconds / 3600;
  const weightKg = 70;
  const met = distanceMeters / Math.max(durationSeconds, 1) > 3.5 ? 11 : 9.8;
  return Math.round(met * weightKg * hours);
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}
