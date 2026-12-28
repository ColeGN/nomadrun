import type { RawSample, StrideCalibration, Workout } from '@/src/tracking/types';
import type { Database } from './database';

type WorkoutRow = {
  id: string;
  mode: Workout['mode'];
  status: Workout['status'];
  started_at: number;
  ended_at: number | null;
  last_active_at: number;
  segments: string;
  weight_kg: number | null;
  stride_meters: number | null;
  corrected_distance_meters: number | null;
  context: string;
};

function toWorkout(row: WorkoutRow): Workout {
  return {
    id: row.id,
    mode: row.mode,
    status: row.status,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    lastActiveAt: row.last_active_at,
    segments: JSON.parse(row.segments),
    weightKg: row.weight_kg,
    strideMeters: row.stride_meters,
    correctedDistanceMeters: row.corrected_distance_meters,
    context: JSON.parse(row.context),
  };
}

/** Workouts and their untouched raw samples. Metrics are always recalculated, never stored. */
export class WorkoutRepository {
  private db: Promise<Database> | null = null;

  constructor(private readonly open: () => Promise<Database>) {}

  private database() {
    this.db ??= this.open().catch((e) => {
      this.db = null; // allow a retry
      throw e;
    });
    return this.db;
  }

  async save(w: Workout) {
    const db = await this.database();
    await db.runAsync(
      `INSERT INTO workouts (id, mode, status, started_at, ended_at, last_active_at, segments,
         weight_kg, stride_meters, corrected_distance_meters, context)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET status = excluded.status, ended_at = excluded.ended_at,
         last_active_at = excluded.last_active_at, segments = excluded.segments,
         corrected_distance_meters = excluded.corrected_distance_meters,
         context = excluded.context`,
      [
        w.id, w.mode, w.status, w.startedAt, w.endedAt, w.lastActiveAt,
        JSON.stringify(w.segments), w.weightKg, w.strideMeters, w.correctedDistanceMeters,
        JSON.stringify(w.context),
      ],
    );
  }

  async appendSamples(workoutId: string, samples: RawSample[]) {
    const db = await this.database();
    for (const s of samples) {
      if (s.kind === 'gps') {
        await db.runAsync(
          `INSERT INTO raw_gps_samples
             (workout_id, timestamp, latitude, longitude, altitude, speed, accuracy)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [workoutId, s.timestamp, s.latitude, s.longitude, s.altitude, s.speed, s.accuracy],
        );
      } else {
        await db.runAsync(
          `INSERT INTO raw_motion_samples
             (workout_id, segment_from, timestamp, steps, distance_meters, cadence_spm)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [workoutId, s.from, s.timestamp, s.steps, s.distanceMeters, s.cadenceSpm],
        );
      }
    }
  }

  async loadSamples(workoutId: string): Promise<RawSample[]> {
    const db = await this.database();
    const gps = await db.getAllAsync<Omit<Extract<RawSample, { kind: 'gps' }>, 'kind'>>(
      `SELECT timestamp, latitude, longitude, altitude, speed, accuracy
       FROM raw_gps_samples WHERE workout_id = ? ORDER BY timestamp, id`,
      [workoutId],
    );
    const motion = await db.getAllAsync<Omit<Extract<RawSample, { kind: 'motion' }>, 'kind'>>(
      `SELECT segment_from AS "from", timestamp, steps, distance_meters AS distanceMeters,
         cadence_spm AS cadenceSpm
       FROM raw_motion_samples WHERE workout_id = ? ORDER BY timestamp, id`,
      [workoutId],
    );
    return [
      ...gps.map((s) => ({ kind: 'gps' as const, ...s })),
      ...motion.map((s) => ({ kind: 'motion' as const, ...s })),
    ];
  }

  /** The workout that was still going when the app last closed, if any. */
  async loadUnfinished(): Promise<Workout | null> {
    const db = await this.database();
    const row = await db.getFirstAsync<WorkoutRow>(
      `SELECT * FROM workouts WHERE status != 'finished' ORDER BY started_at DESC LIMIT 1`,
      [],
    );
    return row ? toWorkout(row) : null;
  }

  async delete(workoutId: string) {
    const db = await this.database();
    await db.runAsync('DELETE FROM workouts WHERE id = ?', [workoutId]);
  }

  async loadCalibration(): Promise<StrideCalibration | null> {
    const db = await this.database();
    return db.getFirstAsync<StrideCalibration>(
      `SELECT stride_meters AS strideMeters, steps, updated_at AS updatedAt
       FROM stride_calibration WHERE id = 1`,
      [],
    );
  }

  async saveCalibration(c: StrideCalibration) {
    const db = await this.database();
    await db.runAsync(
      `INSERT OR REPLACE INTO stride_calibration (id, stride_meters, steps, updated_at)
       VALUES (1, ?, ?, ?)`,
      [c.strideMeters, c.steps, c.updatedAt],
    );
  }
}
