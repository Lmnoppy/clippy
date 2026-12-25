import "server-only";

const has = (...names: string[]) => names.every((name) => Boolean(process.env[name]));

/** The site works without any of these. Each part appears once its settings exist. */
export const features = {
  /** Vote totals, download and share counts, and saved limits. */
  database: () => has("DATABASE_URL", "BETTER_AUTH_SECRET"),
  signIn: () => features.database() && has("DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET"),
  discordBot: () => has("DISCORD_CLIENT_ID", "DISCORD_PUBLIC_KEY", "DISCORD_BOT_TOKEN"),
  /**
   * Off until the legal side is settled. This is a server setting and not an
   * admin switch, so nobody can turn uploads on with a stray click.
   */
  uploads: () => process.env.UPLOADS_ENABLED === "true" && features.signIn() && has("BLOB_READ_WRITE_TOKEN"),
};
