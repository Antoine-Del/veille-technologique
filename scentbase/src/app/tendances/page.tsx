import type { Metadata } from "next";
import { getTrending } from "@/lib/services/perfume-service";
import { PerfumeCard } from "@/components/perfume/perfume-card";

export const metadata: Metadata = { title: "Tendances" };
export const dynamic = "force-dynamic";

export default async function TrendsPage() {
  const trending = await getTrending(16);
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">30 derniers jours</p>
        <h1 className="page-title mt-2">Tendances</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">Parfums les plus portés, ajoutés en collection ou en wishlist par la communauté Scentbase.</p>
      </header>
      {trending.length === 0 ? (
        <p className="text-muted-foreground">Pas encore assez d’activité pour établir des tendances.</p>
      ) : (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {trending.map((t, i) => (
            <li key={t.perfume.slug}><PerfumeCard perfume={t.perfume} footer={<p className="text-xs text-muted-foreground"><span className="text-gold">#{i + 1}</span> · score d’activité {t.score}</p>} /></li>
          ))}
        </ol>
      )}
    </div>
  );
}
