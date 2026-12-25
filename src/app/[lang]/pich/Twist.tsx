import { dictionaries } from "@/lib/i18n";
import { currentTwist } from "@/lib/pich/game";
import type { ScreenProps } from "./shared";

/** The rule for this lap, and a way to swap it. Only shows in Twisted Pich. */
export function Twist({ lang, game, dispatch }: ScreenProps) {
  if (game.mode !== "twisted") return null;
  const t = dictionaries[lang].pich;
  return (
    <div className="w-full rounded-2xl bg-saffron px-4 pt-1 pb-3 text-night short:pb-1.5">
      <div className="flex items-center justify-between text-sm font-bold">
        <span>{t.twist}</span>
        <button
          type="button"
          onClick={() => dispatch({ type: "newTwist", now: Date.now() })}
          className="py-2 ps-4 underline underline-offset-4"
        >
          {t.newTwist}
        </button>
      </div>
      <p
        role="status"
        className="text-center font-display text-2xl leading-snug text-balance short:text-xl"
      >
        {currentTwist(game)}
      </p>
    </div>
  );
}
