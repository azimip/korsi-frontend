"use client";

import { useEffect, useRef, useState } from "react";
import { dictionaries, fill, formatNumber } from "@/lib/i18n";
import { currentTeamIndex, currentWord, TURN_MS } from "@/lib/pich/game";
import { playTick, playTimeUp, unlockSound } from "@/lib/pich/sound";
import { type ScreenProps, teamStyle } from "./shared";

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

  const left = Math.min(TURN_MS, Math.max(0, deadline - now));
  const seconds = formatNumber(lang, Math.ceil(left / 1000));
  const mark = (correct: boolean) => {
    unlockSound(); // A refresh during the turn locks sound again.
    dispatch({ type: "mark", correct, now: Date.now() });
  };

  return (
    <main className="relative isolate flex h-dvh flex-col overflow-hidden px-5 pt-5 pb-8">
      {/* The team's colour drains away as the time runs out. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 origin-bottom"
        style={{
          backgroundColor: teamStyle(currentTeamIndex(game)).backgroundColor,
          transform: `scaleY(${left / TURN_MS})`,
        }}
      />
      <div className="mx-auto flex w-full max-w-md grow flex-col gap-4">
        <div className="flex grow flex-col items-center rounded-3xl bg-cream p-6 text-night">
          <p
            role="timer"
            aria-label={fill(t.secondsLeft, { n: seconds })}
            className="font-display text-5xl tabular-nums"
          >
            {seconds}
          </p>
          <p
            aria-live="polite"
            className="my-auto max-w-full text-center font-display text-[clamp(2.75rem,14vw,4.5rem)] leading-tight text-balance wrap-break-word"
          >
            {currentWord(game).text}
          </p>
        </div>
        <button
          type="button"
          onClick={() => mark(true)}
          className="btn min-h-24 bg-cream text-3xl text-night"
        >
          {t.correct}
        </button>
        <button
          type="button"
          onClick={() => mark(false)}
          className="btn btn-quiet min-h-16 bg-night text-xl"
        >
          {t.skip}
        </button>
      </div>
    </main>
  );
}
