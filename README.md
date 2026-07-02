# 🏁 Flagle

Real-time 1v1 flag duel game. Omegle-style random matchmaking — first to name the flag wins the round, best of 3 wins the match.

## Run locally

```bash
npm install
npm start
```

Open http://localhost:3000 in two browser windows (one normal, one incognito), sign up two accounts, hit PLAY in both.

## Environment variables

| Var | Purpose | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `JWT_SECRET` | Token signing secret — **set a long random string in production** | dev value |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID (enables the Google Sign-In button) | disabled |
| `DB_PATH` | SQLite file location | `./flagle.db` |

## Google login setup

1. Go to https://console.cloud.google.com → APIs & Services → Credentials
2. Create an OAuth 2.0 Client ID (Web application)
3. Add your deployed URL (and `http://localhost:3000`) to Authorized JavaScript origins
4. Set `GOOGLE_CLIENT_ID` env var to the client ID. Done — no secret needed (ID-token flow).

## Deploying (Render example)

- Create a Web Service from this repo/folder, runtime Node
- Build: `npm install` — Start: `npm start`
- Add a persistent disk mounted at `/data` and set `DB_PATH=/data/flagle.db` (otherwise stats reset on redeploy)
- Set `JWT_SECRET` and (optionally) `GOOGLE_CLIENT_ID`

## Game rules

- Best of 3, first correct answer per round scores; 20s round timer
- Difficulty ramps up: round 1 easy flag, round 2 medium, round 3 + sudden death hard
- Optional face-to-face camera: peer-to-peer WebRTC video between opponents (toggle on home screen; video never touches the server — only signaling does)
- Tied after 3 rounds → sudden death (up to 2 extra rounds, then draw)
- Win streak +1 per match win, resets on loss
- Anti-spam: max 1 guess/500ms, 4 rapid wrong guesses → 2s lock
- Accepts aliases (USA, UK, Holland, Czechia…), case/punctuation/accent insensitive

## Tests

```bash
DB_PATH=/tmp/flagle_e2e.db PORT=3100 node server.js &
node test/e2e.js
```
