/**
 * Seed : référentiel olfactif + 12 parfums de démonstration + compte démo.
 *   npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { ACCORDS, FAMILIES, OCCASIONS, SEASONS } from "../src/lib/taxonomy";
import { upsertNormalizedPerfume } from "../src/lib/services/perfume-writer";
import { DEMO_PERFUMES } from "./data/demo-perfumes";
import { ensureFullTextIndex } from "./fulltext";

const db = new PrismaClient();

export const DEMO_EMAIL = "demo@scentbase.app";
export const DEMO_PASSWORD = "demo1234";

async function main() {
  console.log("→ Référentiel");
  for (const s of SEASONS) await db.season.upsert({ where: { slug: s.slug }, update: { name: s.name }, create: s });
  for (const o of OCCASIONS) await db.occasion.upsert({ where: { slug: o.slug }, update: { name: o.name }, create: o });
  for (const f of FAMILIES) await db.fragranceFamily.upsert({ where: { slug: f.slug }, update: { name: f.name }, create: f });
  for (const a of ACCORDS) await db.accord.upsert({ where: { slug: a.slug }, update: { name: a.name, color: a.color }, create: a });

  console.log("→ Parfums de démonstration");
  const bySlug: Record<string, string> = {};
  for (const p of DEMO_PERFUMES) {
    const saved = await upsertNormalizedPerfume(db, p, "SEED");
    bySlug[p.slug] = saved.id;
    console.log(`  ✓ ${p.brand.name} — ${p.name}`);
  }

  console.log("→ Compte démo");
  const user = await db.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: {
      email: DEMO_EMAIL,
      name: "Démo",
      city: "Paris",
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
      favoriteAccords: ["woody", "fresh-spicy", "amber"],
      favoriteFamilies: ["woody-aromatic", "amber-woody"],
      favoriteNotes: ["vetiver", "cardamom", "bergamot"],
    },
  });

  // Collection démo : 9 parfums possédés, 3 en wishlist
  const owned = [
    "coach-for-men",
    "jean-paul-gaultier-scandal-pour-homme-le-parfum",
    "tom-ford-ombre-leather",
    "gisada-ambassador-men",
    "jean-paul-gaultier-le-male-edt",
    "chanel-bleu-de-chanel-edt",
    "emporio-armani-stronger-with-you-absolutely",
    "azzaro-the-most-wanted-edp-intense",
    "rabanne-1-million-black-edp",
  ];
  const wished = ["hermes-terre-d-hermes-edt", "yves-saint-laurent-l-homme-edt", "gisada-gold"];
  for (const slug of owned) {
    await db.collectionItem.upsert({
      where: { userId_perfumeId: { userId: user.id, perfumeId: bySlug[slug] } },
      update: {},
      create: { userId: user.id, perfumeId: bySlug[slug], volumeMl: 100 },
    });
  }
  // Le seed fait foi pour la collection démo : retire les résidus (ex. tests interrompus)
  await db.collectionItem.deleteMany({
    where: { userId: user.id, perfumeId: { notIn: owned.map((slug) => bySlug[slug]) } },
  });
  for (const [i, slug] of wished.entries()) {
    await db.wishlistItem.upsert({
      where: { userId_perfumeId: { userId: user.id, perfumeId: bySlug[slug] } },
      update: {},
      create: { userId: user.id, perfumeId: bySlug[slug], priority: i + 1 },
    });
  }

  // Quelques ports pour illustrer les statistiques (compte démo uniquement)
  if ((await db.wearLog.count({ where: { userId: user.id } })) === 0) {
    const occ = Object.fromEntries((await db.occasion.findMany()).map((o) => [o.slug, o.id]));
    const logs: [string, number, string, string, number][] = [
      ["coach-for-men", 2, "office", "sunny", 21],
      ["coach-for-men", 5, "casual", "cloudy", 18],
      ["chanel-bleu-de-chanel-edt", 7, "office", "cloudy", 15],
      ["jean-paul-gaultier-scandal-pour-homme-le-parfum", 9, "evening", "rainy", 9],
      ["coach-for-men", 12, "vacation", "sunny", 26],
      ["tom-ford-ombre-leather", 15, "date", "cloudy", 11],
    ];
    for (const [slug, daysAgo, occasion, weather, t] of logs) {
      await db.wearLog.create({
        data: {
          userId: user.id,
          perfumeId: bySlug[slug],
          wornAt: new Date(Date.now() - daysAgo * 86_400_000),
          occasionId: occ[occasion],
          weather,
          temperatureC: t,
          sprays: 3,
        },
      });
    }
  }

  console.log("→ Index plein texte");
  await ensureFullTextIndex(db);
  console.log(`\n✓ Seed terminé — compte démo : ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
