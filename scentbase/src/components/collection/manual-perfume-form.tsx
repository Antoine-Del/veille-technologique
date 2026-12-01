"use client";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { ActionForm, SubmitButton } from "@/components/community/action-form";
import { addManualPerfume } from "@/server/actions/collection";
import { ACCORDS, CONCENTRATIONS, FAMILIES, GENDERS, SEASONS } from "@/lib/taxonomy";
import type { ActionResult } from "@/server/actions/helpers";

export function ManualPerfumeForm() {
  const router = useRouter();
  const onSuccess = useCallback(
    (r: ActionResult<unknown>) => {
      const slug = r.ok ? (r.data as { slug: string } | undefined)?.slug : undefined;
      if (slug) router.push(`/parfum/${slug}`);
    },
    [router],
  );
  return (
    <ActionForm action={addManualPerfume} onSuccess={onSuccess} className="space-y-5 rounded-lg border bg-card p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="name">Nom *</Label><Input id="name" name="name" required maxLength={120} /></div>
        <div className="space-y-1.5"><Label htmlFor="brand">Marque *</Label><Input id="brand" name="brand" required maxLength={80} /></div>
        <div className="space-y-1.5"><Label htmlFor="year">Année</Label><Input id="year" name="year" type="number" min={1700} max={2100} /></div>
        <div className="space-y-1.5">
          <Label htmlFor="concentration">Concentration</Label>
          <Select id="concentration" name="concentration" defaultValue=""><option value="">Non renseigné</option>{Object.entries(CONCENTRATIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="gender">Genre</Label>
          <Select id="gender" name="gender" defaultValue=""><option value="">Non renseigné</option>{GENDERS.map((g) => <option key={g.value} value={g.value}>{g.name}</option>)}</Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="family">Famille olfactive</Label>
          <Select id="family" name="family" defaultValue=""><option value="">Non renseigné</option>{FAMILIES.map((f) => <option key={f.slug} value={f.slug}>{f.name}</option>)}</Select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5"><Label htmlFor="topNotes">Notes de tête</Label><Input id="topNotes" name="topNotes" placeholder="Bergamote, citron" /></div>
        <div className="space-y-1.5"><Label htmlFor="heartNotes">Notes de cœur</Label><Input id="heartNotes" name="heartNotes" placeholder="Lavande" /></div>
        <div className="space-y-1.5"><Label htmlFor="baseNotes">Notes de fond</Label><Input id="baseNotes" name="baseNotes" placeholder="Vétiver, cèdre" /></div>
      </div>
      <fieldset>
        <legend className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Accords principaux (du plus au moins fort)</legend>
        <div className="flex flex-wrap gap-2">
          {ACCORDS.map((a) => (
            <label key={a.slug} className="cursor-pointer">
              <input type="checkbox" name="accords" value={a.slug} className="peer sr-only" />
              <span className="inline-block rounded-full border px-3 py-1 text-xs peer-checked:border-gold peer-checked:text-gold peer-focus-visible:ring-2 peer-focus-visible:ring-ring">{a.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Saisons</legend>
        <div className="flex flex-wrap gap-3">
          {SEASONS.map((s) => <label key={s.slug} className="flex items-center gap-2 text-sm"><input type="checkbox" name="seasons" value={s.slug} className="accent-[hsl(var(--gold))]" /> {s.name}</label>)}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor="imageUrl">Photo du flacon (URL https, facultatif)</Label>
        <Input id="imageUrl" name="imageUrl" type="url" placeholder="https://…" />
        <p className="text-xs text-muted-foreground">L’image reste hébergée à cette adresse. Utilise une source dont tu as le droit d’afficher la photo.</p>
      </div>
      <div className="space-y-1.5"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" maxLength={1000} /></div>
      <SubmitButton>Ajouter à ma collection</SubmitButton>
    </ActionForm>
  );
}
