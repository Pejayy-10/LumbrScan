import { SupportedSpeciesId } from "./supportedSpecies";

// These are documented historical uses, not board-level engineering approvals.
export const REFERENCE_USES = [
  { id: "furniture", label: "Furniture and cabinets" },
  { id: "interior", label: "Interior building (doors, frames, paneling)" },
  { id: "packaging", label: "Boxes, crates and pallets" },
] as const;

export type ReferenceUseId = (typeof REFERENCE_USES)[number]["id"];
export type UseReference = {
  speciesId: SupportedSpeciesId;
  useId: ReferenceUseId;
  detail: string;
  source: string;
  url: string;
};

const MARASIGAN_2024_URL = "https://jtfs.frim.gov.my/jtfs/article/view/2626";
const MARASIGAN_2024_SOURCE =
  "Marasigan et al. (2024), Journal of Tropical Forest Science 36(1): 91–104, Table 3 and Introduction";

export const USE_REFERENCES: readonly UseReference[] = [
  {
    speciesId: "coconut",
    useId: "furniture",
    detail:
      "FAO describes coconut wood used for furniture. The material varies in density within the stem.",
    source: "FAO, Coconut wood: uses and markets, section 3",
    url: "https://www.fao.org/4/w7731e/w7731e04.htm",
  },
  {
    speciesId: "coconut",
    useId: "interior",
    detail:
      "FAO describes interior wall and ceiling lining; use depends on material density and intended application.",
    source: "FAO, Coconut wood: uses and markets, section 3",
    url: "https://www.fao.org/4/w7731e/w7731e04.htm",
  },
  {
    speciesId: "gmelina",
    useId: "furniture",
    detail: "FAO lists furniture among the uses of Gmelina arborea timber.",
    source: "FAO Ecocrop, Gmelina arborea, Uses",
    url: "https://ecocrop.apps.fao.org/ecocrop/srv/en/cropView?id=1152",
  },
  {
    speciesId: "gmelina",
    useId: "interior",
    detail:
      "FAO lists general carpentry and light construction. This does not establish suitability for a particular structural application.",
    source: "FAO Ecocrop, Gmelina arborea, Uses",
    url: "https://ecocrop.apps.fao.org/ecocrop/srv/en/cropView?id=1152",
  },
  {
    speciesId: "gmelina",
    useId: "packaging",
    detail: "FAO lists boxes among the uses of Gmelina arborea timber.",
    source: "FAO Ecocrop, Gmelina arborea, Uses",
    url: "https://ecocrop.apps.fao.org/ecocrop/srv/en/cropView?id=1152",
  },
  {
    speciesId: "mango",
    useId: "furniture",
    detail:
      "Marasigan et al. rate manggang kalabaw (Mangifera indica) moderately low in strength and list conventional furniture among the recommended uses for that class. They also report that senile mango trees are made into trays, carvings, plates and furniture for domestic and export markets.",
    source: MARASIGAN_2024_SOURCE,
    url: MARASIGAN_2024_URL,
  },
  {
    speciesId: "mango",
    useId: "interior",
    detail:
      "PROSEA describes Mangifera indica wood being used for indoor construction; this is not a structural grade.",
    source: "PROSEA, Mangifera indica, Uses",
    url: "https://prosea.prota4u.org/view.aspx?id=4408",
  },
  {
    speciesId: "mango",
    useId: "packaging",
    detail:
      "The same moderately low class is recommended for crates and pallets. The paper also describes mango wood being used for packing boxes, citing Hossain & Abdul Awal (2012).",
    source: MARASIGAN_2024_SOURCE,
    url: MARASIGAN_2024_URL,
  },
];
