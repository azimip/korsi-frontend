"use client";

import { dictionaries, fill, formatClock, formatNumber } from "@/lib/i18n";
import {
  currentPlayers,
  currentTeamIndex,
  winnerIndex,
} from "@/lib/pich/game";
import { randomFuse } from "@/lib/pich/bomb";
import { unlockSound } from "@/lib/pich/sound";
import { type ScreenProps, teamStyle } from "./shared";
import { TeamStrip } from "./TeamStrip";
import { Twist } from "./Twist";

/** All clocks are paused here while the phone moves to the next player. */
export function Handoff({ lang, game, dispatch }: ScreenProps) {
  const t = dictionaries[lang].pich;
  const index = currentTeamIndex(game);
  const { describer, guesser } = currentPlayers(game);
  const { boom, out } = game.lastTurn;
  const news = [
    ...(boom === null ? [] : [fill(t.boom, { name: game.teams[boom].name })]),
    ...out.map((team) => fill(t.teamOut, { name: game.teams[team].name })),
  ];
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pt-3 pb-8">
      <header className="flex items-center justify-between text-rose">
        <p className="font-display text-xl">{t.modes[game.mode].name}</p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t.quitConfirm)) dispatch({ type: "quit" });
          }}
          className="py-2 ps-4 font-bold"
        >
          {t.quit}
        </button>
      </header>
      <TeamStrip lang={lang} game={game} now={0} />
      {news.length > 0 && (
        <div role="status" className="text-center font-display text-2xl text-saffron">
          {news.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      <Twist lang={lang} game={game} dispatch={dispatch} />
      <div
        style={teamStyle(index)}
        className="flex min-h-64 grow flex-col justify-center rounded-3xl p-7 text-center"
      >
        <p className="text-lg font-bold">{t.passTo}</p>
        <h1 className="font-display text-6xl leading-tight wrap-break-word">{describer}</h1>
        <p className="text-xl font-bold">{game.teams[index].name}</p>
        <p className="mt-5">{fill(t.guesses, { name: guesser })}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          unlockSound();
          dispatch({ type: "beginTurn", now: Date.now(), fuse: randomFuse() });
        }}
        className="btn min-h-24 bg-cream text-2xl text-night"
      >
        {t.ready}
      </button>
      <Undo lang={lang} game={game} dispatch={dispatch} />
    </main>
  );
}

/** Takes back the last tap, for when it hits the wrong button. */
function Undo({ lang, game, dispatch }: ScreenProps) {
  if (!game.undo) return null;
  return (
    <button
      type="button"
      onClick={() => dispatch({ type: "undo", now: Date.now() })}
      className="btn btn-quiet"
    >
      {dictionaries[lang].pich.undo}
    </button>
  );
}

export function Finished({ lang, game, dispatch }: ScreenProps) {
  const t = dictionaries[lang].pich;
  const winner = winnerIndex(game);
  const rows = game.teams
    .map((team, index) => ({ ...team, index }))
    .sort(
      (a, b) =>
        Number(b.index === winner) - Number(a.index === winner) || b.score - a.score,
    );
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <header className="text-center">
        <h1 className="font-display text-6xl leading-tight text-saffron wrap-break-word">
          {fill(t.winner, { name: game.teams[winner].name })}
        </h1>
        <p className="mt-2 text-xl font-bold">
          {game.mode === "bomb"
            ? fill(t.lives, { n: formatNumber(lang, game.teams[winner].lives) })
            : fill(t.timeRemaining, {
                time: formatClock(lang, game.teams[winner].timeLeft),
              })}
        </p>
      </header>
      <section>
        <h2 className="font-display text-2xl">{t.scores}</h2>
        <ul className="mt-3 space-y-2">
          {rows.map(({ index, name, players, score }) => (
            <li
              key={index}
              style={teamStyle(index)}
              className="flex items-center justify-between gap-4 rounded-2xl px-5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{name}</p>
                <p className="truncate text-sm">{players.join(lang === "fa" ? "، " : ", ")}</p>
              </div>
              <span className="font-display text-3xl leading-tight">
                {formatNumber(lang, score)}
              </span>
            </li>
          ))}
        </ul>
      </section>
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
        <Undo lang={lang} game={game} dispatch={dispatch} />
      </div>
    </main>
  );
}
