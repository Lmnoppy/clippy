import Form from "next/form";
import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { tagCounts, type Chart } from "@/lib/clips";
import { features } from "@/lib/features";
import { SITE_NAME } from "@/lib/site";
import { getClips } from "@/lib/store";
import { Icon } from "./icons";

export function listHref(q: string, tag: string, chart?: Chart) {
  const params = new URLSearchParams({ ...(q && { q }), ...(tag && { tag }), ...(chart && { sort: chart }) });
  return params.size ? `/?${params}` : "/";
}

type Props = {
  q?: string;
  /** The tag being shown, or null on pages that aren't a list. */
  tag?: string | null;
  chart?: Chart;
  /** Big heading above the search box, for the home page. */
  hero?: string;
  children: React.ReactNode;
};

const navLink = "inline-flex min-h-11 items-center rounded-full px-3 text-sm text-soft hover:text-ink";

export async function Shell({ q = "", tag = null, chart, hero, children }: Props) {
  const [clips, viewer] = await Promise.all([getClips(), getViewer()]);
  return (
    <div className="relative isolate">
      {hero && <div aria-hidden className="mesh absolute inset-x-0 top-16 -z-10 h-[380px]" />}
      <div className="mx-auto max-w-[1400px] px-4 pb-32 sm:px-6">
        <header className="py-4">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-xl font-semibold tracking-tight">
              <svg viewBox="0 0 64 64" aria-hidden className="size-7">
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="5.5"
                  d="M27.25 45V19a11.25 11.25 0 0 1 22.5 0v18a5.6 5.6 0 0 1-11.2 0V22"
                />
                <ellipse cx="20" cy="47.5" rx="10" ry="8.5" fill="currentColor" />
              </svg>
              {SITE_NAME}
            </Link>
            <nav aria-label="Site" className="flex items-center">
              <Link href="/apps" className={navLink}>
                Apps
              </Link>
              {/* On a phone these two are on the account page instead, where there's room. */}
              {viewer && features.uploads() && (
                <Link href="/upload" className={`${navLink} max-sm:hidden`}>
                  Upload
                </Link>
              )}
              {viewer?.isAdmin && (
                <Link href="/admin" className={`${navLink} max-sm:hidden`}>
                  Admin
                </Link>
              )}
              {features.signIn() && (
                <Link href="/account" className={navLink}>
                  <span className="max-w-32 truncate">{viewer ? viewer.name : "Sign in"}</span>
                </Link>
              )}
            </nav>
          </div>
          {hero && (
            <h1 className="mt-8 text-center text-4xl leading-none font-semibold tracking-[-1.8px] text-balance sm:mt-16 sm:text-5xl sm:tracking-[-2.4px]">
              {hero}
            </h1>
          )}
        </header>

        <Form
          action="/"
          role="search"
          className={`mx-auto flex max-w-xl items-center gap-2 rounded-full bg-canvas p-1.5 pl-4 shadow-hover ${hero ? "mt-8" : "mt-2"}`}
        >
          {tag && <input type="hidden" name="tag" value={tag} />}
          {chart && <input type="hidden" name="sort" value={chart} />}
          <Icon name="search" className="size-5 shrink-0 text-soft" />
          <input
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            maxLength={80}
            enterKeyHint="search"
            aria-label="Search sounds"
            placeholder={`Search ${clips.length} sounds`}
            className="h-11 min-w-0 flex-1 rounded-md bg-transparent px-1 text-base placeholder:text-soft"
          />
          <button
            type="submit"
            className="h-11 cursor-pointer rounded-full bg-ink px-5 font-medium text-white hover:bg-[#383838]"
          >
            Search
          </button>
        </Form>

        {tag !== null && (
          <nav
            aria-label="Tags"
            className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 text-sm sm:mx-auto sm:max-w-3xl sm:flex-wrap sm:justify-center sm:px-0"
          >
            {["", ...tagCounts(clips).map(([name]) => name)].map((name) => (
              <Link
                key={name}
                href={listHref(q, name, chart)}
                aria-current={tag === name ? "true" : undefined}
                className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-canvas px-3.5 text-soft shadow-card hover:text-ink aria-[current]:bg-ink aria-[current]:text-white"
              >
                <span className="first-letter:uppercase">{name || "All sounds"}</span>
              </Link>
            ))}
          </nav>
        )}

        <main className="mt-10 sm:mt-14">{children}</main>

        <footer className="mt-20 border-t border-edge pt-6 text-sm text-soft">
          Every sound here is free to use anywhere, with no credit needed.
        </footer>
      </div>
    </div>
  );
}
