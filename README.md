# This or That

Spotify-based **this or that** progressive web app. Search an artist, hear short previews of their top tracks two at a time, and push winners through single-elimination rounds until a champion is crowned.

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

## Production

```bash
npm run build
npm start
```

Express serves the Vite build and API on `PORT` (default `3001`).

## How it works

1. Search artists via the Spotify Web API (Client Credentials — no user login).
2. Load that artist’s top tracks.
3. Resolve ~30s preview URLs with [`spotify-preview-finder`](https://www.npmjs.com/package/spotify-preview-finder) on the server (keeps secrets off the client).
4. Run king-of-the-hill this-or-that: the winner stays, the next track challenges (max 10 songs).
5. Repeat until every track has faced the incumbent; the last winner is champion.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Client + API together |
| `npm run build` | Typecheck + production client build |
| `npm start` | Serve built app + API |

## Stack

Vite, React, TypeScript, `vite-plugin-pwa`, Express, Spotify Web API, `spotify-preview-finder`.
