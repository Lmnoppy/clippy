"use client";

import { Icon } from "./icons";
import { toggle, useFailed, useProgress, type Track } from "./player";

/** The clip's art, which is one big play button. */
export function PlayButton({ track, peaks, large }: { track: Track; peaks: number[]; large?: boolean }) {
  const progress = useProgress(track.slug);
  const failed = useFailed(track.slug);
  const playing = progress !== null;

  return (
    <button
      type="button"
      onClick={() => toggle(track)}
      data-playing={playing}
      aria-label={`${playing ? "Stop" : "Play"} ${track.title}`}
      className={`relative block w-full cursor-pointer ${large ? "h-64 rounded-xl bg-canvas shadow-card sm:h-72" : "aspect-[4/3] rounded-t-lg border-b border-edge bg-inset"}`}
    >
      <span
        aria-hidden
        className={`absolute flex items-center ${large ? "inset-x-6 top-6 bottom-20 gap-1" : "inset-x-3 top-3 bottom-14 gap-[2px]"}`}
      >
        {peaks.map((p, i) => (
          <span
            key={i}
            className={`flex-1 rounded-full ${!playing ? "bg-ink" : i / peaks.length > progress ? "bg-[#c9c9c9]" : "bg-link"}`}
            style={{ height: `${Math.max(5, p)}%` }}
          />
        ))}
      </span>
      <span
        className={`absolute flex items-center justify-center rounded-full bg-ink text-white ${large ? "right-5 bottom-5 size-14" : "right-2 bottom-2 size-11"}`}
      >
        <Icon name={playing ? "stop" : "play"} className={large ? "size-6" : "size-5"} />
      </span>
      {failed && (
        <span role="alert" className="absolute bottom-2 left-2 rounded-sm bg-canvas px-2 py-1 text-xs font-medium text-bad">
          Didn&apos;t play
        </span>
      )}
    </button>
  );
}
