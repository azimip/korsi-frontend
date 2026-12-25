import { dictionaries } from "@/lib/i18n";
import { currentTwist } from "@/lib/pich/game";
import type { ScreenProps } from "./shared";

/** The rule for this lap. Renders nothing outside Twisted Pich. */
export function Twist({ lang, game }: Omit<ScreenProps, "dispatch">) {
  if (game.mode !== "twisted") return null;
  const t = dictionaries[lang].pich;
  return (
    <p role="status" className="w-full rounded-2xl bg-saffron px-4 py-3 text-center text-night short:py-1.5">
      <span className="text-sm font-bold">{t.twist}</span>
      <span className="block font-display text-2xl leading-snug short:text-xl text-balance">
        {t.twists[currentTwist(game) % t.twists.length]}
      </span>
    </p>
  );
}
