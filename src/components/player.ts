"use client";

import { useSyncExternalStore } from "react";

export type Track = { slug: string; title: string; src: string };

/** `last` stays set after a clip ends, so the bar at the bottom can replay it. */
type State = { last: Track | null; progress: number | null; failed: boolean };

let state: State = { last: null, progress: null, failed: false };
let audio: HTMLAudioElement | null = null;
let frame = 0;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function stop() {
  cancelAnimationFrame(frame);
  audio?.pause();
  audio = null;
  set({ progress: null });
}

/** One clip plays at a time. Pressing the clip that is playing stops it. */
export function toggle(track: Track) {
  const wasPlaying = state.progress !== null && state.last?.slug === track.slug;
  stop();
  if (wasPlaying) return;

  const el = new Audio(track.src);
  audio = el;
  const tick = () => {
    if (audio !== el) return;
    set({ progress: el.duration ? el.currentTime / el.duration : 0 });
    frame = requestAnimationFrame(tick);
  };
  el.onended = () => audio === el && stop();
  set({ last: track, progress: 0, failed: false });
  el.play().then(tick, () => {
    if (audio !== el) return;
    stop();
    set({ failed: true });
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Progress from 0 to 1 while this clip plays, otherwise null. */
export function useProgress(slug: string) {
  return useSyncExternalStore(subscribe, () => (state.last?.slug === slug ? state.progress : null), () => null);
}

export function useFailed(slug: string) {
  return useSyncExternalStore(subscribe, () => state.failed && state.last?.slug === slug, () => false);
}

export function useLast() {
  return useSyncExternalStore(subscribe, () => state.last, () => null);
}
