import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as schema from "@/lib/db/schema";
import { DEFAULT_LIMITS } from "@/lib/limits";

// A real Postgres, running inside the test, built from the same migrations as production.
const db = drizzle(new PGlite(), { schema });
const getDb = vi.fn(() => db);
vi.mock("@/lib/db", () => ({ getDb }));

const store = await import("@/lib/store");

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));

beforeEach(async () => {
  vi.stubEnv("DATABASE_URL", "postgres://test");
  vi.stubEnv("BETTER_AUTH_SECRET", "test");
  getDb.mockImplementation(() => db);
  for (const table of [schema.vote, schema.clipEvent, schema.clipStat, schema.setting, schema.upload, schema.user]) {
    await db.delete(table);
  }
  await db.insert(schema.user).values(["ann", "bob"].map((id) => ({ id, name: id, email: `${id}@example.com` })));
});

const clip = { slug: "new-1", title: "New", tags: ["loud"], seconds: 1.5, bytes: 9, peaks: [1], url: "https://b/x.mp3", ownerId: "ann" };

describe("votes", () => {
  it("count once per person, and can be taken back", async () => {
    await store.setVote("ann", "coin", true);
    await store.setVote("ann", "coin", true);
    await store.setVote("bob", "coin", true);
    expect((await store.getStats()).get("coin")?.votes).toBe(2);
    expect(await store.getVotedSlugs("ann")).toEqual(new Set(["coin"]));
    await store.setVote("ann", "coin", false);
    expect((await store.getStats()).get("coin")?.votes).toBe(1);
  });
  it("go when the account is deleted", async () => {
    await store.setVote("ann", "coin", true);
    await store.deleteUser("ann");
    expect((await store.getStats()).get("coin")).toBeUndefined();
  });
});

describe("downloads and shares", () => {
  const day1 = new Date("2026-01-01T10:00Z");
  it("count once per visitor per day, separately", async () => {
    expect(await store.recordEvent("coin", "download", "v1", day1)).toBe(true);
    expect(await store.recordEvent("coin", "download", "v1", day1)).toBe(false);
    expect(await store.recordEvent("coin", "download", "v2", day1)).toBe(true);
    expect(await store.recordEvent("coin", "share", "v1", day1)).toBe(true);
    expect((await store.getStats()).get("coin")).toEqual({ votes: 0, downloads: 2, shares: 1 });
  });
  it("forget visitors after two days but keep the totals", async () => {
    await store.recordEvent("coin", "download", "v1", day1);
    await store.recordEvent("coin", "download", "v1", new Date("2026-01-03T10:00Z"));
    expect(await db.select().from(schema.clipEvent)).toHaveLength(1);
    expect((await store.getStats()).get("coin")?.downloads).toBe(2);
  });
});

describe("limits", () => {
  it("start at 2 MB and 15 seconds, then follow the admin", async () => {
    expect(await store.getLimits()).toEqual(DEFAULT_LIMITS);
    await store.saveLimits({ maxBytes: 1000, maxSeconds: 5 });
    await store.saveLimits({ maxBytes: 2000, maxSeconds: 6.5 });
    expect(await store.getLimits()).toEqual({ maxBytes: 2000, maxSeconds: 6.5 });
  });
});

describe("uploads", () => {
  it("stay hidden until approved", async () => {
    await store.addUpload(clip);
    expect(await store.getClip("new-1")).toBeUndefined();
    expect(await store.countPending("ann")).toBe(1);
    await store.approveUpload("new-1");
    expect(await store.getClip("new-1")).toMatchObject({ title: "New", url: clip.url });
    expect(await store.getClip("new-1")).not.toHaveProperty("ownerId");
    expect(await store.countPending("ann")).toBe(0);
  });
  it("take their votes and counts with them when removed", async () => {
    await store.addUpload(clip);
    await store.setVote("bob", "new-1", true);
    await store.recordEvent("new-1", "download", "v1");
    expect(await store.deleteUpload("new-1")).toBe(clip.url);
    expect(await store.deleteUpload("new-1")).toBeUndefined();
    expect((await store.getStats()).size).toBe(0);
  });
  it("outlive their owner's account", async () => {
    await store.addUpload(clip);
    await store.deleteUser("ann");
    const [row] = await db.select().from(schema.upload).where(eq(schema.upload.slug, "new-1"));
    expect(row.ownerId).toBeNull();
  });
});

describe("without a working database", () => {
  it("still serves the starter clips", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getDb.mockImplementation(() => {
      throw new Error("down");
    });
    expect(await store.getClips()).toHaveLength(32);
    expect((await store.getStats()).size).toBe(0);
    expect(await store.getLimits()).toEqual(DEFAULT_LIMITS);
  });
});
