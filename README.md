# Chune or Tune

Spotify-based **Chune or Tune** progressive web app. Search an artist, hear short previews of their top tracks two at a time, and crown a champion via winner-stays matches.

## Setup

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Copy Client ID and Client Secret into a local env file:

```bash
cp .env.example .env
```

```env
SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
PORT=3001
```

3. Install and run:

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
4. Deploy. You’ll get a URL like `your-project.vercel.app`.
5. In the Spotify Developer Dashboard, no redirect URI is required for Client Credentials.

Optional local Node production (non-Vercel):

```bash
npm run build
npm start
```

## How it works

1. Search artists via the Spotify Web API (Client Credentials — no user login).
2. Load up to 10 top tracks quickly (previews are **not** fetched up front).
3. For each matchup, resolve ~30s preview URLs on demand with [`spotify-preview-finder`](https://www.npmjs.com/package/spotify-preview-finder) via `/api/preview` (fits Vercel Hobby timeouts).
4. Winner stays; the next track challenges until the queue is empty.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Client + API together |
| `npm run build` | Typecheck + production client build |
| `npm start` | Serve built app + API (Node) |

## Stack

Vite, React, TypeScript, `vite-plugin-pwa`, Express (local), Vercel serverless `/api` routes, Spotify Web API, `spotify-preview-finder`.
