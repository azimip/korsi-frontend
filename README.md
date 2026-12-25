# Korsi frontend

Next.js + TypeScript + Tailwind. Persian (`/fa`, right to left) and English (`/en`).

## Run locally

Needs Node 24 (`nvm use`) and the backend on port 8000.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Checks: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`

## Layout

- `src/lib/i18n.ts`: languages, text and number formatting
- `src/lib/pich/game.ts`: Pich rules as a pure reducer, no UI
- `src/app/[lang]/pich/`: Pich screens
