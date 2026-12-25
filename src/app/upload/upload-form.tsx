"use client";

import { useState } from "react";
import { field, primary } from "@/components/ui";

/** Loudness in 32 slices, for the picture on the card. Matches scripts/make-sounds.py. */
async function readPeaks(file: File): Promise<number[]> {
  const context = new AudioContext();
  try {
    const samples = (await context.decodeAudioData(await file.arrayBuffer())).getChannelData(0);
    const size = samples.length / 32;
    const loudness = Array.from({ length: 32 }, (_, i) => {
      const slice = samples.subarray(Math.floor(i * size), Math.floor((i + 1) * size));
      return Math.sqrt(slice.reduce((sum, s) => sum + s * s, 0) / slice.length);
    });
    const top = Math.max(...loudness) || 1;
    return loudness.map((l) => Math.round((l / top) * 100));
  } finally {
    await context.close();
  }
}

export function UploadForm({ maxBytes }: { maxBytes: number }) {
  const [status, setStatus] = useState<{ kind: "busy" | "done" | "error"; text: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form);
    const file = body.get("file") as File;
    if (file.size > maxBytes) return setStatus({ kind: "error", text: "That file is over the size limit." });

    setStatus({ kind: "busy", text: "Uploading…" });
    try {
      // The server checks the file properly. If this can't read it, the card just gets a flat picture.
      const peaks = await readPeaks(file).catch(() => null);
      if (peaks) body.set("peaks", JSON.stringify(peaks));
      const response = await fetch("/api/uploads", { method: "POST", body });
      const reply = await response.json();
      if (!response.ok) return setStatus({ kind: "error", text: reply.message });
      form.reset();
      setStatus({ kind: "done", text: `Thanks. “${reply.title}” is waiting for approval.` });
    } catch {
      setStatus({ kind: "error", text: "The upload didn't finish. Please try again." });
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 grid gap-5">
      <label>
        <span className="mb-1.5 block text-sm">MP3 file</span>
        <input name="file" type="file" accept="audio/mpeg,.mp3" required className={`${field} py-2`} />
      </label>
      <label>
        <span className="mb-1.5 block text-sm">Title</span>
        <input name="title" required minLength={2} maxLength={50} className={field} />
      </label>
      <label>
        <span className="mb-1.5 block text-sm">Tags, separated by commas</span>
        <input name="tags" required maxLength={120} placeholder="comedy, short" className={field} />
      </label>
      <label className="flex items-start gap-2.5">
        <input name="rights" type="checkbox" required className="mt-0.5 size-5 shrink-0" />I made this sound, or I have
        permission to share it for anyone to use.
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={status?.kind === "busy"} className={primary}>
          Upload
        </button>
        <p role="status" className={status?.kind === "error" ? "text-bad" : "text-soft"}>
          {status?.text}
        </p>
      </div>
    </form>
  );
}
