import { del, put } from "@vercel/blob";
import { getViewer } from "@/lib/auth";
import { features } from "@/lib/features";
import { isSameOrigin } from "@/lib/request";
import { addUpload, countPending, getLimits } from "@/lib/store";
import { checkUpload, MAX_PENDING } from "@/lib/upload-rules";

const fail = (message: string, status: number) => Response.json({ message }, { status });

export async function POST(request: Request) {
  if (!features.uploads()) return fail("Uploads are switched off.", 404);
  if (!isSameOrigin(request.headers)) return fail("Forbidden", 403);
  const viewer = await getViewer();
  if (!viewer) return fail("Sign in to upload.", 401);

  const limits = await getLimits();
  // Refuse a large request before reading it. The spare room is for the other fields.
  if (Number(request.headers.get("content-length") ?? Infinity) > limits.maxBytes + 20_000) {
    return fail("That file is over the size limit.", 413);
  }
  if ((await countPending(viewer.id)) >= MAX_PENDING) {
    return fail(`You already have ${MAX_PENDING} clips waiting for approval.`, 429);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !(file instanceof File)) return fail("Choose an MP3 file.", 400);
  const data = Buffer.from(await file.arrayBuffer());
  const checked = await checkUpload(form, data, limits);
  if (typeof checked === "string") return fail(checked, 422);

  // The random suffix keeps a clip's address private until it's approved.
  const { url } = await put(`uploads/${checked.slug}.mp3`, data, {
    access: "public",
    contentType: "audio/mpeg",
    addRandomSuffix: true,
  });
  try {
    await addUpload({ ...checked, url, ownerId: viewer.id });
  } catch (error) {
    await del(url).catch(() => {});
    throw error;
  }
  return Response.json({ title: checked.title }, { status: 201 });
}
