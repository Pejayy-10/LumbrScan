import React, { useEffect, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { usePathname, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useAppTheme } from "../../hooks/useAppTheme";

const tabs = [
  {
    path: "/",
    route: "/(tabs)",
    label: "Home",
    icon: "home-outline",
    activeIcon: "home",
  },
  {
    path: "/scan",
    route: "/(tabs)/scan",
    label: "Scan",
    icon: "scan-outline",
    activeIcon: "scan",
  },
  {
    path: "/knowledge",
    route: "/(tabs)/knowledge",
    label: "Catalog",
    icon: "library-outline",
    activeIcon: "library",
  },
  {
    path: "/estimator",
    route: "/(tabs)/estimator",
    label: "Estimate",
    icon: "calculator-outline",
    activeIcon: "calculator",
  },
  {
    path: "/history",
    route: "/(tabs)/history",
    label: "History",
    icon: "time-outline",
    activeIcon: "time",
  },
] as const;

const ROW_HEIGHT = 52;
const CATALOG_INDEX = 2;

type TabItemProps = {
  tab: (typeof tabs)[number];
  active: boolean;
  reduceMotion: boolean;
  onPress: () => void;
};

function TabItem({ tab, active, reduceMotion, onPress }: TabItemProps) {
  const theme = useAppTheme();
  const progress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    const target = active ? 1 : 0;
    // Reduce Motion: change state instantly, no lift or scale
    progress.value = reduceMotion
      ? target
      : withTiming(target, { duration: 260, easing: Easing.out(Easing.cubic) });
  }, [active, reduceMotion, progress]);

  const iconStyle = useAnimatedStyle(() =>
    reduceMotion
      ? {}
      : {
          transform: [
            { translateY: -1.5 * progress.value },
            { scale: 1 + 0.08 * progress.value },
          ],
        },
  );

  const color = active ? theme.colors.primary : theme.colors.textMuted;

  return (
    <TouchableOpacity
      accessibilityLabel={tab.label}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      activeOpacity={0.72}
      onPress={onPress}
      style={styles.tab}
    >
      <Animated.View style={iconStyle}>
        <Ionicons
          name={active ? tab.activeIcon : tab.icon}
          size={21}
          color={color}
        />
      </Animated.View>
      <Text numberOfLines={1} style={[styles.tabLabel, { color }]}>
        {tab.label}
      </Text>
    </TouchableOpacity>
  );
}

export function CustomTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const reduceMotion = useReducedMotion();

  const [rowWidth, setRowWidth] = useState(0);
  const tabWidth = rowWidth / tabs.length;

  // "Explore timber uses" (/recommend) is not a tab, so treat it as part of Catalog
  const activeIndex = pathname.startsWith("/recommend")
    ? CATALOG_INDEX
    : tabs.findIndex((tab) =>
        tab.path === "/"
          ? pathname === "/" || pathname === "/index"
          : pathname.startsWith(tab.path),
      );

  const translateX = useSharedValue(0);
  const pillOpacity = useSharedValue(0);
  const initialized = useRef(false);

  useEffect(() => {
    if (!rowWidth) return;
    const visible = activeIndex >= 0;

    if (visible) {
      const target = activeIndex * tabWidth;
      if (!initialized.current || reduceMotion) {
        // First render, or Reduce Motion: jump straight to the tab, no sliding
        translateX.value = target;
        initialized.current = true;
      } else {
        translateX.value = withTiming(target, {
          duration: 300,
          easing: Easing.out(Easing.cubic),
        });
      }
    }
    // Hide the pill on screens that are not one of the five tabs
    pillOpacity.value = reduceMotion
      ? visible
        ? 1
        : 0
      : withTiming(visible ? 1 : 0, { duration: 180 });
  }, [activeIndex, rowWidth, tabWidth, reduceMotion, translateX, pillOpacity]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ translateX: translateX.value }],
  }));

  const onRowLayout = (event: LayoutChangeEvent) => {
    setRowWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <View style={styles.row} onLayout={onRowLayout}>
        {rowWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pill,
              { width: tabWidth, backgroundColor: theme.colors.primarySoft },
              pillStyle,
            ]}
          />
        )}
        {tabs.map((tab, index) => (
          <TabItem
            key={tab.path}
            tab={tab}
            active={index === activeIndex}
            reduceMotion={reduceMotion}
            onPress={() => router.navigate(tab.route as never)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    bottom: 0,
    elevation: 12,
    left: 0,
    paddingHorizontal: 10,
    paddingTop: 7,
    position: "absolute",
    right: 0,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  row: {
    flexDirection: "row",
    height: ROW_HEIGHT,
  },
  pill: {
    borderRadius: 12,
    bottom: 0,
    left: 0,
    position: "absolute",
    top: 0,
  },
  tab: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  // 11 pt is the minimum recommended text size on iOS (was 10)
  tabLabel: { fontSize: 11, fontWeight: "800", marginTop: 3 },
});
