import { dictionaries, fill, formatClock, formatNumber } from "@/lib/i18n";
import { BOMB_LIVES, currentTeamIndex, isIn, timeLeft } from "@/lib/pich/game";
import { type ScreenProps, teamStyle } from "./shared";

// How long rivals see that a correct guess cost them time in Brutal Pich.
const HIT_VISIBLE_MS = 1_000;

/** Every team's clock (or lives) and score. The team whose turn it is gets an outline. */
export function TeamStrip({
  lang,
  game,
  now,
}: Omit<ScreenProps, "dispatch"> & { now: number }) {
  const t = dictionaries[lang].pich;
  const { attacker } = game.lastTurn;
  const showHits =
    attacker !== null &&
    (game.phase === "handoff" || now < game.startsAt + HIT_VISIBLE_MS);
  return (
    <ul
      className="grid gap-2 rounded-2xl bg-night p-2"
      style={{ gridTemplateColumns: `repeat(${game.teams.length}, minmax(0, 1fr))` }}
    >
      {game.teams.map((team, i) => {
        const isOut = !isIn(team);
        const isCurrent = i === currentTeamIndex(game);
        return (
          <li
            key={i}
            aria-current={isCurrent || undefined}
            style={isOut ? undefined : teamStyle(i)}
            className={`rounded-xl px-1 py-1.5 text-center ${
              isOut ? "bg-dusk text-rose" : ""
            } ${isCurrent ? "outline-3 outline-cream" : ""}`}
          >
            <p className="truncate text-sm font-bold">{team.name}</p>
            <p className="font-display text-2xl leading-tight tabular-nums">
              {isOut ? (
                t.out
              ) : game.mode === "bomb" ? (
                <Lives lang={lang} lives={team.lives} />
              ) : (
                formatClock(lang, timeLeft(game, i, now))
              )}
            </p>
            {showHits && i !== attacker && !isOut ? (
              <p className="truncate text-sm font-bold">{t.hit}</p>
            ) : (
              <p className="text-sm">
                {fill(t.points, { n: formatNumber(lang, team.score) })}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Lives({ lang, lives }: { lang: ScreenProps["lang"]; lives: number }) {
  const label = fill(dictionaries[lang].pich.lives, { n: formatNumber(lang, lives) });
  return (
    <span role="img" aria-label={label} className="font-sans tracking-wide">
      {/* U+FE0E keeps phones from turning the hearts into emoji. */}
      {"♥\uFE0E".repeat(lives)}
      <span className="opacity-35">{"♥\uFE0E".repeat(BOMB_LIVES - lives)}</span>
    </span>
  );
}
