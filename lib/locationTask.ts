import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { LOCATION_TASK, useRunStore } from '@/stores/runStore';

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.warn('NomadRun location task error', error);
    return;
  }
  const locations = (data as { locations?: Location.LocationObject[] })?.locations;
  if (!locations?.length) return;
  const loc = locations[locations.length - 1];
  useRunStore.getState().pushPoint({
    latitude: loc.coords.latitude,
    longitude: loc.coords.longitude,
    altitude: loc.coords.altitude,
    speed: loc.coords.speed,
    accuracy: loc.coords.accuracy,
    timestamp: loc.timestamp,
  });
});
