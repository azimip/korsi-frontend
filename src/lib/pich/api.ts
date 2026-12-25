import type { Locale } from "@/lib/i18n";
import type { Word } from "./game";

export async function fetchWords(lang: Locale): Promise<Word[]> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/pich/words/?lang=${lang}`,
  );
  if (!response.ok) throw new Error(`Words request failed: ${response.status}`);
  const words: Word[] = await response.json();
  if (words.length === 0) throw new Error("The word list is empty");
  return words;
}
