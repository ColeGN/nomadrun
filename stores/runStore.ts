import { create } from 'zustand';
import { validateRunGps, isDuplicateRun } from '@/lib/antiCheat';
import { bestPaceFromSplits, encodePolyline } from '@/lib/geo';
import { useAuthStore } from '@/stores/authStore';
import { getLocalRuns, upsertLocalRun } from '@/lib/storage';
import type { SuggestedRoute } from '@/lib/routes';
import { computeSplits, tracking, type TrackingSnapshot } from '@/src/tracking';
import type { GpsPoint, LocalRunDraft, PostVisibility, RunType } from '@/types';

/** There is no weight in the profile yet, so calories assume this. */
const ASSUMED_WEIGHT_KG = 70;

type RunPhase = 'idle' | 'running' | 'paused' | 'review';

/** What the tracker keeps with a run, so it survives the app closing. */
type RunContext = { runType?: RunType; plannedRoute?: SuggestedRoute | null };

type RunState = {
  phase: RunPhase;
  runType: RunType;
  plannedRoute: SuggestedRoute | null;
  points: GpsPoint[];
  /** Null until the step sensor has reported. */
  steps: number | null;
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
  liveStats: () => {
    distanceMeters: number;
    durationSeconds: number;
    currentPace: number;
    averagePace: number;
    calories: number;
  };
};

function toDraft(
  { workout, metrics, route }: TrackingSnapshot,
  runType: RunType,
  plannedRoute: SuggestedRoute | null,
): LocalRunDraft {
  if (!workout || !metrics) throw new Error('No run to review');
  const splits = computeSplits(route, workout.segments);
  const averagePace = metrics.averagePaceSecondsPerKm ?? 0;
  return {
    id: workout.id,
    userId: null,
    title: plannedRoute?.title ?? `${runType[0].toUpperCase()}${runType.slice(1)} run`,
    runType,
    distanceMeters: metrics.distanceMeters ?? 0,
    steps: metrics.steps ?? undefined,
    durationSeconds: Math.floor(metrics.durationSeconds),
    movingDurationSeconds: Math.floor(metrics.durationSeconds),
    averagePaceSecondsPerKm: averagePace,
    bestPaceSecondsPerKm: bestPaceFromSplits(splits) || averagePace,
    calories: Math.round(metrics.caloriesKcal ?? 0),
    startedAt: new Date(workout.startedAt).toISOString(),
    endedAt: new Date(workout.endedAt ?? Date.now()).toISOString(),
    routePolyline: encodePolyline(route),
    gpsPoints: [...route],
    splits,
    isPublic: true,
    visibility: 'public',
    synced: false,
    createdAt: new Date().toISOString(),
  };
}

/** Everything the runner has run: the profile total plus the runs saved on this phone. */
function totalKm(history: LocalRunDraft[], profile = useAuthStore.getState().profile) {
  const saved = history.reduce((sum, run) => sum + run.distanceMeters, 0);
  return ((profile?.total_distance_meters ?? 0) + saved) / 1000;
}

export function useTotalKm() {
  const profile = useAuthStore((s) => s.profile);
  return totalKm(useRunStore((s) => s.history), profile);
}

/** Connects the outdoor run screens to the tracking engine, which owns all measurements. */
export const useRunStore = create<RunState>((set, get) => ({
  phase: 'idle',
  runType: 'easy',
  plannedRoute: null,
  points: [],
  steps: null,
  poorSignal: false,
  error: null,
  draft: null,
  history: [],

  setRunType: (t) => set({ runType: t }),
  setPlannedRoute: (route) => set({ plannedRoute: route }),

  hydrate: async () => {
    set({ history: await getLocalRuns() });
    try {
      if (!(await tracking.recover())) return;
      const { runType, plannedRoute } = tracking.snapshot().workout?.context as RunContext;
      set({ runType: runType ?? 'easy', plannedRoute: plannedRoute ?? null });
    } catch (e) {
      console.warn('NomadRun could not restore an interrupted run', e);
    }
  },

  start: async () => {
    const { runType, plannedRoute } = get();
    const context: RunContext = { runType, plannedRoute };
    set({ draft: null, error: null });
    await tracking.start('outdoor', { weightKg: ASSUMED_WEIGHT_KG, context });
  },

  // Failures reach the screen through `error`.
  pause: () => void tracking.pause().catch(() => {}),
  resume: () => void tracking.resume().catch(() => {}),

  stopToReview: async () => {
    const result = await tracking.stop();
    const { runType, plannedRoute } = get();
    const draft = toDraft(result, runType, plannedRoute);
    const validation = validateRunGps(
      draft.gpsPoints,
      draft.distanceMeters,
      draft.durationSeconds,
    );
    set(
      validation.ok
        ? { phase: 'review', draft, error: null }
        : { phase: 'review', draft: null, error: validation.reason },
    );
  },

  discard: async () => {
    await tracking.discard();
    set({ phase: 'idle', points: [], steps: null, draft: null, error: null });
  },

  saveDraft: async (extra) => {
    const { draft, history } = get();
    if (!draft) throw new Error('No run to save');
    if (isDuplicateRun(draft, history)) {
      throw new Error('Duplicate run detected. Not saved.');
    }
    const visibility = extra.visibility ?? draft.visibility ?? 'public';
    const finalDraft: LocalRunDraft = {
      ...draft,
      ...extra,
      title: extra.title ?? draft.title,
      visibility,
      isPublic: extra.isPublic ?? visibility === 'public',
    };
    await upsertLocalRun(finalDraft);
    await tracking.reset();
    const km = totalKm(history);
    useAuthStore.getState().checkRankUp(km, km + finalDraft.distanceMeters / 1000);
    set({
      history: [finalDraft, ...history],
      phase: 'idle',
      draft: null,
      points: [],
      steps: null,
    });
    return finalDraft;
  },

  liveStats: () => {
    const metrics = tracking.snapshot().metrics;
    return {
      distanceMeters: metrics?.distanceMeters ?? 0,
      durationSeconds: Math.floor(metrics?.durationSeconds ?? 0),
      currentPace: metrics?.currentPaceSecondsPerKm ?? 0,
      averagePace: metrics?.averagePaceSecondsPerKm ?? 0,
      calories: Math.round(metrics?.caloriesKcal ?? 0),
    };
  },
}));

tracking.subscribe(({ phase, workout, metrics, route, signal, issue }) => {
  if (workout?.mode === 'indoor') return; // treadmill runs do not use these screens
  const { points } = useRunStore.getState();
  useRunStore.setState({
    ...(phase === 'running' || phase === 'paused' || phase === 'idle' ? { phase } : {}),
    // The engine reuses its array, so copy it when it changes for React to notice.
    points: route.length === points.length ? points : [...route],
    steps: metrics?.steps ?? null,
    poorSignal: signal === 'weak',
    ...(phase === 'finished' ? {} : { error: issue }),
  });
});
