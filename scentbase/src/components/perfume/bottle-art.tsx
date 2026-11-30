import type { NormalizedPerfume } from "@/lib/fragrance-data-provider/types";
import { ACCORDS } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

/**
 * Illustration générée (aucune image tierce) : un flacon teinté par les deux accords dominants.
 */
export function BottleArt({ perfume, className }: { perfume: Pick<NormalizedPerfume, "slug" | "accords" | "name">; className?: string }) {
  const [a, b] = [...perfume.accords].sort((x, y) => y.strength - x.strength);
  const c1 = ACCORDS.find((x) => x.slug === a?.slug)?.color ?? "#c8a96a";
  const c2 = ACCORDS.find((x) => x.slug === b?.slug)?.color ?? "#3a3a3f";
  const id = `g-${perfume.slug}`;
  // Variation déterministe de la forme
  const seed = [...perfume.slug].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const shoulder = 18 + (seed % 3) * 6;
  const width = 64 + (seed % 4) * 6;
  const x = (120 - width) / 2;
  return (
    <svg viewBox="0 0 120 160" className={cn("h-full w-full", className)} role="img" aria-label={`Illustration du flacon ${perfume.name}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c1} stopOpacity="0.85" />
          <stop offset="100%" stopColor={c2} stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="50%" stopColor="#fff" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="50" y="14" width="20" height="20" rx="3" fill="hsl(var(--gold))" opacity="0.85" />
      <rect x="54" y="34" width="12" height="10" fill="hsl(var(--gold))" opacity="0.5" />
      <rect x={x} y={44} width={width} height={104} rx={shoulder} fill={`url(#${id})`} stroke="hsl(var(--gold))" strokeOpacity="0.35" />
      <rect x={x + 8} y={52} width={10} height={88} rx={5} fill={`url(#${id}-shine)`} />
      <line x1={x + 14} x2={x + width - 14} y1={104} y2={104} stroke="hsl(var(--foreground))" strokeOpacity="0.25" />
    </svg>
  );
}
