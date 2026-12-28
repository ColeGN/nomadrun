import { create } from 'zustand';
import type { TrackingSnapshot } from './TrackingEngine';

/** Read-only mirror of the engine for React. Change it through `tracking`, not directly. */
export const useTrackingStore = create<TrackingSnapshot & { routeLength: number }>(() => ({
  phase: 'idle',
  workout: null,
  metrics: null,
  route: [],
  routeLength: 0,
  signal: 'none',
  issue: null,
}));
