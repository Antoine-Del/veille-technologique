"use client";
import { Input, Label, Textarea } from "@/components/ui/input";
import { saveReview } from "@/server/actions/community";
import { ActionForm, SubmitButton } from "./action-form";

export function ReviewForm({ perfumeId, initial }: { perfumeId: string; initial?: { rating: number; title: string | null; body: string | null; photoUrl: string | null } | null }) {
  return (
    <ActionForm action={saveReview} className="space-y-3 rounded-lg border bg-card p-4">
      <input type="hidden" name="perfumeId" value={perfumeId} />
      <fieldset>
        <legend className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Ta note (1 à 10)</legend>
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <label key={n} className="cursor-pointer">
              <input type="radio" name="rating" value={n} defaultChecked={initial?.rating === n} className="peer sr-only" required />
              <span className="flex h-9 w-9 items-center justify-center rounded-full border text-sm peer-checked:border-gold peer-checked:bg-gold peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                {n}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor="title">Titre</Label>
        <Input id="title" name="title" defaultValue={initial?.title ?? ""} maxLength={120} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="body">Ton avis</Label>
        <Textarea id="body" name="body" defaultValue={initial?.body ?? ""} maxLength={4000} placeholder="Ouverture, évolution, tenue, compliments…" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="photoUrl">Photo (URL, facultatif)</Label>
        <Input id="photoUrl" name="photoUrl" type="url" defaultValue={initial?.photoUrl ?? ""} placeholder="https://…" />
      </div>
      <SubmitButton>{initial ? "Mettre à jour mon avis" : "Publier mon avis"}</SubmitButton>
    </ActionForm>
  );
}
