import "server-only";
import { randomBytes } from "node:crypto";
import { parseBuffer } from "music-metadata";
import type { Limits } from "./limits";

export const MAX_PENDING = 5;
export const PEAK_COUNT = 32;

export type Checked = { slug: string; title: string; tags: string[]; peaks: number[]; seconds: number; bytes: number };

export function parseTags(value: string): string[] | string {
  const tags = [...new Set(value.toLowerCase().split(",").map((t) => t.trim().replace(/\s+/g, "-")).filter(Boolean))];
  if (tags.length < 1 || tags.length > 5) return "Add between 1 and 5 tags, separated by commas.";
  if (!tags.every((t) => /^[a-z0-9-]{2,20}$/.test(t))) return "Tags can use letters, numbers and hyphens, up to 20 each.";
  return tags;
}

function parsePeaks(value: string): number[] {
  try {
    const peaks: unknown = JSON.parse(value);
    if (
      Array.isArray(peaks) &&
      peaks.length === PEAK_COUNT &&
      peaks.every((p) => Number.isInteger(p) && p >= 0 && p <= 100)
    ) {
      return peaks;
    }
  } catch {
    // Falls through to a flat line. The picture is only decoration.
  }
  return Array(PEAK_COUNT).fill(40);
}

/** Checks an upload on the server. Returns a message for the person when something is wrong. */
export async function checkUpload(form: FormData, data: Uint8Array, limits: Limits): Promise<Checked | string> {
  const text = (name: string) => String(form.get(name) ?? "").trim();

  const title = text("title").replace(/\s+/g, " ");
  if (title.length < 2 || title.length > 50) return "The title must be between 2 and 50 characters.";
  const tags = parseTags(text("tags"));
  if (typeof tags === "string") return tags;
  if (text("rights") !== "on") return "Confirm that you have the right to share this sound.";

  if (data.byteLength > limits.maxBytes) return "That file is over the size limit.";
  let seconds: number | undefined;
  try {
    // `duration` reads every frame, because the length written in the file can be false.
    const { format } = await parseBuffer(data, { mimeType: "audio/mpeg", size: data.byteLength }, { duration: true });
    if (format.container === "MPEG" && format.codec === "MPEG 1 Layer 3") seconds = format.duration;
    if (format.container === "MPEG" && format.codec === "MPEG 2 Layer 3") seconds = format.duration;
  } catch {
    // Handled below, together with files that parse as something else.
  }
  if (!seconds) return "That file isn't an MP3.";
  if (seconds > limits.maxSeconds + 0.05) return "That clip is over the length limit.";

  const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "clip";
  return {
    slug: `${base}-${randomBytes(4).toString("hex")}`,
    title,
    tags,
    peaks: parsePeaks(text("peaks")),
    seconds: Math.round(seconds * 100) / 100,
    bytes: data.byteLength,
  };
}
