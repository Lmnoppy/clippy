"use client";

import { countEvent } from "./count-event";

type Props = { slug: string; href: string; className?: string; children: React.ReactNode };

export function DownloadLink({ slug, href, className, children }: Props) {
  return (
    <a href={href} download={`${slug}.mp3`} onClick={() => countEvent(slug, "download")} className={className}>
      {children}
    </a>
  );
}
