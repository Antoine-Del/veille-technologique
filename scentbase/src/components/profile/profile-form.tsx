"use client";
import { Input, Label, Textarea } from "@/components/ui/input";
import { ActionForm, SubmitButton } from "@/components/community/action-form";
import { updateProfile } from "@/server/actions/profile";

type Opt = { slug: string; name: string };

function ChipGroup({ legend, name, options, selected }: { legend: string; name: string; options: Opt[]; selected: string[] }) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">{legend}</legend>
      <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
        {options.map((o) => (
          <label key={o.slug} className="cursor-pointer">
            <input type="checkbox" name={name} value={o.slug} defaultChecked={selected.includes(o.slug)} className="peer sr-only" />
            <span className="inline-block rounded-full border px-3 py-1 text-xs peer-checked:border-gold peer-checked:text-gold peer-focus-visible:ring-2 peer-focus-visible:ring-ring">{o.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ProfileForm({
  user, notes, families, accords,
}: {
  user: { name: string; city: string; bio: string; image: string; email: string; favoriteNotes: string[]; dislikedNotes: string[]; favoriteFamilies: string[]; favoriteAccords: string[] };
  notes: Opt[]; families: Opt[]; accords: Opt[];
}) {
  return (
    <ActionForm action={updateProfile} className="space-y-6 rounded-2xl border bg-card p-5 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="name">Pseudo</Label><Input id="name" name="name" defaultValue={user.name} required minLength={2} maxLength={40} /></div>
        <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" value={user.email} disabled readOnly /></div>
        <div className="space-y-1.5"><Label htmlFor="city">Ville</Label><Input id="city" name="city" defaultValue={user.city} maxLength={80} placeholder="Utilisée pour la météo" /></div>
        <div className="space-y-1.5"><Label htmlFor="image">Avatar (URL)</Label><Input id="image" name="image" type="url" defaultValue={user.image} placeholder="https://…" /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="bio">Bio</Label><Textarea id="bio" name="bio" defaultValue={user.bio} maxLength={500} /></div>
      <h2 className="font-serif text-2xl">Préférences olfactives</h2>
      <ChipGroup legend="Familles préférées" name="favoriteFamilies" options={families} selected={user.favoriteFamilies} />
      <ChipGroup legend="Accords préférés" name="favoriteAccords" options={accords} selected={user.favoriteAccords} />
      <ChipGroup legend="Notes préférées" name="favoriteNotes" options={notes} selected={user.favoriteNotes} />
      <ChipGroup legend="Notes à éviter" name="dislikedNotes" options={notes} selected={user.dislikedNotes} />
      <SubmitButton>Enregistrer</SubmitButton>
    </ActionForm>
  );
}
