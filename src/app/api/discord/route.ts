import { after } from "next/server";
import {
  addToSoundboard,
  finishReply,
  isFromDiscord,
  pickClip,
  soundOption,
  suggestions,
  whyNot,
  type Interaction,
} from "@/lib/discord";
import { features } from "@/lib/features";
import { dailyHash } from "@/lib/request";
import { siteUrl } from "@/lib/site";
import { getClips, recordEvent } from "@/lib/store";

export const maxDuration = 30;

const PING = 1;
const COMMAND = 2;
const AUTOCOMPLETE = 4;
const ONLY_THEM = 64;

const say = (content: string, flags = 0) =>
  Response.json({ type: 4, data: { content, flags, allowed_mentions: { parse: [] } } });

/** Discord calls this address when someone uses the bot. */
export async function POST(request: Request) {
  if (!features.discordBot()) return new Response("The bot isn't set up", { status: 404 });
  const body = await request.text();
  if (!isFromDiscord(request.headers, body, process.env.DISCORD_PUBLIC_KEY!)) {
    return new Response("Bad signature", { status: 401 });
  }

  const interaction = JSON.parse(body) as Interaction;
  if (interaction.type === PING) return Response.json({ type: 1 });

  const clips = await getClips();
  if (interaction.type === AUTOCOMPLETE) {
    return Response.json({ type: 8, data: { choices: suggestions(clips, soundOption(interaction)) } });
  }
  if (interaction.type !== COMMAND) return new Response("Unknown interaction", { status: 400 });

  const clip = pickClip(clips, soundOption(interaction));
  if (!clip) return say("I couldn't find that sound. Try another word.", ONLY_THEM);

  if (interaction.data?.name === "clip") {
    return say(`**${clip.title}** ${new URL(`/clip/${clip.slug}`, siteUrl())}`);
  }
  if (interaction.data?.name !== "addclip") return say("I don't know that command.", ONLY_THEM);

  const problem = whyNot(interaction);
  if (problem) return say(problem, ONLY_THEM);

  // Discord allows three seconds for an answer, so this says "thinking" and adds the sound afterwards.
  after(async () => {
    const result = await addToSoundboard(clip, interaction.guild_id!).catch((error) => {
      console.error("Couldn't add a sound to Discord:", error);
      return { added: false, message: "Something went wrong. Please try again." };
    });
    await finishReply(interaction, result.message);
    if (result.added && features.database()) {
      const person = `discord:${interaction.member?.user?.id}`;
      await recordEvent(clip.slug, "download", dailyHash(person, process.env.BETTER_AUTH_SECRET!)).catch((error) =>
        console.error("Couldn't count a download:", error),
      );
    }
  });
  return Response.json({ type: 5, data: { flags: ONLY_THEM } });
}
