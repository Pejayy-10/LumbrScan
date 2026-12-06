import React, { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppScreen } from "../../components/ui/AppScreen";
import { radius, space, typeScale } from "../../constants/appTheme";
import {
  GROUP_ORDER,
  getSpeciesVariants,
  joinGroups,
  SpeciesVariant,
  USE_GROUP_PHRASES,
} from "../../constants/strengthGroupUses";
import { FPRDI_GROUP_SCALE } from "../../constants/structuralGrading";
import {
  REFERENCE_USES,
  ReferenceUseId,
  UseReference,
  USE_REFERENCES,
} from "../../constants/suitabilityReferences";
import {
  CATALOG_ONLY_SPECIES,
  SUPPORTED_SPECIES,
} from "../../constants/supportedSpecies";
import { useAppTheme } from "../../hooks/useAppTheme";

type SpeciesOption = { id: string; name: string; scanner: boolean };

// Scanner species first, then the catalog-only ones
const SPECIES_OPTIONS: SpeciesOption[] = [
  ...SUPPORTED_SPECIES.map((item) => ({
    id: item.id,
    name: item.commonName.replace(" (Coco Lumber)", "").replace(" Wood", ""),
    scanner: true,
  })),
  ...CATALOG_ONLY_SPECIES.map((item) => ({
    id: item.id,
    name: item.commonName,
    scanner: false,
  })),
];

// Plain examples shown under each intended use
const USE_EXAMPLES: Record<ReferenceUseId, string> = {
  furniture: "Chairs, tables, cabinets and shelves",
  interior: "Doors, window frames, wall paneling, ceilings and flooring",
  packaging: "Crates, pallets and packing boxes",
};

type Evaluation = {
  status: "documented" | "not_listed" | "insufficient";
  lines: string[];
  reference?: UseReference;
  variants: SpeciesVariant[];
};

type Row = {
  key: string;
  title: string;
  speciesId: string;
  useId: ReferenceUseId;
  evaluation: Evaluation;
};

const variantTag = (variant: SpeciesVariant) =>
  `Group ${variant.group}${variant.label ? ` · ${variant.label}` : ""}`;

// Combines the group-level use table with any species-specific sourced reference.
const evaluate = (speciesId: string, useId: ReferenceUseId): Evaluation => {
  const variants = getSpeciesVariants(speciesId);
  const phrases = USE_GROUP_PHRASES[useId];
  const lines = variants
    .filter((variant) => phrases[variant.group])
    .map(
      (variant) =>
        `${variantTag(variant)} timber is documented for ${phrases[variant.group]}.`,
    );
  const reference = USE_REFERENCES.find(
    (item) => item.speciesId === speciesId && item.useId === useId,
  );
  if (lines.length > 0 || reference)
    return { status: "documented", lines, reference, variants };
  if (variants.length > 0)
    return { status: "not_listed", lines, reference, variants };
  return { status: "insufficient", lines, reference, variants };
};

// Ranking: group-level documentation counts 2, a species-specific source counts 1.
const evidenceScore = (evaluation: Evaluation) =>
  (evaluation.lines.length > 0 ? 2 : 0) + (evaluation.reference ? 1 : 0);

// Index of the strongest group that documents the use (lower = stronger)
const strongestGroupIndex = (row: Row) => {
  const phrases = USE_GROUP_PHRASES[row.useId];
  const indexes = row.evaluation.variants
    .filter((variant) => phrases[variant.group])
    .map((variant) => GROUP_ORDER.indexOf(variant.group));
  return indexes.length ? Math.min(...indexes) : 99;
};

const rankRows = (rows: Row[]) => {
  const documented = rows
    .filter((row) => row.evaluation.status === "documented")
    .sort(
      (a, b) =>
        evidenceScore(b.evaluation) - evidenceScore(a.evaluation) ||
        strongestGroupIndex(a) - strongestGroupIndex(b),
    );
  const undocumented = rows.filter(
    (row) => row.evaluation.status !== "documented",
  );
  return { documented, undocumented };
};

