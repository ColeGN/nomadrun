import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { TurnIcon } from '@/components/TurnList';
import { GlassSurface } from '@/components/ui/GlassSurface';
import {
  advanceProgress,
  cumulativeMeters,
  OFF_ROUTE_METERS,
  turnText,
  type RouteProgress,
} from '@/lib/directions';
import { formatMeters } from '@/lib/format';
import type { SuggestedRoute } from '@/lib/routes';
import type { GpsPoint } from '@/types';
import { useT } from '@/lib/i18n';

function useRouteProgress(route: SuggestedRoute, points: GpsPoint[]) {
  const line = route.coordinates;
  const cumulative = useMemo(() => cumulativeMeters(line), [line]);
  const [progress, setProgress] = useState<RouteProgress | null>(null);
  const cursor = useRef({ line, used: 0, along: 0 });

  useEffect(() => {
    // Start over for a new route or run; otherwise only read the new points.
    if (cursor.current.line !== line || points.length < cursor.current.used) {
      cursor.current = { line, used: 0, along: 0 };
      setProgress(null);
    }
    const c = cursor.current;
    let next: RouteProgress | null = null;
    for (; c.used < points.length; c.used++) {
      next = advanceProgress(line, cumulative, points[c.used], c.along);
      c.along = next.alongMeters;
    }
    if (next) setProgress(next);
  }, [line, cumulative, points]);

  return { progress, totalMeters: cumulative[cumulative.length - 1] };
}

/** Live "in 120 m, turn left" for a planned route. */
export function NextTurnBanner({ route, points }: { route: SuggestedRoute; points: GpsPoint[] }) {
  const t = useT();
  const { progress, totalMeters } = useRouteProgress(route, points);
  if (!progress) return null;

  const { alongMeters, offRouteMeters } = progress;
  const offRoute = offRouteMeters > OFF_ROUTE_METERS;
  const next = route.steps?.find((t) => t.atMeters != null && t.atMeters > alongMeters + 5);
  const left = Math.max(0, totalMeters - alongMeters);

  return (
    <GlassSurface radius={16} style={{ marginBottom: 8 }}>
      <View className="flex-row items-center gap-3 px-4 py-3">
        {offRoute ? null : <TurnIcon direction={next?.direction} size={26} />}
        <View className="flex-1">
          <Text className={`font-extrabold ${offRoute ? 'text-warn' : 'text-ink'}`} numberOfLines={1}>
            {offRoute ? t('Off route · {0} away', [formatMeters(offRouteMeters)]) : next ? t('In {0}: {1}', [formatMeters(next.atMeters! - alongMeters), turnText(next, t)]) : t('Follow the orange line')}
          </Text>
          <Text className="mt-0.5 text-xs text-muted">{t('{0} of the route left', [formatMeters(left)])}</Text>
        </View>
      </View>
    </GlassSurface>
  );
}
