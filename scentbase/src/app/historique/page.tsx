import type { Metadata } from "next";
import Link from "next/link";
import { Cloud, CloudRain, Snowflake, Sun, Wind } from "lucide-react";
import { requireUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { occasionName, timeOfDayName } from "@/lib/taxonomy";
import { WearLogForm, DeleteWearButton } from "@/components/collection/wear-log-form";

export const metadata: Metadata = { title: "Historique de port" };
export const dynamic = "force-dynamic";

const WEATHER: Record<string, { label: string; Icon: typeof Sun }> = {
  sunny: { label: "Ensoleillé", Icon: Sun },
  cloudy: { label: "Nuageux", Icon: Cloud },
  rainy: { label: "Pluie", Icon: CloudRain },
  snowy: { label: "Neige", Icon: Snowflake },
  windy: { label: "Vent", Icon: Wind },
};

export default async function HistoryPage() {
  const userId = await requireUserId("/historique");
  const [logs, owned] = await Promise.all([
    prisma.wearLog.findMany({ where: { userId }, include: { perfume: { include: { brand: true } }, occasion: true }, orderBy: { wornAt: "desc" }, take: 100 }),
    prisma.collectionItem.findMany({ where: { userId }, include: { perfume: { include: { brand: true } } }, orderBy: { perfume: { name: "asc" } } }),
  ]);
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-4">
        <h1 className="page-title">Historique de port</h1>
        {owned.length ? (
          <WearLogForm perfumes={owned.map((o) => ({ id: o.perfumeId, label: `${o.perfume.brand.name} — ${o.perfume.name}` }))} />
        ) : (
          <p className="text-muted-foreground">Ajoute des parfums à ta <Link href="/collection" className="text-gold">collection</Link> pour tenir ton journal.</p>
        )}
      </div>
      <ol className="space-y-3" aria-label="Ports enregistrés">
        {logs.length === 0 && <li className="text-muted-foreground">Aucun port enregistré.</li>}
        {logs.map((l) => (
          <li key={l.id} className="rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">{formatDate(l.wornAt)}{l.timeOfDay ? ` · ${timeOfDayName(l.timeOfDay)}` : ""}</p>
                <Link href={`/parfum/${l.perfume.slug}`} className="font-serif text-lg hover:text-gold">{l.perfume.brand.name} {l.perfume.name}</Link>
              </div>
              {l.rating != null && <span className="font-serif text-xl text-gold">{l.rating}/10</span>}
            </div>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {l.occasion && <span>{occasionName(l.occasion.slug)}</span>}
              {l.weather && WEATHER[l.weather] && (() => { const W = WEATHER[l.weather!]; return <span className="inline-flex items-center gap-1"><W.Icon aria-hidden className="h-3.5 w-3.5" />{W.label}</span>; })()}
              {l.temperatureC != null && <span>{l.temperatureC} °C</span>}
              {l.sprays != null && <span>{l.sprays} pulvérisation{l.sprays > 1 ? "s" : ""}</span>}
            </p>
            {l.feeling && <p className="mt-2 text-sm">{l.feeling}</p>}
            <DeleteWearButton id={l.id} />
          </li>
        ))}
      </ol>
    </div>
  );
}
