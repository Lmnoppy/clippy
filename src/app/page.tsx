import Link from "next/link";
import { ClipCard } from "@/components/clip-card";
import { PackButton } from "@/components/pack-button";
import { listHref, Shell } from "@/components/shell";
import { heading, primary } from "@/components/ui";
import { CHARTS, isChart, NO_STATS, rankClips, searchClips, soundUrl, type Chart } from "@/lib/clips";
import { features } from "@/lib/features";
import { getClips, getStats } from "@/lib/store";
import { getVoting } from "@/lib/voting";

type Params = Record<"q" | "tag" | "sort", string | string[] | undefined>;

const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const q = first(params.q).trim().slice(0, 80);
  const tag = first(params.tag).slice(0, 40);
  const sort = first(params.sort);
  const showCharts = features.database();
  const chart = showCharts && isChart(sort) ? sort : undefined;

  const [clips, stats, voting] = await Promise.all([getClips(), getStats(), getVoting()]);
  const found = searchClips(clips, q, tag);
  const results = chart ? rankClips(found, stats, chart) : found;
  const chartIsEmpty = chart && !found.some((c) => stats.get(c.slug)?.[chart]);
  const Heading = q || tag || chart ? "h1" : "h2";

  return (
    <Shell q={q} tag={tag} chart={chart} hero={q || tag || chart ? undefined : "Find a sound. Press play."}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <Heading className={`${heading} first-letter:uppercase`}>
            {q ? `Results for “${q}”` : tag || (chart ? CHARTS[chart] : "All sounds")}
          </Heading>
          <p role="status" className="mt-1 font-mono text-xs text-soft">
            {results.length} {results.length === 1 ? "sound" : "sounds"}
            {q && tag && ` tagged ${tag}`}
          </p>
        </div>
        {showCharts && <ChartLinks q={q} tag={tag} chart={chart} />}
      </div>

      {chartIsEmpty && results.length > 0 && (
        <p className="mt-4 text-soft">No {chart} yet, so these are in the usual order.</p>
      )}

      {(q || tag) && results.length > 1 && (
        <div className="mt-5">
          <PackButton
            name={`soundclip-${(q || tag).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "search"}`}
            files={results.map((c) => ({ slug: c.slug, src: soundUrl(c) }))}
          />
        </div>
      )}

      {results.length ? (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {results.map((clip) => (
            <ClipCard
              key={clip.slug}
              clip={clip}
              stats={stats.get(clip.slug) ?? NO_STATS}
              voting={voting}
              chart={chart}
            />
          ))}
        </ul>
      ) : (
        <div className="mt-6">
          <p>Nothing matches that. Try another word or tag.</p>
          <Link href="/" className={`${primary} mt-5`}>
            Show all sounds
          </Link>
        </div>
      )}
    </Shell>
  );
}

function ChartLinks({ q, tag, chart }: { q: string; tag: string; chart?: Chart }) {
  const links: [Chart | undefined, string][] = [[undefined, "Usual order"], ...(Object.entries(CHARTS) as [Chart, string][])];
  return (
    <nav aria-label="Order" className="-mx-4 flex max-w-[100vw] overflow-x-auto px-4 text-sm sm:mx-0 sm:px-0">
      {links.map(([key, label]) => (
        <Link
          key={label}
          href={listHref(q, tag, key)}
          aria-current={chart === key ? "true" : undefined}
          className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-3 text-soft hover:text-ink aria-[current]:border-ink aria-[current]:font-medium aria-[current]:text-ink"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
