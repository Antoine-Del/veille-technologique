import type { NormalizedPerfume } from "@/lib/fragrance-data-provider/types";
import { ACCORDS, NOT_PROVIDED } from "@/lib/taxonomy";

export function AccordBars({ accords }: { accords: NormalizedPerfume["accords"] }) {
  if (!accords.length) return <p className="text-muted-foreground">{NOT_PROVIDED}</p>;
  const sorted = [...accords].sort((a, b) => b.strength - a.strength);
  return (
    <ul className="space-y-1.5" aria-label="Accords principaux">
      {sorted.map((a) => {
        const color = ACCORDS.find((x) => x.slug === a.slug)?.color ?? "#888";
        return (
          <li key={a.slug} className="relative h-7 overflow-hidden rounded-md bg-secondary/50">
            <div className="absolute inset-y-0 left-0 rounded-md" style={{ width: `${a.strength}%`, background: color, opacity: 0.75 }} />
            <span className="relative z-10 flex h-full items-center px-3 text-xs font-medium text-white mix-blend-normal [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">
              {a.name}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
