import { Platform } from 'react-native';
import { Pedometer } from 'expo-sensors';

/** Ask for motion access. Resolves false when the device has no step sensor. */
export async function requestStepPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (!(await Pedometer.isAvailableAsync())) return false;
    return (await Pedometer.requestPermissionsAsync()).granted;
  } catch (e) {
    console.warn('NomadRun step permission error', e);
    return false;
  }
}

/**
 * Steps the phone itself counted since `from`.
 * iOS only (it keeps the last 7 days); Android has no history API, so it relies on Health Connect.
 */
export async function getDeviceStepsSince(from: Date): Promise<number> {
  if (Platform.OS !== 'ios') return 0;
  try {
    if (!(await Pedometer.isAvailableAsync())) return 0;
    if (!(await Pedometer.getPermissionsAsync()).granted) return 0;
    return (await Pedometer.getStepCountAsync(from, new Date())).steps;
  } catch (e) {
    console.warn('NomadRun step history error', e);
    return 0;
  }
}
