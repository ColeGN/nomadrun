import * as Crypto from 'expo-crypto';
import * as Location from 'expo-location';
import { create } from 'zustand';
import { validateRunGps, isDuplicateRun } from '@/lib/antiCheat';
import {
  bestPaceFromSplits,
  computeSplits,
  distanceFromPoints,
  encodePolyline,
  filterGpsNoise,
} from '@/lib/geo';
import { estimateCalories } from '@/lib/format';
import {
  clearActiveRunSnapshot,
  getLocalRuns,
  loadActiveRunSnapshot,
  saveActiveRunSnapshot,
  upsertLocalRun,
} from '@/lib/storage';
import type { SuggestedRoute } from '@/lib/routes';
import type { GpsPoint, LocalRunDraft, PostVisibility, RunType } from '@/types';

export const LOCATION_TASK = 'NOMADRUN_BACKGROUND_LOCATION';

let foregroundSub: Location.LocationSubscription | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;

const locationAccuracy =
  Location.Accuracy?.BestForNavigation ?? Location.Accuracy?.High ?? 4;

function toGpsPoint(loc: Location.LocationObject): GpsPoint {
  return {
    latitude: loc.coords.latitude,
    longitude: loc.coords.longitude,
    altitude: loc.coords.altitude,
    speed: loc.coords.speed,
    accuracy: loc.coords.accuracy,
    timestamp: loc.timestamp,
  };
}

async function stopForegroundWatch() {
  if (foregroundSub) {
    foregroundSub.remove();
    foregroundSub = null;
  }
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

async function startPollingWatch(onPoint: (point: GpsPoint) => void) {
  if (typeof Location.getCurrentPositionAsync !== 'function') {
    throw new Error('Location tracking is unavailable in this build. Rebuild with expo run:ios.');
  }

  const tick = async () => {
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: locationAccuracy });
      onPoint(toGpsPoint(loc));
    } catch {
      // ignore transient GPS errors while polling
    }
  };
  await tick();
  pollTimer = setInterval(() => {
    void tick();
  }, 1000);
}

async function startForegroundWatch(onPoint: (point: GpsPoint) => void) {
  await stopForegroundWatch();

  if (typeof Location.watchPositionAsync === 'function') {
    try {
      foregroundSub = await Location.watchPositionAsync(
        {
          accuracy: locationAccuracy,
          timeInterval: 1000,
          distanceInterval: 3,
        },
        (loc) => onPoint(toGpsPoint(loc)),
      );
      return;
    } catch {
      // Fall through to polling if the native watch API fails.
    }
  }

  await startPollingWatch(onPoint);
}

type RunPhase = 'idle' | 'running' | 'paused' | 'review';

type RunState = {
  phase: RunPhase;
  runType: RunType;
  plannedRoute: SuggestedRoute | null;
  points: GpsPoint[];
  startedAt: number | null;
  pausedAt: number | null;
  accumulatedPauseMs: number;
  poorSignal: boolean;
  error: string | null;
  draft: LocalRunDraft | null;
  history: LocalRunDraft[];
  setRunType: (t: RunType) => void;
  setPlannedRoute: (route: SuggestedRoute | null) => void;
  hydrate: () => Promise<void>;
  start: () => Promise<void>;
  pause: () => void;
  resume: () => void;
  stopToReview: () => Promise<void>;
  discard: () => Promise<void>;
  saveDraft: (extra: {
    caption?: string;
    photoUri?: string;
    isPublic?: boolean;
    visibility?: PostVisibility;
    title?: string;
  }) => Promise<LocalRunDraft>;
  pushPoint: (point: GpsPoint) => void;
  liveStats: () => {
    distanceMeters: number;
    durationSeconds: number;
    currentPace: number;
    averagePace: number;
    calories: number;
  };
};

function nowMs() {
  return Date.now();
}

