"use client";

import { useEffect, useReducer } from "react";
import type { Locale } from "@/lib/i18n";
import { type Game, reduce } from "@/lib/pich/game";
import { load, save } from "@/lib/storage";
import { Playing } from "./Playing";
import { Finished, Handoff } from "./Screens";
import { Setup } from "./Setup";

// Change the version when the shape of Game changes, so old saves are ignored.
const storageKey = (lang: Locale) => `korsi:pich:v5:${lang}`;

export function PichGame({ lang }: { lang: Locale }) {
  const [game, dispatch] = useReducer(reduce, storageKey(lang), load<Game>);

  useEffect(() => save(storageKey(lang), game), [lang, game]);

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
