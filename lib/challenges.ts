import type {
  Challenge,
  ChallengeParticipant,
  LocalRunDraft,
  ParticipantStatus,
} from '@/types';
import type { HealthActivity } from '@/lib/health';
import { isHealthBackedChallenge } from '@/lib/health';

export type ProgressUpdate = {
  progress_distance_meters: number;
  progress_run_count: number;
  progress_steps: number;
  status: ParticipantStatus;
  completed: boolean;
};

function dayKey(iso: string) {
  return iso.slice(0, 10);
}

export function evaluateChallengeProgress(
  challenge: Challenge,
  participant: ChallengeParticipant,
  runs: LocalRunDraft[],
  newRun?: LocalRunDraft,
): ProgressUpdate {
  if (isHealthBackedChallenge(challenge.challenge_type)) {
    return {
      progress_distance_meters: participant.progress_distance_meters,
      progress_run_count: participant.progress_run_count,
      progress_steps: participant.progress_steps,
      status: participant.status,
      completed: participant.status === 'completed',
    };
  }

  const allRuns = newRun ? [...runs, newRun] : runs;
  const windowRuns = allRuns.filter((r) => {
    const t = new Date(r.startedAt).getTime();
    return (
      t >= new Date(challenge.start_date).getTime() &&
      t <= new Date(challenge.end_date).getTime()
    );
  });

  let progress_distance_meters = 0;
  let progress_run_count = windowRuns.length;
  let completed = false;

  switch (challenge.challenge_type) {
    case 'single_distance': {
      const need = challenge.required_distance_meters ?? 0;
      const best = Math.max(0, ...windowRuns.map((r) => r.distanceMeters));
      progress_distance_meters = Math.min(best, need);
      progress_run_count = windowRuns.filter((r) => r.distanceMeters >= need).length;
      completed = best >= need;
      break;
    }
    case 'pace': {
      const need = challenge.required_distance_meters ?? 0;
      const maxDur = challenge.required_max_duration_seconds ?? Number.POSITIVE_INFINITY;
      const maxPace =
        challenge.required_max_average_pace_seconds_per_km ?? Number.POSITIVE_INFINITY;
      const hit = windowRuns.some(
        (r) =>
          r.distanceMeters >= need &&
          r.durationSeconds <= maxDur &&
          r.averagePaceSecondsPerKm <= maxPace,
      );
      const qualifying = windowRuns.filter(
        (r) =>
          r.distanceMeters >= need &&
          r.durationSeconds <= maxDur &&
          r.averagePaceSecondsPerKm <= maxPace,
      );
      progress_distance_meters = Math.max(0, ...qualifying.map((r) => r.distanceMeters), 0);
      progress_run_count = qualifying.length;
      completed = hit;
      break;
    }
    case 'streak': {
      const need = challenge.required_run_count ?? 3;
      const days = Array.from(new Set(windowRuns.map((r) => dayKey(r.startedAt)))).sort();
      let streak = 0;
      let best = 0;
      for (let i = 0; i < days.length; i++) {
        if (i === 0) {
          streak = 1;
        } else {
          const prev = new Date(days[i - 1]).getTime();
          const curr = new Date(days[i]).getTime();
          streak = curr - prev === 86_400_000 ? streak + 1 : 1;
        }
        best = Math.max(best, streak);
      }
      progress_run_count = best;
      progress_distance_meters = windowRuns.reduce((s, r) => s + r.distanceMeters, 0);
      completed = best >= need;
      break;
    }
    default:
      break;
  }

  if (participant.status === 'completed') {
    completed = true;
  }

  return {
    progress_distance_meters,
    progress_run_count,
    progress_steps: participant.progress_steps ?? 0,
    status: completed ? 'completed' : 'joined',
    completed,
  };
}

/** Progress from Health activity recorded since join (starts at 0). */
export function evaluateHealthProgress(
  challenge: Challenge,
  participant: ChallengeParticipant,
  activity: HealthActivity,
): ProgressUpdate {
  let progress_distance_meters = participant.progress_distance_meters;
  let progress_steps = participant.progress_steps;
  let completed = participant.status === 'completed';

  if (challenge.challenge_type === 'total_distance') {
    const need = challenge.required_distance_meters ?? 0;
    const meters = Math.max(activity.distanceMeters, progress_distance_meters);
    progress_distance_meters = Math.min(meters, need || meters);
    completed = need > 0 && meters >= need;
  } else if (challenge.challenge_type === 'steps') {
    const need = challenge.required_steps ?? 0;
    // The phone only keeps 7 days of steps, so never let progress go backwards.
    const steps = Math.max(activity.steps, progress_steps);
    progress_steps = Math.min(steps, need || steps);
    completed = need > 0 && steps >= need;
  }

  return {
    progress_distance_meters,
    progress_run_count: participant.progress_run_count,
    progress_steps,
    status: completed ? 'completed' : 'joined',
    completed,
  };
}

export function challengeProgressRatio(challenge: Challenge, p: ChallengeParticipant) {
  if (challenge.challenge_type === 'streak') {
    const need = challenge.required_run_count ?? 1;
    return Math.min(1, p.progress_run_count / need);
  }
  if (challenge.challenge_type === 'steps') {
    const need = challenge.required_steps ?? 1;
    return Math.min(1, (p.progress_steps ?? 0) / need);
  }
  if (
    challenge.challenge_type === 'total_distance' ||
    challenge.challenge_type === 'single_distance' ||
    challenge.challenge_type === 'pace'
  ) {
    const need = challenge.required_distance_meters ?? 1;
    return Math.min(1, p.progress_distance_meters / need);
  }
  return 0;
}
