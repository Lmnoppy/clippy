import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseBuffer } from "music-metadata";
import { afterEach, describe, expect, it, vi } from "vitest";
import { starterClips as clips, type Clip } from "@/lib/clips";
import { addToSoundboard, isFromDiscord, pickClip, suggestions, whyNot, type Interaction } from "@/lib/discord";
import { canAddSounds, CREATE_EXPRESSIONS } from "@/lib/discord-commands";
import { trimMp3 } from "@/lib/mp3";

const read = (slug: string) => readFileSync(`public/sounds/${slug}.mp3`);
const measure = async (data: Uint8Array) => (await parseBuffer(data, "audio/mpeg", { duration: true })).format.duration!;
// About 9.6 seconds, with tags left in the middle like a badly joined file.
const long = Buffer.concat([read("drum-roll"), read("siren"), read("siren")]);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("trimming MP3s", () => {
  it("cuts a long one just under the limit", async () => {
    const cut = trimMp3(long, 5.1);
    expect(await measure(cut)).toBeLessThanOrEqual(5.1);
    expect(await measure(cut)).toBeGreaterThan(5.05);
  });
  it("keeps all of a short one, without its tags", async () => {
    const same = trimMp3(read("coin"), 5.1);
    expect(await measure(same)).toBeCloseTo(await measure(read("coin")), 1);
    expect(Buffer.from(same).includes("ID3")).toBe(false);
  });
  it("returns nothing for something else", () => {
    expect(trimMp3(Buffer.from("not an mp3"), 5)).toHaveLength(0);
    expect(trimMp3(new Uint8Array(5000).fill(0xff), 5)).toHaveLength(0);
  });
});

describe("requests from Discord", () => {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const key = publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("hex");
  const now = 1_800_000_000_000;
  const headers = (body: string, time = String(now / 1000)) =>
    new Headers({
      "x-signature-ed25519": sign(null, Buffer.from(time + body), privateKey).toString("hex"),
      "x-signature-timestamp": time,
    });

  it("pass only with a true signature", () => {
    expect(isFromDiscord(headers("{}"), "{}", key, now)).toBe(true);
    expect(isFromDiscord(headers("{}"), '{"a":1}', key, now)).toBe(false);
    expect(isFromDiscord(headers("{}"), "{}", "00".repeat(32), now)).toBe(false);
    expect(isFromDiscord(headers("{}"), "{}", "", now)).toBe(false);
    expect(isFromDiscord(new Headers(), "{}", key, now)).toBe(false);
  });
  it("are refused when they are old", () => {
    expect(isFromDiscord(headers("{}"), "{}", key, now + 301_000)).toBe(false);
  });
});

describe("permissions", () => {
  const ok = String(CREATE_EXPRESSIONS);
  it("need Create Expressions or Administrator", () => {
    expect(canAddSounds(ok)).toBe(true);
    expect(canAddSounds("8")).toBe(true);
    expect(canAddSounds("1024")).toBe(false);
    expect(canAddSounds(undefined)).toBe(false);
    expect(canAddSounds("x")).toBe(false);
  });
  it("are checked for the person and the bot, in a server", () => {
    const base = { type: 2, token: "t", application_id: "1" } satisfies Interaction;
    expect(whyNot({ ...base, app_permissions: ok })).toMatch(/server/);
    expect(whyNot({ ...base, guild_id: "1", member: { permissions: "0" }, app_permissions: ok })).toMatch(/^You need/);
    expect(whyNot({ ...base, guild_id: "1", member: { permissions: ok }, app_permissions: "0" })).toMatch(/^I need/);
    expect(whyNot({ ...base, guild_id: "1", member: { permissions: ok }, app_permissions: ok })).toBeNull();
  });
});

describe("finding a sound", () => {
  it("suggests at most 25, as Discord requires", () => {
    expect(suggestions(clips, "")).toHaveLength(25);
    expect(suggestions(clips, "air")[0]).toEqual({ name: "Air horn (1.6s)", value: "air-horn" });
  });
  it("accepts a suggestion, a title or a word", () => {
    expect(pickClip(clips, "air-horn")?.slug).toBe("air-horn");
    expect(pickClip(clips, "Ba Dum Tss")?.slug).toBe("rimshot");
    expect(pickClip(clips, "trombone")?.slug).toBe("sad-trombone");
    expect(pickClip(clips, "  ")).toBeUndefined();
    expect(pickClip(clips, "zzz")).toBeUndefined();
  });
});

describe("adding to a soundboard", () => {
  const answer = (file: Uint8Array, reply: Response) => {
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal("fetch", async (url: URL | string, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return String(url).includes("discord.com") ? reply : new Response(new Uint8Array(file));
    });
    return calls;
  };
  const sent = async (init?: RequestInit) => {
    const { name, sound } = JSON.parse(String(init?.body));
    return { name, data: Buffer.from(sound.replace("data:audio/mpeg;base64,", ""), "base64") };
  };

  it("sends a short clip as it is", async () => {
    const calls = answer(read("coin"), Response.json({}));
    const coin = clips.find((c) => c.slug === "coin")!;
    expect(await addToSoundboard(coin, "123")).toEqual({ added: true, message: "Added **Coin** to the soundboard." });
    expect(calls[1].url).toBe("https://discord.com/api/v10/guilds/123/soundboard-sounds");
    expect((await sent(calls[1].init)).data.equals(read("coin"))).toBe(true);
  });
  it("cuts a long clip and says so", async () => {
    const calls = answer(long, Response.json({}));
    const clip: Clip = { ...clips[0], title: "x".repeat(50), seconds: 9.6, url: "https://b.example/x.mp3" };
    expect((await addToSoundboard(clip, "123")).message).toMatch(/first 5\.1 seconds/);
    const { name, data } = await sent(calls[1].init);
    expect(name).toHaveLength(32);
    expect(await measure(data)).toBeLessThan(5.2);
  });
  it("explains a full soundboard", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    answer(read("coin"), Response.json({ code: 30045 }, { status: 400 }));
    expect(await addToSoundboard(clips[0], "123")).toEqual({ added: false, message: expect.stringMatching(/full/) });
  });
});
