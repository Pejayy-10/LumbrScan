import { FprdiGroupId, getGrading } from "./structuralGrading";
import type { ReferenceUseId } from "./suitabilityReferences";

export const GROUP_ORDER: FprdiGroupId[] = ["I", "II", "III", "IV", "V"];

// Source labels shown under the guide
export const GROUP_I_SOURCE =
  "Group I: end-use report (Table 5.2). Groups II to V: Alipon & Bondad (2008), as tabulated in Marasigan et al. (2024), Table 3.";

export type GroupGuideRow = {
  group: FprdiGroupId;
  label: string;
  uses: string;
};

// What each strength group is documented as good for, in plain words.
export const GROUP_GUIDE: GroupGuideRow[] = [
  {
    group: "I",
    label: "High strength",
    uses: "Heavy beams and girders, posts and columns, roof rafters and trusses, and heavy-duty construction. Furniture is not documented for this group.",
  },
  {
    group: "II",
    label: "Moderately high strength",
    uses: "Heavy-duty furniture and cabinets, medium-grade beams, flooring, door panels and frames, tool handles, veneer and plywood.",
  },
  {
    group: "III",
    label: "Medium strength",
    uses: "General construction, doors, framing, paneling, flooring and planking, medium-grade furniture and cabinets, veneer and plywood.",
  },
  {
    group: "IV",
    label: "Moderately low strength",
    uses: "Conventional furniture, wood carving and sculpture, drafting boards, toys, venetian blinds, crates, pallets, form wood and shingles.",
  },
  {
    group: "V",
    label: "Low strength",
    uses: "Light construction where strength and durability are not critical: door and panel cores, moldings, ceilings and core veneer. Also cheap furniture, treated window frames, flooring, planking and packing cases.",
  },
];

// Which groups document each intended use, in the words used on the result cards.
export const USE_GROUP_PHRASES: Record<
  ReferenceUseId,
  Partial<Record<FprdiGroupId, string>>
> = {
  furniture: {
    II: "heavy-duty furniture and cabinets",
    III: "medium-grade furniture and cabinets",
    IV: "conventional furniture",
    V: "cheap types of furniture",
  },
  interior: {
    II: "flooring, door panels and frames",
    III: "doors, framing, paneling, flooring and planking",
    V: "interior construction, ceilings, moldings, door and panel cores, treated window frames, flooring and planking",
  },
  packaging: {
    IV: "crates and pallets",
    V: "packing cases",
  },
};

// Ids in constants/structuralGrading.ts that hold each species' strength group.
export const SPECIES_GRADING_IDS: Record<string, string[]> = {
  coconut: ["coconut_high", "coconut_medium"],
  gmelina: ["gmelina"],
  mango: ["mango"],
  acacia: ["acacia_crassicarpa", "acacia_cincinnata", "acacia_mangium"],
  eucalyptus: ["eucalyptus"],
  mahogany: ["mahogany"],
};

export type SpeciesVariant = {
  gradingId: string;
  group: FprdiGroupId;
  /** Only set when a species has several entries, e.g. "high-density" or "A. mangium". */
  label: string | null;
};

export const getSpeciesVariants = (speciesId: string): SpeciesVariant[] => {
  const ids = SPECIES_GRADING_IDS[speciesId] ?? [];
  const hasSeveral = ids.length > 1;
  return ids
    .flatMap((gradingId) => {
      const grading = getGrading(gradingId);
      if (!grading?.grade) return [];
      const label = hasSeveral
        ? (grading.commonName.match(/\(([^)]+)\)/)?.[1] ?? null)
        : null;
      return [{ gradingId, group: grading.grade.group, label }];
    })
    .sort(
      (a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group),
    );
};

export const joinGroups = (groups: FprdiGroupId[]): string => {
  if (groups.length === 0) return "";
  if (groups.length === 1) return `Group ${groups[0]}`;
  return `Groups ${groups.slice(0, -1).join(", ")} and ${groups[groups.length - 1]}`;
};
