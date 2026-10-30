import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LocalRunDraft } from '@/types';

const ACTIVE_RUN_KEY = 'nomadrun:active-run';
const LOCAL_RUNS_KEY = 'nomadrun:local-runs';
const DEMO_SESSION_KEY = 'nomadrun:demo-session';
const SOCIAL_KEY = 'nomadrun:social';

export async function saveActiveRunSnapshot(data: unknown) {
  await AsyncStorage.setItem(ACTIVE_RUN_KEY, JSON.stringify(data));
}

export async function loadActiveRunSnapshot<T>(): Promise<T | null> {
  const raw = await AsyncStorage.getItem(ACTIVE_RUN_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function clearActiveRunSnapshot() {
  await AsyncStorage.removeItem(ACTIVE_RUN_KEY);
}

export async function getLocalRuns(): Promise<LocalRunDraft[]> {
  const raw = await AsyncStorage.getItem(LOCAL_RUNS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as LocalRunDraft[];
  } catch {
    return [];
  }
}

export async function upsertLocalRun(run: LocalRunDraft) {
  const runs = await getLocalRuns();
  const idx = runs.findIndex((r) => r.id === run.id);
  if (idx >= 0) runs[idx] = run;
  else runs.unshift(run);
  await AsyncStorage.setItem(LOCAL_RUNS_KEY, JSON.stringify(runs));
}

export async function setDemoSession(payload: object | null) {
  if (!payload) {
    await AsyncStorage.removeItem(DEMO_SESSION_KEY);
    return;
  }
  await AsyncStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(payload));
}

export async function getDemoSession<T>(): Promise<T | null> {
  const raw = await AsyncStorage.getItem(DEMO_SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function getSocialState<T>(): Promise<T | null> {
  const raw = await AsyncStorage.getItem(SOCIAL_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function setSocialState(payload: object) {
  await AsyncStorage.setItem(SOCIAL_KEY, JSON.stringify(payload));
}
