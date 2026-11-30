import { NOT_PROVIDED, scaleLabel } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

/** Échelle 1 → 5 claire : cinq segments + libellé */
export function ScaleMeter({ label, value, scale, className }: { label: string; value: number | null; scale: string[]; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
        <span className={cn("text-sm", value == null && "text-muted-foreground")}>{value == null ? NOT_PROVIDED : scaleLabel(scale, value)}</span>
      </div>
      <div className="flex gap-1" role="meter" aria-label={label} aria-valuemin={1} aria-valuemax={5} aria-valuenow={value ?? undefined}>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full", value != null && i <= value ? "bg-gold" : "bg-secondary")} />
        ))}
      </div>
    </div>
  );
}

/** Barre 0 → 100 (saisons, occasions) */
export function ScoreBar({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 text-sm text-muted-foreground sm:w-36">{label}</span>
      <div className="h-1.5 flex-1 rounded-full bg-secondary">
        {value != null && <div className="h-full rounded-full bg-gold/80" style={{ width: `${value}%` }} />}
      </div>
      <span className="w-20 text-right text-xs text-muted-foreground">{value == null ? NOT_PROVIDED : value >= 75 ? "Idéal" : value >= 50 ? "Adapté" : value >= 25 ? "Possible" : "Déconseillé"}</span>
    </div>
  );
}
