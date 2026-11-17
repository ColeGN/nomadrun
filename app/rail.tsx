import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { PrimaryButton } from '@/components/ui/PrimaryButton';

export default function ClothingRailScreen() {
  return (
    <Screen>
      <Text className="text-xs font-bold uppercase tracking-widest text-primary">Shop</Text>
      <Text className="mt-2 text-3xl font-black text-ink">The clothing rail</Text>
      <Text className="mt-3 text-base leading-6 text-muted">
        Brush the hangers, turn a piece, and open it to see the back. That interaction runs in the browser version of NomadRun.
      </Text>
      <View className="mt-6">
        <PrimaryButton label="Back to rewards" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
