import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';

export default function Index() {
  const sessionUserId = useAuthStore((s) => s.sessionUserId);
  if (!sessionUserId) return <Redirect href="/welcome" />;
  return <Redirect href="/(tabs)" />;
}
