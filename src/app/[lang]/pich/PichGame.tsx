"use client";

import { useEffect, useReducer } from "react";
import type { Locale } from "@/lib/i18n";
import { type Game, reduce } from "@/lib/pich/game";
import { Playing } from "./Playing";
import { Finished, Handoff } from "./Screens";
import { Setup } from "./Setup";

// Change the version when the shape of Game changes, so old saves are ignored.
const storageKey = (lang: Locale) => `korsi:pich:v3:${lang}`;

function loadGame(lang: Locale): Game | null {
  try {
    return JSON.parse(localStorage.getItem(storageKey(lang)) ?? "null");
  } catch {
    return null;
  }
}

function saveGame(lang: Locale, game: Game | null) {
  try {
    if (game) localStorage.setItem(storageKey(lang), JSON.stringify(game));
    else localStorage.removeItem(storageKey(lang));
  } catch {
    // Storage can be blocked or full. The game still works, it just won't survive a refresh.
  }
}

export function PichGame({ lang }: { lang: Locale }) {
  const [game, dispatch] = useReducer(reduce, lang, loadGame);

  useEffect(() => saveGame(lang, game), [lang, game]);

  if (!game) return <Setup lang={lang} dispatch={dispatch} />;
  const props = { lang, game, dispatch };
  switch (game.phase) {
    case "handoff":
      return <Handoff {...props} />;
    case "playing":
      return <Playing {...props} />;
    case "finished":
      return <Finished {...props} />;
  }
}
