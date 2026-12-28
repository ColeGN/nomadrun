import { AppState } from 'react-native';
import type { TrackingEngine } from '@/src/tracking/engine/TrackingEngine';
import type { WorkoutRepository } from '@/src/tracking/storage/workoutRepository';
import { setOrphanHandler } from './locationTask';

export function connectLifecycle(engine: TrackingEngine, repository: WorkoutRepository) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      engine.refresh().catch((e) => console.warn('NomadRun could not refresh tracking', e));
    }
  });
  // Keep fixes delivered without a loaded run; `recover` replays them from the database.
  setOrphanHandler(async (samples) => {
    const workout = await repository.loadUnfinished();
    if (workout?.status === 'running') await repository.appendSamples(workout.id, samples);
  });
}
