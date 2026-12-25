import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadLink } from "@/components/download-link";
import { Icon } from "@/components/icons";
import { PlayButton } from "@/components/play-button";
import { ShareButton } from "@/components/share-button";
import { Shell } from "@/components/shell";
import { primary, secondary } from "@/components/ui";
import { VoteButton } from "@/components/vote-button";
import { downloadUrl, fitsDiscord, NO_STATS, soundUrl, toTrack } from "@/lib/clips";
import { getClip, getStats } from "@/lib/store";
import { getVoting } from "@/lib/voting";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const clip = await getClip((await params).slug);
  if (!clip) return {};
  const description = `Play or download the ${clip.title} sound, free for any soundboard.`;
  return {
    title: clip.title,
    description,
    alternates: { canonical: `/clip/${clip.slug}` },
    openGraph: { title: clip.title, description, url: `/clip/${clip.slug}`, audio: soundUrl(clip) },
  };
}

export default async function ClipPage({ params }: Props) {
  const clip = await getClip((await params).slug);
  if (!clip) notFound();
  const [allStats, voting] = await Promise.all([getStats(), getVoting()]);
  const stats = allStats.get(clip.slug) ?? NO_STATS;

  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <PlayButton track={toTrack(clip)} peaks={clip.peaks} large />
        <h1 className="mt-6 text-4xl font-semibold tracking-[-1.6px]">{clip.title}</h1>
        <p className="mt-2 text-soft">
          {clip.seconds.toFixed(1)} seconds, {Math.ceil(clip.bytes / 1024)} KB.
          {fitsDiscord(clip) && " Short enough for a Discord soundboard."}{" "}
          <Link href="/apps" className="underline underline-offset-4">
            How to add it
          </Link>
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <DownloadLink slug={clip.slug} href={downloadUrl(clip)} className={primary}>
            <Icon name="download" /> Download
          </DownloadLink>
          <ShareButton slug={clip.slug} title={clip.title} className={secondary} />
          {voting && (
            <VoteButton
              slug={clip.slug}
              title={clip.title}
              votes={stats.votes}
              voted={voting.voted.has(clip.slug)}
              signedIn={voting.signedIn}
            />
          )}
        </div>

        <ul aria-label="Tags" className="mt-6 flex flex-wrap gap-2 text-sm">
          {clip.tags.map((tag) => (
            <li key={tag}>
              <Link
                href={`/?tag=${tag}`}
                className="inline-flex min-h-9 items-center rounded-full bg-canvas px-3.5 shadow-card hover:shadow-hover"
              >
                <span className="first-letter:uppercase">{tag}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  );
}
