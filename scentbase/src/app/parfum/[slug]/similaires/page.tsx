import Link from "next/link";
import { notFound } from "next/navigation";
import { getPerfumesBySlugs, getSimilarityCandidates } from "@/lib/services/perfume-service";
import { findSimilar } from "@/lib/domain/similarity";
import { PerfumeCard } from "@/components/perfume/perfume-card";

export const dynamic = "force-dynamic";

export default async function SimilarPage({ params }: { params: { slug: string } }) {
  const [target] = await getPerfumesBySlugs([params.slug]);
  if (!target) notFound();
  const results = findSimilar(target, await getSimilarityCandidates(target, 1500), 24, 0.25);
  return (
    <div className="space-y-8">
      <header>
        <Link href={`/parfum/${target.slug}`} className="text-sm text-gold hover:underline">← {target.brand.name} {target.name}</Link>
        <h1 className="page-title mt-3">Parfums similaires</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Le score de similarité tient compte des notes (le fond compte davantage), des accords, de la famille olfactive et des saisons.
        </p>
      </header>
      {results.length === 0 ? (
        <p className="text-muted-foreground">Aucun parfum assez proche dans la base.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {results.map((r) => (
            <PerfumeCard
              key={r.perfume.slug}
              perfume={r.perfume}
              footer={
                <div className="space-y-1 text-xs text-muted-foreground">
                  <p className="text-gold">{Math.round(r.score * 100)}% de similarité</p>
                  {r.sharedNotes.length > 0 && <p>Notes communes : {r.sharedNotes.slice(0, 4).join(", ")}</p>}
                </div>
              }
            />
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">Données : Fragrantica et Parfumo.</p>
    </div>
  );
}
