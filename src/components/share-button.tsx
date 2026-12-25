"use client";

import { useState } from "react";
import { countEvent } from "./count-event";
import { Icon } from "./icons";

type Props = { slug: string; title: string; className?: string; iconOnly?: boolean };

export function ShareButton({ slug, title, className, iconOnly }: Props) {
  const [result, setResult] = useState<"" | "Link copied" | "Couldn't copy">("");

  async function share() {
    const url = new URL(`/clip/${slug}`, window.location.origin).href;
    // Phones get the system share sheet, and everyone else gets the link copied.
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      // Closing the share sheet rejects, and then nothing was shared.
      await navigator.share({ title, url }).then(
        () => countEvent(slug, "share"),
        () => {},
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setResult("Link copied");
      countEvent(slug, "share");
    } catch {
      setResult("Couldn't copy");
    }
    setTimeout(() => setResult(""), 2000);
  }

  return (
    <button type="button" onClick={share} className={`relative ${className}`}>
      <Icon name={result === "Link copied" ? "check" : "share"} />
      <span className={iconOnly ? "sr-only" : undefined}>Share{iconOnly && ` ${title}`}</span>
      <span
        role="status"
        className={result ? "absolute right-0 bottom-full z-10 mb-1 rounded-sm bg-ink px-2 py-1 text-xs whitespace-nowrap text-white" : "sr-only"}
      >
        {result}
      </span>
    </button>
  );
}
