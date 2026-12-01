import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, LayoutGrid, Lightbulb, List, Plus, Sparkles } from "lucide-react";
import { requireUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getComplementaryCandidates, getUserCollection } from "@/lib/services/perfume-service";
import { collectionInsights, collectionStats } from "@/lib/domain/collection-stats";
import { concentrationName, NOT_PROVIDED, SEASONS } from "@/lib/taxonomy";
import { mainAccords } from "@/lib/domain/profile";
import { cn } from "@/lib/utils";
import { PerfumeCard } from "@/components/perfume/perfume-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Ma collection" };
export const dynamic = "force-dynamic";

export default async function CollectionPage({ searchParams }: { searchParams: { vue?: string } }) {
  const userId = await requireUserId("/collection");
  const view = searchParams.vue === "liste" ? "list" : "grid";
  const [items, catalog, wearGroups] = await Promise.all([
    getUserCollection(userId),
    getComplementaryCandidates(),
    prisma.wearLog.groupBy({ by: ["perfumeId"], where: { userId }, _count: true }),
  ]);
  const collection = items.map((i) => i.perfume);
  const idToSlug = new Map(items.map((i) => [i.item.perfumeId, i.perfume.slug]));
  const wears = wearGroups.map((w) => ({ slug: idToSlug.get(w.perfumeId) ?? "", count: w._count })).filter((w) => w.slug);
  const stats = collectionStats(collection, wears);
  const insights = collectionInsights(collection, catalog);
  const maxSeason = Math.max(1, ...Object.values(stats.bySeason));

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title mt-2">Ma collection</h1>
          <p className="mt-2 text-muted-foreground">{stats.total} parfum{stats.total > 1 ? "s" : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href="/recommandation"><Sparkles /> Quel parfum aujourd’hui ?</Link></Button>
          <Button asChild><Link href="/collection/ajouter"><Plus /> Ajouter manuellement</Link></Button>
        </div>
      </header>

      {insights.length > 0 && (
        <section aria-label="Alertes intelligentes" className="grid gap-3 md:grid-cols-2">
          {insights.map((ins, i) => (
            <div key={i} className={cn("flex items-start gap-3 rounded-lg border p-4", ins.kind === "warning" ? "border-amber-500/30 bg-amber-500/5" : ins.kind === "suggestion" ? "border-gold/40 bg-gold/5" : "bg-card")}>
              {ins.kind === "warning" ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /> : <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" />}
              <p className="text-sm">
                {ins.message}{" "}
                {ins.perfumeSlug && <Link href={`/parfum/${ins.perfumeSlug}`} className="text-gold hover:underline">Voir</Link>}
              </p>
            </div>
          ))}
        </section>
      )}

      {stats.total > 0 && (
        <section aria-label="Statistiques" className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader><CardTitle>Saisons</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {SEASONS.map((s) => (
                <div key={s.slug} className="flex items-center gap-2 text-sm">
                  <span className="w-20 text-muted-foreground">{s.name}</span>
                  <div className="h-1.5 flex-1 rounded-full bg-secondary"><div className="h-full rounded-full bg-gold" style={{ width: `${(stats.bySeason[s.slug] / maxSeason) * 100}%` }} /></div>
                  <span className="w-5 text-right">{stats.bySeason[s.slug]}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Familles dominantes</CardTitle></CardHeader>
            <CardContent>
              <ol className="space-y-1 text-sm">
                {stats.families.slice(0, 5).map((f) => <li key={f.key} className="flex justify-between"><span>{f.label}</span><span className="text-muted-foreground">{f.count}</span></li>)}
              </ol>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Notes dominantes</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {stats.notes.slice(0, 8).map((n) => (
                <Link key={n.key} href={`/recherche?note=${n.key}`} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs hover:text-gold">{n.label} · {n.count}</Link>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Les plus portés</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {stats.mostWorn.length ? (
                <ol className="space-y-1">
                  {stats.mostWorn.map((m) => <li key={m.perfume.slug} className="flex justify-between gap-2"><Link href={`/parfum/${m.perfume.slug}`} className="truncate hover:text-gold">{m.perfume.name}</Link><span className="text-muted-foreground">{m.count}×</span></li>)}
                </ol>
              ) : <p className="text-muted-foreground">Aucun port enregistré.</p>}
              <p className="text-xs text-muted-foreground">
                Jamais portés : {stats.neverWorn.length ? stats.neverWorn.map((p) => p.name).join(", ") : "aucun"}
              </p>
            </CardContent>
          </Card>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-light">Mes flacons</h2>
          <div className="flex rounded-full border p-1" role="group" aria-label="Affichage">
            <Link href="/collection" aria-label="Vue grille" aria-current={view === "grid"} className={cn("inline-flex h-10 w-10 items-center justify-center rounded-full", view === "grid" && "bg-secondary text-gold")}><LayoutGrid className="h-4 w-4" /></Link>
            <Link href="/collection?vue=liste" aria-label="Vue liste" aria-current={view === "list"} className={cn("inline-flex h-10 w-10 items-center justify-center rounded-full", view === "list" && "bg-secondary text-gold")}><List className="h-4 w-4" /></Link>
          </div>
        </div>
        {collection.length === 0 ? (
          <div className="rounded-lg border border-dashed p-10 text-center">
            <p className="text-muted-foreground">Ta collection est vide.</p>
            <Button asChild className="mt-4"><Link href="/recherche">Trouver mes parfums</Link></Button>
          </div>
        ) : view === "grid" ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {collection.map((p) => (
              <PerfumeCard key={p.slug} perfume={p} footer={<p className="text-xs text-muted-foreground">Porté {wears.find((w) => w.slug === p.slug)?.count ?? 0}×</p>} />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-secondary/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr><th className="p-3">Parfum</th><th className="p-3">Concentration</th><th className="p-3">Famille</th><th className="p-3">Accords</th><th className="p-3 text-right">Ports</th></tr>
              </thead>
              <tbody className="divide-y">
                {collection.map((p) => (
                  <tr key={p.slug} className="hover:bg-secondary/30">
                    <td className="p-3"><Link href={`/parfum/${p.slug}`} className="hover:text-gold"><span className="block text-xs text-gold">{p.brand.name}</span>{p.name}</Link></td>
                    <td className="p-3 text-muted-foreground">{concentrationName(p.concentration)}</td>
                    <td className="p-3 text-muted-foreground">{p.family?.name ?? NOT_PROVIDED}</td>
                    <td className="p-3 text-muted-foreground">{mainAccords(p, 3).map((a) => a.name).join(", ") || NOT_PROVIDED}</td>
                    <td className="p-3 text-right">{wears.find((w) => w.slug === p.slug)?.count ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="text-xs text-muted-foreground">Données inspirées de Fragrantica.</p>
    </div>
  );
}
