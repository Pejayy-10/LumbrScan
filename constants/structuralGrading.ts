// Structural grading reference data for every species covered by the report.
// Sources: "Philippine Timber Strength Analysis and Construction Suitability
// Assessment" (13 Nov 2026), built on FPRDI Trade Bulletin Series No. 4
// (Alipon & Bondad) plus the additional research listed in its Section 8, and
// the "Gmelina, Mango, Coconut, Mahogany, Acacia and Eucalyptus: Timber
// Strength Data" sheet (Tables 3.1 and 3.2).
// A null value means no value is printed in the source; it is never estimated.

export type FprdiGroupId = "I" | "II" | "III" | "IV" | "V";

export const FPRDI_GROUP_SCALE: {
  id: FprdiGroupId;
  name: string;
  short: string;
}[] = [
  { id: "I", name: "High Strength", short: "High" },
  { id: "II", name: "Moderately High Strength", short: "Mod. high" },
  { id: "III", name: "Medium Strength", short: "Medium" },
  { id: "IV", name: "Moderately Low Strength", short: "Mod. low" },
  { id: "V", name: "Low Strength", short: "Low" },
];

// D = documented, D* = documented for the group only, V = verify,
// N = outside documented end-uses, I = insufficient data
export type SuitabilityStatus = "D" | "D*" | "V" | "N" | "I";

export const SUITABILITY_CATEGORIES = [
  "Structural framing",
  "Beams & girders",
  "Columns & posts",
  "Roof rafters & trusses",
  "Flooring",
  "Doors & window frames",
  "Wall paneling",
  "Furniture & cabinetry",
  "Exterior construction",
  "Heavy-duty construction",
] as const;

export type SuitabilityCategory = (typeof SUITABILITY_CATEGORIES)[number];

export interface GradingProperty {
  label: string;
  unit: string;
  green: number | null;
  mc12: number | null;
}

export interface ResearchEntry {
  heading: string;
  values: { label: string; value: string }[];
  note?: string;
}

export interface ResearchBlock {
  title: string;
  source: string;
  entries: ResearchEntry[];
}

export interface SpeciesGrading {
  id: string;
  commonName: string;
  botanicalName: string;
  colorHex: string;
  /** Strength group copied from the source. null = no group available. */
  grade: { group: FprdiGroupId; detail: string } | null;
  /** Prefix shown before the group. Defaults to "FPRDI Group". */
  groupPrefix?: string;
  /** Caption above the grouping table. Defaults to the FPRDI wording. */
  groupingCaption?: string;
  /** Sample size and source, e.g. "10 trees · bulletin pp. 40–41". */
  sampleNote: string | null;
  groupingProperties: GradingProperty[];
  additionalProperties: GradingProperty[];
  suitability: Record<SuitabilityCategory, SuitabilityStatus> | null;
  research: ResearchBlock[];
  dataNotes: string[];
}

// ---------------------------------------------------------------------------
// Helpers (keep the data below readable). Each pair is [green, 12% MC].
// ---------------------------------------------------------------------------
type Pair = [number | null, number | null];
const N = null;

const grouping = (
  mor: Pair,
  moe: Pair,
  mcs: Pair,
  splPerp: Pair,
  shear: Pair,
  rd: Pair,
): GradingProperty[] => [
  { label: "MOR (bending)", unit: "MPa", green: mor[0], mc12: mor[1] },
  { label: "MOE (stiffness)", unit: "GPa", green: moe[0], mc12: moe[1] },
  {
    label: "Crushing strength (MCS)",
    unit: "MPa",
    green: mcs[0],
    mc12: mcs[1],
  },
  { label: "SPL ⟂ to grain", unit: "MPa", green: splPerp[0], mc12: splPerp[1] },
  { label: "Shear", unit: "MPa", green: shear[0], mc12: shear[1] },
  { label: "Relative density", unit: "", green: rd[0], mc12: rd[1] },
];

