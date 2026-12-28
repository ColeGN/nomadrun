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
    appleTeamId: 'MSNXSFL3YU',
    usesAppleSignIn: true,
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'NomadRun needs your location to track running distance, pace, and route during your run.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'NomadRun uses your location in the background only while a run is in progress, so distance and route keep recording if the screen locks.',
      ITSAppUsesNonExemptEncryption: false,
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
      'ACTIVITY_RECOGNITION',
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
    'expo-sqlite',
    'expo-web-browser',
    'expo-dev-client',
    'expo-apple-authentication',
    [
      '@appeeky/expo-healthkit',
      {
        healthSharePermission:
          'NomadRun reads your steps and walking distance to update health challenges.',
        healthUpdatePermission: 'NomadRun does not write health data.',
        healthConnectPermissions: [
          'android.permission.health.READ_STEPS',
          'android.permission.health.READ_DISTANCE',
        ],
      },
    ],
    '@clerk/expo',
    '@rnmapbox/maps',
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'Allow NomadRun to track your runs in the background.',
        motionUsagePermission:
          'NomadRun counts your steps during runs and for step challenges.',
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
      },
    ],
    [
      'expo-sensors',
      {
        motionPermission:
          'NomadRun counts your steps during runs and for step challenges.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Allow NomadRun to choose a profile photo and a banner from your library.',
      },
    ],
    [
      'expo-media-library',
      {
        photosPermission:
          'Allow NomadRun to choose a profile photo and a banner from your library.',
        savePhotosPermission: 'Allow NomadRun to save your story pictures to Photos.',
        granularPermissions: ['photo'],
      },
    ],
  ],
  experiments: {
    typedRoutes: false,
  },
  extra: {
    eas: {
      projectId: 'f15a082d-b81e-46ad-899d-8beb6f1cde91',
    },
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
