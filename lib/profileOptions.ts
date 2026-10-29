import type { ExperienceLevel, RunType } from '@/types';

export const INTEREST_OPTIONS = [
  'Road',
  'Trail',
  'Track',
  'Morning runs',
  'Night runs',
  'Hills',
  'Long distance',
  'Speed work',
  'Group runs',
  'Racing',
  'Recovery',
  'Winter running',
] as const;

export const EXPERIENCE_OPTIONS: { value: ExperienceLevel; label: string; hint: string }[] = [
  { value: 'beginner', label: 'Beginner', hint: 'Building the habit' },
  { value: 'intermediate', label: 'Intermediate', hint: 'Consistent weekly km' },
  { value: 'advanced', label: 'Advanced', hint: 'Training with structure' },
  { value: 'elite', label: 'Elite', hint: 'Race-focused' },
];

export const RUN_TYPE_OPTIONS: { value: RunType; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'tempo', label: 'Tempo' },
  { value: 'long', label: 'Long' },
  { value: 'race', label: 'Race' },
];

export const DISTANCE_PRESETS_KM = [3, 5, 10, 15, 21] as const;

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function experienceLabel(level: ExperienceLevel): string {
  return EXPERIENCE_OPTIONS.find((o) => o.value === level)?.label ?? level;
}
