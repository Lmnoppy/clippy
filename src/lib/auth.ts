import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { isAdminEmail } from "./admin-emails";
import { getDb } from "./db";
import * as schema from "./db/schema";
import { features } from "./features";
import { siteUrl } from "./site";

function create() {
  return betterAuth({
    baseURL: siteUrl().origin,
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    socialProviders: {
      discord: {
        clientId: process.env.DISCORD_CLIENT_ID!,
        clientSecret: process.env.DISCORD_CLIENT_SECRET!,
      },
    },
    account: { encryptOAuthTokens: true },
    telemetry: { enabled: false },
    plugins: [nextCookies()],
  });
}

let auth: ReturnType<typeof create> | undefined;
export const getAuth = () => (auth ??= create());

export type Viewer = { id: string; name: string; email: string; isAdmin: boolean };

/** Who is signed in, or null. Read once per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  // Settings are read when a page is asked for. Without this, a page built
  // before sign-in was set up would stay signed out for good.
  await connection();
  if (!features.signIn()) return null;
  const requestHeaders = await headers();
  try {
    const session = await getAuth().api.getSession({ headers: requestHeaders });
    if (!session) return null;
    const { id, name, email, emailVerified } = session.user;
    return { id, name, email, isAdmin: emailVerified && isAdminEmail(email) };
  } catch (error) {
    // Browsing must keep working while the database is down.
    console.error("Couldn't read the session:", error);
    return null;
  }
});
