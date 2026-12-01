import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUserId } from "@/lib/auth";
import { getComplementaryCandidates, getUserCollection } from "@/lib/services/perfume-service";
import { findComplementary } from "@/lib/domain/similarity";
import { seasonName } from "@/lib/taxonomy";
import { PerfumeCard } from "@/components/perfume/perfume-card";

export const metadata: Metadata = { title: "Parfums complémentaires" };
export const dynamic = "force-dynamic";

export default async function ComplementaryPage() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return (
      <div className="py-16 text-center">
        <h1 className="page-title">Parfums complémentaires</h1>
        <p className="mt-4 text-muted-foreground"><Link href="/connexion?callbackUrl=/complementaires" className="text-gold">Connecte-toi</Link> pour analyser ta collection.</p>
      </div>
    );
  }
  const [collection, catalog] = await Promise.all([getUserCollection(userId), getComplementaryCandidates()]);
  const results = findComplementary(collection.map((c) => c.perfume), catalog, 12);
  return (
    <div className="space-y-8">
      <header>
        <h1 className="page-title mt-2">Parfums complémentaires</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Des parfums qui ne ressemblent pas trop aux tiens, mais qui couvrent des saisons ou des familles absentes de ta collection.
        </p>
      </header>
      {results.length === 0 ? (
        <p className="text-muted-foreground">Ta collection est déjà bien équilibrée au regard de la base actuelle.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {results.map((r) => (
            <PerfumeCard
              key={r.perfume.slug}
              perfume={r.perfume}
              footer={
                <p className="text-xs text-muted-foreground">
                  {r.fillsSeasons.length > 0 && <>Comble : {r.fillsSeasons.map(seasonName).join(", ")}. </>}
                  {r.newFamily && "Nouvelle famille. "}
                  {r.newAccord && `Nouvel accord dominant : ${r.newAccord.toLowerCase()}. `}
                  Proximité max. {Math.round(r.maxSimilarity * 100)}%
                </p>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
