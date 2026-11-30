"use client";
import { useTransition } from "react";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { ActionForm, SubmitButton } from "@/components/community/action-form";
import { deleteWearLog, logWear } from "@/server/actions/wear-log";
import { OCCASIONS, TIME_OF_DAY } from "@/lib/taxonomy";

export function WearLogForm({ perfumes }: { perfumes: { id: string; label: string }[] }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ActionForm action={logWear} resetOnSuccess className="space-y-4 rounded-lg border bg-card p-5">
      <div className="space-y-1.5">
        <Label htmlFor="perfumeId">Parfum</Label>
        <Select id="perfumeId" name="perfumeId" required>{perfumes.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5"><Label htmlFor="wornAt">Date</Label><Input id="wornAt" name="wornAt" type="date" defaultValue={today} /></div>
        <div className="space-y-1.5">
          <Label htmlFor="timeOfDay">Moment</Label>
          <Select id="timeOfDay" name="timeOfDay" defaultValue=""><option value="">—</option>{TIME_OF_DAY.map((t) => <option key={t.value} value={t.value}>{t.name}</option>)}</Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="occasion">Occasion</Label>
          <Select id="occasion" name="occasion" defaultValue=""><option value="">—</option>{OCCASIONS.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="weather">Météo</Label>
          <Select id="weather" name="weather" defaultValue="">
            <option value="">—</option><option value="sunny">Ensoleillé</option><option value="cloudy">Nuageux</option><option value="rainy">Pluie</option><option value="snowy">Neige</option><option value="windy">Vent</option>
          </Select>
        </div>
        <div className="space-y-1.5"><Label htmlFor="temperatureC">Température (°C)</Label><Input id="temperatureC" name="temperatureC" type="number" step="1" min={-40} max={55} /></div>
        <div className="space-y-1.5"><Label htmlFor="sprays">Pulvérisations</Label><Input id="sprays" name="sprays" type="number" min={0} max={30} /></div>
        <div className="col-span-2 space-y-1.5"><Label htmlFor="rating">Note personnelle (1–10)</Label><Input id="rating" name="rating" type="number" min={1} max={10} /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="feeling">Ressenti</Label><Textarea id="feeling" name="feeling" maxLength={500} placeholder="Compliments, tenue, ce qui a plu…" /></div>
      <SubmitButton>Enregistrer le port</SubmitButton>
    </ActionForm>
  );
}

export function DeleteWearButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(async () => void (await deleteWearLog(id)))} className="mt-2 text-xs text-muted-foreground hover:text-destructive">
      Supprimer
    </button>
  );
}
