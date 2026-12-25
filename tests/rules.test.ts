import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isAdminEmail } from "@/lib/admin-emails";
import { DEFAULT_LIMITS, MB, parseLimits } from "@/lib/limits";
import { isSameOrigin, visitorHash } from "@/lib/request";
import { checkUpload, parseTags } from "@/lib/upload-rules";

describe("limits", () => {
  it("accept values in range", () => expect(parseLimits("2", "15")).toEqual(DEFAULT_LIMITS));
  it.each([["0", "15"], ["5", "15"], ["", "15"], ["2", "0"], ["2", "61"], ["x", "15"], ["2", null], ["NaN", "1"]])(
    "refuse %s MB and %s seconds",
    (mb, s) => expect(parseLimits(mb, s)).toEqual(expect.any(String)),
  );
});

describe("admins", () => {
  it("match the list, ignoring case and spaces", () => expect(isAdminEmail("Me@x.com", "a@x.com, me@X.com")).toBe(true));
  it("are nobody when the list is empty", () => {
    expect(isAdminEmail("", "")).toBe(false);
    expect(isAdminEmail("", " , ")).toBe(false);
  });
});

describe("requests", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("must come from our own pages", () => {
    expect(isSameOrigin(h({ origin: "https://a.com", host: "a.com" }))).toBe(true);
    expect(isSameOrigin(h({ origin: "https://b.com", host: "a.com" }))).toBe(false);
    expect(isSameOrigin(h({ origin: "null", host: "a.com" }))).toBe(false);
    expect(isSameOrigin(h({ host: "a.com" }))).toBe(false);
  });
  it("hash visitors without exposing the address, and change daily", () => {
    const visitor = h({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" });
    const one = visitorHash(visitor, "s", new Date("2026-01-01"));
    expect(one).not.toContain("203.0.113.9");
    expect(visitorHash(visitor, "s", new Date("2026-01-01T09:00Z"))).toBe(one);
    expect(visitorHash(visitor, "s", new Date("2026-01-02"))).not.toBe(one);
  });
});

describe("uploads", () => {
  const siren = readFileSync("public/sounds/siren.mp3");
  const form = (changes: Record<string, string> = {}) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ title: "My  Siren!", tags: "Loud, short clip", rights: "on", ...changes })) f.set(k, v);
    return f;
  };

  it("accept a good MP3 and measure it", async () => {
    const result = await checkUpload(form(), siren, DEFAULT_LIMITS);
    expect(result).toMatchObject({ title: "My Siren!", tags: ["loud", "short-clip"], bytes: siren.length });
    if (typeof result === "string") throw new Error(result);
    expect(result.slug).toMatch(/^my-siren-[0-9a-f]{8}$/);
    expect(result.seconds).toBeCloseTo(3, 0);
    expect(result.peaks).toHaveLength(32);
  });
  it("refuse files that aren't MP3s, whatever they are called", async () => {
    for (const bad of [Buffer.from("<script>alert(1)</script>"), Buffer.alloc(0), Buffer.alloc(9000, 65)]) {
      expect(await checkUpload(form(), bad, DEFAULT_LIMITS)).toBe("That file isn't an MP3.");
    }
  });
  it("apply the size and length limits", async () => {
    expect(await checkUpload(form(), siren, { maxBytes: 1000, maxSeconds: 15 })).toMatch(/size limit/);
    expect(await checkUpload(form(), siren, { maxBytes: MB, maxSeconds: 2 })).toMatch(/length limit/);
  });
  it("need a title, tags and the rights box", async () => {
    expect(await checkUpload(form({ title: " " }), siren, DEFAULT_LIMITS)).toMatch(/title/);
    expect(await checkUpload(form({ tags: "" }), siren, DEFAULT_LIMITS)).toMatch(/tags/);
    expect(await checkUpload(form({ rights: "" }), siren, DEFAULT_LIMITS)).toMatch(/right to share/);
  });
  it("tidy tags and refuse odd ones", () => {
    expect(parseTags("Loud, loud , big bang")).toEqual(["loud", "big-bang"]);
    expect(parseTags("<b>")).toEqual(expect.any(String));
    expect(parseTags("a1,b1,c1,d1,e1,f1")).toEqual(expect.any(String));
  });
});
