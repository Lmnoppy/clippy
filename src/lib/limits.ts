export type Limits = { maxBytes: number; maxSeconds: number };

export const MB = 1024 * 1024;

/** Used until an admin saves something else. */
export const DEFAULT_LIMITS: Limits = { maxBytes: 2 * MB, maxSeconds: 15 };

/** The most an admin can allow. Vercel rejects requests over 4.5 MB before they reach the site. */
export const LIMIT_RANGE = { minMb: 0.1, maxMb: 4, minSeconds: 1, maxSeconds: 60 };

/** Discord's own caps for a server soundboard sound. */
export const DISCORD_MAX_BYTES = 512 * 1024;
export const DISCORD_MAX_SECONDS = 5.2;

/** Reads the admin form. Returns a message when a value is out of range. */
export function parseLimits(mb: unknown, seconds: unknown): Limits | string {
  const r = LIMIT_RANGE;
  const size = typeof mb === "string" && mb.trim() ? Number(mb) : NaN;
  const length = typeof seconds === "string" && seconds.trim() ? Number(seconds) : NaN;
  if (!(size >= r.minMb && size <= r.maxMb)) return `Size must be between ${r.minMb} and ${r.maxMb} MB.`;
  if (!(length >= r.minSeconds && length <= r.maxSeconds)) {
    return `Length must be between ${r.minSeconds} and ${r.maxSeconds} seconds.`;
  }
  return { maxBytes: Math.round(size * MB), maxSeconds: length };
}
