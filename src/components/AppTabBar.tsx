import Feather from "@expo/vector-icons/Feather";
import { router } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Text } from "./Text";

type IconName = ComponentProps<typeof Feather>["name"];

const TABS: Record<string, { label: string; icon: IconName }> = {
  home: { label: copy.tabs.home, icon: "home" },
  "check-in": { label: copy.tabs.checkIn, icon: "check-square" },
  activities: { label: copy.tabs.activities, icon: "list" },
  quests: { label: copy.tabs.quests, icon: "flag" },
};

/**
 * Home · Check-in · Activities · Quests, on a floating white bar. The active tab becomes a pale
 * green pill with its label. Check-in opens the check-in modal instead of a tab screen.
 */
export function AppTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        position: "absolute",
        left: spacing.lg,
        right: spacing.lg,
        bottom: Math.max(insets.bottom, spacing.md),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        backgroundColor: colors.surface,
        borderRadius: radius.pill,
        padding: spacing.md,
        shadowColor: "#000000",
        shadowOpacity: 0.06,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
      }}
    >
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;

        const onPress = () => {
          if (route.name === "check-in") {
            router.push("/check-in");
            return;
          }
          const event = emitter.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: focused }}
            onPress={onPress}
            style={{
              minHeight: 52,
              minWidth: 52,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: spacing.sm,
              paddingHorizontal: focused ? spacing.xl : spacing.md,
              borderRadius: radius.pill,
              backgroundColor: focused ? colors.primaryTint : "transparent",
            }}
          >
            <Feather
              name={tab.icon}
              size={24}
              color={focused ? colors.onPrimaryTint : colors.textMuted}
            />
            {focused ? (
              <Text variant="bodyStrong" color={colors.onPrimaryTint}>
                {tab.label}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
