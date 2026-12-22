import * as TaskManager from 'expo-task-manager';
import type { LocationObject } from 'expo-location';
import type { GpsSample } from '@/src/tracking/types';

/** Same name as before, so a task registered by an older build is still handled. */
export const LOCATION_TASK = 'NOMADRUN_BACKGROUND_LOCATION';

type Listener = { onSamples: (samples: GpsSample[]) => void; onError: (message: string) => void };

let listener: Listener | null = null;
let orphanHandler: ((samples: GpsSample[]) => Promise<void>) | null = null;

export function setLocationListener(next: Listener | null) {
  listener = next;
}

/** Receives fixes that arrive before a run is loaded, e.g. after Android restarts the app. */
export function setOrphanHandler(handler: (samples: GpsSample[]) => Promise<void>) {
  orphanHandler = handler;
}

export function toGpsSample(loc: LocationObject): GpsSample {
  return {
    kind: 'gps',
    timestamp: loc.timestamp,
    latitude: loc.coords.latitude,
    longitude: loc.coords.longitude,
    altitude: loc.coords.altitude ?? null,
    speed: loc.coords.speed != null && loc.coords.speed >= 0 ? loc.coords.speed : null,
    accuracy: loc.coords.accuracy ?? null,
  };
}

// Must run at import time: the OS can start the app straight into this task.
TaskManager.defineTask<{ locations?: LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    listener?.onError(error.message);
    return;
  }
  const samples = (data?.locations ?? []).map(toGpsSample);
  if (!samples.length) return;
  if (listener) listener.onSamples(samples);
  else await orphanHandler?.(samples);
});
