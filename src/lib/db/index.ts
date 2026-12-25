import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

let db: Db | undefined;

/** Connects on first use, so the site still builds and runs without a database. */
export function getDb(): Db {
  if (!db) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 5000 });
    // Without a listener, losing an idle connection would crash the process.
    pool.on("error", (error) => console.error("Database connection lost:", error.message));
    attachDatabasePool(pool);
    db = drizzle(pool, { schema });
  }
  return db;
}
