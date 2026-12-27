"use client";

import { useEffect, useRef, useState } from "react";
import { dictionaries, fill, formatClock, formatNumber } from "@/lib/i18n";
import { randomBeat } from "@/lib/pich/bomb";
import {
  currentPlayers,
  currentTeamIndex,
  timeLeft,
} from "@/lib/pich/game";
import {
  playBoom,
  playCorrect,
  playFoul,
  playTick,
  playTimeUp,
  unlockSound,
} from "@/lib/pich/sound";
import { Bomb } from "./Bomb";
import { type ScreenProps, teamStyle } from "./shared";
import { TeamStrip } from "./TeamStrip";
import { Twist } from "./Twist";

/** Keeps the phone from dimming during a turn, where the browser supports it. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let done = false;
    navigator.wakeLock
      ?.request("screen")
      .then((sentinel) => {
        if (done) void sentinel.release();
        else lock = sentinel;
      })
      .catch(() => {});
    return () => {
      done = true;
      void lock?.release();
    };
  }, []);
}

export function Playing({ lang, game, dispatch }: ScreenProps) {
  const t = dictionaries[lang].pich;
  const { deadline } = game;
  const isBomb = game.mode === "bomb";
  const [now, setNow] = useState(() => Date.now());
  const lastTick = useRef(0);
  const beat = useRef({ interval: 1_000, until: 0 });
  useWakeLock();

  useEffect(() => {
    // Compare with the deadline instead of counting ticks, so a sleeping tab stays correct.
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= deadline) {
        clearInterval(timer);
        if (isBomb) playBoom();
        else playTimeUp();
        dispatch({ type: "timeUp" });
        return;
      }
      if (isBomb && current >= beat.current.until) {
        const { interval, lasts } = randomBeat();
        beat.current = { interval, until: current + lasts };
      }
      const interval = isBomb ? beat.current.interval : 1_000;
      const isTicking = isBomb || deadline - current <= 5_000;
      if (isTicking && current - lastTick.current >= interval) {
        lastTick.current = current;
        playTick();
      }
    }, 50);
    return () => clearInterval(timer);
  }, [deadline, isBomb, dispatch]);

  const team = currentTeamIndex(game);
  const left = timeLeft(game, team, now);
  const { word } = game;
  const isPassing = now < game.startsAt;
  const tap = (type: "correct" | "skip" | "foul") => {
    const tappedAt = Date.now();
    if (tappedAt < game.startsAt) return;
    unlockSound(); // A refresh during the turn locks sound again.
    if (type === "correct") playCorrect();
    if (type === "foul") playFoul();
    dispatch({ type, now: tappedAt });
  };

  return (
    <main className="relative isolate flex min-h-dvh flex-col px-5 pt-4 pb-8 short:px-3 short:pt-2 short:pb-3">
      {/* The team's colour drains away as the time runs out. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 origin-bottom"
        style={{
          backgroundColor: teamStyle(team).backgroundColor,
          transform: `scaleY(${isBomb ? 1 : left / game.timeLimit})`,
        }}
      />
      <div className="mx-auto flex w-full max-w-md grow flex-col gap-4 short:gap-2">
        <TeamStrip lang={lang} game={game} now={now} />
        <div className="relative flex grow flex-col items-center rounded-3xl bg-cream p-6 text-night short:p-3">
          <button
            type="button"
            disabled={!game.undo}
            onClick={() => dispatch({ type: "undo", now: Date.now() })}
            className="absolute start-3 top-3 p-3 font-bold disabled:cursor-default disabled:opacity-35 short:start-1 short:top-0"
          >
            {t.undo}
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: "pause", now: Date.now() })}
            className="absolute end-3 top-3 p-3 font-bold short:end-1 short:top-0"
          >
            {t.pause}
          </button>
          {isBomb ? (
            <Bomb className="size-24 short:size-14" />
          ) : (
            <p role="timer" className="font-display text-5xl tabular-nums short:text-3xl">
              {formatClock(lang, left)}
            </p>
          )}
          <p className="mb-2 text-sm font-bold short:mb-1">
            {fill(t.level, { n: formatNumber(lang, game.level + 1) })}
          </p>
          <Twist lang={lang} game={game} dispatch={dispatch} />
          <div className="my-auto w-full py-2 text-center">
            <p
              aria-live="polite"
              className="font-display text-[clamp(1.75rem,min(14vw,8dvh),4.5rem)] leading-tight text-balance wrap-break-word"
            >
              {word.text}
            </p>
            {game.mode === "forbidden" && (
              <div className="mt-4 rounded-2xl bg-[#b3203a] px-4 py-3 text-white short:mt-2 short:py-1.5">
                <p className="text-sm font-bold">{t.forbidden}</p>
                <ul className="flex flex-wrap justify-center gap-x-5 text-xl font-bold short:text-lg">
                  {word.forbidden.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <p className="text-center text-lg font-bold short:text-sm">
            {fill(t.whoPlays, currentPlayers(game))}
          </p>
        </div>
        <button
          type="button"
          onClick={() => tap("correct")}
          aria-disabled={isPassing}
          className="btn min-h-24 short:min-h-18 bg-cream text-3xl text-night aria-disabled:opacity-50"
        >
          {t.correct}
        </button>
        <div className="flex gap-3 short:gap-2">
          <button
            type="button"
            onClick={() => tap("skip")}
            aria-disabled={isPassing}
            className="btn btn-quiet min-h-16 flex-col bg-night py-1 text-xl leading-tight aria-disabled:opacity-50 short:min-h-13"
          >
            {t.skip}
            {game.mode === "hard" && <span className="text-sm">{t.skipCost}</span>}
          </button>
          {game.mode === "forbidden" && (
            <button
              type="button"
              onClick={() => tap("foul")}
              aria-disabled={isPassing}
              className="btn min-h-16 flex-col border-2 border-white/60 bg-[#b3203a] py-1 text-xl leading-tight text-white aria-disabled:opacity-50 short:min-h-13"
            >
              {t.foul}
              <span className="text-sm">{t.foulCost}</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
