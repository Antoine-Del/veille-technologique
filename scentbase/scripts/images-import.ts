/**
 * Import des photos depuis un flux produit de revendeur ou de marque (CSV) — avec accord du programme.
 *   npm run images:import -- --file=flux.csv --source="Notino" [--dry-run]
 * Colonnes : ean, brand, name, concentration, image_url (https). Les photos déjà présentes ne sont jamais remplacées.
 * Les images restent hébergées chez le partenaire : seule l'URL est enregistrée, avec le crédit affiché.
 */
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { parseCsv } from "../src/lib/catalog/csv";
import { matchFeedRow, parseFeedRow, type Candidate } from "../src/lib/catalog/feed-match";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"];
  }),
);

async function main() {
  if (!args.file) throw new Error("Usage : --file=flux.csv [--source=\"Nom du partenaire\"] [--dry-run]");
  const source = typeof args.source === "string" ? args.source : "Flux partenaire";
  const dryRun = args["dry-run"] === "true";
  const db = new PrismaClient();
  try {
    const rows = parseCsv(readFileSync(args.file, "utf8")).map(parseFeedRow);
    const valid = rows.filter((r): r is NonNullable<typeof r> => !!r);
    console.log(`${rows.length} lignes lues, ${valid.length} exploitables.`);

    const all: Candidate[] = (await db.perfume.findMany({
      select: { id: true, slug: true, name: true, ean: true, concentration: true, imageUrl: true, brand: { select: { name: true } } },
    })).map((p) => ({ id: p.id, slug: p.slug, name: p.name, brandName: p.brand.name, ean: p.ean, concentration: p.concentration, imageUrl: p.imageUrl }));
    const eanIndex = new Map<string, Candidate[]>();
    for (const c of all) if (c.ean) eanIndex.set(c.ean, [...(eanIndex.get(c.ean) ?? []), c]);

    const counts = { match: 0, none: 0, ambiguous: 0, invalid: 0, "has-image": 0 };
    for (const row of valid) {
      const brandCandidates = all.filter((c) => c.brandName.toLowerCase() === row.brand.toLowerCase() || c.brandName.toLowerCase().includes(row.brand.toLowerCase()));
      const res = matchFeedRow(row, brandCandidates, eanIndex);
      counts[res.kind]++;
      if (res.kind !== "match") {
        console.log(`  · ignoré (${res.kind}) : ${res.reason}`);
        continue;
      }
      console.log(`  ✓ ${res.candidate.slug} ← ${row.imageUrl} (par ${res.by === "ean" ? "EAN" : "nom"})`);
      if (!dryRun) {
        await db.perfume.update({
          where: { id: res.candidate.id },
          data: {
            imageUrl: row.imageUrl,
            imageCredit: `Photo : ${source}`,
            ...(row.ean && !res.candidate.ean ? { ean: row.ean } : {}),
          },
        });
      }
    }
    console.log(`\n${dryRun ? "Simulation (aucune écriture)" : "Import terminé"} :`, counts);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error("✗", e.message ?? e);
  process.exit(1);
});
