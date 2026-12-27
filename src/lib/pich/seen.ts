import type { Locale } from "@/lib/i18n";
import { load, save } from "@/lib/storage";

const seenKey = (lang: Locale) => `korsi:pich:seen:v1:${lang}`;

/** Ids of the words this device has shown, in any mode, oldest first. */
export const loadSeen = (lang: Locale) => load<number[]>(seenKey(lang)) ?? [];

/** Moves a word to the end of the list, as the one seen most recently. */
export function markSeen(lang: Locale, id: number) {
  save(seenKey(lang), [...loadSeen(lang).filter((other) => other !== id), id]);
}
