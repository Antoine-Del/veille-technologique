import { getCurrentUserId } from "@/lib/auth";

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

export async function withUser<T>(fn: (userId: string) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Connecte-toi pour continuer." };
  try {
    return await fn(userId);
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Une erreur est survenue, réessaie." };
  }
}

export const formToObject = (fd: FormData) => {
  const out: Record<string, unknown> = {};
  for (const key of new Set(fd.keys())) {
    const all = fd.getAll(key);
    out[key] = all.length > 1 ? all : all[0];
  }
  return out;
};
