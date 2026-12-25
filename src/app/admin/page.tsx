import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { approveClip, removeClip } from "@/app/actions";
import { Shell } from "@/components/shell";
import { card, danger, heading, primary } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { features } from "@/lib/features";
import { MB } from "@/lib/limits";
import { getLimits, getTotals, getUploads, type Upload } from "@/lib/store";
import { LimitsForm } from "./limits-form";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminPage() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) notFound();
  const [limits, totals, pending, approved] = await Promise.all([
    getLimits(),
    getTotals(),
    getUploads("pending"),
    getUploads("approved"),
  ]);

  return (
    <Shell>
      <div className="mx-auto max-w-3xl">
        <h1 className={heading}>Admin</h1>

        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {Object.entries({ People: totals.users, Votes: totals.votes, Downloads: totals.downloads, Shares: totals.shares }).map(
            ([label, n]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-sm text-soft">{label}</dt>
                <dd className="text-3xl font-semibold tracking-[-1.28px]">{n.toLocaleString("en-GB")}</dd>
              </div>
            ),
          )}
        </dl>

        <section className={`${card} mt-10`}>
          <h2 className="text-xl font-semibold tracking-[-0.6px]">Clip limits</h2>
          <p className="mt-1 text-soft">These apply to new uploads. Clips already on the site stay as they are.</p>
          <LimitsForm mb={Number((limits.maxBytes / MB).toFixed(2))} seconds={limits.maxSeconds} />
        </section>

        <section className={`${card} mt-6`}>
          <h2 className="text-xl font-semibold tracking-[-0.6px]">Uploads</h2>
          <p className="mt-1 text-soft">
            {features.uploads()
              ? "Uploads are on. Nothing appears on the site until you approve it."
              : "Uploads are switched off, so nobody can send clips."}
          </p>
          <Clips title="Waiting for you" clips={pending} canApprove />
          <Clips title="On the site" clips={approved} />
        </section>
      </div>
    </Shell>
  );
}

function Clips({ title, clips, canApprove }: { title: string; clips: Upload[]; canApprove?: boolean }) {
  if (!clips.length) return null;
  return (
    <>
      <h3 className="mt-6 font-medium">{title}</h3>
      <ul className="mt-2 divide-y divide-edge">
        {clips.map((clip) => (
          <li key={clip.slug} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
            <div className="min-w-0 flex-1 basis-52">
              <p className="font-medium break-words">{clip.title}</p>
              <p className="font-mono text-xs text-soft">
                {clip.seconds.toFixed(1)}s, {Math.ceil(clip.bytes / 1024)} KB, {clip.tags.join(", ")}
              </p>
            </div>
            <audio controls preload="none" src={clip.url} aria-label={`Listen to ${clip.title}`} className="h-11 w-60 max-w-full" />
            <div className="flex gap-2">
              {canApprove && (
                <form action={approveClip.bind(null, clip.slug)}>
                  <button className={primary}>
                    Approve<span className="sr-only"> {clip.title}</span>
                  </button>
                </form>
              )}
              <form action={removeClip.bind(null, clip.slug)}>
                <button className={danger}>
                  {canApprove ? "Reject" : "Remove"}
                  <span className="sr-only"> {clip.title}</span>
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
