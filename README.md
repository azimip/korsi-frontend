# Korsi frontend

Next.js + TypeScript + Tailwind. Persian (`/fa`, right to left) and English (`/en`).

## Run locally

Needs Node 24 (`nvm use`) and the backend on port 8000.

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Play on a phone

`npm run phone` builds the app and serves it to every device on the same Wi-Fi, on port 3001. Open `http://<this computer's IP>:3001` on the phone (`ipconfig getifaddr en0` shows the IP on a Mac). The backend can stay on localhost, because the app forwards `/api` to it.

Checks: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`

## Layout

- `src/lib/i18n.ts`: languages, text and number formatting
- `src/lib/pich/game.ts`: Pich rules as a pure reducer, no UI
- `src/app/[lang]/pich/`: Pich screens
- `src/app/[lang]/[game]/`: the party games (Spy, On Your Forehead, Hot Potato, Most Likely To), texts in `src/lib/party.ts`
