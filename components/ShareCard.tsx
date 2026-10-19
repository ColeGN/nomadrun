import { Text, View } from 'react-native';
import { RouteMap } from '@/components/RouteMap';
import { formatDuration, formatPace, metersToKm } from '@/lib/format';
import type { LocalRunDraft } from '@/types';

type Props = {
  run: LocalRunDraft;
  runnerName: string;
  challengeName?: string;
  rewardLabel?: string;
  cardRef?: React.RefObject<View | null>;
};

export function ShareCard({ run, runnerName, challengeName, rewardLabel, cardRef }: Props) {
  return (
    <View
      ref={cardRef as never}
      collapsable={false}
      style={{ width: 360, height: 640, backgroundColor: '#0B0B0F', padding: 24 }}
    >
      <Text style={{ color: '#7CFF4F', fontSize: 22, fontWeight: '900' }}>NomadRun</Text>
      <Text style={{ color: '#F4F5F7', fontSize: 28, fontWeight: '900', marginTop: 12 }}>
        {runnerName}
      </Text>
      {challengeName ? (
        <Text style={{ color: '#FF7A29', fontWeight: '700', marginTop: 6 }}>{challengeName}</Text>
      ) : null}
      <Text style={{ color: '#F4F5F7', fontSize: 56, fontWeight: '900', marginTop: 20 }}>
        {metersToKm(run.distanceMeters)} km
      </Text>
      <Text style={{ color: '#8B8E9A', marginTop: 4 }}>
        {formatDuration(run.durationSeconds)} · {formatPace(run.averagePaceSecondsPerKm)}/km
      </Text>
      <View style={{ marginTop: 20 }}>
        <RouteMap points={run.gpsPoints} polyline={run.routePolyline} height={200} />
      </View>
      {rewardLabel ? (
        <Text style={{ color: '#7CFF4F', fontWeight: '800', marginTop: 20 }}>{rewardLabel}</Text>
      ) : null}
      <Text style={{ color: '#8B8E9A', marginTop: 'auto', fontSize: 12 }}>
        Run. Earn. Share. · Ulaanbaatar
      </Text>
    </View>
  );
}
