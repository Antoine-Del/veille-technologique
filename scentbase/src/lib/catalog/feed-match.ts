/**
 * Correspondance entre une ligne de flux revendeur et une fiche Scentbase.
 * Priorité : EAN exact ; sinon marque + nom normalisés, avec concentration si le flux la donne.
 * Une correspondance ambiguë (plusieurs fiches) n'est jamais appliquée.
 */
import { normalizeText, slugify } from "../utils";
import { isSafeImageUrl } from "../photos/limits";
import { mapConcentration } from "./parfumo";

export interface FeedRow {
  ean?: string;
  brand: string;
  name: string;
  concentration?: string;
  imageUrl: string;
}

export interface Candidate {
  id: string;
  slug: string;
  name: string;
  brandName: string;
  ean: string | null;
  concentration: string | null;
  imageUrl: string | null;
}

export type MatchResult =
  | { kind: "match"; candidate: Candidate; by: "ean" | "name" }
  | { kind: "none" | "ambiguous" | "invalid" | "has-image"; reason: string };

const CONC_WORDS = /\b(eau de (parfum|toilette|cologne)|extrait( de parfum)?|parfum|intense|edt|edp|edc)\b/g;

export const normalizeName = (s: string) =>
  normalizeText(s).replace(CONC_WORDS, " ").replace(/[^a-z0-9]+/g, " ").trim();

export function parseFeedRow(r: Record<string, string>): FeedRow | null {
  const brand = (r.brand ?? "").trim();
  const name = (r.name ?? "").trim();
  const imageUrl = (r.image_url ?? "").trim();
  if (!brand || !name || !imageUrl) return null;
  return {
    ean: (r.ean ?? "").replace(/\D/g, "") || undefined,
    brand,
    name,
    concentration: (r.concentration ?? "").trim() || undefined,
    imageUrl,
  };
}

export function matchFeedRow(row: FeedRow, candidatesByBrand: Candidate[], eanIndex: Map<string, Candidate[]>): MatchResult {
  if (!isSafeImageUrl(row.imageUrl)) return { kind: "invalid", reason: "URL d'image non https" };

  // 1. EAN exact
  if (row.ean) {
    const hits = eanIndex.get(row.ean) ?? [];
    if (hits.length === 1) return applyHasImage(hits[0], "ean");
    if (hits.length > 1) return { kind: "ambiguous", reason: `EAN ${row.ean} présent sur ${hits.length} fiches` };
  }

  // 2. Marque + nom normalisés
  const brandKey = slugify(row.brand);
  const target = normalizeName(row.name);
  const pool = candidatesByBrand.filter((c) => slugify(c.brandName) === brandKey && normalizeName(c.name) === target);
  let hits = pool;
  if (row.concentration && pool.length > 1) {
    // « Eau de Toilette » du flux → EDT, comparé au code stocké en base
    const wanted = mapConcentration(row.concentration);
    if (wanted) hits = pool.filter((c) => c.concentration === wanted);
  }
  if (hits.length === 1) return applyHasImage(hits[0], "name");
  if (hits.length > 1) return { kind: "ambiguous", reason: `${hits.length} fiches « ${row.brand} ${row.name} »` };
  return { kind: "none", reason: `aucune fiche pour « ${row.brand} ${row.name} »` };
}

function applyHasImage(c: Candidate, by: "ean" | "name"): MatchResult {
  // Une photo déjà présente (upload d'un membre ou import précédent) n'est jamais remplacée
  if (c.imageUrl) return { kind: "has-image", reason: `${c.slug} a déjà une photo` };
  return { kind: "match", candidate: c, by };
}
