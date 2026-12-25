# SoundClip

Free sound clips for soundboards. Browse, search, play, download, share and vote.
Built with Next.js and hosted on Vercel.

## Run it

```sh
npm ci
npm run dev
```

It works with no settings, as a site you can browse, play and download from. Copy `.env.example` to `.env.local` to add the rest:

| To get | Set |
| --- | --- |
| Download and share counts, and the charts | `DATABASE_URL`, `BETTER_AUTH_SECRET` |
| Sign-in and votes | the two above, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` |
| The Discord bot | `DISCORD_CLIENT_ID`, `DISCORD_PUBLIC_KEY`, `DISCORD_BOT_TOKEN` |
| The admin panel at `/admin` | all of the above, and `ADMIN_EMAILS` |

For a database on your own computer:

```sh
docker run -d --name soundclip-db -e POSTGRES_PASSWORD=local -p 5432:5432 postgres:17
# then, in .env.local: DATABASE_URL=postgres://postgres:local@localhost:5432/postgres
npm run db:migrate
```

After changing `src/lib/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.

## Discord bot

`/addclip` adds a sound to a server's soundboard, and `/clip` posts a link to one. Discord calls the site at `/api/discord`, so there is no separate bot to keep running.

1. Create an application at <https://discord.com/developers/applications>. Sign-in can use the same one.
2. Put its client ID, public key and bot token in Vercel, and in `.env.local`.
3. Deploy the site, then set the application's Interactions Endpoint URL to `https://<your domain>/api/discord`. Discord checks the address straight away, so the site must be live first.
4. Run `npm run discord:register` once, and again after changing `src/lib/discord-commands.ts`.
5. Use the button on `/apps` to add the bot to a server.

The bot only asks for the Create Expressions permission. Sounds over Discord's 5.2 second limit are cut to fit.

## Uploads

Uploads are built but switched off until the legal side is settled. Only the `UPLOADS_ENABLED` server setting turns them on. There is no switch in the admin panel, so nobody can do it by accident. When they are on, an admin must approve each clip before it appears.

## What the site stores about people

- **Accounts:** Discord name, picture link and email address, and the clips someone voted for. People can delete all of this from their account page.
- **Sessions:** the address and browser used to sign in, until the session ends.
- **Counts:** to count a visitor once a day, the site keeps a keyed hash of their address for up to two days. It never stores the address itself.

## Keep secrets out

This repository is public, so anything committed here is public for good.

- Real values go in `.env.local`, Vercel settings or GitHub Actions secrets. Git ignores every `.env` file except `.env.example`.
- Never give a secret a name that starts with `NEXT_PUBLIC_`, because Next.js sends those to the browser.
- Install [gitleaks](https://github.com/gitleaks/gitleaks), then run `npm run hooks:install` once. It blocks commits that contain a secret. GitHub Actions runs the same scan.
- If a secret does get committed, revoke it straight away. Deleting the commit is not enough.

## Deploy

GitHub Actions checks every pull request. Once Vercel is set up, it deploys a preview for each pull request and deploys `main` to production.

1. Run `npx vercel link` on your computer. It writes `.vercel/project.json`, which git ignores.
2. In GitHub, under Settings > Environments, create `production` and `preview`. In each, add the secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`.
3. In Vercel, add the settings from `.env.example` that you want, for Production.
4. To update the database on each production deploy, add `DATABASE_URL` as a secret in the `production` environment on GitHub too.
5. Under Settings > Secrets and variables > Actions > Variables, set `VERCEL_ENABLED` to `true`.

## Sounds

`npm run sounds:build` generates every starter sound from `scripts/make-sounds.py`, so none of them is copied from a recording. They are released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

To serve them from Vercel Blob, put `BLOB_READ_WRITE_TOKEN` in `.env.local`, run `npm run sounds:upload`, and set the `SOUNDS_BASE_URL` it prints in Vercel. Without it, the site serves the copies in `public/sounds`.
