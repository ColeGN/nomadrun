import * as Location from 'expo-location';
import { translate } from '@/lib/i18n';
import type {
  ProviderCallbacks,
  ProviderReadiness,
  TrackingProvider,
} from '@/src/tracking/interfaces/TrackingProvider';
import {
  LOCATION_TASK,
  setLocationListener,
  toGpsSample,
} from '@/src/tracking/background/locationTask';
import type { GpsSample } from '@/src/tracking/types';

/** Full GPS accuracy without the extra sensor use of navigation mode. */
const OPTIONS = {
  accuracy: Location.Accuracy.Highest,
  timeInterval: 1000,
  distanceInterval: 3,
};

export class GPSProvider implements TrackingProvider {
  private watch: Location.LocationSubscription | null = null;

  async prepare(prompt: boolean): Promise<ProviderReadiness> {
    const permission = prompt
      ? await Location.requestForegroundPermissionsAsync()
      : await Location.getForegroundPermissionsAsync();
    if (!permission.granted) {
      return { ready: false, reason: 'Location permission is required to track outdoor runs.' };
    }
    if (!(await Location.hasServicesEnabledAsync())) {
      return {
        ready: false,
        reason: 'Location Services are off. Turn them on in Settings to track runs.',
      };
    }
    return { ready: true };
  }

  async start(_segmentStartedAt: number, callbacks: ProviderCallbacks) {
    await this.stop();
    const { onIssue } = callbacks;
    let failing = false;
    const onError = (message: string) => {
      failing = true;
      onIssue(`GPS error: ${message}`);
    };
    const onSamples = (samples: GpsSample[]) => {
      if (failing) onIssue(null);
      failing = false;
      callbacks.onSamples(samples);
    };
    setLocationListener({ onSamples, onError });
    try {
      // Started while the app is open, this keeps recording when the screen locks and needs
      // only the "while using" permission.
      await Location.startLocationUpdatesAsync(LOCATION_TASK, {
        ...OPTIONS,
        activityType: Location.ActivityType.Fitness,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'NomadRun',
          notificationBody: translate('Tracking your run'),
          notificationColor: '#7CFF4F',
        },
      });
    } catch (e) {
      // Only ever one source at a time, so no fix is delivered twice.
      setLocationListener(null);
      console.warn('NomadRun background tracking unavailable', e);
      this.watch = await Location.watchPositionAsync(
        OPTIONS,
        (loc) => onSamples([toGpsSample(loc)]),
        onError,
      );
      onIssue('Background tracking is unavailable. Keep the app open while you run.');
    }
  }

  async stop() {
    this.watch?.remove();
    this.watch = null;
    setLocationListener(null);
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    }
  }

  /** The OS keeps no GPS history, so gaps stay gaps. */
  async backfill() {
    return [];
  }
}
