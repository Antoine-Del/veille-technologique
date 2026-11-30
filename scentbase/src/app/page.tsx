import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PerfumeGrid } from "@/components/perfume/perfume-card";
import { getCatalog, getNewReleases } from "@/lib/services/perfume-service";
import { ACCORDS, SEASONS } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [catalog, news] = await Promise.all([getCatalog(), getNewReleases(4)]);
  const usedAccords = ACCORDS.filter((a) => catalog.some((p) => p.accords.some((x) => x.slug === a.slug && x.strength >= 60)));

  return (
    <div className="space-y-16 sm:space-y-24">
      <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-card via-background to-card px-6 py-14 sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
        <p className="eyebrow">Parfum Collection</p>
        <h1 className="mt-4 max-w-3xl font-serif text-4xl font-light leading-[1.05] sm:text-6xl">
          Ta collection, <em className="text-gold">sublimée</em>. Le bon parfum, chaque jour.
        </h1>
        <p className="mt-6 max-w-xl text-muted-foreground">
          Pyramides olfactives, accords, saisons, occasions, projection et longévité. Tu tiens ton journal de port et tu reçois des conseils qui tiennent compte de la météo.
        </p>
        <form action="/recherche" className="mt-8 flex max-w-xl gap-2">
          <input
            name="q"
            placeholder="Un parfum, une marque, une note : bergamote, cuir…"
            className="h-12 flex-1 rounded-full border border-gold/30 bg-background/70 px-5 text-base outline-none focus:border-gold"
            aria-label="Rechercher un parfum"
          />
          <Button size="lg" type="submit">Chercher</Button>
        </form>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/recommandation"><Sparkles /> Quel parfum porter aujourd’hui ?</Link>
          </Button>
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="eyebrow">Explorer par saison</p>
            <h2 className="mt-2 text-3xl font-light">Les saisons</h2>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SEASONS.map((s) => (
            <Link key={s.slug} href={`/recherche?season=${s.slug}`} className="group rounded-lg border bg-card p-6 transition hover:border-gold/60">
              <p className="font-serif text-2xl">{s.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {catalog.filter((p) => (p.seasons[s.slug] ?? 0) >= 60).length} parfums adaptés
              </p>
              <ArrowRight className="mt-4 h-4 w-4 text-gold opacity-0 transition group-hover:opacity-100" />
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="eyebrow">Les plus récents</p>
            <h2 className="mt-2 text-3xl font-light">Nouveautés</h2>
          </div>
          <Link href="/nouveautes" className="text-sm text-gold hover:underline">Tout voir</Link>
        </div>
        <PerfumeGrid perfumes={news} />
      </section>

      <section>
        <p className="eyebrow">Explorer par accord</p>
        <h2 className="mt-2 text-3xl font-light">Les accords</h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {usedAccords.map((a) => (
            <Link key={a.slug} href={`/recherche?accord=${a.slug}`} className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm hover:border-gold/60">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.color }} /> {a.name}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="eyebrow">Le catalogue</p>
            <h2 className="mt-2 text-3xl font-light">Tous les parfums</h2>
          </div>
          <Link href="/recherche" className="text-sm text-gold hover:underline">Recherche avancée</Link>
        </div>
        <PerfumeGrid perfumes={catalog.slice(0, 8)} />
        <p className="mt-4 text-xs text-muted-foreground">Données inspirées de Fragrantica.</p>
      </section>
    </div>
  );
}
