"use client";

import { dictionaries, fill, formatNumber } from "@/lib/i18n";
import {
  currentRound,
  currentTeamIndex,
  isLastTurn,
  turnPoints,
  winners,
} from "@/lib/pich/game";
import { unlockSound } from "@/lib/pich/sound";
import { type ScreenProps, teamStyle } from "./shared";

function Scoreboard({ lang, game, ranked }: Omit<ScreenProps, "dispatch"> & { ranked?: boolean }) {
  const rows = game.teams.map((team, index) => ({ ...team, index }));
  if (ranked) rows.sort((a, b) => b.score - a.score);
  return (
    <section>
      <h2 className="font-display text-2xl">{dictionaries[lang].pich.scores}</h2>
      <ul className="mt-3 space-y-2">
        {rows.map(({ index, name, score }) => (
          <li
            key={index}
            style={teamStyle(index)}
            className="flex items-center justify-between gap-4 rounded-2xl px-5 py-2.5 text-lg font-bold"
          >
            <span className="min-w-0 truncate">{name}</span>
            <span className="font-display text-3xl leading-tight font-normal">
              {formatNumber(lang, score)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Ready({ lang, game, dispatch }: ScreenProps) {
  const t = dictionaries[lang].pich;
  const index = currentTeamIndex(game);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-5 pb-8">
      <header className="flex items-center justify-between text-rose">
        <p className="font-bold">
          {fill(t.round, {
            n: formatNumber(lang, currentRound(game)),
            total: formatNumber(lang, game.rounds),
          })}
        </p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t.quitConfirm)) dispatch({ type: "quit" });
          }}
          className="py-3 ps-4 font-bold"
        >
          {t.quit}
        </button>
      </header>
      <div
        style={teamStyle(index)}
        className="mt-2 flex min-h-72 grow flex-col justify-center rounded-3xl p-7 text-center"
      >
        <p className="text-lg font-bold">{t.upNext}</p>
        <h1 className="font-display text-6xl leading-tight wrap-break-word">
          {game.teams[index].name}
        </h1>
        <p className="mt-5 leading-relaxed">
          {t.passPhone}
          <br />
          {t.swap}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          unlockSound();
          dispatch({ type: "beginTurn", now: Date.now() });
        }}
        className="btn mt-4 min-h-20 bg-cream text-2xl text-night"
      >
        {t.ready}
      </button>
      <div className="mt-8">
        <Scoreboard lang={lang} game={game} />
      </div>
    </main>
  );
}

export function Review({ lang, game, dispatch }: ScreenProps) {
  const t = dictionaries[lang].pich;
  const index = currentTeamIndex(game);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-8 pb-8">
      <h1 className="font-display text-5xl leading-tight">{t.timeUp}</h1>
      <div
        style={teamStyle(index)}
        className="mt-4 flex items-center justify-between gap-4 rounded-3xl px-6 py-4"
      >
        <div className="min-w-0">
          <p className="truncate text-xl font-bold">{game.teams[index].name}</p>
          <p>{t.points}</p>
        </div>
        <p aria-live="polite" className="font-display text-6xl leading-none">
          {formatNumber(lang, turnPoints(game))}
        </p>
      </div>
      <p className="mt-6 text-rose">{t.reviewHint}</p>
      <ul className="mt-3 mb-6 space-y-2">
        {game.results.map(({ word, correct }, i) => (
          <li key={i}>
            <button
              type="button"
              aria-pressed={correct}
              onClick={() => dispatch({ type: "toggle", index: i })}
              className={`flex min-h-13 w-full items-center justify-between gap-4 rounded-2xl px-5 text-start text-lg font-bold ${
                correct ? "bg-cream text-night" : "bg-dusk text-rose"
              }`}
            >
              <span>{word.text}</span>
              <span aria-hidden="true" className="text-2xl">
                {correct ? "✓" : "×"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => dispatch({ type: "endTurn" })}
        className="btn btn-main sticky bottom-6 mt-auto"
      >
        {isLastTurn(game) ? t.seeResults : t.nextTeam}
      </button>
    </main>
  );
}

export function Finished({ lang, game, dispatch }: ScreenProps) {
  const t = dictionaries[lang].pich;
  const best = winners(game);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <h1 className="text-center font-display text-6xl leading-tight text-saffron wrap-break-word">
        {best.length === 1 ? fill(t.winner, { name: best[0].name }) : t.tie}
      </h1>
      <Scoreboard lang={lang} game={game} ranked />
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => dispatch({ type: "rematch" })}
          className="btn btn-main"
        >
          {t.rematch}
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: "quit" })}
          className="btn btn-quiet"
        >
          {t.newGame}
        </button>
      </div>
    </main>
  );
}
