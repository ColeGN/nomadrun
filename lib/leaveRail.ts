import { router } from 'expo-router';

/**
 * Leave the public clothing rail.
 * History wins. With none, signed-in people go to Rewards.
 * Signed-out people go to Welcome — Rewards is behind the sign-in gate,
 * so replacing to it bounces straight to Welcome anyway.
 */
export function leaveRail(signedIn: boolean) {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(signedIn ? '/rewards' : '/welcome');
}
