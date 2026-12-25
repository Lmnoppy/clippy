"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { secondary } from "./ui";

type Props = { name: string; files: { slug: string; src: string }[] };

/** Zips the clips in the browser, so a big set costs the server nothing. */
export function PackButton({ name, files }: Props) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  async function download() {
    setState("busy");
    try {
      const { zipSync } = await import("fflate");
      const entries = await Promise.all(
        files.map(async ({ slug, src }) => {
          const response = await fetch(src);
          if (!response.ok) throw new Error(`${slug}: ${response.status}`);
          return [`${slug}.mp3`, new Uint8Array(await response.arrayBuffer())] as const;
        }),
      );
      // MP3s are already compressed, so level 0 just stores them.
      const zip = zipSync(Object.fromEntries(entries), { level: 0 });
      const url = URL.createObjectURL(new Blob([zip as Uint8Array<ArrayBuffer>], { type: "application/zip" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${name}.zip`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" onClick={download} disabled={state === "busy"} className={secondary}>
        <Icon name="download" /> {state === "busy" ? "Packing…" : `Download all ${files.length}`}
      </button>
      <span role="status" className="text-sm text-bad">
        {state === "failed" && "That didn't work. Please try again."}
      </span>
    </span>
  );
}
