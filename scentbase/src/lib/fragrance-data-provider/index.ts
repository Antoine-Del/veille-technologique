/**
 * Point d'entrée du module « fragrance-data-provider ».
 * Pour brancher une nouvelle source (API officielle, base propriétaire…), il suffit d'implémenter
 * `FragranceDataProvider` et de l'ajouter à `createProvider`.
 */
import { prisma } from "../prisma";
import { FragranticaProvider } from "./fragrantica-provider";
import { LocalDatabaseProvider } from "./local-provider";
import type { FragranceDataProvider } from "./types";

export * from "./types";
export { FragranticaProvider } from "./fragrantica-provider";
export { LocalDatabaseProvider } from "./local-provider";
export { toNormalized, perfumeFullInclude, type PerfumeFull } from "./mappers";

export const SOURCE_ATTRIBUTION = "Données inspirées de Fragrantica";

export function createProvider(kind = process.env.FRAGRANCE_PROVIDER ?? "local"): FragranceDataProvider {
  switch (kind) {
    case "fragrantica":
      return new FragranticaProvider();
    case "local":
    default:
      return new LocalDatabaseProvider(prisma);
  }
}

/** Fournisseur distant optionnel (null si la récupération externe est désactivée). */
export function getRemoteProvider(): FragranceDataProvider | null {
  return process.env.FRAGRANCE_PROVIDER === "fragrantica" ? new FragranticaProvider() : null;
}
