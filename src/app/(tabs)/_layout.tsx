import { Tabs } from "expo-router/js-tabs";
import { AppTabBar } from "@/components/AppTabBar";
import { copy } from "@/lib/copy/en";

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <AppTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" options={{ title: copy.tabs.home }} />
      <Tabs.Screen name="check-in-tab" options={{ title: copy.tabs.checkIn }} />
      <Tabs.Screen name="activities" options={{ title: copy.tabs.activities }} />
      <Tabs.Screen name="quests" options={{ title: copy.tabs.quests }} />
    </Tabs>
  );
}
