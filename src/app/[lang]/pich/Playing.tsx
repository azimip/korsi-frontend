"use client";

import { useEffect, useRef, useState } from "react";
import { dictionaries, fill, formatClock } from "@/lib/i18n";
import {
  currentPlayers,
  currentTeamIndex,
  currentWord,
  timeLeft,
} from "@/lib/pich/game";
import {
  playBoom,
  playCorrect,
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

/** Milliseconds between ticks, or null for silence. */
function tickInterval(isBomb: boolean, left: number) {
  if (!isBomb) return left <= 5_000 ? 1_000 : null;
  if (left > 12_000) return 1_000;
  return left > 5_000 ? 500 : 250;
}

export function Playing({ lang, game, dispatch }: ScreenProps) {
  const t = dictionaries[lang].pich;
  const { deadline } = game;
  const isBomb = game.mode === "bomb";
  const [now, setNow] = useState(() => Date.now());
  const lastTick = useRef(0);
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
      const interval = tickInterval(isBomb, deadline - current);
      if (interval && current - lastTick.current >= interval) {
        lastTick.current = current;
        playTick();
      }
    }, 100);
    return () => clearInterval(timer);
  }, [deadline, isBomb, dispatch]);

  const team = currentTeamIndex(game);
  const left = timeLeft(game, team, now);
  const isPassing = now < game.startsAt;
  const tap = (type: "correct" | "skip") => {
    const tappedAt = Date.now();
    if (tappedAt < game.startsAt) return;
    unlockSound(); // A refresh during the turn locks sound again.
    if (type === "correct") playCorrect();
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
            onClick={() => dispatch({ type: "pause", now: Date.now() })}
            className="absolute end-3 top-3 p-3 font-bold short:end-1 short:top-0"
          >
            {t.pause}
          </button>
          {isBomb ? (
            <Bomb className="size-24 short:size-14" />
          ) : (
            <p role="timer" className="mb-3 font-display text-5xl tabular-nums short:mb-1 short:text-3xl">
              {formatClock(lang, left)}
            </p>
          )}
          <Twist lang={lang} game={game} />
          <p
            aria-live="polite"
            className="my-auto max-w-full text-center font-display text-[clamp(1.75rem,min(14vw,8dvh),4.5rem)] leading-tight text-balance wrap-break-word"
          >
            {currentWord(game).text}
          </p>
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
        <button
          type="button"
          onClick={() => tap("skip")}
          aria-disabled={isPassing}
          className="btn btn-quiet min-h-16 short:min-h-13 bg-night text-xl aria-disabled:opacity-50"
        >
          {game.mode === "brutal" ? t.skipPenalty : t.skip}
        </button>
      </div>
    </main>
  );
}
