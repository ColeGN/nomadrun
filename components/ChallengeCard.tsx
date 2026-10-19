import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BadgePill } from '@/components/ui/BadgePill';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { shortDate } from '@/lib/format';
import type { Challenge } from '@/types';

type Props = {
  challenge: Challenge;
  progress?: number;
  participants?: number;
};

export function ChallengeCard({ challenge, progress = 0, participants = 0 }: Props) {
  return (
    <Pressable
      onPress={() => router.push(`/challenge/${challenge.id}`)}
      className="rounded-3xl border border-border bg-surface p-4"
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-2">
          <BadgePill label={challenge.filter_tag} />
          <Text className="text-lg font-extrabold text-ink">{challenge.title}</Text>
          <Text className="text-sm text-muted" numberOfLines={2}>
            {challenge.description}
          </Text>
          <Text className="text-sm font-semibold text-primary">
            {challenge.reward_title} · {challenge.partner_name}
          </Text>
          <Text className="text-xs text-muted">
            Ends {shortDate(challenge.end_date)}
            {participants ? ` · ${participants} runners` : ''}
          </Text>
        </View>
        <ProgressRing
          progress={progress}
          size={72}
          label={`${Math.round(progress * 100)}%`}
        />
      </View>
    </Pressable>
  );
}
