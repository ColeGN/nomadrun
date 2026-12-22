import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LocalRunDraft } from '@/types';

const LOCAL_RUNS_KEY = 'nomadrun:local-runs';
const DEMO_SESSION_KEY = 'nomadrun:demo-session';
const SOCIAL_KEY = 'nomadrun:social';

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
