import Link from "next/link";
import { downloadUrl, toTrack, type Chart, type Clip, type Stats } from "@/lib/clips";
import { DownloadLink } from "./download-link";
import { Icon } from "./icons";
import { PlayButton } from "./play-button";
import { ShareButton } from "./share-button";
import { VoteButton } from "./vote-button";

const action =
  "flex size-11 cursor-pointer items-center justify-center rounded-full text-soft hover:bg-inset hover:text-ink";

export type Voting = { signedIn: boolean; voted: Set<string> };

type Props = {
  clip: Clip;
  stats: Stats;
  /** Null when voting isn't set up, which hides the button. */
  voting: Voting | null;
  chart?: Chart;
};

export function ClipCard({ clip, stats, voting, chart }: Props) {
  const total = chart === "downloads" || chart === "shares" ? stats[chart] : null;
  return (
    <li className="rounded-lg bg-canvas shadow-card transition-shadow hover:shadow-hover">
      <PlayButton track={toTrack(clip)} peaks={clip.peaks} />
      <div className="mt-1 flex items-center pr-0.5 pl-3">
        <Link
          href={`/clip/${clip.slug}`}
          className="mr-auto truncate py-2 font-medium tracking-[-0.2px] underline-offset-4 hover:underline"
        >
          {clip.title}
        </Link>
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
      {total !== null && (
        <p className="px-3 font-mono text-xs text-soft">
          {total} {total === 1 ? chart?.slice(0, -1) : chart}
        </p>
      )}
      <div className="flex items-center pr-0.5 pl-3">
        <span className="mr-auto font-mono text-xs text-soft">{clip.seconds.toFixed(1)}s</span>
        <DownloadLink slug={clip.slug} href={downloadUrl(clip)} className={action}>
          <Icon name="download" />
          <span className="sr-only">Download {clip.title}</span>
        </DownloadLink>
        <ShareButton slug={clip.slug} title={clip.title} className={action} iconOnly />
      </div>
    </li>
  );
}
