/**
 * Contrat du module « fragrance-data-provider ».
 *
 * Toute source de données (base locale, Fragrantica, API officielle future, base propriétaire…)
 * doit produire des `NormalizedPerfume`. Le reste de l'application ne connaît QUE ce format.
 * Toute valeur inconnue doit rester `null` / tableau vide : l'UI affichera « Non renseigné ».
 */

export type NormalizedGender = "MALE" | "FEMALE" | "UNISEX";
export type NormalizedConcentration = "EDC" | "EDT" | "EDP" | "EDP_INTENSE" | "PARFUM" | "EXTRAIT" | "OTHER";
export type NormalizedTimeOfDay = "MORNING" | "DAY" | "EVENING";

export interface NormalizedNote {
  slug: string;
  name: string;
  group?: string | null;
}

export interface NormalizedPerfume {
  /** Identifiant chez le fournisseur (URL canonique, id…) */
  externalRef: string | null;
  slug: string;
  name: string;
  brand: { slug: string; name: string };
  year: number | null;
  concentration: NormalizedConcentration | null;
  gender: NormalizedGender | null;
  family: { slug: string; name: string } | null;
  description: string | null;
  /** Photo du flacon : lien externe (jamais copiée), avec crédit affiché */
  image: { url: string; credit: string } | null;
  perfumers: string[];
  timeOfDay: NormalizedTimeOfDay[];
  notes: { top: NormalizedNote[]; heart: NormalizedNote[]; base: NormalizedNote[]; general: NormalizedNote[] };
  /** strength 0 → 100 */
  accords: { slug: string; name: string; strength: number }[];
  /** score 0 → 100 par saison (spring/summer/autumn/winter) */
  seasons: Partial<Record<"spring" | "summer" | "autumn" | "winter", number>>;
  /** score 0 → 100 par occasion */
  occasions: Partial<Record<string, number>>;
  /** Échelles 1 → 5 */
  projection: number | null;
  longevity: number | null;
  sillage: number | null;
  intensity: number | null;
  rating: number | null; // note moyenne communautaire de la source (sur 10)
  ratingCount: number | null;
  price: { eur: number; volumeMl: number; isEstimate: boolean; source: string; retailer?: string; url?: string } | null;
  source: { name: string; url: string | null; fetchedAt: string | null; verified: boolean };
}

export interface ProviderSearchResult {
  externalRef: string;
  name: string;
  brand: string;
  year: number | null;
  url: string | null;
}

export interface FragranceDataProvider {
  readonly id: string;
  readonly displayName: string;
  /** Mention d'attribution à afficher partout où la donnée apparaît. */
  readonly attribution: string;
  search(query: string, opts?: { limit?: number }): Promise<ProviderSearchResult[]>;
  getPerfume(externalRef: string): Promise<NormalizedPerfume | null>;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "DISALLOWED_BY_ROBOTS"
      | "RATE_LIMITED"
      | "BLOCKED"
      | "NOT_FOUND"
      | "TIMEOUT"
      | "NETWORK"
      | "PARSE"
      | "DISABLED",
    public readonly retryable = false,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
