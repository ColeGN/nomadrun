import { Pedometer } from 'expo-sensors';
import RunMotion, { type PedometerReading } from '@/modules/core-motion';
import type {
  ProviderCallbacks,
  ProviderReadiness,
  TrackingProvider,
} from '@/src/tracking/interfaces/TrackingProvider';
import type { MotionSample } from '@/src/tracking/types';

function toMotionSample(reading: PedometerReading): MotionSample {
  return {
    kind: 'motion',
    from: reading.from,
    timestamp: reading.timestamp,
    steps: reading.steps,
    distanceMeters: reading.distanceMeters ?? null,
    cadenceSpm: reading.cadenceSpm ?? null,
  };
}

/** Core Motion on iOS. Elsewhere expo-sensors, which reports steps only and has no history. */
export class PedometerProvider implements TrackingProvider {
  private subscription: { remove(): void } | null = null;

  async prepare(prompt: boolean): Promise<ProviderReadiness> {
    const available = RunMotion ? RunMotion.isAvailable() : await Pedometer.isAvailableAsync();
    if (!available) return { ready: false, reason: 'This device has no step sensor.' };
    const permission = prompt
      ? await Pedometer.requestPermissionsAsync()
      : await Pedometer.getPermissionsAsync();
    return permission.granted
      ? { ready: true }
      : { ready: false, reason: 'Motion permission is required to count steps.' };
  }

  async start(segmentStartedAt: number, { onSamples, onIssue }: ProviderCallbacks) {
    await this.stop();
    if (RunMotion) {
      this.subscription = RunMotion.addListener('onUpdate', (event) => {
        if (event.from !== segmentStartedAt) return; // late update from an earlier segment
        if ('error' in event) onIssue(`Step sensor error: ${event.error}`);
        else onSamples([toMotionSample(event)]);
      });
      await RunMotion.startUpdates(segmentStartedAt);
      return;
    }
    this.subscription = Pedometer.watchStepCount(({ steps }) =>
      onSamples([
        toMotionSample({ from: segmentStartedAt, timestamp: Date.now(), steps }),
      ]),
    );
  }

  async stop() {
    if (!this.subscription) return;
    this.subscription.remove();
    this.subscription = null;
    await RunMotion?.stopUpdates();
  }

  async backfill(from: number, to: number) {
    if (!RunMotion || to <= from) return [];
    const reading = await RunMotion.query(from, to);
    // iOS can round the end a hair past `to`, which would put it outside a finished segment.
    return [toMotionSample({ ...reading, timestamp: Math.min(reading.timestamp, to) })];
  }
}
