import { SPECIES_DICTIONARY, TimberSpecies } from "./domain";

// Species the offline scanner can identify. Prices, uses and the species
// detail screen all depend on this list, so keep it to the three trained species.
export const SUPPORTED_SPECIES_IDS = ["coconut", "gmelina", "mango"] as const;

export type SupportedSpeciesId = (typeof SUPPORTED_SPECIES_IDS)[number];

export const SUPPORTED_SPECIES: TimberSpecies[] = SUPPORTED_SPECIES_IDS.map(
  (id) => SPECIES_DICTIONARY[id],
);

// Species that appear in the catalog and have strength data, but that the
// scanner cannot identify yet. They have no species detail page until their
// details are written: set `detailsAvailable` to true then.
export type CatalogOnlySpecies = {
  id: "acacia" | "eucalyptus" | "mahogany";
  commonName: string;
  botanicalName: string;
  colorHex: string;
  /** Ids in constants/structuralGrading.ts that hold this species' strength data. */
  gradingIds: string[];
  detailsAvailable: boolean;
};

export const CATALOG_ONLY_SPECIES: CatalogOnlySpecies[] = [
  {
    id: "acacia",
    commonName: "Acacia",
    botanicalName: "A. mangium, A. crassicarpa, A. cincinnata",
    colorHex: "#451A03",
    gradingIds: ["acacia_mangium", "acacia_crassicarpa", "acacia_cincinnata"],
    detailsAvailable: false,
  },
  {
    id: "eucalyptus",
    commonName: "Eucalyptus",
    botanicalName: "Eucalyptus camaldulensis",
    colorHex: "#9A3412",
    gradingIds: ["eucalyptus"],
    detailsAvailable: false,
  },
  {
    id: "mahogany",
    commonName: "Mahogany",
    botanicalName: "Swietenia mahogani",
    colorHex: "#7C2D12",
    gradingIds: ["mahogany"],
    detailsAvailable: false,
  },
];
