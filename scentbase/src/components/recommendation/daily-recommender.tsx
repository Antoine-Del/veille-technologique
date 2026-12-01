"use client";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useFormState, useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { PerfumeImage } from "@/components/perfume/perfume-image";
import { getDailyRecommendation, type DailyResult } from "@/server/actions/recommendation";
import type { ActionResult } from "@/server/actions/helpers";
import { OCCASIONS, TIME_OF_DAY } from "@/lib/taxonomy";

const MOODS = [["fresh", "Fraîcheur"], ["energetic", "Énergique"], ["relaxed", "Détendu"], ["confident", "Confiant"], ["seductive", "Séducteur"], ["cozy", "Cocooning"]];
const DRESS = [["casual", "Décontracté"], ["smart-casual", "Smart casual"], ["formal", "Habillé / formel"], ["sport", "Sportswear"]];
const WEATHER: Record<string, string> = { sunny: "ensoleillé", cloudy: "nuageux", rainy: "pluvieux", snowy: "neigeux", windy: "venteux" };

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button size="lg" type="submit" disabled={pending} className="w-full sm:w-auto">
      <Sparkles /> {pending ? "Analyse…" : "Quel parfum porter aujourd’hui ?"}
    </Button>
  );
}

export function DailyRecommender({ defaultCity, collectionSize, weatherEnabled }: { defaultCity: string; collectionSize: number; weatherEnabled: boolean }) {
  const [state, action] = useFormState(getDailyRecommendation, null as ActionResult<DailyResult> | null);

  if (collectionSize === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="text-muted-foreground">Ajoute d’abord des parfums à ta collection.</p>
        <Button asChild className="mt-4"><Link href="/recherche">Explorer</Link></Button>
      </div>
    );
  }

  const data = state?.ok ? state.data : null;
  return (
    <div className="space-y-10">
      <form action={action} className="space-y-5 rounded-2xl border bg-card p-5 sm:p-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {weatherEnabled && (
            <div className="space-y-1.5"><Label htmlFor="city">Ville (météo auto)</Label><Input id="city" name="city" defaultValue={defaultCity} placeholder="Paris" /></div>
          )}
          <div className="space-y-1.5"><Label htmlFor="temperatureC">Température (°C)</Label><Input id="temperatureC" name="temperatureC" type="number" min={-40} max={55} placeholder={weatherEnabled ? "auto" : "ex. 22"} /></div>
          <div className="space-y-1.5">
            <Label htmlFor="weather">Météo</Label>
            <Select id="weather" name="weather" defaultValue=""><option value="">{weatherEnabled ? "Auto" : "—"}</option>{Object.entries(WEATHER).map(([k, v]) => <option key={k} value={k}>{v[0].toUpperCase() + v.slice(1)}</option>)}</Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="occasion">Occasion</Label>
            <Select id="occasion" name="occasion" defaultValue=""><option value="">Peu importe</option>{OCCASIONS.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="timeOfDay">Moment</Label>
            <Select id="timeOfDay" name="timeOfDay" defaultValue=""><option value="">Maintenant</option>{TIME_OF_DAY.map((t) => <option key={t.value} value={t.value}>{t.name}</option>)}</Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mood">Humeur</Label>
            <Select id="mood" name="mood" defaultValue=""><option value="">—</option>{MOODS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dressCode">Dress code</Label>
            <Select id="dressCode" name="dressCode" defaultValue=""><option value="">—</option>{DRESS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" name="allowHeavy" className="accent-[hsl(var(--gold))]" />
          Je veux un parfum lourd (vanillé, cuiré…) même s’il fait très chaud
        </label>
        <Submit />
        {state && !state.ok && <p className="text-sm text-destructive" role="alert">{state.error}</p>}
      </form>

      {data && (
        <section aria-live="polite" className="space-y-6">
          <p className="text-center text-sm text-muted-foreground">
            {data.context.temperatureC != null ? `${data.context.temperatureC} °C` : "Température inconnue (saison du mois utilisée)"}
            {data.context.weather && ` · ${WEATHER[data.context.weather]}`}
            {data.context.detected && data.context.city && ` · météo détectée pour ${data.context.city}`}
          </p>
          <ol className="grid gap-4 md:grid-cols-3">
            {data.recommendations.map((r, i) => (
              <li key={r.perfume.slug} className="flex flex-col overflow-hidden rounded-2xl border bg-card p-5 data-[first=true]:border-gold/60" data-first={i === 0}>
                <PerfumeImage perfume={r.perfume} className="-mx-5 -mt-5 mb-4 aspect-[4/3]" sizes="(min-width: 768px) 33vw, 100vw" />
                <span className="sr-only">Choix numéro {i + 1}</span>
                <p className="brand-label">{r.perfume.brand.name}</p>
                <Link href={`/parfum/${r.perfume.slug}`} className="font-serif text-xl hover:text-gold">{r.perfume.name}</Link>
                <p className="mt-3 text-sm leading-relaxed text-foreground/85" data-testid="explanation">{r.explanation}</p>
                {r.reasons.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{r.reasons.join(" · ")}</p>}
              </li>
            ))}
          </ol>
          {data.excluded.length > 0 && (
            <details className="rounded-lg border p-4 text-sm">
              <summary className="cursor-pointer text-muted-foreground">{data.excluded.length} parfum(s) écarté(s) à cause de la chaleur</summary>
              <ul className="mt-3 space-y-1">{data.excluded.map((e) => <li key={e.perfume.slug}><span className="text-foreground">{e.perfume.name}</span> : {e.reason}</li>)}</ul>
            </details>
          )}
        </section>
      )}
    </div>
  );
}
