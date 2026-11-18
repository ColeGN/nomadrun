import { View } from 'react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';

export type RouteMapEdgePadding = { top: number; right: number; bottom: number; left: number };

export const DEFAULT_ROUTE_EDGE_PADDING: RouteMapEdgePadding = {
  top: 36,
  right: 36,
  bottom: 36,
  left: 36,
};

type Props = {
  height?: number;
};

/** Web has no native map view. The clothing rail and the rest of the site still load. */
export function RouteMap({ height = 180 }: Props) {
  return (
    <GlassSurface radius={16} style={{ height }}>
      <View style={{ height }} />
    </GlassSurface>
  );
}
