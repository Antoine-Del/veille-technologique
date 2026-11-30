import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCatalog } from "@/lib/services/perfume-service";
import { gourmandIndex, summerIndex, type Perfume } from "@/lib/domain/profile";

export const metadata: Metadata = { title: "Classements" };
export const dynamic = "force-dynamic";

const CATEGORIES: { slug: string; title: string; filter: (p: Perfume) => boolean; fit: (p: Perfume) => number }[] = [
  { slug: "ete", title: "Meilleurs parfums d’été", filter: (p) => (p.seasons.summer ?? 0) >= 60, fit: summerIndex },
  { slug: "soiree", title: "Meilleurs parfums de soirée", filter: (p) => (p.occasions.evening ?? 0) >= 70, fit: (p) => p.occasions.evening ?? 0 },
  { slug: "gourmands", title: "Meilleurs parfums gourmands", filter: (p) => gourmandIndex(p) >= 40, fit: gourmandIndex },
  { slug: "nouveautes", title: "Meilleures nouveautés", filter: (p) => p.year != null && p.year >= new Date().getFullYear() - 5, fit: (p) => p.year ?? 0 },
];

export default async function RankingsPage() {
  const [catalog, agg, ids] = await Promise.all([
    getCatalog(),
    prisma.review.groupBy({ by: ["perfumeId"], _avg: { rating: true }, _count: true }),
    prisma.perfume.findMany({ select: { id: true, slug: true } }),
  ]);
  const slugToId = new Map(ids.map((p) => [p.slug, p.id]));
  const rating = (slug: string) => agg.find((a) => a.perfumeId === slugToId.get(slug));

  return (
    <div className="space-y-12">
      <header>
        <p className="eyebrow">Communauté</p>
        <h1 className="page-title mt-2">Classements</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Classés d’abord par la note moyenne des membres Scentbase. À défaut d’avis, l’ordre suit l’adéquation du profil olfactif à la catégorie.
        </p>
      </header>
      <div className="grid gap-8 md:grid-cols-2">
        {CATEGORIES.map((c) => {
          const ranked = catalog
            .filter(c.filter)
            .map((p) => ({ p, r: rating(p.slug), fit: c.fit(p) }))
            .sort((a, b) => (b.r?._avg.rating ?? -1) - (a.r?._avg.rating ?? -1) || b.fit - a.fit)
            .slice(0, 5);
          return (
            <section key={c.slug} className="rounded-2xl border bg-card p-5">
              <h2 className="font-serif text-2xl">{c.title}</h2>
              <ol className="mt-4 divide-y">
                {ranked.length === 0 && <li className="py-3 text-sm text-muted-foreground">Aucun parfum dans cette catégorie.</li>}
                {ranked.map(({ p, r }, i) => (
                  <li key={p.slug} className="flex items-center gap-4 py-3">
                    <span className="w-6 font-serif text-2xl text-gold">{i + 1}</span>
                    <Link href={`/parfum/${p.slug}`} className="flex-1 hover:text-gold">
                      <span className="block text-xs text-muted-foreground">{p.brand.name}</span>
                      {p.name}
                    </Link>
                    <span className="text-right text-xs text-muted-foreground">{r?._count ? `${r._avg.rating!.toFixed(1)}/10 · ${r._count} avis` : "Pas encore d’avis"}</span>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
