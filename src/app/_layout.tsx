import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from "@expo-google-fonts/nunito";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { DbProvider } from "@/db/DbProvider";
import { setUpNotificationHandler } from "@/features/notifications/reminders";
import { useReminderSync, useReminderTaps } from "@/features/notifications/useReminders";
import { resolveStage } from "@/features/onboarding/stage";
import { useSettings } from "@/features/settings/useSettings";
import { queryClient } from "@/lib/query";
import { ThemeProvider, useTheme } from "@/lib/theme/ThemeProvider";

// Hold the splash screen until the fonts, the database and the settings are ready.
SplashScreen.preventAutoHideAsync();
// Show the evening reminder even when the app is open.
setUpNotificationHandler();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  // On a font error the app still opens, using the system font.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <SafeAreaProvider>
          {/* The outer theme follows the system, for the error screen if the database fails. */}
          <ThemeProvider>
            <ErrorBoundary>
              <QueryClientProvider client={queryClient}>
                <DbProvider>
                  <SettingsTheme>
                    <BottomSheetModalProvider>
                      <AppShell />
                    </BottomSheetModalProvider>
                  </SettingsTheme>
                </DbProvider>
              </QueryClientProvider>
            </ErrorBoundary>
          </ThemeProvider>
        </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

/** Applies the theme chosen in Settings. */
function SettingsTheme({ children }: { children: ReactNode }) {
  const { data: settings } = useSettings();
  return <ThemeProvider preference={settings?.theme}>{children}</ThemeProvider>;
}

/**
 * Chooses which screens exist for the current stage (see `resolveStage`). A screen outside it is
 * protected, so Expo Router redirects away from it.
 */
function AppShell() {
  const { data: settings, error } = useSettings();
  const stage = resolveStage(settings);
  const { colors, scheme } = useTheme();
  // Reminders only once first launch is done (it asks for the permission).
  useReminderSync(stage === "app");
  useReminderTaps(stage === "app");

  useEffect(() => {
    if (stage !== "loading" || error) SplashScreen.hide();
  }, [stage, error]);

  if (error) throw error;
  if (stage === "loading") return null;

  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      >
        <Stack.Protected guard={stage === "onboarding"}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        <Stack.Protected guard={stage === "app"}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="check-in" options={{ presentation: "fullScreenModal" }} />
          <Stack.Screen name="activity/[id]" />
          <Stack.Screen name="stats" />
          <Stack.Screen name="settings" />
        </Stack.Protected>
        <Stack.Screen name="index" />
      </Stack>
    </>
  );
}
