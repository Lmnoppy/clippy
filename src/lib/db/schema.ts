import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

const time = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => time("created_at").notNull().defaultNow();
const updatedAt = () => time("updated_at").notNull().defaultNow();

// The next four tables are the ones Better Auth expects.
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: time("expires_at").notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: userId(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: userId(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: time("access_token_expires_at"),
    refreshTokenExpiresAt: time("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: time("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/** One row per person per clip, so nobody can vote twice. */
export const vote = pgTable(
  "vote",
  { userId: userId(), slug: text("slug").notNull(), createdAt: createdAt() },
  (t) => [primaryKey({ columns: [t.userId, t.slug] }), index("vote_slug_idx").on(t.slug)],
);

export const eventKind = pgEnum("event_kind", ["download", "share"]);

/** Totals for the charts. */
export const clipStat = pgTable("clip_stat", {
  slug: text("slug").primaryKey(),
  downloads: bigint("downloads", { mode: "number" }).notNull().default(0),
  shares: bigint("shares", { mode: "number" }).notNull().default(0),
});

/** Stops one visitor counting twice in a day. `visitor` is a keyed hash, and rows go after two days. */
export const clipEvent = pgTable(
  "clip_event",
  {
    day: date("day").notNull(),
    slug: text("slug").notNull(),
    kind: eventKind("kind").notNull(),
    visitor: text("visitor").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.slug, t.kind, t.visitor] })],
);

/** A single row, edited in the admin panel. */
export const setting = pgTable(
  "setting",
  {
    id: integer("id").primaryKey().default(1),
    maxBytes: integer("max_bytes").notNull(),
    maxSeconds: real("max_seconds").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [check("setting_one_row", sql`${t.id} = 1`)],
);

export const clipStatus = pgEnum("clip_status", ["pending", "approved"]);

/** Clips people upload. The starter clips live in catalogue.json. */
export const upload = pgTable(
  "upload",
  {
    slug: text("slug").primaryKey(),
    title: text("title").notNull(),
    tags: text("tags").array().notNull(),
    seconds: real("seconds").notNull(),
    bytes: integer("bytes").notNull(),
    peaks: jsonb("peaks").$type<number[]>().notNull(),
    url: text("url").notNull(),
    status: clipStatus("status").notNull().default("pending"),
    ownerId: text("owner_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("upload_status_idx").on(t.status, t.createdAt)],
);
