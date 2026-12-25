import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { heading } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { features } from "@/lib/features";
import { MB } from "@/lib/limits";
import { getLimits } from "@/lib/store";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Upload a clip", robots: { index: false } };

export default async function UploadPage() {
  if (!features.uploads()) notFound();
  if (!(await getViewer())) redirect("/account");
  const { maxBytes, maxSeconds } = await getLimits();

  return (
    <Shell>
      <div className="mx-auto max-w-xl">
        <h1 className={heading}>Upload a clip</h1>
        <p className="mt-2 text-soft">
          MP3, up to {Number((maxBytes / MB).toFixed(2))} MB and {maxSeconds} seconds. We listen to each clip before it goes on
          the site.
        </p>
        <UploadForm maxBytes={maxBytes} />
      </div>
    </Shell>
  );
}
