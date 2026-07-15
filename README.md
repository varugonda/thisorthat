# Chune or Tune

Spotify-based **Chune or Tune** progressive web app. Search an artist, hear short previews of their top tracks two at a time, and crown a champion via winner-stays matches.

Guests can play without an account. Sign in with a username and password to save your results, see community top picks per artist, and run uncapped king-of-the-hill tournaments from a public Spotify playlist (paste the URL, then play or share a `/?pt=` link — recipients must be signed in).

## Setup

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Create a project in [Supabase](https://supabase.com/dashboard).
3. In the Supabase SQL editor, run the migrations in [`supabase/migrations/`](supabase/migrations/) (start with `20260713160000_accounts_results_leaderboards.sql`, then later numbered files in order).
4. In Supabase **Authentication → Providers → Email**:
   - Enable **Email**
   - Turn **on** “Allow new users to sign up” (required — accounts use usernames under the hood via the Email provider)
   - Turn **off** “Confirm email” so sign-up works immediately (no verification email)
5. In Supabase **Authentication → URL configuration**, set:
   - **Site URL**: `http://localhost:5173` (and your production URL later)
   - **Redirect URLs**: `http://localhost:5173` and your production origin
6. Copy env values into a local env file:

```bash
cp .env.example .env
```

```env
SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
PORT=3001
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_or_publishable_key_here
```

Supabase URL and **anon / publishable** key are under **Project Settings → API**. Use that public key only — never the `service_role` / `sb_secret_…` key in any `VITE_*` variable (Vite embeds those in the browser bundle). Without the anon key, the app still runs for guests; Sign in is hidden.

7. Install and run:

```bash
npm install
npm run dev
```

- App: [http://localhost:5173](http://localhost:5173)
- API: [http://localhost:3001](http://localhost:3001)

Vite proxies `/api` to the Express server in development.

## Deploy on Vercel

1. Push this repo and [import the project in Vercel](https://vercel.com/new).
2. Framework preset: **Vite** (build: `npm run build`, output: `dist`).
3. Add environment variables (Production + Preview):
   - `SPOTIFY_CLIENT_ID`
   - `SPOTIFY_CLIENT_SECRET`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. You’ll get a URL like `your-project.vercel.app`.
5. In the Spotify Developer Dashboard, no redirect URI is required for Client Credentials.
6. In Supabase Auth URL config, add your Vercel origin as **Site URL** / **Redirect URL**.

Optional local Node production (non-Vercel):

```bash
npm run build
npm start
```

## How it works

1. Search artists via the Spotify Web API (Client Credentials — no Spotify user login).
2. Load up to 10 top tracks quickly (previews are **not** fetched up front).
3. For each matchup, resolve ~30s preview URLs on demand with [`spotify-preview-finder`](https://www.npmjs.com/package/spotify-preview-finder) via `/api/preview` (fits Vercel Hobby timeouts).
4. Winner stays; the next track challenges until the queue is empty.
5. Signed-in users (Supabase username/password auth) save each champion to personal history and update a one-pick-per-artist community leaderboard.
6. Signed-in users can paste a public Spotify playlist URL to build an uncapped playlist tournament, then Play or Share (`/?pt=<uuid>`). Shared links require sign-in.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Client + API together |
| `npm run build` | Typecheck + production client build |
| `npm start` | Serve built app + API (Node) |

## Stack

Vite, React, TypeScript, `vite-plugin-pwa`, Express (local), Vercel serverless `/api` routes, Spotify Web API, `spotify-preview-finder`, Supabase Auth + Postgres.
