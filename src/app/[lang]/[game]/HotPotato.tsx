"use client";

import { useEffect, useRef } from "react";
import { type Card, loadPromptDeck } from "@/lib/deck";
import { fill } from "@/lib/i18n";
import { partyText } from "@/lib/party";
import { randomBeat, randomFuse } from "@/lib/pich/bomb";
import { markSeen } from "@/lib/pich/seen";
import { playBoom, playTick, unlockSound } from "@/lib/pich/sound";
import { Bomb } from "../pich/Bomb";
import {
  EndButtons,
  type GameProps,
  Panel,
  PickPlayer,
  Screen,
  Setup,
  useCountdown,
  useSaved,
} from "./shared";

const LIVES = 2;

type State = {
  phase: "ready" | "playing" | "boom" | "end";
  names: string[];
  lives: number[];
  deck: Card[];
  starter: number;
  deadline: number;
};

const newGame = (names: string[], deck: Card[]): State => ({
  phase: "ready",
  names,
  lives: names.map(() => LIVES),
  deck,
  starter: Math.floor(Math.random() * names.length),
  deadline: 0,
});

/** The loser starts the next round, or the next person still in. */
function nextStarter(lives: number[], from: number) {
  let next = from;
  while (lives[next] === 0) next = (next + 1) % lives.length;
  return next;
}

export function HotPotato({ lang }: GameProps) {
  const t = partyText[lang];
  const [game, setGame] = useSaved<State | null>(`korsi:potato:v1:${lang}`, null);

  if (!game) {
    return (
      <Setup
        lang={lang}
        game="potato"
        onStart={async (names) =>
          setGame(newGame(names, await loadPromptDeck(lang, "category")))
        }
      />
    );
  }

  const { names, lives, deck } = game;
  const update = (changes: Partial<State>) => setGame({ ...game, ...changes });
  const rotated = [...deck.slice(1), deck[0]];
  const quit = () => setGame(null);

  if (game.phase === "end") {
    const winner = lives.findIndex((n) => n > 0);
    return (
      <Screen lang={lang} game="potato" onQuit={quit}>
        <Panel className="bg-saffron text-night">
          <h1 className="font-display text-6xl leading-tight text-balance wrap-break-word">
            {fill(t.wins, { name: names[winner] })}
          </h1>
        </Panel>
        <EndButtons
          lang={lang}
          onAgain={() => setGame(newGame(names, deck))}
          onChange={quit}
        />
      </Screen>
    );
  }

  return (
    <Screen lang={lang} game="potato" onQuit={quit}>
      {game.phase !== "boom" && (
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm font-bold">
          {names.map((name, i) => (
            <li key={i} className={lives[i] === 0 ? "line-through opacity-40" : ""}>
              {name} <span className="font-sans">{"♥\uFE0E".repeat(lives[i])}</span>
            </li>
          ))}
        </ul>
      )}
      {game.phase === "ready" && (
        <>
          <Panel className="bg-dusk">
            <h1 className="font-display text-5xl leading-tight text-balance wrap-break-word">
              {fill(t.starts, { name: names[game.starter] })}
            </h1>
            <p className="text-lg text-rose">{t.topicHidden}</p>
          </Panel>
          <button
            type="button"
            onClick={() => {
              unlockSound();
              markSeen(lang, deck[0].id, "prompts");
              update({ phase: "playing", deadline: Date.now() + randomFuse() });
            }}
            className="btn btn-main min-h-24 text-2xl"
          >
            {t.light}
          </button>
        </>
      )}
      {game.phase === "playing" && (
        <>
          <Panel>
            <Fuse
              deadline={game.deadline}
              onEnd={() => {
                playBoom();
                update({ phase: "boom" });
              }}
            />
            <h1 className="my-auto font-display text-5xl leading-tight text-balance wrap-break-word">
              {deck[0].text}
            </h1>
            <p className="text-xl font-bold">{t.sayAndPass}</p>
          </Panel>
          <button
            type="button"
            onClick={() => {
              markSeen(lang, deck[1].id, "prompts");
              update({ deck: rotated });
            }}
            className="btn btn-quiet"
          >
            {t.otherTopic}
          </button>
        </>
      )}
      {game.phase === "boom" && (
        <>
          <h1 className="my-4 text-center font-display text-4xl leading-tight text-saffron">
            {t.whoHeld}
          </h1>
          <PickPlayer
            names={names}
            disabled={lives.flatMap((n, i) => (n === 0 ? [i] : []))}
            onPick={(loser) => {
              const left = lives.with(loser, lives[loser] - 1);
              const isOver = left.filter((n) => n > 0).length === 1;
              update({
                lives: left,
                deck: rotated,
                phase: isOver ? "end" : "ready",
                starter: nextStarter(left, loser),
              });
            }}
          />
        </>
      )}
    </Screen>
  );
}

/** Ticks at random speeds that say nothing about the time left. */
function Fuse({ deadline, onEnd }: { deadline: number; onEnd: () => void }) {
  useCountdown(deadline, onEnd);
  const lastTick = useRef(0);
  const beat = useRef({ interval: 1_000, until: 0 });
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      if (now >= beat.current.until) {
        const { interval, lasts } = randomBeat();
        beat.current = { interval, until: now + lasts };
      }
      if (now - lastTick.current >= beat.current.interval) {
        lastTick.current = now;
        playTick();
      }
    }, 50);
    return () => clearInterval(timer);
  }, []);
  return <Bomb className="size-24" />;
}
