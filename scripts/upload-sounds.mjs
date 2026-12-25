// Copies public/sounds to Vercel Blob. Run with: npm run sounds:upload
// Reads BLOB_READ_WRITE_TOKEN from .env.local, and never prints it.
import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { put } from "@vercel/blob";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.error("Set BLOB_READ_WRITE_TOKEN in .env.local first. See .env.example.");
  process.exit(1);
}

const dir = new URL("../public/sounds/", import.meta.url);
const files = (await readdir(dir)).filter((f) => f.endsWith(".mp3"));
let base = "";
for (const file of files) {
  const { url } = await put(`sounds/${file}`, await readFile(new URL(file, dir)), {
    access: "public",
    contentType: "audio/mpeg",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  base = url.slice(0, url.lastIndexOf("/"));
}
console.log(`Uploaded ${files.length} sounds. Set this in Vercel:\nSOUNDS_BASE_URL=${base}`);
