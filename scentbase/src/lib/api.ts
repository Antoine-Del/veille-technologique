import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getCurrentUserId } from "./auth";

export const json = (data: unknown, init?: ResponseInit) => NextResponse.json(data, init);
export const error = (status: number, message: string) => NextResponse.json({ error: message }, { status });

/** Enveloppe commune : authentification optionnelle + gestion d'erreurs */
export function handler<T extends unknown[]>(fn: (userId: string | null, ...args: T) => Promise<Response>, opts: { auth?: boolean } = {}) {
  return async (...args: T) => {
    try {
      const userId = await getCurrentUserId();
      if (opts.auth && !userId) return error(401, "Authentification requise");
      return await fn(userId, ...args);
    } catch (e) {
      if (e instanceof ZodError) return error(400, e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
      console.error(e);
      return error(500, "Erreur interne");
    }
  };
}
