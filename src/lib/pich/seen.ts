import type { Locale } from "@/lib/i18n";
import { load, save } from "@/lib/storage";

type Kind = "words" | "prompts";

const seenKey = (lang: Locale, kind: Kind) =>
  kind === "words" ? `korsi:pich:seen:v1:${lang}` : `korsi:${kind}:seen:v1:${lang}`;

/** Ids of the cards this device has shown, in any game, oldest first. */
export const loadSeen = (lang: Locale, kind: Kind = "words") =>
  load<number[]>(seenKey(lang, kind)) ?? [];

/** Moves a card to the end of the list, as the one seen most recently. */
export function markSeen(lang: Locale, id: number, kind: Kind = "words") {
  const others = loadSeen(lang, kind).filter((other) => other !== id);
  save(seenKey(lang, kind), [...others, id]);
}
