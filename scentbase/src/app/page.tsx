import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PerfumeGrid } from "@/components/perfume/perfume-card";
import { PerfumeImage } from "@/components/perfume/perfume-image";
import { prisma } from "@/lib/prisma";
import { perfumeFullInclude, toNormalized } from "@/lib/fragrance-data-provider";
import { getNewReleases, getPerfumesBySlugs, getPopular } from "@/lib/services/perfume-service";
import { ACCORDS, SEASONS } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

/** Trois flacons de la vitrine d'accueil : un frais, un boisé, un cuir. */
const SHOWCASE = ["chanel-bleu-de-chanel-edt", "tom-ford-ombre-leather", "hermes-terre-d-hermes-edt"];

export default async function HomePage() {
  const [popular, news, showcase, seasonal, accordRows, total] = await Promise.all([
    getPopular(8),
    getNewReleases(4),
    getPerfumesBySlugs(SHOWCASE),
    prisma.perfume.findMany({ where: { seasons: { some: {} }, imageUrl: { not: null } }, include: perfumeFullInclude }).then((r) => r.map(toNormalized)),
    prisma.accord.findMany({ where: { perfumes: { some: { strength: { gte: 60 } } } }, select: { slug: true } }),
    prisma.perfume.count(),
  ]);
  const usedSlugs = new Set(accordRows.map((a) => a.slug));
  const usedAccords = ACCORDS.filter((a) => usedSlugs.has(a.slug));
  const catalog = seasonal;
  // Un flacon représentatif par saison, sans doublon d'une saison à l'autre
  const used = new Set<string>();
  const seasonStars = Object.fromEntries(
    SEASONS.map((s) => {
      const star = [...catalog]
        .filter((p) => !used.has(p.slug))
        .sort((a, b) => (b.seasons[s.slug] ?? 0) - (a.seasons[s.slug] ?? 0))[0];
      if (star) used.add(star.slug);
      return [s.slug, star];
    }),
  );

  return (
    <div className="space-y-20 sm:space-y-28">
      <section className="grid grid-cols-1 items-center gap-10 pt-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="min-w-0">
          <h1 className="text-balance font-serif text-[2.6rem] font-light leading-[1.02] tracking-[-0.02em] sm:text-6xl lg:text-7xl">
            Ta collection, <em className="text-gold">sublimée</em>. Le bon parfum, chaque jour.
          </h1>
          <p className="mt-6 max-w-[34rem] text-pretty text-lg leading-relaxed text-muted-foreground">
            {new Intl.NumberFormat("fr-FR").format(total)} parfums, leurs pyramides olfactives et leurs accords. Tu tiens ton journal de port et tu reçois des conseils qui tiennent compte de la météo.
          </p>
          <form action="/recherche" className="mt-8 flex max-w-xl gap-2" role="search">
            <input
              name="q"
              placeholder="Un parfum, une marque, une note : bergamote, cuir…"
              className="h-12 min-w-0 flex-1 rounded-full border border-gold/30 bg-card px-5 text-base outline-none transition-colors placeholder:text-muted-foreground focus:border-gold"
              aria-label="Rechercher un parfum"
            />
            <Button size="lg" type="submit">Chercher</Button>
          </form>
          <Button asChild variant="outline" className="mt-4 h-11">
            <Link href="/recommandation"><Sparkles aria-hidden /> Quel parfum porter aujourd’hui ?</Link>
          </Button>
        </div>

        {showcase.length === 3 && (
          <div className="relative mx-auto grid w-full max-w-lg grid-cols-3 items-end gap-3 sm:gap-4" aria-label="Sélection">
            {showcase.map((p, i) => (
              <Link
                key={p.slug}
                href={`/parfum/${p.slug}`}
                className="showcase-rise group block rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <PerfumeImage
                  perfume={p}
                  priority
                  sizes="(min-width: 1024px) 14vw, 30vw"
                  className={`rounded-xl shadow-[0_24px_48px_-24px_rgba(0,0,0,0.8)] [&_img]:transition-transform [&_img]:duration-700 [&_img]:ease-out group-hover:[&_img]:scale-[1.05] ${i === 1 ? "aspect-[3/5]" : "aspect-[3/4]"}`}
                />
                <span className="mt-2 block truncate text-center text-xs text-muted-foreground transition-colors group-hover:text-foreground">{p.name}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="saisons">
        <h2 id="saisons" className="mb-6 text-3xl font-light sm:text-4xl">Par saison</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {SEASONS.map((s) => {
            const star = seasonStars[s.slug];
            return (
              <Link key={s.slug} href={`/recherche?season=${s.slug}`} className="group relative overflow-hidden rounded-lg border bg-card transition-colors hover:border-gold/60">
                {star && <PerfumeImage perfume={star} sizes="25vw" className="aspect-[5/4] opacity-90 transition-opacity group-hover:opacity-100" />}
                <div className="flex items-end justify-between gap-2 p-4">
                  <div>
                    <p className="font-serif text-2xl leading-none">{s.name}</p>
                    <p className="mt-1.5 text-xs text-muted-foreground">Voir la sélection</p>
                  </div>
                  <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-gold transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="nouveautes">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 id="nouveautes" className="text-3xl font-light sm:text-4xl">Nouveautés</h2>
          <Link href="/nouveautes" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">Tout voir</Link>
        </div>
        <PerfumeGrid perfumes={news} />
      </section>

      <section aria-labelledby="accords">
        <h2 id="accords" className="text-3xl font-light sm:text-4xl">Par accord</h2>
        <ul className="mt-6 flex flex-wrap gap-2">
          {usedAccords.map((a) => (
            <li key={a.slug}>
              <Link href={`/recherche?accord=${a.slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-colors hover:border-gold/60">
                <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: a.color }} /> {a.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="catalogue">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 id="catalogue" className="text-3xl font-light sm:text-4xl">Les plus populaires</h2>
          <Link href="/recherche" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">Recherche avancée</Link>
        </div>
        <PerfumeGrid perfumes={popular} />
        <p className="mt-4 text-xs text-muted-foreground">Données : Fragrantica et Parfumo. Photos : Fragrantica.</p>
      </section>
    </div>
  );
}
