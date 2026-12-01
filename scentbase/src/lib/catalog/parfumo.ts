/**
 * Normalisation du jeu de données Parfumo (TidyTuesday 2024-12-10, extrait de Kaggle).
 * Ne garde que les faits présents dans le fichier ; tout le reste reste null (« Non renseigné »).
 */
import type { NormalizedConcentration, NormalizedNote, NormalizedPerfume } from "../fragrance-data-provider/types";
import { ACCORDS } from "../taxonomy";
import { slugify } from "../utils";
import { NOTE_NAMES_FR } from "./note-names-fr";

export const PARFUMO_DATASET_URL =
  "https://raw.githubusercontent.com/rfordatascience/tidytuesday/main/data/2024/2024-12-10/parfumo_data_clean.csv";
export const PARFUMO_SOURCE = "Parfumo";

/** Accords Parfumo → accords Scentbase */
export const PARFUMO_ACCORDS: Record<string, string> = {
  floral: "floral", spicy: "warm-spicy", sweet: "sweet", woody: "woody", fresh: "fresh", fruity: "fruity",
  citrus: "citrus", green: "green", powdery: "powdery", synthetic: "synthetic", oriental: "amber", creamy: "creamy",
  gourmand: "gourmand", resinous: "resinous", aquatic: "aquatic", smoky: "smoky", leathery: "leather",
  animal: "animalic", earthy: "earthy", chypre: "chypre", "fougère": "fougere", fougere: "fougere",
};

const CONCENTRATIONS: [RegExp, NormalizedConcentration][] = [
  [/extrait/i, "EXTRAIT"],
  [/eau de parfum intense|edp intense/i, "EDP_INTENSE"],
  [/eau de parfum/i, "EDP"],
  [/eau de toilette/i, "EDT"],
  [/eau de cologne|^cologne$/i, "EDC"],
  [/^parfum$|^perfume$|le parfum/i, "PARFUM"],
];
const CONCENTRATION_WORDS = "Eau de Parfum Intense|Eau de Parfum|Eau de Toilette|Eau de Cologne|Extrait de Parfum|Parfum|Perfume|Cologne";

/** Produits qui ne sont pas des parfums (soins, déodorants…) */
const NOT_PERFUME = /after ?shave|apr[eè]s[- ]rasage|deodorant|d[ée]odorant|shower|soap|lotion|body (mist|spray|splash|cream|milk)|hair|cheveux|fragrance mist|\bmist\b|bath|candle|bougie|balm\b|cream\b|crayon|all-over spray|solid/i;

const na = (v: string | undefined) => !v || v === "NA" || v.trim() === "";
const list = (v: string | undefined) => (na(v) ? [] : v!.split(",").map((s) => s.trim()).filter(Boolean));

function toNotes(v: string | undefined): NormalizedNote[] {
  const seen = new Set<string>();
  return list(v)
    .map((name) => ({ slug: slugify(name), name: NOTE_NAMES_FR[slugify(name)] ?? name, group: null }))
    .filter((n) => n.slug && !seen.has(n.slug) && seen.add(n.slug));
}

/**
 * Parfumo distingue les variantes par « <Nom> <Marque> <Année> <Type> » :
 * « Bleu de Chanel Chanel 2010 Eau de Toilette » → nom « Bleu de Chanel », 2010, « Eau de Toilette ».
 * Si le nom est vide (« Chanel 2012 Eau de Toilette »), on le reprend dans l'URL.
 */
