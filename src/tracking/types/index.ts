export type TrackingMode = 'outdoor' | 'indoor';

/** Where a distance came from. Only `gps` is measured; the others are estimates or typed in. */
export type DistanceSource = 'gps' | 'pedometer_estimated' | 'manual_corrected';

/** One raw location fix, exactly as the OS reported it. */
export type GpsSample = {
  kind: 'gps';
  timestamp: number;
  latitude: number;
  longitude: number;
  altitude: number | null;
  /** Metres per second, or null when the OS did not measure it. */
  speed: number | null;
  /** Horizontal accuracy radius in metres. */
  accuracy: number | null;
};

/** One raw pedometer reading. Totals are cumulative from `from`, the start of a segment. */
export type MotionSample = {
  kind: 'motion';
  from: number;
  timestamp: number;
  steps: number;
  /** Apple's own distance estimate, when supported. */
  distanceMeters: number | null;
  /** Steps per minute. */
  cadenceSpm: number | null;
};

export type RawSample = GpsSample | MotionSample;

/** A stretch of uninterrupted recording. A pause ends one; a resume begins the next. */
export type Segment = { startedAt: number; endedAt: number | null };

export type RoutePoint = Omit<GpsSample, 'kind'> & {
  segment: number;
  /** Measured distance from the start of the workout to this point. */
  cumulativeMeters: number;
};

export type TrackingPhase = 'idle' | 'starting' | 'running' | 'paused' | 'finished';

/** `none` means this mode does not use GPS. */
export type GpsSignal = 'none' | 'searching' | 'good' | 'weak';

/** Calculated values. `null` always means "not known", never zero. */
export type TrackingMetrics = {
  distanceMeters: number | null;
  distanceSource: DistanceSource;
  isDistanceEstimated: boolean;
  /** Active time, without pauses. */
  durationSeconds: number;
  /** Time since the start, including pauses. */
  elapsedSeconds: number;
  currentPaceSecondsPerKm: number | null;
  averagePaceSecondsPerKm: number | null;
  currentSpeedMps: number | null;
  averageSpeedMps: number | null;
  steps: number | null;
  cadenceSpm: number | null;
  caloriesKcal: number | null;
};

export type WorkoutStatus = 'running' | 'paused' | 'finished';

export type Workout = {
  id: string;
  mode: TrackingMode;
  status: WorkoutStatus;
  startedAt: number;
  endedAt: number | null;
  /** Last moment the app is known to have been recording. */
  lastActiveAt: number;
  segments: Segment[];
  weightKg: number | null;
  /** Stride used for this workout, fixed at the start so history never changes. */
  strideMeters: number | null;
  /** Distance typed in from the treadmill display. */
  correctedDistanceMeters: number | null;
  /** App-owned extras, such as the run type. */
  context: Record<string, unknown>;
};

export type StrideCalibration = {
  strideMeters: number;
  /** Steps behind this value; more steps means more weight against new corrections. */
  steps: number;
  updatedAt: number;
};
