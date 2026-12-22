/** Run in order; `PRAGMA user_version` records how many have been applied. Never edit, only add. */
export const migrations = [
  `
  CREATE TABLE workouts (
    id TEXT PRIMARY KEY NOT NULL,
    mode TEXT NOT NULL,
    status TEXT NOT NULL,
    started_at REAL NOT NULL,
    ended_at REAL,
    last_active_at REAL NOT NULL,
    segments TEXT NOT NULL,
    weight_kg REAL,
    stride_meters REAL,
    corrected_distance_meters REAL,
    context TEXT NOT NULL
  );
  CREATE TABLE raw_gps_samples (
    id INTEGER PRIMARY KEY,
    workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
    timestamp REAL NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    altitude REAL,
    speed REAL,
    accuracy REAL
  );
  CREATE INDEX raw_gps_by_workout ON raw_gps_samples (workout_id, timestamp);
  CREATE TABLE raw_motion_samples (
    id INTEGER PRIMARY KEY,
    workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
    segment_from REAL NOT NULL,
    timestamp REAL NOT NULL,
    steps REAL NOT NULL,
    distance_meters REAL,
    cadence_spm REAL
  );
  CREATE INDEX raw_motion_by_workout ON raw_motion_samples (workout_id, timestamp);
  CREATE TABLE stride_calibration (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    stride_meters REAL NOT NULL,
    steps REAL NOT NULL,
    updated_at REAL NOT NULL
  );
  `,
];
