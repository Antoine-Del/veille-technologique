import Link from "next/link";
import type { NormalizedPerfume } from "@/lib/fragrance-data-provider/types";
import { concentrationName, NOT_PROVIDED, seasonName } from "@/lib/taxonomy";
import { suitedSeasons, mainAccords } from "@/lib/domain/profile";
import { cn } from "@/lib/utils";
import { PerfumeImage } from "./perfume-image";

export function PerfumeCard({ perfume, footer, className }: { perfume: NormalizedPerfume; footer?: React.ReactNode; className?: string }) {
  const seasons = suitedSeasons(perfume, 70);
  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-lg border bg-card transition-[border-color,box-shadow] duration-300 ease-out hover:border-gold/50 hover:shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)]",
        className,
      )}
    >
      <Link href={`/parfum/${perfume.slug}`} className="flex flex-1 flex-col rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
        <PerfumeImage
          perfume={perfume}
          className="aspect-[4/5] [&_img]:transition-transform [&_img]:duration-500 [&_img]:ease-out group-hover:[&_img]:scale-[1.04]"
        />
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <p className="brand-label">{perfume.brand.name}</p>
          <h3 className="text-balance font-serif text-xl leading-tight">{perfume.name}</h3>
          <p className="text-xs text-muted-foreground">
            {perfume.year ?? NOT_PROVIDED} · {concentrationName(perfume.concentration)}
          </p>
          <ul className="mt-auto flex flex-wrap gap-1 pt-3" aria-label="Accords principaux">
            {mainAccords(perfume, 3).map((a) => (
              <li key={a.slug} className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                {a.name}
              </li>
            ))}
          </ul>
          {seasons.length > 0 && (
            <p className="text-xs text-muted-foreground">{seasons.length === 4 ? "Toutes saisons" : seasons.map(seasonName).join(" · ")}</p>
          )}
        </div>
      </Link>
      {footer && <div className="border-t px-4 py-3">{footer}</div>}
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
