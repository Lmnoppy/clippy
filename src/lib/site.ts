export const SITE_NAME = "SoundClip";

export function siteUrl(): URL {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(process.env.SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000"));
}
