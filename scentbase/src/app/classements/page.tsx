import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getPopular } from "@/lib/services/perfume-service";
import { freshness, gourmandIndex, heaviness, type Perfume } from "@/lib/domain/profile";

export const metadata: Metadata = { title: "Classements" };
export const dynamic = "force-dynamic";

/** Votes minimum pour qu'une note de la source compte dans un classement */
const MIN_VOTES = 30;

// Saisons/occasions quand la fiche les renseigne ; sinon, déduction prudente depuis les accords.
const isSummer = (p: Perfume) => (p.seasons.summer != null ? p.seasons.summer >= 60 : freshness(p) >= 0.5 && heaviness(p) < 0.2);
const isEvening = (p: Perfume) => (p.occasions.evening != null ? p.occasions.evening >= 70 : heaviness(p) >= 0.4);

const CATEGORIES: { slug: string; title: string; filter: (p: Perfume) => boolean }[] = [
  { slug: "ete", title: "Meilleurs parfums d’été", filter: isSummer },
  { slug: "soiree", title: "Meilleurs parfums de soirée", filter: isEvening },
  { slug: "gourmands", title: "Meilleurs parfums gourmands", filter: (p) => gourmandIndex(p) >= 40 },
  { slug: "nouveautes", title: "Meilleures nouveautés", filter: (p) => p.year != null && p.year >= new Date().getFullYear() - 5 },
];

export default async function RankingsPage() {
  const [pool, agg] = await Promise.all([
    getPopular(3000),
    prisma.review.groupBy({ by: ["perfumeId"], _avg: { rating: true }, _count: true }),
  ]);
  const ids = new Map((await prisma.perfume.findMany({ where: { slug: { in: pool.map((p) => p.slug) } }, select: { id: true, slug: true } })).map((p) => [p.slug, p.id]));
  const community = (slug: string) => agg.find((a) => a.perfumeId === ids.get(slug));
  // Note retenue : moyenne Scentbase si des membres ont noté, sinon note de la source (assez de votes)
  const score = (p: Perfume) => {
    const c = community(p.slug);
    if (c?._count) return c._avg.rating!;
    return p.rating != null && (p.ratingCount ?? 0) >= MIN_VOTES ? p.rating : -1;
  };

  return (
    <div className="space-y-12">
      <header>
        <h1 className="page-title">Classements</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Classés par la note moyenne des membres Scentbase ou, à défaut, par celle de la source (au moins {MIN_VOTES} votes). Quand une fiche ne renseigne ni saison ni occasion, la catégorie est déduite de ses accords.
        </p>
      </header>
      <div className="grid gap-6 md:grid-cols-2">
        {CATEGORIES.map((c) => {
          const ranked = pool
            .filter(c.filter)
            .map((p) => ({ p, s: score(p) }))
            .filter((x) => x.s >= 0)
            .sort((a, b) => b.s - a.s || (b.p.ratingCount ?? 0) - (a.p.ratingCount ?? 0))
            .slice(0, 10);
          return (
            <section key={c.slug} className="rounded-2xl border bg-card p-5 sm:p-6">
              <h2 className="font-serif text-2xl">{c.title}</h2>
              <ol className="mt-4 divide-y">
                {ranked.length === 0 && <li className="py-3 text-sm text-muted-foreground">Pas encore assez de notes dans cette catégorie.</li>}
                {ranked.map(({ p, s }, i) => {
                  const own = community(p.slug);
                  return (
                    <li key={p.slug} className="flex items-center gap-4 py-3">
                      <span className="tabular w-6 font-serif text-2xl text-gold">{i + 1}</span>
                      <Link href={`/parfum/${p.slug}`} className="min-w-0 flex-1 hover:text-gold">
                        <span className="block truncate text-xs text-muted-foreground">{p.brand.name}{p.year ? ` · ${p.year}` : ""}</span>
                        <span className="block truncate">{p.name}</span>
                      </Link>
                      <span className="tabular shrink-0 text-right text-xs text-muted-foreground">
                        <span className="block text-sm text-foreground">{s.toFixed(1)}/10</span>
                        {own?._count ? `${own._count} avis Scentbase` : `${p.ratingCount} votes ${p.source.name}`}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
