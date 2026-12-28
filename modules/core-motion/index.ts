import { requireOptionalNativeModule, type NativeModule } from 'expo';

export type PedometerReading = {
  /** The `from` passed to `startUpdates` or `query`; totals are cumulative from here. */
  from: number;
  timestamp: number;
  steps: number;
  distanceMeters?: number;
  cadenceSpm?: number;
};

type PedometerError = { from: number; error: string };

declare class RunMotionModule extends NativeModule<{
  onUpdate: (event: PedometerReading | PedometerError) => void;
}> {
  isAvailable(): boolean;
  startUpdates(from: number): Promise<void>;
  stopUpdates(): Promise<void>;
  query(from: number, to: number): Promise<PedometerReading>;
}

/** Null on Android, web, and builds made before this module was added. */
export default requireOptionalNativeModule<RunMotionModule>('RunMotion');
