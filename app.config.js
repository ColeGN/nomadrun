/** @type {import('expo/config').ExpoConfig} */
const config = {
  name: 'NomadRun',
  slug: 'nomadrun',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0B0B0F',
  scheme: 'nomadrun',
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'mn.nomadrun.app',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'NomadRun needs your location to track running distance, pace, and route during your run.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'NomadRun needs background location so GPS tracking continues when the screen is locked.',
      UIBackgroundModes: ['location'],
      LSApplicationQueriesSchemes: ['comgooglemaps', 'googlechromes'],
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#0B0B0F',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    package: 'mn.nomadrun.app',
    permissions: [
      'ACCESS_COARSE_LOCATION',
      'ACCESS_FINE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'FOREGROUND_SERVICE',
      'FOREGROUND_SERVICE_LOCATION',
    ],
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-web-browser',
    'expo-dev-client',
    '@clerk/expo',
    '@clerk/expo-native-components',
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'Allow NomadRun to track your runs in the background.',
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Allow NomadRun to set your profile picture and attach photos to run posts.',
      },
    ],
    [
      '@appeeky/expo-healthkit',
      {
        healthSharePermission:
          'Allow NomadRun to read your steps and walking/running distance for challenges.',
        healthUpdatePermission: 'Allow NomadRun to save workout data to Apple Health.',
        isBackgroundDeliveryEnabled: false,
      },
    ],
  ],
  experiments: {
    typedRoutes: false,
  },
  extra: {
    EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID:
      process.env.EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID,
    EXPO_PUBLIC_CLERK_GOOGLE_IOS_CLIENT_ID:
      process.env.EXPO_PUBLIC_CLERK_GOOGLE_IOS_CLIENT_ID,
    EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID:
      process.env.EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID,
    EXPO_PUBLIC_CLERK_GOOGLE_IOS_URL_SCHEME:
      process.env.EXPO_PUBLIC_CLERK_GOOGLE_IOS_URL_SCHEME,
  },
};

module.exports = { expo: config };
