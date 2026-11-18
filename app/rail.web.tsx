import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '@clerk/expo';
import { createRoot, type Root } from 'react-dom/client';
import ClothingRailHeroDemo from '@/components/ui/product-rail-gallery-demo';
import { leaveRail } from '@/lib/leaveRail';

function RailPortal({ signedIn }: { signedIn: boolean }) {
  return (
    <>
      <button
        type="button"
        onClick={() => leaveRail(signedIn)}
        className="fixed left-4 top-4 z-[45] rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-card-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Back
      </button>
      <ClothingRailHeroDemo />
    </>
  );
}

export default function ClothingRailScreen() {
  const { isSignedIn } = useAuth();
  const signedIn = !!isSignedIn;
  const rootRef = useRef<Root | null>(null);

  useEffect(() => {
    const node = document.createElement('div');
    node.setAttribute('data-clothing-rail-root', '');
    node.style.position = 'fixed';
    node.style.inset = '0';
    node.style.zIndex = '40';
    node.style.overflow = 'auto';
    node.style.background = '#0B0B0F';
    document.body.appendChild(node);

    const root = createRoot(node);
    rootRef.current = root;

    return () => {
      rootRef.current = null;
      queueMicrotask(() => {
        root.unmount();
        node.remove();
      });
    };
  }, []);

  useEffect(() => {
    rootRef.current?.render(<RailPortal signedIn={signedIn} />);
  }, [signedIn]);

  return <View style={styles.fill} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0B0B0F' },
});
