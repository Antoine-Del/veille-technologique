/**
 * Référentiel olfactif partagé (seed, UI, moteur de recommandation).
 * Les libellés sont en français ; les slugs sont stables et indépendants de la source de données.
 */

export const SEASONS = [
  { slug: "spring", name: "Printemps" },
  { slug: "summer", name: "Été" },
  { slug: "autumn", name: "Automne" },
  { slug: "winter", name: "Hiver" },
] as const;
export type SeasonSlug = (typeof SEASONS)[number]["slug"];

export const OCCASIONS = [
  { slug: "office", name: "Bureau" },
  { slug: "daily", name: "Quotidien" },
  { slug: "casual", name: "Décontracté" },
  { slug: "date", name: "Rendez-vous" },
  { slug: "evening", name: "Soirée" },
  { slug: "sport", name: "Sport" },
  { slug: "wedding", name: "Mariage / cérémonie" },
  { slug: "vacation", name: "Vacances" },
] as const;
export type OccasionSlug = (typeof OCCASIONS)[number]["slug"];

export const FAMILIES = [
  { slug: "amber-woody", name: "Ambré boisé" },
  { slug: "amber-fougere", name: "Ambré fougère" },
  { slug: "amber-spicy", name: "Ambré épicé" },
  { slug: "amber-vanilla", name: "Ambré vanillé" },
  { slug: "leather", name: "Cuir" },
  { slug: "woody-aromatic", name: "Boisé aromatique" },
  { slug: "woody-spicy", name: "Boisé épicé" },
  { slug: "woody-floral-musk", name: "Boisé floral musqué" },
  { slug: "aromatic-fougere", name: "Aromatique fougère" },
  { slug: "citrus-aromatic", name: "Hespéridé aromatique" },
  { slug: "aromatic-aquatic", name: "Aromatique aquatique" },
  { slug: "chypre", name: "Chypré" },
  { slug: "floral", name: "Floral" },
  { slug: "oriental-floral", name: "Oriental floral" },
] as const;

export const ACCORDS: { slug: string; name: string; color: string }[] = [
  { slug: "citrus", name: "Agrumes", color: "#d9c04a" },
  { slug: "fresh", name: "Frais", color: "#8cc7d6" },
  { slug: "fresh-spicy", name: "Épicé frais", color: "#8db86a" },
  { slug: "warm-spicy", name: "Épicé chaud", color: "#b5523b" },
  { slug: "aromatic", name: "Aromatique", color: "#5f9784" },
  { slug: "lavender", name: "Lavande", color: "#9387c0" },
  { slug: "green", name: "Vert", color: "#6fa452" },
  { slug: "woody", name: "Boisé", color: "#8a6a4a" },
  { slug: "earthy", name: "Terreux", color: "#7d6b4f" },
  { slug: "mineral", name: "Minéral", color: "#9aa6ad" },
  { slug: "mossy", name: "Mousse", color: "#5f7a4a" },
  { slug: "smoky", name: "Fumé", color: "#6e6e6e" },
  { slug: "sweet", name: "Sucré", color: "#d48aa1" },
  { slug: "vanilla", name: "Vanillé", color: "#e2cd98" },
  { slug: "caramel", name: "Caramel", color: "#b97a3a" },
  { slug: "coconut", name: "Coco", color: "#e9dfc5" },
  { slug: "boozy", name: "Liquoreux", color: "#9c4a2f" },
  { slug: "amber", name: "Ambré", color: "#c98b3c" },
  { slug: "powdery", name: "Poudré", color: "#d6c4c4" },
  { slug: "leather", name: "Cuiré", color: "#5a3a2a" },
  { slug: "animalic", name: "Animal", color: "#7a5a4a" },
  { slug: "patchouli", name: "Patchouli", color: "#6b5a3a" },
  { slug: "fruity", name: "Fruité", color: "#e07a5f" },
  { slug: "tropical", name: "Tropical", color: "#e9a92e" },
  { slug: "floral", name: "Floral", color: "#e39ab8" },
  { slug: "white-floral", name: "Floral blanc", color: "#ece4cf" },
  { slug: "musky", name: "Musqué", color: "#cbbfae" },
  { slug: "tobacco", name: "Tabac", color: "#7b5b3a" },
  { slug: "oud", name: "Oud", color: "#4a3328" },
  { slug: "aquatic", name: "Aquatique", color: "#5ea4c9" },
  { slug: "gourmand", name: "Gourmand", color: "#c69063" },
  { slug: "creamy", name: "Crémeux", color: "#e6d8bd" },
  { slug: "resinous", name: "Résineux", color: "#a0642c" },
  { slug: "synthetic", name: "Synthétique", color: "#a9b4c2" },
  { slug: "chypre", name: "Chypré", color: "#6d7f4f" },
  { slug: "fougere", name: "Fougère", color: "#6c8f74" },
];

