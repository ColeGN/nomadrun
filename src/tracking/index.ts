import * as Crypto from 'expo-crypto';
import { connectLifecycle } from './background/recovery';
import { TrackingEngine } from './engine/TrackingEngine';
import { useTrackingStore } from './engine/trackingStore';
import { GPSProvider } from './gps/GPSProvider';
import { PedometerProvider } from './motion/PedometerProvider';
import { openTrackingDatabase } from './storage/database';
import { WorkoutRepository } from './storage/workoutRepository';

const repository = new WorkoutRepository(openTrackingDatabase);

/** The app's one tracking engine. Outdoor: `start('outdoor')`. Treadmill: `start('indoor')`. */
export const tracking = new TrackingEngine({
  gps: new GPSProvider(),
  motion: new PedometerProvider(),
  repository,
  createId: () => Crypto.randomUUID(),
});

tracking.subscribe((s) => useTrackingStore.setState({ ...s, routeLength: s.route.length }));
connectLifecycle(tracking, repository);

export { useTrackingStore };
export { computeSplits } from './calculations/splits';
export type { TrackingSnapshot } from './engine/TrackingEngine';
export type * from './types';
