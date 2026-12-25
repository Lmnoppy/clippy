// Tells Discord which commands the bot has. Run once, and again after changing them:
// npm run discord:register
import { existsSync } from "node:fs";
import { COMMANDS } from "../src/lib/discord-commands.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const { DISCORD_CLIENT_ID: id, DISCORD_BOT_TOKEN: token } = process.env;
if (!id || !token) {
  console.error("Set DISCORD_CLIENT_ID and DISCORD_BOT_TOKEN in .env.local first. See .env.example.");
  process.exit(1);
}

const response = await fetch(`https://discord.com/api/v10/applications/${id}/commands`, {
  method: "PUT",
  headers: { authorization: `Bot ${token}`, "content-type": "application/json" },
  body: JSON.stringify(COMMANDS),
});
if (!response.ok) {
  console.error(`Discord said ${response.status}: ${await response.text()}`);
  process.exit(1);
}
console.log(`Registered ${COMMANDS.map((c) => `/${c.name}`).join(" and ")}.`);
