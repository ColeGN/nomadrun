import { translate, useLanguageStore } from '@/lib/i18n';

export function metersToKm(meters: number, digits = 2) {
  return (meters / 1000).toFixed(digits);
}

/** Short distances in metres, longer ones in km: "120 m", "1.4 km". */
export function formatMeters(meters: number) {
  const rounded = meters < 10 ? Math.round(meters) : Math.round(meters / 10) * 10;
  return rounded < 1000
    ? translate('{0} m', [rounded])
    : translate('{0} km', [(meters / 1000).toFixed(1)]);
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

// Written by hand: phones do not reliably include Mongolian date names.
const WEEKDAYS_MN = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'];
const isMongolian = () => useLanguageStore.getState().language === 'mn';

export function shortDate(iso: string) {
  const date = new Date(iso);
  if (isMongolian()) return `${date.getMonth() + 1}-р сарын ${date.getDate()}`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Day, month and year: "22 Dec 2026", "2026.12.22". */
export function fullDate(iso: string) {
  const date = new Date(iso);
  const day = date.getDate();
  if (isMongolian()) {
    return [date.getFullYear(), date.getMonth() + 1, day].map((n) => String(n).padStart(2, '0')).join('.');
  }
  return `${day} ${date.toLocaleDateString('en-US', { month: 'short' })} ${date.getFullYear()}`;
}

/** Weekday and time: "Tue 7:30 AM", "Мя 07:30". */
export function clockLabel(iso: string) {
  const date = new Date(iso);
  if (isMongolian()) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${WEEKDAYS_MN[date.getDay()]} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  return date.toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}
