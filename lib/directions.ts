import { haversineMeters } from '@/lib/geo';
import type { Translate } from '@/lib/i18n';

type LatLng = { latitude: number; longitude: number };

export type TurnDirection =
  | 'start'
  | 'straight'
  | 'slight left'
  | 'left'
  | 'sharp left'
  | 'slight right'
  | 'right'
  | 'sharp right'
  | 'uturn'
  | 'finish';

export type RouteTurn = {
  instruction: string;
  /** Distance to run after this turn, until the next one. */
  distanceMeters: number;
  name?: string;
  /** Which way out of a roundabout. */
  exit?: number;
  // Missing on routes saved before turns were placed on the map.
  direction?: TurnDirection;
  /** Distance from the route start to this turn. */
  atMeters?: number;
  coordinate?: LatLng;
};

export type OsrmStep = {
  name?: string;
  distance: number;
  maneuver: {
    type: string;
    modifier?: string;
    location: [number, number];
    bearing_before?: number;
    bearing_after?: number;
    exit?: number;
  };
};

const VERB: Record<TurnDirection, string> = {
  start: 'Start',
  straight: 'Continue straight',
  'slight left': 'Keep left',
  left: 'Turn left',
  'sharp left': 'Sharp left',
  'slight right': 'Keep right',
  right: 'Turn right',
  'sharp right': 'Sharp right',
  uturn: 'Turn around',
  finish: 'Finish',
};

/** The instruction in the app's language. Routes saved before turns had a direction keep their text. */
export function turnText(turn: RouteTurn, t: Translate) {
  if (!turn.direction) return turn.instruction;
  const verb = turn.exit
    ? t('At the roundabout, take exit {0}', [turn.exit])
    : t(VERB[turn.direction]);
  return turn.name && turn.direction !== 'finish' ? t('{0} on {1}', [verb, turn.name]) : verb;
}

/** Turn the router's legs into one list. Stops between legs are only listed when you turn around. */
export function buildTurns(legs: { steps?: OsrmStep[] }[]): RouteTurn[] {
  const turns: RouteTurn[] = [];
  let atMeters = 0;
  let arrivalBearing = 0;

  legs.forEach((leg, legIndex) => {
    for (const step of leg.steps ?? []) {
      const { type, modifier, location, exit } = step.maneuver;
      let direction: TurnDirection | null =
        modifier && modifier in VERB ? (modifier as TurnDirection) : 'straight';

      if (type === 'arrive') {
        arrivalBearing = step.maneuver.bearing_before ?? 0;
        direction = legIndex === legs.length - 1 ? 'finish' : null;
      } else if (type === 'depart') {
        const change = Math.abs((step.maneuver.bearing_after ?? 0) - arrivalBearing) % 360;
        const reversed = Math.min(change, 360 - change) > 150;
        direction = legIndex === 0 ? 'start' : reversed ? 'uturn' : null;
      } else if (direction === 'straight' && !type.includes('rotary') && type !== 'roundabout') {
        direction = null; // only the street name changes
      }

      if (direction) {
        const name = step.name?.trim() || undefined;
        const verb = exit ? `At the roundabout, take exit ${exit}` : VERB[direction];
        turns.push({
          instruction: name && direction !== 'finish' ? `${verb} on ${name}` : verb,
          distanceMeters: step.distance,
          name,
          exit,
          direction,
          atMeters,
          coordinate: { latitude: location[1], longitude: location[0] },
        });
      } else if (turns.length) {
        turns[turns.length - 1].distanceMeters += step.distance;
      }
      atMeters += step.distance;
    }
  });
  return turns;
}

/** Points at every `everyKm` along a line. */
export function kmMarkersAlong(line: LatLng[], everyKm: number) {
  const markers: { km: number; coordinate: LatLng }[] = [];
  let along = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const length = haversineMeters(a, b);
    let km = (markers.length + 1) * everyKm;
    while (length > 0 && along + length >= km * 1000) {
      const t = (km * 1000 - along) / length;
      markers.push({
        km,
        coordinate: {
          latitude: a.latitude + t * (b.latitude - a.latitude),
          longitude: a.longitude + t * (b.longitude - a.longitude),
        },
      });
      km = (markers.length + 1) * everyKm;
    }
    along += length;
  }
  return markers;
}

export type RouteProgress = { alongMeters: number; offRouteMeters: number };

export const OFF_ROUTE_METERS = 50;
const LOOK_AHEAD_METERS = 250;
const REJOIN_METERS = 30;

/** Cumulative distance at each point of the line. */
export function cumulativeMeters(line: LatLng[]): number[] {
  const out = [0];
  for (let i = 1; i < line.length; i++) out.push(out[i - 1] + haversineMeters(line[i - 1], line[i]));
  return out;
}

/** Nearest place to `p` on the segment a–b, on a flat local plane. */
function projectOnSegment(p: LatLng, a: LatLng, b: LatLng) {
  const lat = 111_320;
  const lng = lat * Math.cos((p.latitude * Math.PI) / 180);
  const ax = (a.longitude - p.longitude) * lng;
  const ay = (a.latitude - p.latitude) * lat;
  const dx = (b.longitude - a.longitude) * lng;
  const dy = (b.latitude - a.latitude) * lat;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / lengthSq)) : 0;
  return { t, distance: Math.hypot(ax + t * dx, ay + t * dy) };
}

/**
 * Move progress forward to the runner's position. It only looks a little way ahead, because loops
 * and out-and-backs pass the same place twice. A runner who took a shortcut rejoins further on.
 */
export function advanceProgress(
  line: LatLng[],
  cumulative: number[],
  position: LatLng,
  previousMeters: number,
): RouteProgress {
  let best = { score: Infinity, along: previousMeters, distance: Infinity };
  for (let i = 1; i < line.length; i++) {
    if (cumulative[i] < previousMeters) continue;
    const ahead = cumulative[i - 1] > previousMeters + LOOK_AHEAD_METERS;
    if (ahead && best.distance <= OFF_ROUTE_METERS) break;
    const { t, distance } = projectOnSegment(position, line[i - 1], line[i]);
    const along = cumulative[i - 1] + t * (cumulative[i] - cumulative[i - 1]);
    if (ahead) {
      if (distance > REJOIN_METERS) continue;
      return { alongMeters: along, offRouteMeters: distance };
    }
    // Slightly prefer the nearer stretch, so GPS noise does not jump past a turnaround.
    const score = distance + 0.1 * Math.max(0, along - previousMeters);
    if (score < best.score) best = { score, along, distance };
  }
  return {
    alongMeters:
      best.distance <= OFF_ROUTE_METERS ? Math.max(previousMeters, best.along) : previousMeters,
    offRouteMeters: best.distance,
  };
}

/** Metres walked per step while running, when we have nothing better. */
const DEFAULT_STRIDE_M = 1;

/** Expected steps for a distance, using the runner's own past runs when they have step counts. */
export function estimateSteps(
  distanceMeters: number,
  history: { distanceMeters: number; steps?: number }[],
) {
  let meters = 0;
  let steps = 0;
  for (const run of history) {
    if (!run.steps || run.steps < 300) continue;
    meters += run.distanceMeters;
    steps += run.steps;
  }
  const stride = steps ? meters / steps : 0;
  const usable = stride >= 0.3 && stride <= 2.2 ? stride : DEFAULT_STRIDE_M;
  return Math.round(distanceMeters / usable / 100) * 100;
}
