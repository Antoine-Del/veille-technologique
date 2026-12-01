"use client";
import { useState } from "react";
import type { NormalizedPerfume } from "@/lib/fragrance-data-provider/types";
import { cn } from "@/lib/utils";
import { BottleArt } from "./bottle-art";

type P = Pick<NormalizedPerfume, "slug" | "name" | "accords" | "image" | "brand">;

/**
 * Photo du flacon posée sur un fond ivoire (les packshots sont sur fond blanc :
 * `mix-blend-multiply` les fond dans le support). Lien externe jamais copié ;
 * repli sur l'illustration générée si l'image manque ou ne charge pas.
 */
export function PerfumeImage({
  perfume,
  className,
  priority,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  showCredit,
}: {
  perfume: P;
  className?: string;
  priority?: boolean;
  sizes?: string;
  showCredit?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const photo = perfume.image && !failed ? perfume.image : null;

  return (
    <figure className={cn("relative isolate overflow-hidden", photo ? "bg-ivory" : "bg-gradient-to-b from-secondary/70 to-card", className)}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo.url}
          alt={`Flacon de ${perfume.brand.name} ${perfume.name}`}
          width={375}
          height={500}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-contain p-[8%] mix-blend-multiply"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-[12%]">
          <BottleArt perfume={perfume} />
        </div>
      )}
      {photo && showCredit && (
        <figcaption className="absolute bottom-2 right-3 text-xs text-ivory-foreground/60">Photo : {photo.credit}</figcaption>
      )}
    </figure>
  );
}
