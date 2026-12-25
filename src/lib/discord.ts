import "server-only";
import { createPublicKey, verify } from "node:crypto";
import { searchClips, soundUrl, type Clip } from "./clips";
import { canAddSounds } from "./discord-commands";
import { DISCORD_MAX_BYTES, DISCORD_MAX_SECONDS } from "./limits";
import { trimMp3 } from "./mp3";
import { siteUrl } from "./site";

const API = "https://discord.com/api/v10";

/** Checks that a request really came from Discord, and was sent in the last five minutes. */
export function isFromDiscord(headers: Headers, body: string, publicKey: string, now = Date.now()): boolean {
  const signature = headers.get("x-signature-ed25519") ?? "";
  const timestamp = headers.get("x-signature-timestamp") ?? "";
  if (!/^[0-9a-f]{128}$/i.test(signature) || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  // Node wants a wrapped key, so this adds the fixed header for a raw Ed25519 one.
  const der = Buffer.from(`302a300506032b6570032100${publicKey}`, "hex");
  try {
    const key = createPublicKey({ key: der, format: "der", type: "spki" });
    return verify(null, Buffer.from(timestamp + body), key, Buffer.from(signature, "hex"));
  } catch {
    return false;
  }
}

export type Interaction = {
  type: number;
  token: string;
  application_id: string;
  guild_id?: string;
  member?: { permissions?: string; user?: { id: string } };
  user?: { id: string };
  app_permissions?: string;
  data?: { name: string; options?: { name: string; value?: unknown }[] };
};

export const soundOption = (i: Interaction) => String(i.data?.options?.find((o) => o.name === "sound")?.value ?? "");

/** Discord shows at most 25 suggestions. */
export function suggestions(clips: Clip[], typed: string) {
  return searchClips(clips, typed.slice(0, 80))
    .slice(0, 25)
    .map((c) => ({ name: `${c.title} (${c.seconds.toFixed(1)}s)`, value: c.slug }));
}

/** People can press Enter on text that isn't a suggestion, so this also accepts a title or a search. */
export function pickClip(clips: Clip[], value: string): Clip | undefined {
  const text = value.trim().toLowerCase();
  if (!text) return undefined;
  return (
    clips.find((c) => c.slug === text) ?? clips.find((c) => c.title.toLowerCase() === text) ?? searchClips(clips, text)[0]
  );
}

/** Why this person can't add a sound here, or null when they can. */
export function whyNot(i: Interaction): string | null {
  if (!i.guild_id) return "Use this in a server, so there's a soundboard to add to.";
  if (!canAddSounds(i.member?.permissions)) return "You need the Create Expressions permission in this server to add sounds.";
  if (!canAddSounds(i.app_permissions)) return "I need the Create Expressions permission in this server. Ask an admin to turn it on for me.";
  return null;
}

const REASONS: Record<number, string> = {
  30045: "This server's soundboard is full. Remove a sound and try again.",
  50001: "I can't reach this server. Ask an admin to add me again.",
  50013: "I need the Create Expressions permission in this server. Ask an admin to turn it on for me.",
};

/** Adds the clip to a server's soundboard, and returns what to tell the person. */
export async function addToSoundboard(clip: Clip, guildId: string): Promise<{ added: boolean; message: string }> {
  const file = await fetch(new URL(soundUrl(clip), siteUrl()), { signal: AbortSignal.timeout(10_000) });
  if (!file.ok) throw new Error(`Couldn't fetch ${clip.slug}: ${file.status}`);
  let data: Uint8Array = new Uint8Array(await file.arrayBuffer());

  // MP3s run a few hundredths longer than their sound, so this leaves a little room.
  const longest = DISCORD_MAX_SECONDS - 0.1;
  const trimmed = clip.seconds > longest;
  if (trimmed) data = trimMp3(data, longest);
  if (!data.length || data.length > DISCORD_MAX_BYTES) {
    return { added: false, message: `**${clip.title}** is too big for Discord's soundboard.` };
  }

  const response = await fetch(`${API}/guilds/${encodeURIComponent(guildId)}/soundboard-sounds`, {
    method: "POST",
    headers: {
      authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
      "content-type": "application/json",
      "x-audit-log-reason": "Added with /addclip",
    },
    body: JSON.stringify({
      name: clip.title.slice(0, 32),
      sound: `data:audio/mpeg;base64,${Buffer.from(data).toString("base64")}`,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (response.ok) {
    const cut = trimmed ? ` I cut it to the first ${longest.toFixed(1)} seconds, because Discord's limit is ${DISCORD_MAX_SECONDS}.` : "";
    return { added: true, message: `Added **${clip.title}** to the soundboard.${cut}` };
  }
  const { code } = (await response.json().catch(() => ({}))) as { code?: number };
  console.error(`Discord refused a soundboard sound: ${response.status}, code ${code}`);
  return { added: false, message: REASONS[code ?? 0] ?? "Discord didn't accept that sound. Please try again later." };
}

/** Replaces the "thinking" message. The interaction's own token is all this needs. */
export async function finishReply(i: Interaction, content: string): Promise<void> {
  const response = await fetch(`${API}/webhooks/${i.application_id}/${i.token}/messages/@original`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) console.error(`Couldn't finish a Discord reply: ${response.status}`);
}
