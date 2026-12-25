"use client";

import { useEffect, useRef, useState } from "react";
import { dictionaries, fill, formatClock } from "@/lib/i18n";
import {
  currentPlayers,
  currentTeamIndex,
  currentWord,
  timeLeft,
} from "@/lib/pich/game";
import { playCorrect, playTick, playTimeUp, unlockSound } from "@/lib/pich/sound";
import { type ScreenProps, teamStyle } from "./shared";
import { TeamStrip } from "./TeamStrip";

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
        playTimeUp();
        dispatch({ type: "timeUp" });
        return;
      }
      const seconds = Math.ceil((deadline - current) / 1000);
      if (seconds <= 5 && seconds !== lastTick.current) {
        lastTick.current = seconds;
        playTick();
      }
    }, 100);
    return () => clearInterval(timer);
  }, [deadline, dispatch]);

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
    <main className="relative isolate flex h-dvh flex-col overflow-hidden px-5 pt-4 pb-8">
      {/* The team's colour drains away as the time runs out. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 origin-bottom"
        style={{
          backgroundColor: teamStyle(team).backgroundColor,
          transform: `scaleY(${left / game.timeLimit})`,
        }}
      />
      <div className="mx-auto flex w-full max-w-md grow flex-col gap-4">
        <TeamStrip lang={lang} game={game} now={now} />
        <div className="relative flex grow flex-col items-center rounded-3xl bg-cream p-6 text-night">
          <button
            type="button"
            onClick={() => dispatch({ type: "pause", now: Date.now() })}
            className="absolute end-3 top-3 p-3 font-bold"
          >
            {t.pause}
          </button>
          <p role="timer" className="font-display text-5xl tabular-nums">
            {formatClock(lang, left)}
          </p>
          <p
            aria-live="polite"
            className="my-auto max-w-full text-center font-display text-[clamp(2.75rem,14vw,4.5rem)] leading-tight text-balance wrap-break-word"
          >
            {currentWord(game).text}
          </p>
          <p className="text-center text-lg font-bold">
            {fill(t.whoPlays, currentPlayers(game))}
          </p>
        </div>
        <button
          type="button"
          onClick={() => tap("correct")}
          aria-disabled={isPassing}
          className="btn min-h-24 bg-cream text-3xl text-night aria-disabled:opacity-50"
        >
          {t.correct}
        </button>
        <button
          type="button"
          onClick={() => tap("skip")}
          aria-disabled={isPassing}
          className="btn btn-quiet min-h-16 bg-night text-xl aria-disabled:opacity-50"
        >
          {t.skip}
        </button>
      </div>
    </main>
  );
}
