import { countsForChallenges, validateDistance, validateRunGps } from '@/lib/antiCheat';

it('accepts a treadmill run without GPS but still rejects impossible ones', () => {
  expect(validateRunGps([], 5000, 1800).ok).toBe(false);
  expect(validateDistance(5000, 1800).ok).toBe(true);
  expect(validateDistance(100, 60).ok).toBe(false);
  expect(validateDistance(42_000, 1800).ok).toBe(false);
});

it('counts a treadmill run for challenges only when steps back up the distance', () => {
  expect(countsForChallenges({ distanceMeters: 5000 })).toBe(true);
  expect(countsForChallenges({ treadmill: true, distanceMeters: 5000, steps: 5200 })).toBe(true);
  expect(countsForChallenges({ treadmill: true, distanceMeters: 5000, steps: 300 })).toBe(false);
  expect(countsForChallenges({ treadmill: true, distanceMeters: 5000 })).toBe(false);
});
