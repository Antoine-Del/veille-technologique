/**
 * Import du catalogue.
 *   npm run catalog:import                       → jeu Parfumo (TidyTuesday), téléchargé
 *   npm run catalog:import -- --file=chemin.csv  → même format depuis un fichier local
 *   npm run catalog:import -- --if-empty         → ne fait rien si le catalogue dépasse déjà 1 000 parfums
 */
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { parseCsv } from "../src/lib/catalog/csv";
import { normalizeParfumoRow, PARFUMO_DATASET_URL } from "../src/lib/catalog/parfumo";
import { bulkImportPerfumes } from "../src/lib/catalog/bulk-import";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"];
  }),
);

async function main() {
  const db = new PrismaClient();
  try {
    if (args["if-empty"] && (await db.perfume.count()) > 1000) {
      console.log("Catalogue déjà rempli : import ignoré.");
      return;
    }
    const t0 = Date.now();
    let text: string;
    if (args.file) text = readFileSync(args.file, "utf8");
    else {
      console.log(`Téléchargement : ${PARFUMO_DATASET_URL}`);
      const res = await fetch(PARFUMO_DATASET_URL, { signal: AbortSignal.timeout(120_000) });
      if (!res.ok) throw new Error(`Téléchargement impossible (${res.status})`);
      text = await res.text();
    }
    const rows = parseCsv(text);
    const perfumes = rows.map(normalizeParfumoRow).filter((p): p is NonNullable<typeof p> => !!p);
    console.log(`${rows.length} lignes lues, ${perfumes.length} parfums exploitables.`);
    const report = await bulkImportPerfumes(db, perfumes, { log: console.log });
    console.log(`✓ Import terminé en ${Math.round((Date.now() - t0) / 1000)} s :`, report);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error("✗ Import en échec :", e);
  process.exit(1);
});
