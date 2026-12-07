import React, { useCallback, useEffect, useMemo } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { usePathname, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Easing,
  interpolateColor,
  SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useAppTheme } from "../../hooks/useAppTheme";

// Scan is not in this list: it is the raised button on the right.
const LEFT_TABS = [
  {
    path: "/",
    route: "/(tabs)",
    label: "Home",
    icon: "home-outline",
    activeIcon: "home",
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

const SCAN_INDEX = LEFT_TABS.length; // 4
const CATALOG_INDEX = 1;

// ── Geometry (measured from the top edge of the bar) ──
const ROW_HEIGHT = 64;
const SLOT_WIDTH = 108; // width reserved at the right for the Scan button
const FAB_SIZE = 64; // clearly larger than the 22px tab icons
const CLEARANCE = 38; // radius of the gap around the button (6px of air)
const FAB_CENTER_Y = -8; // button centre sits above the bar's top edge
const NOTCH_HALF_WIDTH = 50; // curve spans this far either side of the button's centre
const TOP_BAND = 46; // transparent space above the bar that the button rises into
const EASE_OUT = Easing.out(Easing.cubic);

// A closed fill shape plus an open stroke along the top edge, with a smooth cutout
// that wraps around the button. The cutout is transparent, so content shows through.
const buildBarPaths = (width: number, height: number) => {
  const cx = width - SLOT_WIDTH / 2;
  const left = cx - NOTCH_HALF_WIDTH;
  const right = cx + NOTCH_HALF_WIDTH;
  // Points at 45° on the clearance circle (centre cx, FAB_CENTER_Y)
  const k = CLEARANCE * Math.SQRT1_2;
  const py = FAB_CENTER_Y + k;
  const top =
    `M0 0 L${left} 0 ` +
    `C${left + 14} 0 ${cx - k - 8} ${py - 8} ${cx - k} ${py} ` +
    `A${CLEARANCE} ${CLEARANCE} 0 0 0 ${cx + k} ${py} ` +
    `C${cx + k + 8} ${py - 8} ${right - 14} 0 ${right} 0 ` +
    `L${width} 0`;
  return { stroke: top, fill: `${top} L${width} ${height} L0 ${height} Z` };
};

// -1 means "none of the five" (e.g. a screen that is not a tab)
const getActiveIndex = (pathname: string) => {
  if (pathname.startsWith("/scan")) return SCAN_INDEX;
  // "Explore timber uses" (/recommend) is not a tab, so treat it as part of Catalog
  if (pathname.startsWith("/recommend")) return CATALOG_INDEX;
  return LEFT_TABS.findIndex((tab) =>
    tab.path === "/"
      ? pathname === "/" || pathname === "/index"
      : pathname.startsWith(tab.path),
  );
};

type TabItemProps = {
  tab: (typeof LEFT_TABS)[number];
  index: number;
  isActive: boolean;
  selected: SharedValue<number>;
  reduceMotion: boolean;
  onPress: () => void;
};

function TabItem({
  tab,
  index,
  isActive,
  selected,
  reduceMotion,
  onPress,
}: TabItemProps) {
  const theme = useAppTheme();

  // 0 → 1 on the UI thread, so it stays smooth even if the JS thread is busy
  const progress = useDerivedValue(() =>
    withTiming(selected.value === index ? 1 : 0, {
      duration: reduceMotion ? 0 : 240,
      easing: EASE_OUT,
    }),
  );

  const outlineStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
  }));
  const filledStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const liftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: reduceMotion ? 0 : -2 * progress.value },
      { scale: reduceMotion ? 1 : 1 + 0.08 * progress.value },
    ],
  }));
  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      progress.value,
      [0, 1],
      [theme.colors.textMuted, theme.colors.primary],
    ),
  }));

  return (
    <TouchableOpacity
      accessibilityLabel={tab.label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      activeOpacity={0.72}
      onPress={onPress}
      style={styles.tab}
    >
      <Animated.View style={[styles.iconBox, liftStyle]}>
        {/* Two stacked icons cross-fade instead of swapping, so there is no pop */}
        <Animated.View style={[styles.iconLayer, outlineStyle]}>
          <Ionicons name={tab.icon} size={22} color={theme.colors.textMuted} />
        </Animated.View>
        <Animated.View style={[styles.iconLayer, filledStyle]}>
          <Ionicons
            name={tab.activeIcon}
            size={22}
            color={theme.colors.primary}
          />
        </Animated.View>
      </Animated.View>
      <Animated.Text numberOfLines={1} style={[styles.tabLabel, labelStyle]}>
        {tab.label}
      </Animated.Text>
    </TouchableOpacity>
  );
}

