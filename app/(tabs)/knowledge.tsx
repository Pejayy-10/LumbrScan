import React, { useEffect, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppScreen } from "../../components/ui/AppScreen";
import { StructuralGradingView } from "../../components/modules/knowledge/StructuralGradingView";
import { radius, space, typeScale } from "../../constants/appTheme";
import {
  FPRDI_GROUP_SCALE,
  FprdiGroupId,
  getGrading,
} from "../../constants/structuralGrading";
import {
  CATALOG_ONLY_SPECIES,
  CatalogOnlySpecies,
  SUPPORTED_SPECIES,
} from "../../constants/supportedSpecies";
import { useAppTheme } from "../../hooks/useAppTheme";

type CatalogView = "species" | "grading";

const VIEW_OPTIONS: {
  key: CatalogView;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: "species", label: "Species", icon: "library-outline" },
  { key: "grading", label: "Structural grading", icon: "layers-outline" },
];

const GROUP_INDEX = (id: FprdiGroupId) =>
  FPRDI_GROUP_SCALE.findIndex((group) => group.id === id);

// "Group III", or "Group II–III" when the species' entries span groups
const strengthLabel = (species: CatalogOnlySpecies): string | null => {
  const groups = species.gradingIds
    .map((id) => getGrading(id)?.grade?.group)
    .filter((group): group is FprdiGroupId => Boolean(group))
    .sort((a, b) => GROUP_INDEX(a) - GROUP_INDEX(b));
  if (groups.length === 0) return null;
  const first = groups[0];
  const last = groups[groups.length - 1];
  return first === last ? `Group ${first}` : `Group ${first}–${last}`;
};

