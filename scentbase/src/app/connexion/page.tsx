import type { Metadata } from "next";
import { googleEnabled } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage({ searchParams }: { searchParams: { callbackUrl?: string; error?: string } }) {
  const callbackUrl = searchParams.callbackUrl?.startsWith("/") ? searchParams.callbackUrl : "/collection";
  return (
    <div className="mx-auto max-w-sm space-y-6 py-6">
      <header className="text-center">
        <p className="eyebrow">Bienvenue</p>
        <h1 className="page-title mt-2">Connexion</h1>
      </header>
      <LoginForm callbackUrl={callbackUrl} google={googleEnabled} demo={process.env.NEXT_PUBLIC_DEMO_MODE === "true"} initialError={searchParams.error} />
    </div>
  );
}