type ScanButtonProps = {
  selected: SharedValue<number>;
  reduceMotion: boolean;
  onPress: () => void;
};

function ScanButton({ selected, reduceMotion, onPress }: ScanButtonProps) {
  const theme = useAppTheme();
  const pressed = useSharedValue(0);
  const active = useDerivedValue(() =>
    withTiming(selected.value === SCAN_INDEX ? 1 : 0, {
      duration: reduceMotion ? 0 : 260,
      easing: EASE_OUT,
    }),
  );

  const fabStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: reduceMotion
          ? 1
          : 1 - 0.08 * pressed.value + 0.04 * active.value,
      },
    ],
  }));
  // Same outline → filled cross-fade as the other tabs
  const outlineStyle = useAnimatedStyle(() => ({ opacity: 1 - active.value }));
  const filledStyle = useAnimatedStyle(() => ({ opacity: active.value }));
  // Accent ring that fades in inside the cutout when Scan is the current screen
  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.55 * active.value,
    transform: [{ scale: 0.9 + 0.1 * active.value }],
  }));

  const onPressIn = () => {
    pressed.value = withTiming(1, { duration: 90 });
  };
  const onPressOut = () => {
    pressed.value = reduceMotion
      ? withTiming(0, { duration: 0 })
      : withSpring(0, { damping: 14, stiffness: 240 });
  };

  return (
    <View pointerEvents="box-none" style={styles.fabLayer}>
      <Animated.View
        pointerEvents="none"
        style={[styles.halo, { borderColor: theme.colors.accent }, haloStyle]}
      />
      <Pressable
        accessibilityLabel="Scan timber"
        accessibilityRole="button"
        hitSlop={6}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      >
        <Animated.View
          style={[
            styles.fab,
            { backgroundColor: theme.colors.accent },
            fabStyle,
          ]}
        >
          <Animated.View style={[styles.iconLayer, outlineStyle]}>
            <Ionicons name="scan-outline" size={30} color="#18231C" />
          </Animated.View>
          <Animated.View style={[styles.iconLayer, filledStyle]}>
            <Ionicons name="scan" size={30} color="#18231C" />
          </Animated.View>
        </Animated.View>
      </Pressable>
    </View>
  );
}