export const useRunStore = create<RunState>((set, get) => ({
  phase: 'idle',
  runType: 'easy',
  plannedRoute: null,
  points: [],
  startedAt: null,
  pausedAt: null,
  accumulatedPauseMs: 0,
  poorSignal: false,
  error: null,
  draft: null,
  history: [],

  setRunType: (t) => set({ runType: t }),
  setPlannedRoute: (route) => set({ plannedRoute: route }),

  hydrate: async () => {
    const history = await getLocalRuns();
    const snap = await loadActiveRunSnapshot<{
      phase: RunPhase;
      runType: RunType;
      points: GpsPoint[];
      startedAt: number | null;
      accumulatedPauseMs: number;
    }>();
    if (snap?.phase === 'running' || snap?.phase === 'paused') {
      set({ ...snap, history, pausedAt: snap.phase === 'paused' ? nowMs() : null });
    } else {
      set({ history });
    }
  },

  pushPoint: (point) => {
    const { phase, points } = get();
    if (phase !== 'running') return;
    const poorSignal = point.accuracy != null && point.accuracy > 40;
    const next = [...points, point];
    set({ points: next, poorSignal });
    void saveActiveRunSnapshot({
      phase: 'running',
      runType: get().runType,
      points: next,
      startedAt: get().startedAt,
      accumulatedPauseMs: get().accumulatedPauseMs,
    });
  },

  start: async () => {
    set({ error: null });
    const fg = await Location.requestForegroundPermissionsAsync();
    if (fg.status !== 'granted') {
      set({ error: 'Location permission is required to track runs.' });
      throw new Error('Location permission denied');
    }
    await Location.requestBackgroundPermissionsAsync();

    set({
      phase: 'running',
      points: [],
      startedAt: nowMs(),
      pausedAt: null,
      accumulatedPauseMs: 0,
      draft: null,
    });

    // Always keep a foreground watch (works in Expo Go / simulator).
    await startForegroundWatch((point) => get().pushPoint(point));

    // Best-effort background task for locked screen (dev builds).
    try {
      if (typeof Location.startLocationUpdatesAsync === 'function') {
        await Location.startLocationUpdatesAsync(LOCATION_TASK, {
          accuracy: locationAccuracy,
          timeInterval: 1000,
          distanceInterval: 5,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: 'NomadRun',
            notificationBody: 'Tracking your run',
            notificationColor: '#7CFF4F',
          },
          pausesUpdatesAutomatically: false,
        });
      }
    } catch {
      // Background updates unavailable — foreground watch continues.
    }
  },

  pause: () => {
    if (get().phase !== 'running') return;
    set({ phase: 'paused', pausedAt: nowMs() });
  },

  resume: () => {
    const { phase, pausedAt, accumulatedPauseMs } = get();
    if (phase !== 'paused' || !pausedAt) return;
    set({
      phase: 'running',
      accumulatedPauseMs: accumulatedPauseMs + (nowMs() - pausedAt),
      pausedAt: null,
    });
  },

  stopToReview: async () => {
    await stopForegroundWatch();
    try {
      const started = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
      if (started) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    } catch {
      // ignore
    }

    const { points, startedAt, accumulatedPauseMs, pausedAt, runType, plannedRoute } = get();
    const end = nowMs();
    const pauseExtra = pausedAt ? end - pausedAt : 0;
    const durationSeconds = Math.max(
      1,
      Math.floor(((startedAt ? end - startedAt : 0) - accumulatedPauseMs - pauseExtra) / 1000),
    );

    const validation = validateRunGps(points, durationSeconds);
    if (!validation.ok) {
      set({ error: validation.reason, phase: 'review', draft: null });
      return;
    }

    const cleaned = validation.cleaned;
    const distanceMeters = validation.distanceMeters;
    const splits = computeSplits(cleaned);
    const averagePace =
      distanceMeters > 0 ? durationSeconds / (distanceMeters / 1000) : 0;
    const bestPace = bestPaceFromSplits(splits) || averagePace;

    const draft: LocalRunDraft = {
      id: Crypto.randomUUID(),
      userId: null,
      title: plannedRoute?.title ?? `${runType[0].toUpperCase()}${runType.slice(1)} run`,
      runType,
      distanceMeters,
      durationSeconds,
      movingDurationSeconds: durationSeconds,
      averagePaceSecondsPerKm: averagePace,
      bestPaceSecondsPerKm: bestPace,
      calories: estimateCalories(distanceMeters, durationSeconds),
      startedAt: new Date(startedAt ?? end).toISOString(),
      endedAt: new Date(end).toISOString(),
      routePolyline: encodePolyline(cleaned),
      gpsPoints: cleaned,
      splits,
      isPublic: true,
      visibility: 'public',
      synced: false,
      createdAt: new Date().toISOString(),
    };

    set({ phase: 'review', draft, points: cleaned, error: null });
    await clearActiveRunSnapshot();
  },

  discard: async () => {
    await stopForegroundWatch();
    try {
      const started = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
      if (started) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    } catch {
      // ignore
    }
    await clearActiveRunSnapshot();
    set({
      phase: 'idle',
      points: [],
      startedAt: null,
      pausedAt: null,
      accumulatedPauseMs: 0,
      draft: null,
      error: null,
    });
  },

  saveDraft: async (extra) => {
    const { draft, history } = get();
    if (!draft) throw new Error('No run to save');
    if (isDuplicateRun(draft, history)) {
      throw new Error('Duplicate run detected. Not saved.');
    }
    const cleaned = filterGpsNoise(draft.gpsPoints);
    const visibility = extra.visibility ?? draft.visibility ?? 'public';
    const finalDraft: LocalRunDraft = {
      ...draft,
      ...extra,
      title: extra.title ?? draft.title,
      visibility,
      isPublic: extra.isPublic ?? visibility === 'public',
      gpsPoints: cleaned,
      distanceMeters: distanceFromPoints(cleaned) || draft.distanceMeters,
      routePolyline: encodePolyline(cleaned),
      synced: false,
    };
    await upsertLocalRun(finalDraft);
    const nextHistory = [finalDraft, ...history];
    set({ history: nextHistory, phase: 'idle', draft: null, points: [] });
    return finalDraft;
  },

  liveStats: () => {
    const { points, startedAt, accumulatedPauseMs, pausedAt, phase } = get();
    const cleaned = filterGpsNoise(points);
    const distanceMeters = distanceFromPoints(cleaned);
    const end = phase === 'paused' && pausedAt ? pausedAt : nowMs();
    const durationSeconds = Math.max(
      0,
      Math.floor(((startedAt ? end - startedAt : 0) - accumulatedPauseMs) / 1000),
    );
    const averagePace =
      distanceMeters > 20 ? durationSeconds / (distanceMeters / 1000) : 0;
    let currentPace = 0;
    if (cleaned.length >= 2) {
      const a = cleaned[cleaned.length - 2];
      const b = cleaned[cleaned.length - 1];
      const d = distanceFromPoints([a, b]);
      const dt = Math.max((b.timestamp - a.timestamp) / 1000, 0.001);
      currentPace = d > 0 ? 1000 / (d / dt) : 0;
    }
    return {
      distanceMeters,
      durationSeconds,
      currentPace,
      averagePace,
      calories: estimateCalories(distanceMeters, durationSeconds),
    };
  },
}));
