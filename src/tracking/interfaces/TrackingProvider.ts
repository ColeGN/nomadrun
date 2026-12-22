import type { RawSample } from '@/src/tracking/types';

export type ProviderReadiness = { ready: true } | { ready: false; reason: string };

export type ProviderCallbacks = {
  onSamples: (samples: RawSample[]) => void;
  /** A problem while recording, or null once it has cleared up. */
  onIssue: (message: string | null) => void;
};

/** A source of raw sensor readings. Providers never calculate metrics. */
export interface TrackingProvider {
  /** Check hardware and permission. Only prompts the user when `prompt` is true. */
  prepare(prompt: boolean): Promise<ProviderReadiness>;
  /** Start delivering samples for the segment that began at `segmentStartedAt`. */
  start(segmentStartedAt: number, callbacks: ProviderCallbacks): Promise<void>;
  /** Stop delivering samples. Safe to call when not started. */
  stop(): Promise<void>;
  /** Readings the OS stored itself for this period. Empty when it keeps none. */
  backfill(from: number, to: number): Promise<RawSample[]>;
}
