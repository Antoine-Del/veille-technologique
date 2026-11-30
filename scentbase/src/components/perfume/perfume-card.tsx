import Link from "next/link";
import type { NormalizedPerfume } from "@/lib/fragrance-data-provider/types";
import { concentrationName, NOT_PROVIDED, seasonName } from "@/lib/taxonomy";
import { suitedSeasons, mainAccords } from "@/lib/domain/profile";
import { cn } from "@/lib/utils";
import { BottleArt } from "./bottle-art";

export function PerfumeCard({ perfume, footer, className }: { perfume: NormalizedPerfume; footer?: React.ReactNode; className?: string }) {
  const seasons = suitedSeasons(perfume, 70);
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-lg border bg-card transition hover:border-gold/50", className)}>
      <Link href={`/parfum/${perfume.slug}`} className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div className="relative flex aspect-[4/3] items-center justify-center bg-gradient-to-b from-secondary/60 to-card p-4">
          <BottleArt perfume={perfume} className="h-full w-auto transition duration-500 group-hover:scale-105" />
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <p className="eyebrow">{perfume.brand.name}</p>
          <h3 className="font-serif text-lg leading-snug">{perfume.name}</h3>
          <p className="text-xs text-muted-foreground">
            {perfume.year ?? NOT_PROVIDED} · {concentrationName(perfume.concentration)}
          </p>
          <div className="mt-auto flex flex-wrap gap-1 pt-2">
            {mainAccords(perfume, 3).map((a) => (
              <span key={a.slug} className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">
                {a.name}
              </span>
            ))}
          </div>
          {seasons.length > 0 && (
            <p className="text-[11px] text-muted-foreground">{seasons.length === 4 ? "Toutes saisons" : seasons.map(seasonName).join(" · ")}</p>
          )}
        </div>
      </Link>
      {footer && <div className="border-t p-3">{footer}</div>}
    </article>
  );
}

export function PerfumeGrid({ perfumes, empty = "Aucun parfum." }: { perfumes: NormalizedPerfume[]; empty?: string }) {
  if (!perfumes.length) return <p className="py-10 text-center text-muted-foreground">{empty}</p>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {perfumes.map((p) => (
        <PerfumeCard key={p.slug} perfume={p} />
      ))}
    </div>
  );
}
