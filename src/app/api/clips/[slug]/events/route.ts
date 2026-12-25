import { features } from "@/lib/features";
import { isSameOrigin, visitorHash } from "@/lib/request";
import { getClip, recordEvent } from "@/lib/store";

/** Counts a download or share. The page doesn't wait for this, so it never blocks one. */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!features.database()) return new Response(null, { status: 204 });
  if (!isSameOrigin(request.headers)) return new Response("Forbidden", { status: 403 });

  const kind = new URL(request.url).searchParams.get("kind");
  if (kind !== "download" && kind !== "share") return new Response("Unknown kind", { status: 400 });
  const clip = await getClip((await params).slug);
  if (!clip) return new Response("No such clip", { status: 404 });

  await recordEvent(clip.slug, kind, visitorHash(request.headers, process.env.BETTER_AUTH_SECRET!));
  return new Response(null, { status: 204 });
}
