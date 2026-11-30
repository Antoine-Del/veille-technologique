import { ExternalLink, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  source: { name: string; url: string | null; fetchedAt: string | null; verified: boolean };
  className?: string;
  compact?: boolean;
}

/** Mention de source obligatoire sur toute donnée issue de Fragrantica */
export function SourceAttribution({ source, className, compact }: Props) {
  const fromFragrantica = source.name === "Fragrantica";
  return (
    <p className={cn("flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground", className)}>
      <Info className="h-3.5 w-3.5 text-gold" aria-hidden />
      {fromFragrantica ? "Données inspirées de Fragrantica" : `Source : ${source.name}`}
      {!source.verified && <span className="text-amber-600 dark:text-amber-300">· à vérifier sur la source</span>}
      {!compact && source.fetchedAt && <span>· récupéré le {new Date(source.fetchedAt).toLocaleDateString("fr-FR")}</span>}
      {!compact && source.url && (
        <a href={source.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-gold hover:underline">
          voir la source <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </p>
  );
}