/** Accords considérés comme « lourds » : jamais recommandés en pleine chaleur sauf demande explicite. */
export const HEAVY_ACCORDS = new Set([
  "vanilla", "leather", "sweet", "amber", "caramel", "boozy", "tobacco", "oud", "animalic", "coconut", "gourmand", "resinous",
]);
/** Accords gourmands. */
export const GOURMAND_ACCORDS = new Set(["vanilla", "sweet", "caramel", "coconut", "boozy", "gourmand"]);
/** Accords frais / estivaux. */
export const FRESH_ACCORDS = new Set([
  "citrus", "fresh", "fresh-spicy", "aromatic", "green", "aquatic", "mineral", "lavender", "fruity", "fougere",
]);

export const TIME_OF_DAY = [
  { value: "MORNING", name: "Matin" },
  { value: "DAY", name: "Journée" },
  { value: "EVENING", name: "Soir" },
] as const;

export const GENDERS = [
  { value: "MALE", name: "Homme" },
  { value: "FEMALE", name: "Femme" },
  { value: "UNISEX", name: "Unisexe" },
] as const;

export const CONCENTRATIONS: Record<string, string> = {
  EDC: "Eau de Cologne",
  EDT: "Eau de Toilette",
  EDP: "Eau de Parfum",
  EDP_INTENSE: "Eau de Parfum Intense",
  PARFUM: "Parfum",
  EXTRAIT: "Extrait de Parfum",
  OTHER: "Autre",
};

export const PROJECTION_SCALE = ["Intime", "Faible", "Modérée", "Forte", "Énorme"];
export const LONGEVITY_SCALE = ["Très faible (< 1 h)", "Faible (1–3 h)", "Modérée (3–6 h)", "Longue (6–10 h)", "Très longue (> 10 h)"];
export const SILLAGE_SCALE = ["Intime", "Léger", "Modéré", "Fort", "Énorme"];
export const INTENSITY_SCALE = ["Très légère", "Légère", "Moyenne", "Intense", "Très intense"];

export const NOT_PROVIDED = "Non renseigné";

export const seasonName = (slug: string) => SEASONS.find((s) => s.slug === slug)?.name ?? slug;
export const occasionName = (slug: string) => OCCASIONS.find((o) => o.slug === slug)?.name ?? slug;
export const genderName = (v?: string | null) => GENDERS.find((g) => g.value === v)?.name ?? NOT_PROVIDED;
export const timeOfDayName = (v: string) => TIME_OF_DAY.find((t) => t.value === v)?.name ?? v;
export const concentrationName = (v?: string | null) => (v ? CONCENTRATIONS[v] ?? v : NOT_PROVIDED);

/** Libellé d'une valeur sur une échelle 1 → 5 ; « Non renseigné » si absente. */
export function scaleLabel(scale: string[], value?: number | null): string {
  if (value == null || value < 1 || value > scale.length) return NOT_PROVIDED;
  return scale[value - 1];
}
