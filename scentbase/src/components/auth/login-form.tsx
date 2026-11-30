"use client";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function GoogleButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <Button type="button" variant="outline" className="w-full" onClick={() => signIn("google", { callbackUrl })}>
      Continuer avec Google
    </Button>
  );
}

export function LoginForm({ callbackUrl, google, demo, initialError }: { callbackUrl: string; google: boolean; demo: boolean; initialError?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(initialError ? "Connexion impossible." : null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    const res = await signIn("credentials", { email: fd.get("email"), password: fd.get("password"), redirect: false });
    setPending(false);
    if (res?.ok && !res.error) {
      router.push(callbackUrl);
      router.refresh();
    } else setError("Email ou mot de passe incorrect.");
  }

  return (
    <div className="space-y-4 rounded-2xl border bg-card p-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" autoComplete="email" required /></div>
        <div className="space-y-1.5"><Label htmlFor="password">Mot de passe</Label><Input id="password" name="password" type="password" autoComplete="current-password" required /></div>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Connexion…" : "Se connecter"}</Button>
      </form>
      {google && <GoogleButton callbackUrl={callbackUrl} />}
      <p className="text-center text-sm text-muted-foreground">Pas encore de compte ? <Link href="/inscription" className="text-gold hover:underline">Inscription</Link></p>
      {demo && (
        <p className="rounded-md border border-gold/30 bg-gold/5 p-3 text-xs text-muted-foreground">
          <span className="text-gold">Mode démo :</span> demo@scentbase.app / demo1234
        </p>
      )}
    </div>
  );
}
