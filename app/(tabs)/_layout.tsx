// LumbrScan Main Tab Layout — Custom Floating Tab Bar with smooth screen fade

import React from "react";
import { Tabs } from "expo-router";
import { CustomTabBar } from "../../components/ui/CustomTabBar";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={() => <CustomTabBar />}
      screenOptions={{
        headerShown: false,
        animation: "fade",
        transitionSpec: {
          animation: "timing",
          config: { duration: 220 },
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="scan" options={{ title: "Scan" }} />
      <Tabs.Screen name="knowledge" options={{ title: "Catalog" }} />
      <Tabs.Screen name="estimator" options={{ title: "Estimate" }} />
      <Tabs.Screen name="history" options={{ title: "History" }} />
      <Tabs.Screen name="recommend" options={{ href: null }} />
    </Tabs>
  );
}
