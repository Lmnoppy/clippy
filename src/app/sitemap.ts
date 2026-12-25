import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getClips } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const clips = await getClips();
  return ["/", "/apps", ...clips.map((c) => `/clip/${c.slug}`)].map((path) => ({ url: new URL(path, siteUrl()).href }));
}
