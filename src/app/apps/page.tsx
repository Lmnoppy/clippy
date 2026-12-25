import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PackButton } from "@/components/pack-button";
import { Shell } from "@/components/shell";
import { card, heading, primary } from "@/components/ui";
import { soundUrl } from "@/lib/clips";
import { CREATE_EXPRESSIONS } from "@/lib/discord-commands";
import { features } from "@/lib/features";
import { getClips } from "@/lib/store";

export const metadata: Metadata = {
  title: "Discord and soundboard apps",
  description: "Add SoundClip sounds to a Discord server, Resanance or another soundboard app.",
};

const inviteUrl = () =>
  `https://discord.com/oauth2/authorize?${new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID!,
    scope: "bot applications.commands",
    permissions: String(CREATE_EXPRESSIONS),
  })}`;

const title = "text-xl font-semibold tracking-[-0.6px]";
const steps = "mt-3 list-decimal space-y-2 pl-5";
const command = "rounded-sm bg-inset px-1.5 py-0.5 font-mono text-[13px]";

export default async function AppsPage() {
  await connection();
  const clips = await getClips();
  const bot = features.discordBot();

  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <h1 className={heading}>Use these sounds elsewhere</h1>

        <section className={`${card} mt-8`}>
          <h2 className={title}>Discord server soundboard</h2>
          {bot && (
            <>
              <p className="mt-2 text-soft">
                Add the bot to your server, then pick sounds without leaving Discord. It can only add sounds. It can&apos;t read
                your messages.
              </p>
              <ul className="mt-3 space-y-2">
                <li>
                  <code className={command}>/addclip</code> puts a sound on the server&apos;s soundboard.
                </li>
                <li>
                  <code className={command}>/clip</code> posts a link to a sound in the channel.
                </li>
              </ul>
              <a href={inviteUrl()} className={`${primary} mt-5`}>
                Add the bot to Discord
              </a>
              <h3 className="mt-7 font-medium">Without the bot</h3>
            </>
          )}
          <ol className={steps}>
            <li>Download a sound here.</li>
            <li>In Discord, open Server Settings, then Soundboard, and choose Upload Sound.</li>
            <li>Pick the file and give it a name.</li>
          </ol>
          <p className="mt-4 text-sm text-soft">
            Either way, you need the Create Expressions permission in that server. Discord sounds can be up to 5.2 seconds long.
          </p>
        </section>

        <section className={`${card} mt-6`}>
          <h2 className={title}>Resanance and other soundboard apps</h2>
          <p className="mt-2 text-soft">Every sound is an ordinary MP3, so it works in any app that plays your own files.</p>
          <ol className={steps}>
            <li>Download one sound, or the whole set below.</li>
            <li>If you took the whole set, unzip it into a folder you&apos;ll keep.</li>
            <li>Add the files in your soundboard app, and give each one a key.</li>
          </ol>
          <div className="mt-5">
            <PackButton name="soundclip-all" files={clips.map((c) => ({ slug: c.slug, src: soundUrl(c) }))} />
          </div>
          <p className="mt-4 text-sm text-soft">
            Want fewer? <Link href="/" className="underline underline-offset-4">Pick a tag</Link>, and download just those.
          </p>
        </section>
      </div>
    </Shell>
  );
}
