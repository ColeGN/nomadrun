import { ReactNode } from 'react';
import { ScrollView, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
  /** Clear the floating glass tab bar. */
  tabInset?: boolean;
};

export function Screen({ children, scroll = true, style, tabInset = false }: Props) {
  const bottom = tabInset ? 120 : 40;

  if (scroll) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: 'transparent' }} edges={['top']}>
        <ScrollView
          contentContainerStyle={[
            { paddingHorizontal: 20, paddingBottom: bottom, paddingTop: 12, backgroundColor: 'transparent' },
            style,
          ]}
          style={{ backgroundColor: 'transparent' }}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: 'transparent' }} edges={['top']}>
      <View className="flex-1 px-5 pt-3" style={[{ backgroundColor: 'transparent', paddingBottom: bottom }, style]}>
        {children}
      </View>
    </SafeAreaView>
  );
}