export function cleanParfumoName(rawName: string, brand: string, url?: string) {
  const name = rawName.trim();
  const b = brand.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const variant = name.match(new RegExp(`^(.*)\\s*\\b${b}(?:\\s+(\\d{4}))?(?:\\s+(.+))?$`, "i"));
  if (!variant || (!variant[2] && !variant[3])) return { name, concentration: null as string | null, year: null as number | null };
  let base = variant[1].trim();
  // « Bleu de Chanel Parfum » : la marque fait partie du nom (« Bleu de » n'est pas un nom complet)
  if (/\b(de|du|des|d'|of|by|di|da|la|le|les|von|for|pour)$/i.test(base)) {
    return { name: variant[2] ? name.replace(new RegExp(`\\s+${variant[2]}.*$`), "") : name.replace(/\s+(Eau de Parfum Intense|Eau de Parfum|Eau de Toilette|Eau de Cologne|Extrait de Parfum|Parfum|Perfume|Cologne)$/i, ""), concentration: variant[3]?.trim() ?? null, year: variant[2] ? Number(variant[2]) : null };
  }
  if (!base && url) base = nameFromUrl(url, brand);
  if (!base) return { name, concentration: null as string | null, year: null as number | null };
  return { name: base, concentration: variant[3]?.trim() ?? null, year: variant[2] ? Number(variant[2]) : null };
}

function nameFromUrl(url: string, brand: string): string {
  const seg = decodeURIComponent(url.split("/").pop() ?? "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const withoutType = seg.replace(new RegExp(`\\s+(${CONCENTRATION_WORDS})$`, "i"), "");
  const withoutBrand = withoutType.replace(new RegExp(`^(Les Exclusifs de )?${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+`, "i"), "");
  return withoutBrand.trim();
}

export function mapConcentration(v: string | null | undefined): NormalizedConcentration | null {
  if (na(v ?? undefined)) return null;
  for (const [re, c] of CONCENTRATIONS) if (re.test(v!)) return c;
  return null;
}

/** « Lattafa / لطافة » → « Lattafa » ; « Ajwad اجواد » → « Ajwad » (on garde l'écriture latine quand elle existe) */
export function latinOnly(v: string): string {
  const cleaned = v
    .replace(/\s*\/\s*[^/]*[\u0400-\u04FF\u0590-\u06FF\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF][^/]*$/u, "")
    .replace(/\s+[\u0590-\u06FF\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF][^a-zA-Z]*$/u, "")
    .trim();
  return /[a-zA-Z0-9]/.test(cleaned) ? cleaned : v.trim();
}

export function normalizeParfumoRow(r: Record<string, string>): NormalizedPerfume | null {
  const rawBrand = r.Brand?.trim();
  if (na(r.Name) || na(rawBrand) || r.Name === "Name") return null;
  const brand = latinOnly(rawBrand!);
  if (r.Main_Accords === "Main Accords") return null;
  const notes = { top: toNotes(r.Top_Notes), heart: toNotes(r.Middle_Notes), base: toNotes(r.Base_Notes), general: [] as NormalizedNote[] };
  // Une fiche doit avoir au moins des accords ou des notes ; le reste s'affichera « Non renseigné »
  if (na(r.Main_Accords) && !notes.top.length && !notes.heart.length && !notes.base.length) return null;
  if (NOT_PERFUME.test(r.Name) || NOT_PERFUME.test(r.Concentration ?? "")) return null;

  const parsed = cleanParfumoName(r.Name, rawBrand!, r.URL);
  const cleaned = { ...parsed, name: latinOnly(parsed.name) };
  if (cleaned.concentration && NOT_PERFUME.test(cleaned.concentration)) return null;
  const concentration = mapConcentration(na(r.Concentration) ? cleaned.concentration : r.Concentration);
  const year = !na(r.Release_Year) ? Math.round(Number(r.Release_Year)) : cleaned.year;

  const accords = list(r.Main_Accords)
    .map((a) => PARFUMO_ACCORDS[a.toLowerCase()])
    .filter((slug, i, all): slug is string => !!slug && all.indexOf(slug) === i)
    .map((slug, i) => ({ slug, name: ACCORDS.find((x) => x.slug === slug)?.name ?? slug, strength: Math.max(35, 100 - i * 15) }));

  const perfumers = na(r.Perfumers)
    ? []
    : r.Perfumers.split(/,|\s\/\s(?=[A-Z])/)
        .map((p) => p.replace(/\s*Perfume maker$/i, "").replace(/\s*\/\s*[^\x00-\x7F].*$/, "").trim())
        .filter(Boolean);

  const ratingValue = Number(r.Rating_Value);
  const ratingCount = Number(r.Rating_Count);
  const concLabel = concentration && concentration !== "PARFUM" ? ` ${concentration.toLowerCase().replace("_", "-")}` : "";

  return {
    externalRef: na(r.URL) ? null : r.URL,
    slug: slugify(`${brand} ${cleaned.name}${concLabel}${year ? ` ${year}` : ""}`).slice(0, 120),
    name: cleaned.name,
    brand: { slug: slugify(brand!), name: brand! },
    year: year && year > 1700 && year < 2100 ? year : null,
    concentration,
    gender: null,
    family: null,
    description: null,
    image: null,
    perfumers,
    timeOfDay: [],
    notes,
    accords,
    seasons: {},
    occasions: {},
    projection: null,
    longevity: null,
    sillage: null,
    intensity: null,
    rating: Number.isFinite(ratingValue) && ratingValue > 0 ? ratingValue : null, // Parfumo note déjà sur 10
    ratingCount: Number.isFinite(ratingCount) && ratingCount > 0 ? ratingCount : null,
    price: null,
    source: { name: PARFUMO_SOURCE, url: na(r.URL) ? null : r.URL, fetchedAt: null, verified: true },
  };
}
