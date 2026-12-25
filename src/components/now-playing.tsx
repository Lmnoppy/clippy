"use client";

import Link from "next/link";
import { Icon } from "./icons";
import { toggle, useFailed, useLast, useProgress, type Track } from "./player";

export function NowPlaying() {
  const track = useLast();
  return track && <Bar track={track} />;
}

function Bar({ track }: { track: Track }) {
  const progress = useProgress(track.slug);
  const failed = useFailed(track.slug);
  const playing = progress !== null;

  return (
    <section aria-label="Player" className="fixed inset-x-3 bottom-3 z-10 mx-auto max-w-xl overflow-hidden rounded-xl bg-canvas shadow-modal">
      <div aria-hidden className="h-1 bg-edge">
        <div className="h-full origin-left bg-link" style={{ transform: `scaleX(${progress ?? 0})` }} />
      </div>
      <div className="flex h-16 items-center gap-3 pr-3 pl-4">
        <div className="min-w-0 flex-1">
          <Link href={`/clip/${track.slug}`} className="block truncate font-medium hover:underline">
            {track.title}
          </Link>
          <p className={`font-mono text-xs ${failed ? "text-bad" : "text-soft"}`}>
            {failed ? "Couldn't play this. Try again." : playing ? "Playing" : "Last played"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => toggle(track)}
          aria-label={playing ? "Stop" : "Play again"}
          className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-ink text-white hover:bg-[#383838]"
        >
          <Icon name={playing ? "stop" : "play"} />
        </button>
      </div>
    </section>
  );
}