export default function RecommendScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ species?: string }>();
  const [mode, setMode] = useState<"species" | "use">("use");
  const [selectedSpecies, setSelectedSpecies] = useState<string>("coconut");
  const [selectedUse, setSelectedUse] = useState<ReferenceUseId>("furniture");

  useEffect(() => {
    if (
      typeof params.species === "string" &&
      SPECIES_OPTIONS.some((item) => item.id === params.species)
    ) {
      setSelectedSpecies(params.species);
      setMode("species");
    }
  }, [params.species]);

  const openSource = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        "Source unavailable",
        "Connect to the internet to open this source. The reference summary remains available offline.",
      );
    }
  };

  const useLabel = (id: ReferenceUseId) =>
    REFERENCE_USES.find((item) => item.id === id)?.label ?? id;
  const groupName = (group: string) =>
    FPRDI_GROUP_SCALE.find((item) => item.id === group)?.name ?? "";

  const rows: Row[] =
    mode === "species"
      ? REFERENCE_USES.map((use) => ({
          key: use.id,
          title: use.label,
          speciesId: selectedSpecies,
          useId: use.id,
          evaluation: evaluate(selectedSpecies, use.id),
        }))
      : SPECIES_OPTIONS.map((species) => ({
          key: species.id,
          title: species.name,
          speciesId: species.id,
          useId: selectedUse,
          evaluation: evaluate(species.id, selectedUse),
        }));

  const { documented, undocumented } = rankRows(rows);

  const selectedOption = SPECIES_OPTIONS.find(
    (item) => item.id === selectedSpecies,
  );
  const selectedVariants = getSpeciesVariants(selectedSpecies);

  const statusLabel = (evaluation: Evaluation) => {
    if (evaluation.status === "documented") return "DOCUMENTED USE";
    if (evaluation.status === "not_listed") return "NOT LISTED FOR ITS GROUP";
    return "INSUFFICIENT REFERENCE";
  };

  const renderCard = (row: Row, rank?: number) => {
    const { evaluation } = row;
    const isBest = rank === 1;
    const canCompare =
      mode === "use" &&
      evaluation.status === "documented" &&
      SPECIES_OPTIONS.find((option) => option.id === row.speciesId)?.scanner;
    return (
      <View
        key={row.key}
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: isBest ? theme.colors.primary : theme.colors.border,
            borderWidth: isBest ? 2 : 1,
          },
        ]}
      >
        <View style={styles.cardHeader}>
          {rank ? (
            <View
              style={[
                styles.rank,
                {
                  backgroundColor: isBest
                    ? theme.colors.primary
                    : theme.colors.primarySoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.rankText,
                  {
                    color: isBest
                      ? theme.colors.textOnStrong
                      : theme.colors.primary,
                  },
                ]}
              >
                {rank}
              </Text>
            </View>
          ) : null}
          <Text
            style={[
              styles.cardTitle,
              styles.flex,
              { color: theme.colors.text },
            ]}
          >
            {row.title}
          </Text>
          {isBest ? (
            <View
              style={[
                styles.bestTag,
                { backgroundColor: theme.colors.accentSoft },
              ]}
            >
              <Ionicons name="star" size={12} color={theme.colors.warning} />
              <Text style={[styles.bestText, { color: theme.colors.warning }]}>
                Best match
              </Text>
            </View>
          ) : null}
        </View>
        {mode === "use" && evaluation.variants.length > 0 && (
          <View style={styles.tags}>
            {evaluation.variants.map((variant) => (
              <View
                key={variant.gradingId}
                style={[
                  styles.tag,
                  { backgroundColor: theme.colors.surfaceMuted },
                ]}
              >
                <Text
                  style={[styles.tagText, { color: theme.colors.textMuted }]}
                >
                  {variantTag(variant)}
                </Text>
              </View>
            ))}
          </View>
        )}
        <Text
          style={[
            styles.status,
            {
              color:
                evaluation.status === "documented"
                  ? theme.colors.primary
                  : theme.colors.warning,
            },
          ]}
        >
          {statusLabel(evaluation)}
        </Text>
        {evaluation.lines.map((line) => (
          <Text key={line} style={[styles.body, { color: theme.colors.text }]}>
            {line}
          </Text>
        ))}
        {evaluation.reference && (
          <Text style={[styles.body, { color: theme.colors.textMuted }]}>
            {evaluation.reference.detail}
          </Text>
        )}
        {evaluation.status === "not_listed" && (
          <Text
            style={[styles.body, { color: theme.colors.textMuted }]}
          >{`The sources do not list ${useLabel(row.useId).toLowerCase()} for ${joinGroups(Array.from(new Set(evaluation.variants.map((variant) => variant.group))))}. This does not mean the species cannot be used for it.`}</Text>
        )}
        {evaluation.status === "insufficient" && (
          <Text style={[styles.body, { color: theme.colors.textMuted }]}>
            We have not verified a source for this combination. This does not
            mean the species cannot be used for it.
          </Text>
        )}
        {evaluation.reference && (
          <>
            <Text style={[styles.source, { color: theme.colors.textMuted }]}>
              {evaluation.reference.source}
            </Text>
            <TouchableOpacity
              accessibilityRole="link"
              onPress={() => void openSource(evaluation.reference!.url)}
              style={styles.action}
            >
              <Ionicons
                name="open-outline"
                size={17}
                color={theme.colors.primary}
              />
              <Text style={[styles.link, { color: theme.colors.primary }]}>
                Open source (internet required)
              </Text>
            </TouchableOpacity>
          </>
        )}
        {canCompare && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: "/estimator",
                params: { species: row.speciesId },
              })
            }
            style={styles.action}
          >
            <Ionicons
              name="calculator-outline"
              size={17}
              color={theme.colors.primary}
            />
            <Text style={[styles.link, { color: theme.colors.primary }]}>
              Compare estimated cost
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const resultsTitle =
    mode === "use" ? "Recommended timbers" : "Documented uses";
  const resultsFor =
    mode === "use" ? useLabel(selectedUse) : selectedOption?.name;

  return (
    <AppScreen>
      <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>
        OFFLINE REFERENCE
      </Text>
      <Text style={[styles.title, { color: theme.colors.text }]}>
        Explore timber uses.
      </Text>
      <Text style={[styles.body, { color: theme.colors.textMuted }]}>
        Pick what you want to make, then see which species are documented for
        it. This does not assess the photographed board.
      </Text>

      {/* ── Group 1: what you choose ── */}
      <View style={styles.choices}>
        {(
          [
            { id: "use", label: "Use → species" },
            { id: "species", label: "Species → uses" },
          ] as const
        ).map((item) => (
          <TouchableOpacity
            key={item.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: mode === item.id }}
            onPress={() => setMode(item.id)}
            style={[
              styles.choice,
              {
                borderColor:
                  mode === item.id ? theme.colors.primary : theme.colors.border,
                backgroundColor:
                  mode === item.id
                    ? theme.colors.primarySoft
                    : theme.colors.surface,
              },
            ]}
          >
            <Text style={[styles.choiceText, { color: theme.colors.text }]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={[styles.label, { color: theme.colors.textMuted }]}>
        {mode === "use"
          ? "WHAT WILL YOU USE THE WOOD FOR?"
          : "CHOOSE A SPECIES"}
      </Text>

      {mode === "use" ? (
        <View style={styles.useList}>
          {REFERENCE_USES.map((item) => {
            const active = selectedUse === item.id;
            const groups = GROUP_ORDER.filter(
              (group) => USE_GROUP_PHRASES[item.id][group],
            );
            return (
              <TouchableOpacity
                key={item.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${item.label}. ${USE_EXAMPLES[item.id]}. Documented for ${joinGroups(groups)}.`}
                activeOpacity={0.82}
                onPress={() => setSelectedUse(item.id)}
                style={[
                  styles.useOption,
                  {
                    borderColor: active
                      ? theme.colors.primary
                      : theme.colors.border,
                    backgroundColor: active
                      ? theme.colors.primarySoft
                      : theme.colors.surface,
                  },
                ]}
              >
                <View style={styles.flex}>
                  <Text style={[styles.useTitle, { color: theme.colors.text }]}>
                    {item.label}
                  </Text>
                  <Text
                    style={[
                      styles.useExamples,
                      { color: theme.colors.textMuted },
                    ]}
                  >
                    {USE_EXAMPLES[item.id]}
                  </Text>
                  <View style={styles.useGroups}>
                    <Text
                      style={[styles.useFor, { color: theme.colors.textMuted }]}
                    >
                      Documented for
                    </Text>
                    {groups.map((group) => (
                      <View
                        key={group}
                        style={[
                          styles.tag,
                          {
                            backgroundColor: active
                              ? theme.colors.surface
                              : theme.colors.surfaceMuted,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tagText,
                            { color: theme.colors.primary },
                          ]}
                        >
                          Group {group}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
                <Ionicons
                  name={active ? "radio-button-on" : "radio-button-off"}
                  size={22}
                  color={active ? theme.colors.primary : theme.colors.textMuted}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <>
          <View style={styles.wrap}>
            {SPECIES_OPTIONS.map((item) => (
              <TouchableOpacity
                key={item.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: selectedSpecies === item.id }}
                onPress={() => setSelectedSpecies(item.id)}
                style={[
                  styles.pill,
                  {
                    borderColor:
                      selectedSpecies === item.id
                        ? theme.colors.primary
                        : theme.colors.border,
                    backgroundColor:
                      selectedSpecies === item.id
                        ? theme.colors.primarySoft
                        : theme.colors.surface,
                  },
                ]}
              >
                <Text style={[styles.choiceText, { color: theme.colors.text }]}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            {selectedOption?.name}:{" "}
            {selectedVariants.length
              ? selectedVariants
                  .map(
                    (variant) =>
                      `${variantTag(variant)} (${groupName(variant.group).toLowerCase()})`,
                  )
                  .join(" · ")
              : "no strength group available"}
            .
          </Text>
        </>
      )}

      {/* ── Group 2: the ranked results, clearly separated ── */}
      <View
        style={[styles.divider, { backgroundColor: theme.colors.border }]}
      />
      <View style={styles.resultsHeader}>
        <Text style={[styles.resultsTitle, { color: theme.colors.text }]}>
          {resultsTitle}
        </Text>
        <Text style={[styles.resultsCount, { color: theme.colors.textMuted }]}>
          {documented.length} of {rows.length} documented
        </Text>
      </View>
      <Text style={[styles.resultsFor, { color: theme.colors.text }]}>
        For {resultsFor}
      </Text>
      <View style={styles.rule}>
        <Ionicons
          name="swap-vertical-outline"
          size={15}
          color={theme.colors.textMuted}
        />
        <Text style={[styles.ruleText, { color: theme.colors.textMuted }]}>
          {mode === "use"
            ? "Best match first. Ranked by how well the sources document this use; ties go to the stronger group."
            : "Best documented first. Ranked by how well the sources document each use."}
        </Text>
      </View>

      {documented.map((row, index) => renderCard(row, index + 1))}

      {undocumented.length > 0 && (
        <>
          <View style={styles.subHeader}>
            <Text style={[styles.subTitle, { color: theme.colors.textMuted }]}>
              NO DOCUMENTED SOURCE YET
            </Text>
            <Text
              style={[styles.resultsCount, { color: theme.colors.textMuted }]}
            >
              {undocumented.length}
            </Text>
          </View>
          {undocumented.map((row) => renderCard(row))}
        </>
      )}

      <View
        style={[styles.note, { backgroundColor: theme.colors.warningSoft }]}
      >
        <Ionicons
          name="information-circle-outline"
          size={19}
          color={theme.colors.warning}
        />
        <Text style={[styles.noteText, { color: theme.colors.text }]}>
          Documented use is not a structural grade, a safety certification, or
          proof of legal status. Condition, dimensions, treatment and local
          requirements must be checked separately. DENR status remains
          unverified; see the catalogue. The cost estimator covers only Coconut,
          Gmelina and Mango.
        </Text>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  eyebrow: {
    fontSize: typeScale.eyebrow,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  title: {
    fontSize: typeScale.display,
    fontWeight: "900",
    letterSpacing: -1,
    marginTop: 7,
  },
  body: { fontSize: 14, lineHeight: 21, marginTop: 9 },
  choices: { flexDirection: "row", gap: 8, marginTop: space.lg },
  choice: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.sm,
    justifyContent: "center",
    alignItems: "center",
    padding: 8,
  },
  choiceText: { fontSize: 13, fontWeight: "800", textAlign: "center" },
  label: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: space.lg,
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  pill: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.sm,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  hint: { fontSize: 13, lineHeight: 19, marginTop: 12 },
  useList: { gap: 8, marginTop: 10 },
  useOption: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 14,
  },
  useTitle: { fontSize: 15, fontWeight: "800" },
  useExamples: { fontSize: 13, lineHeight: 19, marginTop: 3 },
  useGroups: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  useFor: { fontSize: 12, fontWeight: "700" },
  divider: { height: 1, marginTop: space.xl },
  resultsHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: space.lg,
  },
  resultsTitle: { fontSize: 20, fontWeight: "800", letterSpacing: -0.4 },
  resultsCount: { fontSize: 12, fontWeight: "800" },
  resultsFor: { fontSize: 14, fontWeight: "700", marginTop: 4 },
  rule: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 6,
    marginTop: 8,
  },
  ruleText: { flex: 1, fontSize: 12, lineHeight: 18 },
  subHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: space.xl,
  },
  subTitle: { fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  card: { borderRadius: radius.md, marginTop: space.md, padding: space.md },
  cardHeader: { alignItems: "center", flexDirection: "row", gap: 10 },
  rank: {
    alignItems: "center",
    borderRadius: radius.pill,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  rankText: { fontSize: 13, fontWeight: "900" },
  cardTitle: { fontSize: 17, fontWeight: "900" },
  bestTag: {
    alignItems: "center",
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  bestText: { fontSize: 11, fontWeight: "800" },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  tag: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { fontSize: 11, fontWeight: "800" },
  status: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
    marginTop: 10,
  },
  source: { fontSize: 12, lineHeight: 18, marginTop: 10 },
  action: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  link: { fontSize: 13, fontWeight: "800" },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    borderRadius: radius.md,
    marginTop: space.lg,
    padding: 14,
  },
  noteText: { flex: 1, fontSize: 12, lineHeight: 18 },
});
