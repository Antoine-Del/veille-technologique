import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Sert une photo envoyée par un membre. Cache long : le nom est un identifiant unique et immuable. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const photo = await prisma.perfumePhoto.findUnique({ where: { id: params.id }, select: { bytes: true, mime: true } });
  if (!photo) return new Response("Introuvable", { status: 404 });
  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      "Content-Type": photo.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