export default function KnowledgeScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<CatalogView>("species");
  const [query, setQuery] = useState("");

  // Lets other screens (e.g. Home) open Catalog directly on a given view
  useEffect(() => {
    if (params.view === "grading" || params.view === "species") {
      setView(params.view);
    }
  }, [params.view]);

  const normalized = query.trim().toLowerCase();

  const scannerSpecies = useMemo(() => {
    if (!normalized) return SUPPORTED_SPECIES;
    return SUPPORTED_SPECIES.filter((item) =>
      [item.commonName, item.botanicalName, item.localName].some((value) =>
        value.toLowerCase().includes(normalized),
      ),
    );
  }, [normalized]);

  const referenceSpecies = useMemo(() => {
    if (!normalized) return CATALOG_ONLY_SPECIES;
    return CATALOG_ONLY_SPECIES.filter((item) =>
      [item.commonName, item.botanicalName].some((value) =>
        value.toLowerCase().includes(normalized),
      ),
    );
  }, [normalized]);

  const totalCount = scannerSpecies.length + referenceSpecies.length;

  return (
    <AppScreen>
      <View>
        <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>
          REFERENCE CATALOG
        </Text>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {view === "species"
            ? "Six species, clearly scoped."
            : "Structural grading."}
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
          {view === "species"
            ? "Browse every species in the catalog. The scanner can identify Coconut, Gmelina and Mango."
            : "Strength groups and measured properties. Missing data is shown as insufficient, never estimated."}
        </Text>
      </View>

      <View
        style={[styles.segment, { backgroundColor: theme.colors.surfaceMuted }]}
      >
        {VIEW_OPTIONS.map((option) => {
          const active = view === option.key;
          return (
            <TouchableOpacity
              key={option.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={option.label}
              activeOpacity={0.82}
              onPress={() => setView(option.key)}
              style={[
                styles.segmentButton,
                active && {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Ionicons
                name={option.icon}
                size={16}
                color={active ? theme.colors.primary : theme.colors.textMuted}
              />
              <Text
                style={[
                  styles.segmentText,
                  {
                    color: active
                      ? theme.colors.primary
                      : theme.colors.textMuted,
                  },
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {view === "grading" ? (
        <View style={{ marginTop: space.lg }}>
          <StructuralGradingView />
        </View>
      ) : (
        <>
          <View
            style={[
              styles.search,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Ionicons
              name="search-outline"
              size={19}
              color={theme.colors.textMuted}
            />
            <TextInput
              accessibilityLabel="Search the species catalog"
              placeholder="Search by species name"
              placeholderTextColor={theme.colors.textMuted}
              selectionColor={theme.colors.primary}
              style={[styles.input, { color: theme.colors.text }]}
              value={query}
              onChangeText={setQuery}
            />
            {query ? (
              <TouchableOpacity
                accessibilityLabel="Clear catalog search"
                accessibilityRole="button"
                onPress={() => setQuery("")}
              >
                <Ionicons
                  name="close-circle"
                  size={19}
                  color={theme.colors.textMuted}
                />
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={[styles.count, { color: theme.colors.textMuted }]}>
            {totalCount} {totalCount === 1 ? "species" : "species"}
          </Text>

          <View style={styles.list}>
            {/* Scanner species: full reference page */}
            {scannerSpecies.map((item) => (
              <TouchableOpacity
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Open ${item.commonName} reference`}
                activeOpacity={0.82}
                onPress={() => router.navigate(`/species/${item.id}`)}
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <View
                  style={[styles.woodMark, { backgroundColor: item.colorHex }]}
                >
                  <Ionicons name="leaf-outline" size={20} color="#FFFFFF" />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={[styles.name, { color: theme.colors.text }]}>
                    {item.commonName}
                  </Text>
                  <Text
                    style={[
                      styles.botanical,
                      { color: theme.colors.textMuted },
                    ]}
                  >
                    {item.botanicalName}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.grain, { color: theme.colors.textMuted }]}
                  >
                    {item.grainCharacteristics}
                  </Text>
                  <View style={styles.tags}>
                    <View
                      style={[
                        styles.tag,
                        { backgroundColor: theme.colors.accentSoft },
                      ]}
                    >
                      <Ionicons
                        name="scan-outline"
                        size={12}
                        color={theme.colors.warning}
                      />
                      <Text
                        style={[
                          styles.tagText,
                          { color: theme.colors.warning },
                        ]}
                      >
                        Scanner
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.price, { color: theme.colors.primary }]}>
                    Reference price: ₱{item.pricePerBoardFootPhp.min}–₱
                    {item.pricePerBoardFootPhp.max} / bd.ft
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={19}
                  color={theme.colors.textMuted}
                />
              </TouchableOpacity>
            ))}

            {/* Reference-only species: no detail page yet */}
            {referenceSpecies.map((item) => {
              const strength = strengthLabel(item);
              const open = () => router.navigate(`/species/${item.id}`);
              return (
                <TouchableOpacity
                  key={item.id}
                  accessibilityRole={item.detailsAvailable ? "button" : "text"}
                  accessibilityLabel={
                    item.detailsAvailable
                      ? `Open ${item.commonName} reference`
                      : `${item.commonName}. Details coming soon.`
                  }
                  activeOpacity={item.detailsAvailable ? 0.82 : 1}
                  disabled={!item.detailsAvailable}
                  onPress={open}
                  style={[
                    styles.card,
                    styles.cardCompact,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.woodMark,
                      { backgroundColor: item.colorHex },
                    ]}
                  >
                    <Ionicons name="leaf-outline" size={20} color="#FFFFFF" />
                  </View>
                  <View style={styles.cardCopy}>
                    <Text style={[styles.name, { color: theme.colors.text }]}>
                      {item.commonName}
                    </Text>
                    <Text
                      style={[
                        styles.botanical,
                        { color: theme.colors.textMuted },
                      ]}
                    >
                      {item.botanicalName}
                    </Text>
                    <View style={styles.tags}>
                      {strength ? (
                        <View
                          style={[
                            styles.tag,
                            { backgroundColor: theme.colors.primarySoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.tagText,
                              { color: theme.colors.primary },
                            ]}
                          >
                            {strength}
                          </Text>
                        </View>
                      ) : null}
                      {!item.detailsAvailable ? (
                        <View
                          style={[
                            styles.tag,
                            { backgroundColor: theme.colors.surfaceMuted },
                          ]}
                        >
                          <Ionicons
                            name="time-outline"
                            size={12}
                            color={theme.colors.textMuted}
                          />
                          <Text
                            style={[
                              styles.tagText,
                              { color: theme.colors.textMuted },
                            ]}
                          >
                            Details coming soon
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  {item.detailsAvailable ? (
                    <Ionicons
                      name="chevron-forward"
                      size={19}
                      color={theme.colors.textMuted}
                    />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          {totalCount === 0 ? (
            <View
              style={[
                styles.empty,
                { backgroundColor: theme.colors.surfaceMuted },
              ]}
            >
              <Ionicons
                name="search-outline"
                size={26}
                color={theme.colors.textMuted}
              />
              <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
                No species found
              </Text>
              <Text
                style={[styles.emptyText, { color: theme.colors.textMuted }]}
              >
                Try Coconut, Gmelina, Mango, Acacia, Eucalyptus or Mahogany.
              </Text>
            </View>
          ) : null}

          <View
            style={[
              styles.note,
              {
                backgroundColor: theme.colors.accentSoft,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Ionicons
              name="bookmark-outline"
              size={18}
              color={theme.colors.warning}
            />
            <Text style={[styles.noteText, { color: theme.colors.textMuted }]}>
              Price ranges are project reference values. Verify current local
              market pricing before purchase or construction decisions. Acacia,
              Eucalyptus and Mahogany have strength data under Structural
              grading; their species pages are not written yet.
            </Text>
          </View>
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    fontSize: typeScale.eyebrow,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  title: {
    fontSize: typeScale.display,
    fontWeight: "900",
    letterSpacing: -1.1,
    marginTop: 7,
  },
  subtitle: { fontSize: 15, lineHeight: 21, marginTop: 8 },
  segment: {
    borderRadius: radius.md,
    flexDirection: "row",
    gap: 4,
    marginTop: space.lg,
    padding: 4,
  },
  segmentButton: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 42,
    paddingHorizontal: 8,
  },
  segmentText: { fontSize: 13, fontWeight: "800" },
  search: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: space.lg,
    minHeight: 52,
    paddingHorizontal: 15,
  },
  input: { flex: 1, fontSize: 14, minHeight: 48 },
  count: {
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 10,
    marginTop: space.lg,
  },
  list: { gap: 10 },
  card: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 128,
    padding: 14,
  },
  cardCompact: { minHeight: 96 },
  woodMark: {
    alignItems: "center",
    borderRadius: 14,
    height: 46,
    justifyContent: "center",
    width: 46,
  },
  cardCopy: { flex: 1 },
  name: { fontSize: 17, fontWeight: "900" },
  botanical: { fontSize: 12, fontStyle: "italic", marginTop: 2 },
  grain: { fontSize: 12, lineHeight: 17, marginTop: 9 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  tag: {
    alignItems: "center",
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: { fontSize: 11, fontWeight: "800" },
  price: { fontSize: 12, fontWeight: "800", marginTop: 8 },
  empty: {
    alignItems: "center",
    borderRadius: radius.md,
    marginTop: 10,
    padding: 28,
  },
  emptyTitle: { fontSize: 16, fontWeight: "900", marginTop: 10 },
  emptyText: { fontSize: 13, marginTop: 4, textAlign: "center" },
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
