"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { vote } from "@/app/actions";
import { Icon } from "./icons";

type Props = { slug: string; title: string; votes: number; voted: boolean; signedIn: boolean };

const look =
  "inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full px-2 font-mono text-xs hover:bg-inset";

export function VoteButton({ slug, title, votes, voted, signedIn }: Props) {
  const [state, setState] = useState({ votes, voted });
  const [pending, startTransition] = useTransition();
  const label = `Vote for ${title}`;

  if (!signedIn) {
    return (
      <Link href="/account" className={`${look} text-soft`}>
        <Icon name="vote" className="size-4" />
        <span className="sr-only">Sign in to vote for {title}, votes: </span>
        {votes}
      </Link>
    );
  }

  function press() {
    const before = state;
    const on = !before.voted;
    setState({ voted: on, votes: before.votes + (on ? 1 : -1) });
    startTransition(async () => {
      const saved = await vote(slug, on).catch(() => false);
      if (!saved) setState(before);
    });
  }

  return (
    <button
      type="button"
      onClick={press}
      disabled={pending}
      aria-pressed={state.voted}
      className={`${look} ${state.voted ? "text-link" : "text-soft"}`}
    >
      <Icon name="vote" className="size-4" />
      <span className="sr-only">{label}, votes: </span>
      {state.votes}
    </button>
  );
}
