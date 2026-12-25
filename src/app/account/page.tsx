import type { Metadata } from "next";
import Link from "next/link";
import { deleteAccount, signIn, signOut } from "@/app/actions";
import { Shell } from "@/components/shell";
import { card, danger, heading, primary, secondary } from "@/components/ui";
import { getViewer, type Viewer } from "@/lib/auth";
import { features } from "@/lib/features";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const viewer = await getViewer();
  const { error } = await searchParams;

  return (
    <Shell>
      <div className="mx-auto max-w-xl">{viewer ? <SignedIn {...viewer} /> : <SignedOut failed={Boolean(error)} />}</div>
    </Shell>
  );
}

function SignedOut({ failed }: { failed: boolean }) {
  if (!features.signIn()) return <h1 className={heading}>Sign-in isn&apos;t set up yet</h1>;
  return (
    <>
      <h1 className={heading}>Sign in to vote</h1>
      {failed && (
        <p role="alert" className="mt-4 text-bad">
          Discord didn&apos;t sign you in. Please try again. Your Discord account needs an email address.
        </p>
      )}
      <p className="mt-3 text-soft">
        We keep your Discord name, picture link and email address, and the clips you vote for. Your email is never shown to
        anyone else. You can delete it all from this page.
      </p>
      <form action={signIn} className="mt-6">
        <button className={primary}>Continue with Discord</button>
      </form>
    </>
  );
}

function SignedIn({ name, email, isAdmin }: Viewer) {
  return (
    <>
      <h1 className={`${heading} break-words`}>{name}</h1>
      <p className="mt-1 break-words text-soft">{email}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {isAdmin && (
          <Link href="/admin" className={`${secondary} sm:hidden`}>
            Admin
          </Link>
        )}
        {features.uploads() && (
          <Link href="/upload" className={`${secondary} sm:hidden`}>
            Upload a clip
          </Link>
        )}
        <form action={signOut}>
          <button className={secondary}>Sign out</button>
        </form>
      </div>

      <section className={`${card} mt-12`}>
        <h2 className="text-xl font-semibold tracking-[-0.6px]">Delete account</h2>
        <p className="mt-2 text-soft">This removes your details and your votes straight away. It can&apos;t be undone.</p>
        <form action={deleteAccount} className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <label className="flex min-h-11 items-center gap-2.5">
            <input type="checkbox" name="confirm" required className="size-5" />
            Yes, delete everything
          </label>
          <button className={danger}>Delete account</button>
        </form>
      </section>
    </>
  );
}
