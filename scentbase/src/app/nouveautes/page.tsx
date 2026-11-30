import type { Metadata } from "next";
import { getNewReleases } from "@/lib/services/perfume-service";
import { PerfumeGrid } from "@/components/perfume/perfume-card";

export const metadata: Metadata = { title: "Nouveautés" };
export const dynamic = "force-dynamic";

export default async function NewPage() {
  const perfumes = await getNewReleases(24);
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Par année de sortie</p>
        <h1 className="page-title mt-2">Nouveautés</h1>
        <p className="mt-2 text-muted-foreground">Les parfums dont l’année de sortie n’est pas renseignée n’apparaissent pas ici.</p>
      </header>
      <PerfumeGrid perfumes={perfumes} />
      <p className="text-xs text-muted-foreground">Données inspirées de Fragrantica.</p>
    </div>
  );
}
