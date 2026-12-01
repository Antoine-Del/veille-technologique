/** Règles d'envoi de photo : pures, testables sans base ni image. */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_SIDE_PX = 1200;

export function checkUpload(file: { size: number; type: string }): string | null {
  if (!file.size) return "Fichier vide";
  if (file.size > MAX_UPLOAD_BYTES) return "Photo trop lourde (8 Mo maximum)";
  if (!(ALLOWED_MIME as readonly string[]).includes(file.type)) return "Format non accepté : JPG, PNG ou WebP";
  return null;
}

/** Une URL d'image de flux n'est acceptée que si elle est en https. */
export function isSafeImageUrl(u: string): boolean {
  try {
    const url = new URL(u);
    return url.protocol === "https:" && !!url.hostname;
  } catch {
    return false;
  }
}
