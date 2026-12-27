import type { Locale } from "@/lib/i18n";
import type { Word } from "./game";

// Same-origin on purpose: next.config.ts forwards /api to the backend.
async function fetchList<T>(name: string, lang: Locale, query = ""): Promise<T[]> {
  const response = await fetch(`/api/pich/${name}?lang=${lang}${query}`);
  if (!response.ok) throw new Error(`${name} request failed: ${response.status}`);
  const items: T[] = await response.json();
  if (items.length === 0) throw new Error(`No ${name} for ${lang}`);
  return items;
}

export const fetchWords = (lang: Locale) => fetchList<Word>("words", lang);

export const fetchTwists = async (lang: Locale) =>
  (await fetchList<{ text: string }>("twists", lang)).map((twist) => twist.text);

export const fetchPrompts = (lang: Locale, game: "category" | "most") =>
  fetchList<{ id: number; text: string }>("prompts", lang, `&game=${game}`);
