import { existsSync, readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  downloadUrl,
  fitsDiscord,
  isChart,
  NO_STATS,
  rankClips,
  searchClips,
  soundUrl,
  starterClips as clips,
  tagCounts,
} from "@/lib/clips";
import { DEFAULT_LIMITS } from "@/lib/limits";

describe("starter clips", () => {
  it("have unique slugs that are safe in a URL", () => {
    expect(new Set(clips.map((c) => c.slug)).size).toBe(clips.length);
    for (const c of clips) expect(c.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("match the files on disk", () => {
    for (const c of clips) {
      const path = `public/sounds/${c.slug}.mp3`;
      expect(existsSync(path), path).toBe(true);
      expect(statSync(path).size).toBe(c.bytes);
    }
    expect(readdirSync("public/sounds")).toHaveLength(clips.length);
  });

  it("stay inside the default limits, and fit Discord", () => {
    for (const c of clips) {
      expect(c.bytes).toBeLessThanOrEqual(DEFAULT_LIMITS.maxBytes);
      expect(c.seconds).toBeLessThanOrEqual(DEFAULT_LIMITS.maxSeconds);
    }
    expect(clips.filter((c) => !fitsDiscord(c))).toEqual([]);
  });
});

describe("search", () => {
  const slugs = (q?: string, tag?: string) => searchClips(clips, q, tag).map((c) => c.slug);

  it("returns everything with no filters", () => expect(slugs()).toHaveLength(clips.length));
  it("ignores case and extra spaces", () => expect(slugs("  AIR   horn ")).toEqual(["air-horn"]));
  it("matches tags as well as titles", () => expect(slugs("cartoon")).toContain("boing"));
  it("puts title matches before tag matches", () => {
    expect(slugs("bell").slice(0, 2).sort()).toEqual(["boxing-bell", "doorbell"]);
    expect(slugs("bell")).toContain("ding");
  });
  it("combines words with a tag", () => expect(slugs("laser", "sci-fi")).toEqual(["laser", "laser-burst"]));
  it("returns nothing for an unknown tag", () => expect(slugs("", "nope")).toEqual([]));
  it("counts tags, most used first", () => {
    const counts = tagCounts(clips).map(([, n]) => n);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  });
});

describe("charts", () => {
  it("rank by the chosen count and keep the order of ties", () => {
    const stats = new Map([
      ["coin", { ...NO_STATS, votes: 2 }],
      ["pop", { ...NO_STATS, votes: 5, downloads: 1 }],
    ]);
    const byVotes = rankClips(clips, stats, "votes").map((c) => c.slug);
    expect(byVotes.slice(0, 3)).toEqual(["pop", "coin", clips[0].slug]);
    expect(rankClips(clips, stats, "downloads")[0].slug).toBe("pop");
  });
  it("only accept known names", () => {
    expect(isChart("votes")).toBe(true);
    expect(isChart("toString")).toBe(false);
  });
});

describe("sound addresses", () => {
  const pop = { slug: "pop" };
  it("use the local copy without Blob", () => {
    expect(soundUrl(pop, "")).toBe("/sounds/pop.mp3");
    expect(downloadUrl(pop, "")).toBe("/sounds/pop.mp3");
  });
  it("use Blob when a base address is set", () => {
    expect(soundUrl(pop, "https://x.example/sounds/")).toBe("https://x.example/sounds/pop.mp3");
    expect(downloadUrl(pop, "https://x.example/sounds")).toBe("https://x.example/sounds/pop.mp3?download=1");
  });
  it("use an uploaded clip's own address", () => {
    const uploaded = { slug: "a", url: "https://b.example/a-1.mp3" };
    expect(soundUrl(uploaded, "https://x.example")).toBe(uploaded.url);
    expect(downloadUrl(uploaded, "")).toBe(`${uploaded.url}?download=1`);
  });
});