export function CustomTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();

  const activeIndex = getActiveIndex(pathname);
  const bottomPad = Math.max(insets.bottom, 8);
  const barHeight = ROW_HEIGHT + bottomPad;
  const paths = useMemo(
    () => buildBarPaths(width, barHeight),
    [width, barHeight],
  );

  // Spacing: all five centres are exactly one "pitch" apart. Home sits half a pitch
  // from the left edge and Scan's centre is SLOT_WIDTH / 2 from the right edge.
  const tabWidth = (width - SLOT_WIDTH / 2) / 4.5;
  const scanTouchRight = SLOT_WIDTH / 2 - tabWidth / 2;

  // selected: index of the highlighted item (0-3 tabs, 4 = scan, -1 = none)
  // pillIndex: last left tab that was selected, so the pill fades out in place
  const selected = useSharedValue(activeIndex);
  const pillIndex = useSharedValue(
    activeIndex >= 0 && activeIndex < SCAN_INDEX ? activeIndex : 0,
  );
  const pitch = useSharedValue(tabWidth);
  const ready = useSharedValue(false);

  const setActive = useCallback(
    (index: number) => {
      selected.value = index;
      if (index >= 0 && index < SCAN_INDEX) pillIndex.value = index;
    },
    [selected, pillIndex],
  );

  // Keep the highlight in sync with real navigation (back button, deep links, redirects)
  useEffect(() => {
    setActive(activeIndex);
  }, [activeIndex, setActive]);

  // Keep the pill sized to the tabs if the window size changes
  useEffect(() => {
    pitch.value = tabWidth;
  }, [tabWidth, pitch]);

  // Place the pill instantly on first render; animate only after that
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      ready.value = true;
    });
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  // Animate first, navigate on the next frame, so the highlight is already moving
  // before the new screen starts mounting.
  const go = (index: number, route: string) => {
    setActive(index);
    requestAnimationFrame(() => router.navigate(route as never));
  };

  const pillStyle = useAnimatedStyle(() => {
    const target = pillIndex.value * pitch.value;
    const visible = selected.value >= 0 && selected.value < SCAN_INDEX;
    return {
      width: Math.max(pitch.value - 12, 0),
      opacity: withTiming(visible ? 1 : 0, {
        duration: reduceMotion ? 0 : 180,
      }),
      transform: [
        {
          translateX: ready.value
            ? withTiming(target, {
                duration: reduceMotion ? 0 : 320,
                easing: EASE_OUT,
              })
            : target,
        },
      ],
    };
  });

  return (
    <View pointerEvents="box-none" style={styles.root}>
      <View style={{ height: barHeight }}>
        {/* Bar background: a drawn shape so the cutout is truly transparent */}
        <Svg
          pointerEvents="none"
          width={width}
          height={barHeight}
          style={StyleSheet.absoluteFill}
        >
          <Path d={paths.fill} fill={theme.colors.surface} />
          <Path
            d={paths.stroke}
            fill="none"
            stroke={theme.colors.border}
            strokeWidth={1}
          />
        </Svg>

        <View style={styles.row}>
          <View style={[styles.tabs, { width: tabWidth * LEFT_TABS.length }]}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.pill,
                { backgroundColor: theme.colors.primarySoft },
                pillStyle,
              ]}
            />
            {LEFT_TABS.map((tab, index) => (
              <TabItem
                key={tab.path}
                tab={tab}
                index={index}
                isActive={index === activeIndex}
                selected={selected}
                reduceMotion={reduceMotion}
                onPress={() => go(index, tab.route)}
              />
            ))}
          </View>

          {/* Label for Scan: same line, size and weight as the other labels */}
          <TouchableOpacity
            accessible={false}
            activeOpacity={0.72}
            onPress={() => go(SCAN_INDEX, "/(tabs)/scan")}
            style={[styles.slot, { right: scanTouchRight, width: tabWidth }]}
          >
            <View style={styles.iconBox} />
            <Text
              numberOfLines={1}
              style={[styles.tabLabel, { color: theme.colors.warning }]}
            >
              Scan
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScanButton
        selected={selected}
        reduceMotion={reduceMotion}
        onPress={() => go(SCAN_INDEX, "/(tabs)/scan")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Transparent top band gives the raised button room inside its parent, which
  // Android needs for touches. box-none lets touches pass through to the screen.
  root: {
    bottom: 0,
    left: 0,
    paddingTop: TOP_BAND,
    position: "absolute",
    right: 0,
  },
  row: { flexDirection: "row", height: ROW_HEIGHT },
  tabs: { flexDirection: "row" },
  tab: { alignItems: "center", flex: 1, justifyContent: "center" },
  slot: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    position: "absolute",
    top: 0,
  },
  iconBox: { height: 22, width: 22 },
  iconLayer: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  // Same weight and size as the other labels; only the colour differs
  tabLabel: { fontSize: 11, fontWeight: "800", marginTop: 3 },
  pill: {
    borderRadius: 16,
    bottom: 6,
    left: 6,
    position: "absolute",
    top: 6,
  },

  // Button centre = TOP_BAND + FAB_CENTER_Y; the layer is the clearance circle's size
  fabLayer: {
    alignItems: "center",
    height: CLEARANCE * 2,
    justifyContent: "center",
    position: "absolute",
    right: 0,
    top: TOP_BAND + FAB_CENTER_Y - CLEARANCE,
    width: SLOT_WIDTH,
  },
  halo: {
    borderRadius: CLEARANCE,
    borderWidth: 2,
    height: CLEARANCE * 2 - 4,
    position: "absolute",
    width: CLEARANCE * 2 - 4,
  },
  fab: {
    borderRadius: FAB_SIZE / 2,
    elevation: 8,
    height: FAB_SIZE,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    width: FAB_SIZE,
  },
});
