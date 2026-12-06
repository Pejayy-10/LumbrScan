import React, { useEffect, useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { AppButton } from "../../components/ui/AppButton";
import { AppScreen } from "../../components/ui/AppScreen";
import { radius, space, typeScale } from "../../constants/appTheme";
import { SPECIES_DICTIONARY } from "../../constants/domain";
import {
  CATALOG_ONLY_SPECIES,
  SUPPORTED_SPECIES,
} from "../../constants/supportedSpecies";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useHistoryStore } from "../../stores/useHistoryStore";
import { useOnboardingStore } from "../../stores/useOnboardingStore";

const formatDate = (timestamp: string) =>
  new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(
    new Date(timestamp),
  );

const PHOTO_CHIPS = [
  { icon: "scan-outline", label: "End grain" },
  { icon: "image-outline", label: "Wood grain" },
] as const;

type ReferenceRow = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
  onPress: () => void;
};

type HomeSpecies = {
  id: string;
  name: string;
  botanical: string;
  colorHex: string;
  /** true = tapping opens the species page; false = details are not written yet */
  canOpen: boolean;
};

// Scanner species first, then the catalog-only ones
const HOME_SPECIES: HomeSpecies[] = [
  ...SUPPORTED_SPECIES.map((species) => ({
    id: species.id,
    name: species.commonName.replace(" (Coco Lumber)", "").replace(" Wood", ""),
    botanical: species.botanicalName,
    colorHex: species.colorHex,
    canOpen: true,
  })),
  ...CATALOG_ONLY_SPECIES.map((species) => ({
    id: species.id,
    name: species.commonName,
    botanical: species.botanicalName,
    colorHex: species.colorHex,
    canOpen: species.detailsAvailable,
  })),
];

const chunk = <T,>(items: T[], size: number): T[][] => {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }
  return rows;
};

