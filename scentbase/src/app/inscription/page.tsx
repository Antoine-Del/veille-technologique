import type { Metadata } from "next";
import { googleEnabled } from "@/lib/auth";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Inscription" };

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-sm space-y-6 py-6">
      <header className="text-center">
        <p className="eyebrow">Rejoindre Scentbase</p>
        <h1 className="page-title mt-2">Inscription</h1>
      </header>
      <RegisterForm google={googleEnabled} />
    </div>
  );
}
