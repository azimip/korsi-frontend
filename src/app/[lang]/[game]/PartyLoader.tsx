"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/lib/i18n";
import type { PartyGame } from "@/lib/party";

// Games restore themselves from localStorage, which only exists in the browser.
const games = {
  spy: dynamic(() => import("./Spy").then((m) => m.Spy), { ssr: false }),
  forehead: dynamic(() => import("./Forehead").then((m) => m.Forehead), { ssr: false }),
  potato: dynamic(() => import("./HotPotato").then((m) => m.HotPotato), { ssr: false }),
  most: dynamic(() => import("./MostLikely").then((m) => m.MostLikely), { ssr: false }),
};

export function PartyLoader({ lang, game }: { lang: Locale; game: PartyGame }) {
  const Game = games[game];
  return <Game lang={lang} />;
}
