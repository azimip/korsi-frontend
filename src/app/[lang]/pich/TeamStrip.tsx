import { dictionaries, fill, formatClock, formatNumber } from "@/lib/i18n";
import { currentTeamIndex, timeLeft } from "@/lib/pich/game";
import { type ScreenProps, teamStyle } from "./shared";

/** Every team's clock and score. The team whose turn it is gets an outline. */
export function TeamStrip({
  lang,
  game,
  now,
}: Omit<ScreenProps, "dispatch"> & { now: number }) {
  const t = dictionaries[lang].pich;
  return (
    <ul
      className="grid gap-2 rounded-2xl bg-night p-2"
      style={{ gridTemplateColumns: `repeat(${game.teams.length}, minmax(0, 1fr))` }}
    >
      {game.teams.map((team, i) => {
        const left = timeLeft(game, i, now);
        const isOut = team.timeLeft === 0;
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
              {isOut ? t.out : formatClock(lang, left)}
            </p>
            <p className="text-sm">
              {fill(t.points, { n: formatNumber(lang, team.score) })}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