const additional = (
  splBend: Pair,
  splComp: Pair,
  moeComp: Pair,
  hardSide: Pair,
  hardEnd: Pair,
  tough: Pair,
): GradingProperty[] => [
  { label: "SPL in bending", unit: "MPa", green: splBend[0], mc12: splBend[1] },
  {
    label: "SPL compression ∥",
    unit: "MPa",
    green: splComp[0],
    mc12: splComp[1],
  },
  {
    label: "MOE compression ∥",
    unit: "GPa",
    green: moeComp[0],
    mc12: moeComp[1],
  },
  {
    label: "Hardness (side)",
    unit: "kN",
    green: hardSide[0],
    mc12: hardSide[1],
  },
  { label: "Hardness (end)", unit: "kN", green: hardEnd[0], mc12: hardEnd[1] },
  { label: "Toughness", unit: "J/spec.", green: tough[0], mc12: tough[1] },
];

const suitability = (values: SuitabilityStatus[]) =>
  Object.fromEntries(
    SUITABILITY_CATEGORIES.map((category, index) => [category, values[index]]),
  ) as Record<SuitabilityCategory, SuitabilityStatus>;

// Report Table 5.2, in the order of SUITABILITY_CATEGORIES.
const GROUP_I_USES = suitability([
  "V",
  "D",
  "D",
  "D",
  "V",
  "V",
  "I",
  "I",
  "D*",
  "D",
]);
const GROUP_II_USES = suitability([
  "V",
  "D",
  "V",
  "D",
  "D",
  "D",
  "V",
  "D",
  "I",
  "N",
]);
const GROUP_III_USES = suitability([
  "D",
  "D",
  "N",
  "D",
  "V",
  "V",
  "D",
  "D",
  "I",
  "N",
]);

const BULLETIN_NOTE_GREEN_ONLY =
  "Green-condition values only. All 12% moisture values are printed as “-” in the bulletin.";
const ACACIA_NOTE =
  "The bulletin lists three different Acacia species in different strength groups. Always identify which Acacia you mean.";
const COCONUT_1985_NOTES = [
  "Historical Philippine reference (UNIDO DP/ID/SER.A/649, 1985, based on V.K. Sulc and PCA-Zamboanga tests). It is the only Philippine source with strength groups found, so state the year when citing it.",
  "The 1985 report uses classes C1 to C5. They are matched to Groups I to V by order, which is an assumption. Verify the values against the original tables (Tables 11–16).",
  "Coconut is a palm stem, not true timber. Strength rises with density and changes with moisture, so always state the density group and the condition.",
  "Low-density core wood (basic density below 400 kg/m³) is not recommended for structural use and has no values here.",
];

