import type { Metadata } from "next";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCatalog } from "@/lib/services/perfume-service";
import { comparePerfumes } from "@/lib/domain/comparison";
import { mainAccords, suitedSeasons } from "@/lib/domain/profile";
import {
  concentrationName, LONGEVITY_SCALE, NOT_PROVIDED, occasionName, PROJECTION_SCALE, scaleLabel, seasonName, SILLAGE_SCALE,
} from "@/lib/taxonomy";
import { cn, formatEur } from "@/lib/utils";
import { BottleArt } from "@/components/perfume/bottle-art";
import { ComparePicker } from "@/components/compare/compare-picker";

export const metadata: Metadata = { title: "Comparateur" };
export const dynamic = "force-dynamic";

export default async function ComparePage({ searchParams }: { searchParams: { p?: string } }) {
  const catalog = await getCatalog();
  const slugs = [...new Set((searchParams.p ?? "").split(",").filter(Boolean))].slice(0, 4);
  const list = slugs.map((s) => catalog.find((p) => p.slug === s)).filter((p): p is NonNullable<typeof p> => !!p);
  const result = list.length >= 2 ? comparePerfumes(list) : null;
  const ratings = await prisma.review.groupBy({ by: ["perfumeId"], _avg: { rating: true }, _count: true, where: { perfume: { slug: { in: slugs } } } });
  const idBySlug = new Map((await prisma.perfume.findMany({ where: { slug: { in: slugs } }, select: { id: true, slug: true } })).map((p) => [p.slug, p.id]));
  const ratingOf = (slug: string) => ratings.find((r) => r.perfumeId === idBySlug.get(slug));

  const rows: { label: string; render: (p: (typeof list)[number]) => React.ReactNode; winner?: string }[] = [
    { label: "Concentration · année", render: (p) => `${concentrationName(p.concentration)} · ${p.year ?? NOT_PROVIDED}` },
    { label: "Famille", render: (p) => p.family?.name ?? NOT_PROVIDED },
    { label: "Notes de tête", render: (p) => p.notes.top.map((n) => n.name).join(", ") || NOT_PROVIDED },
    { label: "Notes de cœur", render: (p) => p.notes.heart.map((n) => n.name).join(", ") || NOT_PROVIDED },
    { label: "Notes de fond", render: (p) => p.notes.base.map((n) => n.name).join(", ") || NOT_PROVIDED },
    { label: "Accords", render: (p) => mainAccords(p, 5).map((a) => a.name).join(", ") || NOT_PROVIDED },
    { label: "Saisons", render: (p) => { const s = suitedSeasons(p); return s.length === 4 ? "Toutes saisons" : s.map(seasonName).join(", ") || NOT_PROVIDED; } },
    { label: "Occasions", render: (p) => Object.entries(p.occasions).filter(([, v]) => (v ?? 0) >= 70).map(([k]) => occasionName(k)).join(", ") || NOT_PROVIDED },
    { label: "Projection", render: (p) => scaleLabel(PROJECTION_SCALE, p.projection), winner: "Lequel projette le plus ?" },
    { label: "Longévité", render: (p) => scaleLabel(LONGEVITY_SCALE, p.longevity), winner: "Lequel tient le plus longtemps ?" },
    { label: "Sillage", render: (p) => scaleLabel(SILLAGE_SCALE, p.sillage) },
    { label: "Prix indicatif", render: (p) => (p.price ? `${formatEur(p.price.eur)} / ${p.price.volumeMl} ml` : NOT_PROVIDED), winner: "Lequel est le moins cher (au ml) ?" },
    { label: "Note Scentbase", render: (p) => { const r = ratingOf(p.slug); return r?._count ? `${r._avg.rating!.toFixed(1)}/10 (${r._count})` : NOT_PROVIDED; } },
    { label: "Note Fragrantica", render: (p) => (p.rating != null ? `${p.rating}/10` : NOT_PROVIDED) },
  ];
  const winnerOf = (q?: string) => (q ? result?.highlights.find((h) => h.question === q)?.winnerSlug : null);

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Côte à côte</p>
        <h1 className="page-title mt-2">Comparateur</h1>
        <p className="mt-2 text-muted-foreground">Choisis de 2 à 4 parfums.</p>
      </header>
      <ComparePicker options={catalog.map((p) => ({ slug: p.slug, label: `${p.brand.name} ${p.name}` }))} selected={list.map((p) => p.slug)} />

      {!result ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">Ajoute au moins deux parfums pour lancer la comparaison.</p>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Différences clés">
            {result.highlights.map((h) => (
              <div key={h.question} className="rounded-lg border bg-card p-4">
                <p className="text-sm text-muted-foreground">{h.question}</p>
                <p className="mt-1 flex items-center gap-2 font-serif text-lg">
                  {h.winnerName ? <><Trophy className="h-4 w-4 text-gold" /> {h.winnerName}</> : <span className="text-muted-foreground">Égalité / non renseigné</span>}
                </p>
              </div>
            ))}
          </section>

          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[640px] table-fixed text-sm">
              <thead>
                <tr className="border-b">
                  <th className="w-36 p-3" />
                  {list.map((p) => (
                    <th key={p.slug} className="p-3 text-left align-bottom font-normal">
                      <div className="mb-2 h-20 w-14"><BottleArt perfume={p} /></div>
                      <span className="eyebrow block">{p.brand.name}</span>
                      <Link href={`/parfum/${p.slug}`} className="font-serif text-lg hover:text-gold">{p.name}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr>
                  <th className="p-3 text-left text-xs font-normal uppercase tracking-wider text-muted-foreground">Indices</th>
                  {result.indices.map((i) => (
                    <td key={i.slug} className="p-3 text-xs text-muted-foreground">Estival {i.summer} · Gourmand {i.gourmand} · Polyvalent {i.versatility}</td>
                  ))}
                </tr>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th className="p-3 text-left text-xs font-normal uppercase tracking-wider text-muted-foreground">{r.label}</th>
                    {list.map((p) => (
                      <td key={p.slug} className={cn("p-3 align-top", winnerOf(r.winner) === p.slug && "text-gold")}>{r.render(p)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.commonAccords.length > 0 && (
            <p className="text-sm text-muted-foreground">Accords communs : {result.commonAccords.map((a) => list[0].accords.find((x) => x.slug === a)?.name ?? a).join(", ")}</p>
          )}
        </>
      )}
      <p className="text-xs text-muted-foreground">Données inspirées de Fragrantica.</p>
    </div>
  );
}
