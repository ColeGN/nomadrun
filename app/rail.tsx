import { useAuth } from '@clerk/expo';
import { NativeClothingRail } from '@/components/NativeClothingRail';
import { leaveRail } from '@/lib/leaveRail';

export default function ClothingRailScreen() {
  const { isSignedIn } = useAuth();
  return <NativeClothingRail onBack={() => leaveRail(!!isSignedIn)} />;
}
