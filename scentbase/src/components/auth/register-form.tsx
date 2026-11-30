"use client";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { registerAction } from "@/server/actions/auth";
import { GoogleButton } from "./login-form";

export function RegisterForm({ google }: { google: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    const r = await registerAction(null, fd);
    if (!r.ok) {
      setPending(false);
      return setError(r.error);
    }
    await signIn("credentials", { email: fd.get("email"), password: fd.get("password"), redirect: false });
    router.push("/profil");
    router.refresh();
  }

  return (
    <div className="space-y-4 rounded-2xl border bg-card p-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5"><Label htmlFor="name">Pseudo</Label><Input id="name" name="name" required minLength={2} maxLength={40} autoComplete="nickname" /></div>
        <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required autoComplete="email" /></div>
        <div className="space-y-1.5"><Label htmlFor="password">Mot de passe (8 caractères min.)</Label><Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" /></div>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Création…" : "Créer mon compte"}</Button>
      </form>
      {google && <GoogleButton callbackUrl="/profil" />}
      <p className="text-center text-sm text-muted-foreground">Déjà inscrit·e ? <Link href="/connexion" className="text-gold hover:underline">Connexion</Link></p>
    </div>
  );
}
