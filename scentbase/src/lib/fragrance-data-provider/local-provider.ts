/**
 * Fournisseur « base locale » : lit les parfums déjà présents en base PostgreSQL.
 * Il sert de source par défaut et de repli quand une source distante est indisponible.
 */
import type { PrismaClient } from "@prisma/client";
import type { FragranceDataProvider, NormalizedPerfume, ProviderSearchResult } from "./types";
import { toNormalized, perfumeFullInclude } from "./mappers";

export class LocalDatabaseProvider implements FragranceDataProvider {
  readonly id = "local";
  readonly displayName = "Base Scentbase";
  readonly attribution = "Données inspirées de Fragrantica";

  constructor(private readonly db: PrismaClient) {}

  async search(query: string, opts?: { limit?: number }): Promise<ProviderSearchResult[]> {
    const rows = await this.db.perfume.findMany({
      where: { searchText: { contains: query.toLowerCase() } },
      include: { brand: true },
      take: opts?.limit ?? 10,
    });
    return rows.map((r) => ({ externalRef: r.slug, name: r.name, brand: r.brand.name, year: r.year, url: r.sourceUrl }));
  }

  async getPerfume(slug: string): Promise<NormalizedPerfume | null> {
    const row = await this.db.perfume.findUnique({ where: { slug }, include: perfumeFullInclude });
    return row ? toNormalized(row) : null;
  }
}
