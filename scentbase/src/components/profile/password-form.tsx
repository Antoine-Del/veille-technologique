"use client";
import { Input, Label } from "@/components/ui/input";
import { ActionForm, SubmitButton } from "@/components/community/action-form";
import { changePassword } from "@/server/actions/profile";

export function PasswordForm() {
  return (
    <ActionForm action={changePassword} resetOnSuccess className="space-y-4 rounded-2xl border bg-card p-5 sm:p-8">
      <h2 className="font-serif text-2xl">Mot de passe</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5"><Label htmlFor="current">Actuel</Label><Input id="current" name="current" type="password" autoComplete="current-password" required /></div>
        <div className="space-y-1.5"><Label htmlFor="next">Nouveau (8 caractères min.)</Label><Input id="next" name="next" type="password" autoComplete="new-password" minLength={8} required /></div>
        <div className="space-y-1.5"><Label htmlFor="confirm">Confirmation</Label><Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required /></div>
      </div>
      <SubmitButton>Changer le mot de passe</SubmitButton>
    </ActionForm>
  );
}
