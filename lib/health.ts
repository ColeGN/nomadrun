import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getDeviceStepsSince } from '@/lib/steps';
import { getLocalRuns } from '@/lib/storage';
import type { LocalRunDraft } from '@/types';

export type HealthActivity = {
  steps: number;
  distanceMeters: number;
};

const EMPTY: HealthActivity = { steps: 0, distanceMeters: 0 };

/** Minimal surface we call — avoid importing the native package for typing. */
type HealthKitLike = {
  isAvailable: () => boolean;
  requestAuthorization: (opts: {
    toRead: string[];
    toShare: string[];
  }) => Promise<unknown>;
  queryStatistics: (opts: {
    type: string;
    unit: string;
    from: Date;
    to: Date;
    options: number;
  }) => Promise<{ sum?: number }>;
  QuantityType: { stepCount: string; distanceWalkingRunning: string };
  Unit: { count: string; meter: string };
  StatisticsOption: { cumulativeSum: number };
};

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Custom native modules (HealthKit) are not in Expo Go. */
function isExpoGo(): boolean {
  return (
    Constants.appOwnership === 'expo' ||
    Constants.executionEnvironment === 'storeClient'
  );
}

function hasNativeHealthKit(): boolean {
  if (Platform.OS === 'web' || isExpoGo()) return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requireOptionalNativeModule } = require('expo-modules-core') as {
      requireOptionalNativeModule: (name: string) => unknown;
    };
    return Boolean(requireOptionalNativeModule('ExpoHealthKit'));
  } catch {
    return false;
  }
}

async function loadKit(): Promise<HealthKitLike | null> {
  if (!hasNativeHealthKit()) return null;
  try {
    // Only reached in a real native build that links ExpoHealthKit.
    return (await import('@appeeky/expo-healthkit')) as unknown as HealthKitLike;
  } catch {
    return null;
  }
}

export async function isHealthAvailable(): Promise<boolean> {
  const HealthKit = await loadKit();
  if (!HealthKit) return false;
  try {
    return HealthKit.isAvailable();
  } catch {
    return false;
  }
}

export async function requestHealthPermissions(): Promise<boolean> {
  if (isExpoGo()) return false;
  const HealthKit = await loadKit();
  if (!HealthKit || !HealthKit.isAvailable()) return false;
  try {
    await HealthKit.requestAuthorization({
      toRead: [
        HealthKit.QuantityType.stepCount,
        HealthKit.QuantityType.distanceWalkingRunning,
      ],
      toShare: [],
    });
    return true;
  } catch {
    return false;
  }
}

/** Steps and distance from every device that writes to Health, such as an Apple Watch. */
export async function getHealthActivity(from: Date, to = new Date()): Promise<HealthActivity> {
  if (isExpoGo()) return EMPTY;
  const HealthKit = await loadKit();
  if (!HealthKit || !HealthKit.isAvailable()) return EMPTY;

  const fromDate = from.getTime() > to.getTime() ? to : from;

  try {
    const [stepsStats, distanceStats] = await Promise.all([
      HealthKit.queryStatistics({
        type: HealthKit.QuantityType.stepCount,
        unit: HealthKit.Unit.count,
        from: fromDate,
        to,
        options: HealthKit.StatisticsOption.cumulativeSum,
      }),
      HealthKit.queryStatistics({
        type: HealthKit.QuantityType.distanceWalkingRunning,
        unit: HealthKit.Unit.meter,
        from: fromDate,
        to,
        options: HealthKit.StatisticsOption.cumulativeSum,
      }),
    ]);

    return {
      steps: Math.max(0, Math.round(stepsStats.sum ?? 0)),
      distanceMeters: Math.max(0, distanceStats.sum ?? 0),
    };
  } catch {
    return EMPTY;
  }
}

/**
 * Health data when available, otherwise the phone's step sensor and saved runs.
 * Takes the larger value, because Health reports 0 when read access is denied.
 */
export async function getActivitySince(
  from: Date,
  includeRun: (run: LocalRunDraft) => boolean = () => true,
): Promise<HealthActivity> {
  const [health, deviceSteps, runs] = await Promise.all([
    getHealthActivity(from),
    getDeviceStepsSince(from),
    getLocalRuns(),
  ]);
  const runMeters = runs
    .filter((run) => new Date(run.startedAt).getTime() >= from.getTime() && includeRun(run))
    .reduce((sum, run) => sum + run.distanceMeters, 0);
  return {
    steps: Math.max(health.steps, deviceSteps),
    distanceMeters: Math.max(health.distanceMeters, runMeters),
  };
}

export async function getTodayActivity(): Promise<HealthActivity> {
  return getActivitySince(startOfToday());
}

export function isHealthBackedChallenge(type: string) {
  return type === 'total_distance' || type === 'steps';
}
