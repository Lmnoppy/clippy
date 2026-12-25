import { createHmac } from "node:crypto";

/** True when a browser sent this from one of our own pages. */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!origin || !host || !URL.canParse(origin)) return false;
  return new URL(origin).host === host;
}

/** A code for one person for one day. It can't be turned back without the site's secret. */
export function dailyHash(identity: string, secret: string, now = new Date()): string {
  return createHmac("sha256", secret).update(`${now.toISOString().slice(0, 10)}|${identity}`).digest("base64url");
}

export function visitorHash(headers: Headers, secret: string, now?: Date): string {
  return dailyHash(headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "", secret, now);
}
