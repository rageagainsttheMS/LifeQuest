import type { ExpoConfig } from "expo/config";

// The logo's green (also the theme's primary colour), so the icon and splash match.
const BRAND_GREEN = "#4E7D63";

const config: ExpoConfig = {
  name: "Life Quest",
  slug: "lifequest",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "lifequest",
  userInterfaceStyle: "automatic",
  android: {
    package: "com.williamw.lifequest",
    adaptiveIcon: {
      backgroundColor: BRAND_GREEN,
      foregroundImage: "./assets/images/adaptive-foreground.png",
      backgroundImage: "./assets/images/adaptive-background.png",
    },
    // The app is offline and on-device only. Only what it uses: notifications for the check-in
    // reminder, and boot so scheduled reminders come back after a restart. Block everything else a
    // library might add. Haptics use Android's own haptic feedback, which needs no VIBRATE.
    permissions: [
      "android.permission.POST_NOTIFICATIONS",
      "android.permission.RECEIVE_BOOT_COMPLETED",
    ],
    blockedPermissions: [
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.CAMERA",
      "android.permission.RECORD_AUDIO",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.VIBRATE",
      // The app never uses the network: data stays on the phone. Development builds need it to
      // load code from your PC, so only builds you use day to day block it (EAS sets the profile).
      ...(process.env.EAS_BUILD_PROFILE === "preview" ||
      process.env.EAS_BUILD_PROFILE === "production"
        ? ["android.permission.INTERNET"]
        : []),
      // No ads and no advertising ID.
      "com.google.android.gms.permission.AD_ID",
    ],
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        backgroundColor: BRAND_GREEN,
        image: "./assets/images/adaptive-foreground.png",
        imageWidth: 240,
      },
    ],
    "expo-sqlite",
    // Local reminders only: no push, so no FCM. The icon is the sprout in white on transparent,
    // which Android tints with the colour.
    ["expo-notifications", { icon: "./assets/images/notification-icon.png", color: BRAND_GREEN }],
  ],
  // A build only takes updates with the same runtime version, so bump `version` whenever a change
  // needs a new native build.
  runtimeVersion: { policy: "appVersion" },
  owner: "williamwrigleys-team",
  extra: {
    eas: { projectId: "4925e82e-fa38-4a12-9c79-0c4446142381" },
  },
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
