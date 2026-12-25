import data from "./catalogue.json";
import { DISCORD_MAX_BYTES, DISCORD_MAX_SECONDS } from "./limits";

export type Clip = {
  slug: string;
  title: string;
  tags: string[];
  seconds: number;
  bytes: number;
  peaks: number[];
  /** Only uploaded clips have one. Starter clips are found by their slug. */
  url?: string;
};

export type Stats = { votes: number; downloads: number; shares: number };
export type StatsBySlug = Map<string, Stats>;

export const NO_STATS: Stats = { votes: 0, downloads: 0, shares: 0 };

export const starterClips: Clip[] = data;

/** What the player needs. */
export function toTrack(clip: Clip) {
  return { slug: clip.slug, title: clip.title, src: soundUrl(clip) };
}

/** Tags with how many clips use each, most used first. */
export function tagCounts(list: Clip[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const tag of list.flatMap((c) => c.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Every word must appear in the title or tags. Title matches come first. */
export function searchClips(list: Clip[], query = "", tag = ""): Clip[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const inTitle = (c: Clip) => words.every((w) => c.title.toLowerCase().includes(w));
  return list
    .filter((c) => !tag || c.tags.includes(tag))
    .filter((c) => {
      const text = `${c.title} ${c.tags.join(" ")}`.toLowerCase();
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => Number(inTitle(b)) - Number(inTitle(a)));
}

export const CHARTS = { votes: "Most voted", downloads: "Most downloaded", shares: "Most shared" } as const;
export type Chart = keyof typeof CHARTS;

export const isChart = (value: string): value is Chart => Object.hasOwn(CHARTS, value);

/** Highest first. Clips with equal counts keep their order. */
export function rankClips(list: Clip[], stats: StatsBySlug, chart: Chart): Clip[] {
  const count = (c: Clip) => stats.get(c.slug)?.[chart] ?? 0;
  return [...list].sort((a, b) => count(b) - count(a));
}

export function fitsDiscord(clip: Clip): boolean {
  return clip.seconds <= DISCORD_MAX_SECONDS && clip.bytes <= DISCORD_MAX_BYTES;
}

type Located = Pick<Clip, "slug" | "url">;

export function soundUrl({ slug, url }: Located, base = process.env.SOUNDS_BASE_URL): string {
  if (url) return url;
  return base ? `${base.replace(/\/$/, "")}/${slug}.mp3` : `/sounds/${slug}.mp3`;
}

/** Blob is another origin, where browsers ignore the download attribute, so ask Blob itself. */
export function downloadUrl(clip: Located, base = process.env.SOUNDS_BASE_URL): string {
  return clip.url || base ? `${soundUrl(clip, base)}?download=1` : soundUrl(clip, base);
}