export default function HomeScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const hasCompletedOnboarding = useOnboardingStore(
    (state) => state.hasCompletedOnboarding,
  );
  const lastScan = useHistoryStore((state) => state.logs[0]);

  // The onboarding flag is persisted in AsyncStorage and loads asynchronously.
  // Wait for it, otherwise returning users get redirected to onboarding on launch.
  const [hydrated, setHydrated] = useState(() =>
    useOnboardingStore.persist.hasHydrated(),
  );
  useEffect(() => {
    const unsubscribe = useOnboardingStore.persist.onFinishHydration(() =>
      setHydrated(true),
    );
    setHydrated(useOnboardingStore.persist.hasHydrated());
    return unsubscribe;
  }, []);

  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: theme.colors.canvas }} />;
  }
  if (!hasCompletedOnboarding) {
    return <Redirect href="/onboarding" />;
  }

  const lastSpecies = lastScan ? SPECIES_DICTIONARY[lastScan.speciesId] : null;
  const mutedOnStrong = theme.isDark ? "#C9D7CD" : "#DCE8DE";

  const referenceRows: ReferenceRow[] = [
    {
      icon: "hammer-outline",
      title: "Explore timber uses",
      text: "Find species by use, or uses by species",
      onPress: () => router.navigate("/recommend"),
    },
    {
      icon: "layers-outline",
      title: "Structural grading",
      text: "Strength groups and measured properties",
      onPress: () =>
        router.navigate({
          pathname: "/knowledge",
          params: { view: "grading" },
        }),
    },
  ];

  const renderSpeciesCard = (species: HomeSpecies) => {
    const content = (
      <>
        <View style={[styles.woodMark, { backgroundColor: species.colorHex }]}>
          <Ionicons name="leaf-outline" size={18} color="#FFFFFF" />
        </View>
        <Text
          numberOfLines={1}
          style={[styles.speciesName, { color: theme.colors.text }]}
        >
          {species.name}
        </Text>
        <Text
          numberOfLines={2}
          style={[styles.botanical, { color: theme.colors.textMuted }]}
        >
          {species.botanical}
        </Text>
        {!species.canOpen ? (
          <Text style={[styles.soon, { color: theme.colors.textMuted }]}>
            Details soon
          </Text>
        ) : null}
      </>
    );
    const cardStyle = [
      styles.speciesCard,
      {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
      },
    ];

    if (!species.canOpen) {
      return (
        <View
          key={species.id}
          accessible
          accessibilityLabel={`${species.name}. Details coming soon.`}
          style={cardStyle}
        >
          {content}
        </View>
      );
    }
    return (
      <TouchableOpacity
        key={species.id}
        accessibilityRole="button"
        accessibilityLabel={`View ${species.name} reference`}
        activeOpacity={0.82}
        onPress={() => router.navigate(`/species/${species.id}`)}
        style={cardStyle}
      >
        {content}
      </TouchableOpacity>
    );
  };

  return (
    <AppScreen>
      {/* ── Header (same eyebrow / title / subtitle pattern as other tabs) ── */}
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>
            LUMBRSCAN
          </Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Timber, clearly identified.
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
            Identify Coconut, Gmelina and Mango, offline.
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="How LumbrScan works"
          activeOpacity={0.82}
          onPress={() => router.push("/onboarding")}
          style={[
            styles.helpButton,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Ionicons
            name="help-circle-outline"
            size={24}
            color={theme.colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* ── Primary action ── */}
      <View
        style={[
          styles.scanCard,
          { backgroundColor: theme.colors.surfaceStrong },
        ]}
      >
        <Text style={[styles.scanEyebrow, { color: theme.colors.accent }]}>
          OFFLINE SCAN
        </Text>
        <Text style={[styles.scanTitle, { color: theme.colors.textOnStrong }]}>
          Identify one board
        </Text>
        <Text style={[styles.scanText, { color: mutedOnStrong }]}>
          Two photos of the same board:
        </Text>
        <View style={styles.chips}>
          {PHOTO_CHIPS.map((chip) => (
            <View key={chip.label} style={styles.chip}>
              <Ionicons name={chip.icon} size={15} color="#FFFFFF" />
              <Text style={styles.chipText}>{chip.label}</Text>
            </View>
          ))}
        </View>
        <AppButton
          label="Start a scan"
          icon="camera-outline"
          labelColor="#ffffff"
          onPress={() => router.navigate("/(tabs)/scan")}
          style={{
            marginTop: 20,
            backgroundColor: theme.colors.accent,
            borderColor: theme.colors.accent,
          }}
        />
      </View>

      {/* ── Last scan (only once the user has history) ── */}
      {lastScan && lastSpecies ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Last scan
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="See all scan history"
              onPress={() => router.navigate("/history")}
            >
              <Text style={[styles.link, { color: theme.colors.primary }]}>
                See all
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Open last scan, ${lastSpecies.commonName}`}
            activeOpacity={0.82}
            onPress={() => router.navigate(`/history/${lastScan.id}`)}
            style={[
              styles.lastScan,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            {lastScan.imageUri ? (
              <Image
                source={{ uri: lastScan.imageUri }}
                style={[
                  styles.lastThumb,
                  { backgroundColor: theme.colors.surfaceMuted },
                ]}
              />
            ) : (
              <View
                style={[
                  styles.lastThumb,
                  styles.centered,
                  { backgroundColor: theme.colors.primarySoft },
                ]}
              >
                <Ionicons
                  name="image-outline"
                  size={22}
                  color={theme.colors.primary}
                />
              </View>
            )}
            <View style={styles.flex}>
              <Text style={[styles.lastName, { color: theme.colors.text }]}>
                {lastSpecies.commonName.replace(" (Coco Lumber)", "")}
              </Text>
              <Text
                style={[styles.botanical, { color: theme.colors.textMuted }]}
              >
                {lastSpecies.botanicalName}
              </Text>
              <Text style={[styles.lastMeta, { color: theme.colors.primary }]}>
                {Math.round(lastScan.confidence * 100)}% confidence{" "}
                <Text style={{ color: theme.colors.textMuted }}>
                  · {formatDate(lastScan.timestamp)}
                </Text>
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={theme.colors.textMuted}
            />
          </TouchableOpacity>
        </>
      ) : null}

      {/* ── Species: scanner species first, then catalog-only ── */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Species
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Open catalog"
          onPress={() => router.navigate("/knowledge")}
        >
          <Text style={[styles.link, { color: theme.colors.primary }]}>
            Open catalog
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.sectionSub, { color: theme.colors.textMuted }]}>
        The scanner identifies the first three.
      </Text>
      <View style={styles.speciesRows}>
        {chunk(HOME_SPECIES, 3).map((row, rowIndex) => (
          <View key={rowIndex} style={styles.speciesRow}>
            {row.map(renderSpeciesCard)}
          </View>
        ))}
      </View>

      {/* ── Reference (one grouped card) ── */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Reference
        </Text>
      </View>
      <View
        style={[
          styles.group,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        {referenceRows.map((row, index) => (
          <TouchableOpacity
            key={row.title}
            accessibilityRole="button"
            accessibilityLabel={row.title}
            activeOpacity={0.82}
            onPress={row.onPress}
            style={[
              styles.groupRow,
              index > 0 && {
                borderTopColor: theme.colors.border,
                borderTopWidth: 1,
              },
            ]}
          >
            <View
              style={[
                styles.iconTile,
                { backgroundColor: theme.colors.primarySoft },
              ]}
            >
              <Ionicons
                name={row.icon}
                size={20}
                color={theme.colors.primary}
              />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                {row.title}
              </Text>
              <Text style={[styles.rowText, { color: theme.colors.textMuted }]}>
                {row.text}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={theme.colors.textMuted}
            />
          </TouchableOpacity>
        ))}
      </View>

      <View
        style={[
          styles.note,
          {
            backgroundColor: theme.colors.primarySoft,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Ionicons
          name="information-circle-outline"
          size={19}
          color={theme.colors.primary}
        />
        <Text style={[styles.noteText, { color: theme.colors.textMuted }]}>
          Species identification is not a structural-grade, defect, or
          construction-suitability assessment.
        </Text>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { alignItems: "center", justifyContent: "center" },

  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  headerCopy: { flex: 1 },
  eyebrow: {
    fontSize: typeScale.eyebrow,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  title: {
    fontSize: typeScale.display,
    fontWeight: "900",
    letterSpacing: -1.1,
    lineHeight: 38,
    marginTop: 7,
  },
  subtitle: { fontSize: typeScale.body, lineHeight: 21, marginTop: 8 },
  helpButton: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    height: 46,
    justifyContent: "center",
    width: 46,
  },

  scanCard: {
    borderRadius: radius.lg,
    marginTop: space.lg,
    padding: space.lg,
  },
  scanEyebrow: {
    fontSize: typeScale.eyebrow,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  scanTitle: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.6,
    marginTop: 6,
  },
  scanText: { fontSize: 14, lineHeight: 20, marginTop: 8 },
  chips: { flexDirection: "row", gap: 8, marginTop: 12 },
  chip: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },

  sectionHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: space.sm,
    marginTop: space.xl,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  sectionSub: { fontSize: 13, marginBottom: space.sm, marginTop: -6 },
  link: { fontSize: 13, fontWeight: "800" },

  lastScan: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 10,
  },
  lastThumb: { borderRadius: 12, height: 68, width: 68 },
  lastName: { fontSize: 16, fontWeight: "800" },
  botanical: { fontSize: 12, fontStyle: "italic", marginTop: 2 },
  lastMeta: { fontSize: 12, fontWeight: "800", marginTop: 6 },

  speciesRows: { gap: 10 },
  speciesRow: { flexDirection: "row", gap: 10 },
  speciesCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    flex: 1,
    padding: 12,
  },
  woodMark: {
    alignItems: "center",
    borderRadius: 12,
    height: 38,
    justifyContent: "center",
    marginBottom: 12,
    width: 38,
  },
  speciesName: { fontSize: 14, fontWeight: "800" },
  soon: { fontSize: 11, fontWeight: "700", marginTop: 8 },

  group: { borderRadius: radius.md, borderWidth: 1, overflow: "hidden" },
  groupRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 72,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  iconTile: {
    alignItems: "center",
    borderRadius: 14,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  rowTitle: { fontSize: 15, fontWeight: "800" },
  rowText: { fontSize: 12, lineHeight: 17, marginTop: 2 },

  note: {
    alignItems: "flex-start",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: space.lg,
    padding: 14,
  },
  noteText: { flex: 1, fontSize: 12, lineHeight: 18 },
});
