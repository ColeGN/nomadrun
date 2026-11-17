import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { createRoot, type Root } from 'react-dom/client';
import ClothingRailHeroDemo from '@/components/ui/product-rail-gallery-demo';

export default function ClothingRailScreen() {
  useEffect(() => {
    const node = document.createElement('div');
    node.setAttribute('data-clothing-rail-root', '');
    node.style.position = 'fixed';
    node.style.inset = '0';
    node.style.zIndex = '40';
    node.style.overflow = 'auto';
    node.style.background = '#0B0B0F';
    document.body.appendChild(node);

    const root: Root = createRoot(node);
    root.render(
      <>
        <button
          type="button"
          onClick={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/rewards');
          }}
          className="fixed left-4 top-4 z-[45] rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-card-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Back
        </button>
        <ClothingRailHeroDemo />
      </>,
    );

    return () => {
      queueMicrotask(() => {
        root.unmount();
        node.remove();
      });
    };
  }, []);

  return <View style={styles.fill} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0B0B0F' },
});