// ---------------------------------------------------------------------------
// Data, ordered by strength group, then name.
// ---------------------------------------------------------------------------
export const STRUCTURAL_GRADING: SpeciesGrading[] = [
  {
    id: "yakal",
    commonName: "Yakal",
    botanicalName: "Shorea astylosa Foxw.",
    colorHex: "#78350F",
    grade: { group: "I", detail: "The only Group I species in this dataset" },
    sampleNote: "7 trees · FPRDI bulletin pp. 12–13",
    groupingProperties: grouping(
      [90.5, N],
      [16.53, N],
      [48.07, N],
      [13.77, N],
      [9.64, N],
      [0.76, N],
    ),
    additionalProperties: additional(
      [52.9, N],
      [31.7, N],
      [20.37, N],
      [7.15, N],
      [5.74, N],
      [47.23, N],
    ),
    suitability: GROUP_I_USES,
    research: [],
    dataNotes: [
      BULLETIN_NOTE_GREEN_ONLY,
      "Highest documented green stiffness (MOE 16.53 GPa) of the bulletin species listed here.",
      "No durability test exists for the species, so exterior and heavy-duty uses rest on the group description only.",
    ],
  },
  {
    id: "ipil",
    commonName: "Ipil",
    botanicalName: "Intsia bijuga (Colebr.) O. Ktze.",
    colorHex: "#991B1B",
    grade: { group: "II", detail: "Moderately high strength" },
    sampleNote: "1 tree · FPRDI bulletin pp. 16–17",
    groupingProperties: grouping(
      [90.4, 105.0],
      [12.4, 13.9],
      [N, N],
      [11.0, 13.4],
      [N, N],
      [0.68, 0.7],
    ),
    additionalProperties: additional(
      [57.2, 72.2],
      [N, N],
      [N, N],
      [N, N],
      [5.9, 7.76],
      [30.0, 41.3],
    ),
    suitability: GROUP_II_USES,
    research: [],
    dataNotes: [
      "One tree only, so the averages are weak evidence.",
      "Compression parallel (SPL, MCS, MOE), shear and side hardness are printed “-” in both conditions, so column and support-shear checks cannot be assessed.",
    ],
  },
  {
    id: "molave",
    commonName: "Molave",
    botanicalName: "Vitex parviflora Juss.",
    colorHex: "#D97706",
    grade: { group: "II", detail: "Moderately high strength" },
    sampleNote: "4 trees · FPRDI bulletin pp. 20–21",
    groupingProperties: grouping(
      [92.9, 117.0],
      [10.95, 16.65],
      [48.0, 66.25],
      [15.6, 17.05],
      [11.5, 13.05],
      [0.71, 0.77],
    ),
    additionalProperties: additional(
      [58.4, 70.75],
      [31.9, 41.8],
      [12.8, 15.1],
      [8.05, N],
      [7.03, 7.45],
      [63.4, 35.0],
    ),
    suitability: GROUP_II_USES,
    research: [],
    dataNotes: [
      "Complete data except 12% side hardness (printed “-”).",
      "Highest documented green MOR (92.90 MPa) of the bulletin species listed here.",
      "Heavy-duty and exterior use is not documented for Group II.",
    ],
  },
  {
    id: "narra",
    commonName: "Narra",
    botanicalName: "Pterocarpus indicus Willd. forma indicus",
    colorHex: "#B45309",
    grade: { group: "II", detail: "Moderately high strength" },
    sampleNote: "8 trees · FPRDI bulletin pp. 20–21",
    groupingProperties: grouping(
      [67.27, 88.03],
      [9.7, 11.4],
      [35.75, 52.95],
      [6.74, 10.25],
      [8.27, 10.87],
      [0.53, 0.55],
    ),
    additionalProperties: additional(
      [44.93, 58.0],
      [24.6, 32.85],
      [11.35, 13.0],
      [4.15, 4.66],
      [4.37, 5.73],
      [36.07, 29.53],
    ),
    suitability: GROUP_II_USES,
    research: [],
    dataNotes: [
      "Complete data for both green and 12% conditions.",
      "Lower density means lower shear and bearing strength than Molave, which matters for connections and floor bearing.",
    ],
  },
  {
    id: "acacia_crassicarpa",
    commonName: "Acacia (A. crassicarpa)",
    botanicalName: "Acacia crassicarpa A. Cunn. ex Benth.",
    colorHex: "#451A03",
    grade: { group: "II", detail: "Plantation species" },
    sampleNote: "1 tree · FPRDI bulletin pp. 26–27",
    groupingProperties: grouping(
      [74.4, N],
      [11.3, N],
      [23.8, N],
      [5.4, N],
      [8.42, N],
      [0.62, N],
    ),
    additionalProperties: additional(
      [42.4, N],
      [16.6, N],
      [7.68, N],
      [4.52, N],
      [5.63, N],
      [N, N],
    ),
    suitability: GROUP_II_USES,
    research: [],
    dataNotes: [
      BULLETIN_NOTE_GREEN_ONLY,
      "One tree only (Agusan del Sur), so treat the values as indicative. Toughness is not printed.",
      ACACIA_NOTE,
    ],
  },
  {
    id: "acacia_cincinnata",
    commonName: "Acacia (A. cincinnata)",
    botanicalName: "Acacia cincinnata (author not printed)",
    colorHex: "#451A03",
    grade: { group: "II", detail: "Plantation species" },
    sampleNote: "1 tree · FPRDI bulletin pp. 26–27",
    groupingProperties: grouping(
      [60.2, N],
      [9.62, N],
      [27.2, N],
      [6.09, N],
      [9.42, N],
      [0.64, N],
    ),
    additionalProperties: additional(
      [32.2, N],
      [20.2, N],
      [10.18, N],
      [4.3, N],
      [4.52, N],
      [N, N],
    ),
    suitability: GROUP_II_USES,
    research: [],
    dataNotes: [
      BULLETIN_NOTE_GREEN_ONLY,
      "One tree only (Agusan del Sur), so treat the values as indicative. Toughness is not printed.",
      ACACIA_NOTE,
    ],
  },
  {
    id: "coconut_high",
    commonName: "Coconut (high-density)",
    botanicalName: "Cocos nucifera L.",
    colorHex: "#854D0E",
    grade: {
      group: "II",
      detail:
        "Group II at 12% moisture. In green condition it is Group II–III (C2 on MOE, C3 on MOR; full-size tests).",
    },
    groupPrefix: "Strength group",
    groupingCaption:
      "Averages for the dermal (outer) zone, basic density 600 kg/m³ and above. Historical 1985 Philippine reference, not the FPRDI bulletin.",
    sampleNote: "Dermal zone · UNIDO DP/ID/SER.A/649 (1985), PCA-Zamboanga",
    groupingProperties: grouping(
      [86.0, 104.0],
      [10.86, 11.41],
      [49.0, 57.0],
      [N, N],
      [N, N],
      [N, N],
    ),
    additionalProperties: [],
    suitability: null,
    research: [],
    dataNotes: [
      ...COCONUT_1985_NOTES,
      "SPL perpendicular to grain and shear for this group were unreadable in the OCR copy, so they are left blank. Relative density is given only as basic density (600 kg/m³ and above).",
    ],
  },
  {
    id: "apitong",
    commonName: "Apitong",
    botanicalName: "Dipterocarpus grandiflorus Blanco",
    colorHex: "#C2410C",
    grade: { group: "III", detail: "Medium strength" },
    sampleNote: "21 trees · FPRDI bulletin pp. 26–27",
    groupingProperties: grouping(
      [64.03, 123.57],
      [13.36, 18.09],
      [31.27, 66.34],
      [4.95, 8.76],
      [8.29, 12.28],
      [0.63, 0.75],
    ),
    additionalProperties: additional(
      [37.31, N],
      [19.56, 38.96],
      [18.14, 23.79],
      [4.09, 7.2],
      [3.99, 8.34],
      [27.39, 34.49],
    ),
    suitability: GROUP_III_USES,
    research: [],
    dataNotes: [
      "12% SPL in bending is left blank: the printed 5.73 is implausible next to the green value 37.31 and is treated as a probable printing error, not corrected.",
      "Group III even though its 12% MOR and MOE are higher than Narra (Group II). FPRDI grouping uses several properties and class limits that are not printed, so never regroup from a single value.",
    ],
  },
  {
    id: "eucalyptus",
    commonName: "Eucalyptus (River red gum)",
    botanicalName: "Eucalyptus camaldulensis Dehnh.",
    colorHex: "#9A3412",
    grade: { group: "III", detail: "Plantation species" },
    sampleNote: "6 trees · FPRDI bulletin pp. 40–41",
    groupingProperties: grouping(
      [78.74, N],
      [10.24, N],
      [36.67, N],
      [7.15, N],
      [6.25, N],
      [0.66, N],
    ),
    additionalProperties: [],
    suitability: GROUP_III_USES,
    research: [],
    dataNotes: [
      "Only this Eucalyptus species is listed in the bulletin. Trees came from Casiguran, Aurora and PTFI San Teodoro, Oriental Mindoro.",
      "The 12% species total is printed “-”. The Aurora trees alone show 12% MOR 116.56 MPa, MOE 13.99 GPa and MCS 53.21 MPa; these are not entered here.",
      "Green MOR, MOE, SPL perpendicular and shear come from the Aurora trees only.",
      "The printed green MCS total is 36.67, but the two site values (38.53 and 38.81) average 38.67. Check against the original.",
    ],
  },
  {
    id: "gmelina",
    commonName: "Gmelina (Yemane)",
    botanicalName: "Gmelina arborea R.Br.",
    colorHex: "#CA8A04",
    grade: {
      group: "III",
      detail: "Plantation species (printed as Yemane in the bulletin)",
    },
    sampleNote: "10 trees · FPRDI bulletin pp. 40–41",
    groupingProperties: grouping(
      [47.75, N],
      [6.81, N],
      [24.55, N],
      [6.97, N],
      [8.12, N],
      [0.42, N],
    ),
    additionalProperties: additional(
      [29.8, N],
      [16.5, N],
      [8.23, N],
      [3.79, N],
      [3.71, N],
      [30.65, N],
    ),
    suitability: GROUP_III_USES,
    research: [],
    dataNotes: [
      BULLETIN_NOTE_GREEN_ONLY,
      "Lowest stiffness of the bulletin species listed here (MOE 6.81 GPa), so deflection-controlled members such as long-span beams deserve caution. This is an inference from MOE, not a bulletin statement.",
      "No durability or dimensional-stability data, so exterior use cannot be assessed.",
    ],
  },
  {
    id: "mahogany",
    commonName: "Mahogany (Big-leafed)",
    botanicalName: "Swietenia mahogani (L.) Jacq.",
    colorHex: "#7C2D12",
    grade: { group: "III", detail: "Plantation species" },
    sampleNote: "11 trees · FPRDI bulletin pp. 40–41",
    groupingProperties: grouping(
      [56.83, 69.2],
      [6.61, 7.05],
      [24.66, 36.11],
      [5.77, 8.86],
      [8.63, 10.61],
      [0.51, 0.55],
    ),
    additionalProperties: [],
    suitability: GROUP_III_USES,
    research: [],
    dataNotes: [
      "Green and 12% values are both printed. The species total covers 11 trees from Makiling, Pagudpud and Dingras.",
      "The name is copied as printed in the bulletin. Big-leaf mahogany is usually Swietenia macrophylla, so check that this matches the species your thesis means.",
    ],
  },
  {
    id: "nangka",
    commonName: "Nangka (Jackfruit)",
    botanicalName: "Artocarpus heterophyllus Lamk.",
    colorHex: "#EA580C",
    grade: { group: "III", detail: "Plantation species" },
    sampleNote: "2 trees · FPRDI bulletin pp. 40–41",
    groupingProperties: grouping(
      [62.2, N],
      [8.76, N],
      [29.9, N],
      [4.18, N],
      [7.96, N],
      [0.53, N],
    ),
    additionalProperties: additional(
      [43.4, N],
      [22.0, N],
      [14.4, N],
      [3.26, N],
      [3.59, N],
      [29.2, N],
    ),
    suitability: GROUP_III_USES,
    research: [
      {
        title: "Additional research (not the FPRDI bulletin)",
        source:
          "Marasigan et al. (2024), Journal of Tropical Forest Science 36(1): 91–104",
        entries: [
          {
            heading: "Green · 3 senile trees, Butuan City · ASTM D143",
            values: [
              { label: "MOR", value: "60.68 MPa" },
              { label: "MOE", value: "6.56 GPa" },
              { label: "Compression ∥", value: "21.24 MPa" },
              { label: "SPL bending", value: "19.50 MPa" },
              { label: "Compression ⟂", value: "4.50 MPa" },
              { label: "Hardness side / end", value: "3.51 / 3.93 kN" },
              { label: "Toughness", value: "26.88 J/spec." },
            ],
            note: "The authors class nangka “medium” in this paper. These values come from a different site than the bulletin and are never averaged with it.",
          },
        ],
      },
      {
        title: "Classification study",
        source:
          "Alipon et al. (2022), Philippine Journal of Science 151(1): 341–356",
        entries: [
          {
            heading: "Samples from Bislig, Surigao del Sur · abstract only",
            values: [
              { label: "Relative density", value: "0.49" },
              { label: "Class (authors)", value: "Moderately low" },
            ],
            note: "Only the abstract was retrieved; the full tables were not.",
          },
        ],
      },
    ],
    dataNotes: [
      BULLETIN_NOTE_GREEN_ONLY,
      "Two trees from one site, so the averages are weak evidence.",
      "The class is unstable across sources: Group III in the bulletin, “moderately low” in 2022 and “medium” in 2024. The bulletin group is shown as primary.",
    ],
  },
  {
    id: "white_lauan",
    commonName: "White Lauan",
    botanicalName: "Shorea contorta Vidal",
    colorHex: "#A16207",
    grade: { group: "III", detail: "Medium strength" },
    sampleNote: "20 trees · FPRDI bulletin pp. 32–33",
    groupingProperties: grouping(
      [51.27, 79.99],
      [9.41, 11.77],
      [25.07, 42.06],
      [3.35, 5.13],
      [6.27, 8.06],
      [0.42, 0.45],
    ),
    additionalProperties: additional(
      [31.29, 49.96],
      [16.94, 25.74],
      [12.12, 14.49],
      [2.57, 3.17],
      [2.83, 3.56],
      [34.68, 25.35],
    ),
    suitability: GROUP_III_USES,
    research: [],
    dataNotes: [
      "Complete data for both green and 12% conditions.",
      "Low density and low hardness (2.57–3.56 kN) are relevant to flooring and heavy-contact uses, which are not documented for Group III.",
    ],
  },
  {
    id: "acacia_mangium",
    commonName: "Acacia (A. mangium)",
    botanicalName: "Acacia mangium Willd.",
    colorHex: "#451A03",
    grade: { group: "III", detail: "Plantation species" },
    sampleNote: "3 trees · FPRDI bulletin pp. 38–41",
    groupingProperties: grouping(
      [60.47, 90.41],
      [9.34, 10.08],
      [26.96, 39.53],
      [5.1, 7.38],
      [8.08, 10.93],
      [0.54, 0.52],
    ),
    additionalProperties: [],
    suitability: GROUP_III_USES,
    research: [],
    dataNotes: [
      "Species total of 3 trees: 1 from Agusan del Sur and 2 from PTFI San Teodoro, Oriental Mindoro. Green values average both sites; the 12% values come from the Mindoro trees only.",
      ACACIA_NOTE,
    ],
  },
  {
    id: "coconut_medium",
    commonName: "Coconut (medium-density)",
    botanicalName: "Cocos nucifera L.",
    colorHex: "#854D0E",
    grade: {
      group: "IV",
      detail:
        "Group IV at 12% moisture. In green condition it is Group IV–V (C4 on MOE, C5 on MOR; full-size tests).",
    },
    groupPrefix: "Strength group",
    groupingCaption:
      "Averages for the sub-dermal zone, basic density 400–599 kg/m³. Historical 1985 Philippine reference, not the FPRDI bulletin.",
    sampleNote: "Sub-dermal zone · UNIDO DP/ID/SER.A/649 (1985), PCA-Zamboanga",
    groupingProperties: grouping(
      [53.0, 63.0],
      [6.88, 7.12],
      [31.0, 38.0],
      [2.85, 3.42],
      [6.15, 7.96],
      [N, N],
    ),
    additionalProperties: [],
    suitability: null,
    research: [],
    dataNotes: [
      ...COCONUT_1985_NOTES,
      "Relative density is given only as basic density (400–599 kg/m³).",
    ],
  },
  {
    id: "mango",
    commonName: "Mango",
    botanicalName: "Mangifera indica L.",
    colorHex: "#A16207",
    grade: {
      group: "IV",
      detail:
        "Moderately low strength. This is the placement of Marasigan et al. (2024) using the FPRDI scheme, not a bulletin group.",
    },
    groupPrefix: "Strength group",
    groupingCaption:
      "Green-condition averages for manggang kalabaw from Marasigan et al. (2024). Not from the FPRDI bulletin.",
    sampleNote: "3 trees, Laguna · Marasigan et al. (2024), Table 2, p. 100",
    groupingProperties: grouping(
      [40.44, N],
      [4.6, N],
      [19.3, N],
      [4.81, N],
      [4.02, N],
      [N, N],
    ),
    additionalProperties: additional(
      [20.39, N],
      [N, N],
      [N, N],
      [4.21, N],
      [3.98, N],
      [4.02, N],
    ),
    suitability: null,
    research: [
      {
        title: "Genus-level reference",
        source: "PROSEA (Boer et al., 1995), “machang” group",
        entries: [
          {
            heading: "12% moisture · Mangifera genus ranges",
            values: [
              { label: "MOR", value: "88.5–90 (–110) N/mm²" },
              { label: "MOE", value: "10,900–14,300 (–15,400) N/mm²" },
              { label: "Compression ∥", value: "43–51.5 (–55) N/mm²" },
            ],
            note: "Genus-level ranges in a different moisture condition. Not specific to M. indica and not comparable with the green values above, so they cannot upgrade the species.",
          },
        ],
      },
    ],
    dataNotes: [
      "Green values only (no 12%). Relative density is shown only in a figure in the paper, so it is left blank.",
      "Small sample: 3 trees from one collection site in Laguna.",
      "Shear and toughness are both printed as 4.02 (SD 0.46) in the source. This may be a typo, so double-check both against the paper.",
      "Mango is not listed in the FPRDI bulletin (Pahutan, M. altissima, is a different species).",
      "The authors list light documented uses for this class: furniture, crates, pallets, carving and drafting boards.",
      "Genus-level sources rate machang wood non-durable in exposed or ground contact.",
    ],
  },
];

export const getGrading = (
  id: string | undefined,
): SpeciesGrading | undefined =>
  STRUCTURAL_GRADING.find((item) => item.id === id);
