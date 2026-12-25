import "server-only";
import { and, count, desc, eq, lt, sql } from "drizzle-orm";
import { cache } from "react";
import { NO_STATS, starterClips, type Clip, type StatsBySlug } from "./clips";
import { getDb } from "./db";
import { clipEvent, clipStat, setting, upload, user, vote } from "./db/schema";
import { features } from "./features";
import { DEFAULT_LIMITS, type Limits } from "./limits";

export type EventKind = "download" | "share";
export type Upload = typeof upload.$inferSelect;

/** Reads fall back to the starter site when the database is missing or down. Writes don't. */
async function readOr<T>(fallback: T, read: () => Promise<T>): Promise<T> {
  if (!features.database()) return fallback;
  try {
    return await read();
  } catch (error) {
    console.error("Database read failed:", error);
    return fallback;
  }
}

const toClip = ({ slug, title, tags, seconds, bytes, peaks, url }: Upload): Clip => ({
  slug,
  title,
  tags,
  seconds,
  bytes,
  peaks,
  url,
});

/** Starter clips, then approved uploads, newest first. */
export const getClips = cache(() =>
  readOr(starterClips, async () => {
    const rows = await getDb().select().from(upload).where(eq(upload.status, "approved")).orderBy(desc(upload.createdAt));
    return [...starterClips, ...rows.map(toClip)];
  }),
);

export async function getClip(slug: string): Promise<Clip | undefined> {
  return starterClips.find((c) => c.slug === slug) ?? (await getClips()).find((c) => c.slug === slug);
}

export const getStats = cache(() =>
  readOr<StatsBySlug>(new Map(), async () => {
    const db = getDb();
    const [totals, votes] = await Promise.all([
      db.select().from(clipStat),
      db.select({ slug: vote.slug, votes: count() }).from(vote).groupBy(vote.slug),
    ]);
    const stats: StatsBySlug = new Map();
    for (const { slug, downloads, shares } of totals) stats.set(slug, { ...NO_STATS, downloads, shares });
    for (const { slug, votes: n } of votes) stats.set(slug, { ...(stats.get(slug) ?? NO_STATS), votes: n });
    return stats;
  }),
);

export function getVotedSlugs(userId: string): Promise<Set<string>> {
  return readOr(new Set(), async () => {
    const rows = await getDb().select({ slug: vote.slug }).from(vote).where(eq(vote.userId, userId));
    return new Set(rows.map((r) => r.slug));
  });
}

export async function setVote(userId: string, slug: string, on: boolean): Promise<void> {
  const db = getDb();
  if (on) await db.insert(vote).values({ userId, slug }).onConflictDoNothing();
  else await db.delete(vote).where(and(eq(vote.userId, userId), eq(vote.slug, slug)));
}

/** Counts a download or share, once per visitor per clip per day. Returns whether it counted. */
export function recordEvent(slug: string, kind: EventKind, visitor: string, now = new Date()): Promise<boolean> {
  const day = now.toISOString().slice(0, 10);
  const oldest = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
  return getDb().transaction(async (tx) => {
    const added = await tx.insert(clipEvent).values({ day, slug, kind, visitor }).onConflictDoNothing().returning();
    if (!added.length) return false;
    const column = kind === "download" ? "downloads" : "shares";
    await tx
      .insert(clipStat)
      .values({ slug, [column]: 1 })
      .onConflictDoUpdate({ target: clipStat.slug, set: { [column]: sql`${clipStat[column]} + 1` } });
    await tx.delete(clipEvent).where(lt(clipEvent.day, oldest));
    return true;
  });
}

export function getLimits(): Promise<Limits> {
  return readOr(DEFAULT_LIMITS, async () => {
    const [row] = await getDb().select().from(setting);
    return row ? { maxBytes: row.maxBytes, maxSeconds: row.maxSeconds } : DEFAULT_LIMITS;
  });
}

export async function saveLimits(limits: Limits): Promise<void> {
  await getDb()
    .insert(setting)
    .values({ id: 1, ...limits })
    .onConflictDoUpdate({ target: setting.id, set: { ...limits, updatedAt: new Date() } });
}

export async function getTotals() {
  const [[users], stats] = await Promise.all([getDb().select({ n: count() }).from(user), getStats()]);
  const sum = { votes: 0, downloads: 0, shares: 0 };
  for (const s of stats.values()) {
    sum.votes += s.votes;
    sum.downloads += s.downloads;
    sum.shares += s.shares;
  }
  return { users: users.n, ...sum };
}

export function getUploads(status: Upload["status"]): Promise<Upload[]> {
  return getDb().select().from(upload).where(eq(upload.status, status)).orderBy(upload.createdAt);
}

export async function countPending(ownerId: string): Promise<number> {
  const [row] = await getDb()
    .select({ n: count() })
    .from(upload)
    .where(and(eq(upload.ownerId, ownerId), eq(upload.status, "pending")));
  return row.n;
}

export async function addUpload(row: typeof upload.$inferInsert): Promise<void> {
  await getDb().insert(upload).values(row);
}

export async function approveUpload(slug: string): Promise<void> {
  await getDb().update(upload).set({ status: "approved" }).where(eq(upload.slug, slug));
}

/** Removes the clip with its votes and counts, and returns its file's address so that can go too. */
export function deleteUpload(slug: string): Promise<string | undefined> {
  return getDb().transaction(async (tx) => {
    const [row] = await tx.delete(upload).where(eq(upload.slug, slug)).returning({ url: upload.url });
    if (!row) return undefined;
    await tx.delete(vote).where(eq(vote.slug, slug));
    await tx.delete(clipStat).where(eq(clipStat.slug, slug));
    return row.url;
  });
}

/** Sessions, linked Discord details and votes go with the account. */
export async function deleteUser(id: string): Promise<void> {
  await getDb().delete(user).where(eq(user.id, id));
}
