import type { TrackingPhase } from '@/src/tracking/types';

export type TrackingEvent =
  | 'start'
  | 'started'
  | 'startFailed'
  | 'pause'
  | 'resume'
  | 'stop'
  | 'recover'
  | 'reset';

const transitions: Record<TrackingPhase, Partial<Record<TrackingEvent, TrackingPhase>>> = {
  idle: { start: 'starting', recover: 'paused' },
  starting: { started: 'running', startFailed: 'idle' },
  running: { pause: 'paused', stop: 'finished', reset: 'idle' },
  paused: { resume: 'running', stop: 'finished', reset: 'idle' },
  finished: { reset: 'idle', start: 'starting' },
};

/** The next phase, or null when the event is not allowed now. */
export function transition(phase: TrackingPhase, event: TrackingEvent): TrackingPhase | null {
  return transitions[phase][event] ?? null;
}
