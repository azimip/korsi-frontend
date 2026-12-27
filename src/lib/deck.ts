import type { Locale } from "./i18n";
import { fetchPrompts, fetchWords } from "./pich/api";
import { shuffle } from "./pich/game";
import { loadSeen } from "./pich/seen";

export type Card = { id: number; text: string };

/** Enough for one game, and small enough to save after every tap. */
const DECK_SIZE = 150;

/** New cards first in random order, then the ones seen longest ago. */
export function stackDeck(cards: Card[], seenIds: number[]): Card[] {
  const age = new Map(seenIds.map((id, i) => [id, i]));
  return shuffle(cards)
    .sort((a, b) => (age.get(a.id) ?? -1) - (age.get(b.id) ?? -1))
    .slice(0, DECK_SIZE)
    .map(({ id, text }) => ({ id, text }));
}

/** Easy and medium words. Shares its memory of seen words with Pich. */
export async function loadWordDeck(lang: Locale) {
  const words = (await fetchWords(lang)).filter((word) => word.difficulty < 3);
  return stackDeck(words, loadSeen(lang));
}

export async function loadPromptDeck(lang: Locale, game: "category" | "most") {
  return stackDeck(await fetchPrompts(lang, game), loadSeen(lang, "prompts"));
}
