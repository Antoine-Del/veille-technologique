/**
 * Extraction défensive d'une fiche Fragrantica → NormalizedPerfume.
 * Le parseur ne conserve QUE des faits (nom, marque, année, genre, notes, accords).
 * Il ne reprend ni les textes éditoriaux ni les avis. Tout champ introuvable reste null.
 * Les sélecteurs HTML pouvant changer, toute erreur produit des champs vides, jamais des valeurs inventées.
 */
import * as cheerio from "cheerio";
import { ACCORDS } from "../taxonomy";
import { slugify } from "../utils";
import type { NormalizedNote, NormalizedPerfume } from "./types";

const ACCORD_ALIASES: Record<string, string> = {
  citrus: "citrus", fresh: "fresh", "fresh spicy": "fresh-spicy", "warm spicy": "warm-spicy", aromatic: "aromatic",
  lavender: "lavender", green: "green", woody: "woody", earthy: "earthy", mineral: "mineral", mossy: "mossy",
  smoky: "smoky", sweet: "sweet", vanilla: "vanilla", caramel: "caramel", coconut: "coconut", rum: "boozy",
  boozy: "boozy", amber: "amber", powdery: "powdery", leather: "leather", animalic: "animalic", patchouli: "patchouli",
  fruity: "fruity", tropical: "tropical", floral: "floral", "white floral": "white-floral", musky: "musky",
  tobacco: "tobacco", oud: "oud", aquatic: "aquatic", marine: "aquatic", ozonic: "fresh", cinnamon: "warm-spicy",
};

function toNotes(names: string[]): NormalizedNote[] {
  return names
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => ({ slug: slugify(name), name, group: null }));
}

export function parseFragranticaPerfumePage(html: string, url: string, fetchedAt = new Date()): NormalizedPerfume | null {
  const $ = cheerio.load(html);

  const title = $('h1[itemprop="name"]').first().text().trim() || $("h1").first().text().trim();
  const brandName =
    $('[itemprop="brand"] [itemprop="name"]').first().text().trim() ||
    $('span[itemprop="name"]').eq(1).text().trim() ||
    null;
  if (!title || !brandName) return null;

  // Le titre est souvent « Nom Marque for men »
  let name = title.replace(/\s+for (women and men|men|women)\s*$/i, "").trim();
  if (name.toLowerCase().endsWith(brandName.toLowerCase())) name = name.slice(0, -brandName.length).trim();

  const gender = /for women and men/i.test(title) ? "UNISEX" : /for women/i.test(title) ? "FEMALE" : /for men/i.test(title) ? "MALE" : null;

  const bodyText = $("body").text();
  const yearMatch = bodyText.match(/(?:was launched in|launched in|lancé en)\s+(\d{4})/i);
  const year = yearMatch ? Number(yearMatch[1]) : null;

  // Accords : barres « .accord-bar » avec une largeur en %
  const accords: NormalizedPerfume["accords"] = [];
  $(".accord-bar").each((_, el) => {
    const label = $(el).text().trim().toLowerCase();
    const slug = ACCORD_ALIASES[label] ?? slugify(label);
    const width = ($(el).attr("style") ?? "").match(/width:\s*([\d.]+)%/);
    const known = ACCORDS.find((a) => a.slug === slug);
    if (label) accords.push({ slug, name: known?.name ?? label, strength: width ? Math.round(Number(width[1])) : 50 });
  });

  // Pyramide : titres « Top Notes / Middle Notes / Base Notes » suivis des noms de notes
  const pyramid: Record<"top" | "heart" | "base", string[]> = { top: [], heart: [], base: [] };
  $("h4").each((_, h) => {
    const label = $(h).text().trim().toLowerCase();
    const layer = label.startsWith("top") ? "top" : label.startsWith("middle") || label.startsWith("heart") ? "heart" : label.startsWith("base") ? "base" : null;
    if (!layer) return;
    const container = $(h).next();
    container.find("a, span").each((__, n) => {
      const t = $(n).text().trim();
      if (t && t.length < 40 && !pyramid[layer].includes(t)) pyramid[layer].push(t);
    });
  });

  const ratingValue = Number($('[itemprop="ratingValue"]').first().text().trim());
  const ratingCount = Number($('[itemprop="ratingCount"]').first().text().trim().replace(/[^\d]/g, ""));

  const og = $('meta[property="og:image"]').attr("content") ?? null;
  const image = og && /^https:\/\/fimgs\.net\//.test(og) ? { url: og, credit: "Fragrantica" } : null;

  return {
    externalRef: url,
    slug: slugify(`${brandName} ${name}`),
    name,
    brand: { slug: slugify(brandName), name: brandName },
    year,
    concentration: null,
    gender,
    family: null,
    description: null, // texte éditorial non repris
    image,
    perfumers: [],
    timeOfDay: [],
    notes: { ...{ top: toNotes(pyramid.top), heart: toNotes(pyramid.heart), base: toNotes(pyramid.base) }, general: [] },
    accords,
    seasons: {},
    occasions: {},
    projection: null,
    longevity: null,
    sillage: null,
    intensity: null,
    // Fragrantica note sur 5 → on convertit sur 10
    rating: Number.isFinite(ratingValue) && ratingValue > 0 ? Math.round(ratingValue * 2 * 10) / 10 : null,
    ratingCount: Number.isFinite(ratingCount) && ratingCount > 0 ? ratingCount : null,
    price: null,
    source: { name: "Fragrantica", url, fetchedAt: fetchedAt.toISOString(), verified: true },
  };
}

export function parseFragranticaSearch(html: string): { externalRef: string; name: string; brand: string; year: number | null; url: string }[] {
  const $ = cheerio.load(html);
  const out: { externalRef: string; name: string; brand: string; year: number | null; url: string }[] = [];
  $('a[href*="/perfume/"]').each((_, a) => {
    const href = $(a).attr("href") ?? "";
    const m = href.match(/\/perfume\/([^/]+)\/([^/]+)-(\d+)\.html/);
    if (!m) return;
    const url = href.startsWith("http") ? href : `https://www.fragrantica.com${href}`;
    if (out.some((o) => o.url === url)) return;
    out.push({ externalRef: url, url, brand: m[1].replace(/-/g, " "), name: m[2].replace(/-/g, " "), year: null });
  });
  return out;
}
