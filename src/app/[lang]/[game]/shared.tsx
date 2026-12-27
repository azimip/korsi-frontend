"use client";

import Link from "next/link";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useState,
} from "react";
import { dictionaries, fill, formatNumber, type Locale } from "@/lib/i18n";
import { type PartyGame, partyText } from "@/lib/party";
import { load, save } from "@/lib/storage";

export type GameProps = { lang: Locale };

const MIN_PLAYERS = 3;
const MAX_PLAYERS = 12;

/** State that survives a refresh. */
export function useSaved<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => load<T>(key) ?? initial);
  useEffect(() => save(key, value), [key, value]);
  return [value, setValue] as const;
}

/** Milliseconds left until `deadline`. Calls `onEnd` once it passes. */
export function useCountdown(deadline: number, onEnd: () => void) {
  const [now, setNow] = useState(() => Date.now());
  const end = useEffectEvent(onEnd);
  useEffect(() => {
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= deadline) {
        clearInterval(timer);
        end();
      }
    }, 100);
    return () => clearInterval(timer);
  }, [deadline]);
  return Math.max(0, deadline - now);
}

export function Setup({
  lang,
  game,
  onStart,
  children,
}: GameProps & {
  game: PartyGame;
  /** Loads the cards and starts. Throwing shows an error with a way to retry. */
  onStart: (names: string[]) => Promise<void>;
  children?: (count: number) => ReactNode;
}) {
  const t = partyText[lang];
  const { name, hint, rules } = t.games[game];
  // Shared by all party games, so nobody has to retype names.
  const [names, setNames] = useSaved<string[]>(`korsi:players:v1:${lang}`, Array(6).fill(""));
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const defaultName = (i: number) => fill(t.player, { n: formatNumber(lang, i + 1) });

  async function start(event: FormEvent) {
    event.preventDefault();
    setStatus("loading");
    try {
      await onStart(names.map((player, i) => player.trim() || defaultName(i)));
    } catch {
      setStatus("error");
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-6 pt-5 pb-10">
      <Link href={`/${lang}`} className="inline-block py-3 font-bold text-rose">
        {dictionaries[lang].brand}
      </Link>
      <h1 className="font-display text-5xl leading-tight text-saffron">{name}</h1>
      <p className="mt-1 text-lg">{hint}</p>
      <details className="mt-3">
        <summary className="cursor-pointer py-2 font-bold text-saffron">{t.howTo}</summary>
        <ol className="mt-1 list-decimal space-y-2 ps-5 leading-relaxed marker:font-bold marker:text-saffron lang-fa:list-[persian]">
          {rules.map((rule) => (
            <li key={rule} className="ps-1">
              {rule}
            </li>
          ))}
        </ol>
      </details>
      <form onSubmit={start} className="mt-6">
        <fieldset>
          <legend className="font-display text-2xl">{t.players}</legend>
          <div className="mt-3 flex items-center gap-4">
            <button
              type="button"
              aria-label={t.fewer}
              disabled={names.length <= MIN_PLAYERS}
              onClick={() => setNames(names.slice(0, -1))}
              className="btn btn-quiet text-3xl disabled:opacity-35"
            >
              −
            </button>
            <output className="min-w-16 text-center font-display text-5xl">
              {formatNumber(lang, names.length)}
            </output>
            <button
              type="button"
              aria-label={t.more}
              disabled={names.length >= MAX_PLAYERS}
              onClick={() => setNames([...names, ""])}
              className="btn btn-quiet text-3xl disabled:opacity-35"
            >
              +
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {names.map((player, i) => (
              <input
                key={i}
                value={player}
                onChange={(event) => setNames(names.with(i, event.target.value))}
                placeholder={defaultName(i)}
                aria-label={fill(t.playerName, { n: formatNumber(lang, i + 1) })}
                maxLength={16}
                className="min-h-12 min-w-0 rounded-xl bg-cream px-3 text-night placeholder:text-night/70"
              />
            ))}
          </div>
        </fieldset>
        {children?.(names.length)}
        {status === "error" && (
          <p role="alert" className="mt-6 rounded-2xl bg-dusk p-4">
            {t.loadError}
          </p>
        )}
        <button
          type="submit"
          disabled={status === "loading"}
          className="btn btn-main mt-8 disabled:opacity-70"
        >
          {status === "loading" ? t.loading : t.start}
        </button>
      </form>
    </main>
  );
}

/** Frame for every screen after the setup. */
export function Screen({
  lang,
  game,
  onQuit,
  children,
}: GameProps & { game: PartyGame; onQuit: () => void; children: ReactNode }) {
  const t = partyText[lang];
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pt-3 pb-8">
      <header className="flex items-center justify-between text-rose">
        <p className="font-display text-xl">{t.games[game].name}</p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t.quitConfirm)) onQuit();
          }}
          className="py-2 ps-4 font-bold"
        >
          {t.quit}
        </button>
      </header>
      {children}
    </main>
  );
}

/** The big card in the middle of the screen. */
export function Panel({
  children,
  className = "bg-cream text-night",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex min-h-64 grow flex-col items-center justify-center gap-3 rounded-3xl p-6 short:min-h-48 short:gap-1 short:p-3 text-center ${className}`}
    >
      {children}
    </div>
  );
}

export function PickPlayer({
  names,
  disabled = [],
  onPick,
}: {
  names: string[];
  disabled?: number[];
  onPick: (player: number) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {names.map((name, i) => (
        <button
          key={i}
          type="button"
          disabled={disabled.includes(i)}
          onClick={() => onPick(i)}
          className="btn min-w-0 bg-cream px-2 text-night disabled:opacity-25 short:min-h-11 short:py-1.5"
        >
          <span className="truncate">{name}</span>
        </button>
      ))}
    </div>
  );
}

export function EndButtons({
  lang,
  onAgain,
  onChange,
}: GameProps & { onAgain: () => void; onChange: () => void }) {
  const t = partyText[lang];
  return (
    <div className="space-y-3">
      <button type="button" onClick={onAgain} className="btn btn-main">
        {t.again}
      </button>
      <button type="button" onClick={onChange} className="btn btn-quiet">
        {t.change}
      </button>
    </div>
  );
}
