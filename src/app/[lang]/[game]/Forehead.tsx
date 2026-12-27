"use client";

import { type Card, loadWordDeck } from "@/lib/deck";
import { fill, formatClock, formatNumber } from "@/lib/i18n";
import { partyText } from "@/lib/party";
import { markSeen } from "@/lib/pich/seen";
import { playCorrect, playTimeUp, unlockSound } from "@/lib/pich/sound";
import {
  EndButtons,
  type GameProps,
  Panel,
  Screen,
  Setup,
  useCountdown,
  useSaved,
} from "./shared";

const TURN_MS = 45_000;
/** Time to get the phone up to your forehead. */
const LIFT_MS = 3_000;

type State = {
  phase: "ready" | "playing" | "done" | "end";
  names: string[];
  scores: number[];
  deck: Card[];
  turn: number;
  points: number;
  startsAt: number;
};

const newGame = (names: string[], deck: Card[]): State => ({
  phase: "ready",
  names,
  scores: names.map(() => 0),
  deck,
  turn: 0,
  points: 0,
  startsAt: 0,
});

export function Forehead({ lang }: GameProps) {
  const t = partyText[lang];
  const [game, setGame] = useSaved<State | null>(`korsi:forehead:v1:${lang}`, null);

  if (!game) {
    return (
      <Setup
        lang={lang}
        game="forehead"
        onStart={async (names) => setGame(newGame(names, await loadWordDeck(lang)))}
      />
    );
  }

  const { names, turn, deck } = game;
  const update = (changes: Partial<State>) => setGame({ ...game, ...changes });
  const nextCard = () => {
    markSeen(lang, deck[1].id);
    return [...deck.slice(1), deck[0]];
  };
  const isLast = turn + 1 === names.length;

  return (
    <Screen lang={lang} game="forehead" onQuit={() => setGame(null)}>
      {game.phase === "ready" && (
        <>
          <Panel className="bg-dusk">
            <p className="text-lg font-bold">{t.passTo}</p>
            <h1 className="font-display text-6xl leading-tight wrap-break-word">{names[turn]}</h1>
            <p className="text-lg text-rose">{t.forehead}</p>
          </Panel>
          <button
            type="button"
            onClick={() => {
              unlockSound();
              markSeen(lang, deck[0].id);
              update({ phase: "playing", points: 0, startsAt: Date.now() + LIFT_MS });
            }}
            className="btn min-h-24 bg-cream text-2xl text-night"
          >
            {t.ready}
          </button>
        </>
      )}
      {game.phase === "playing" && (
        <Turn
          lang={lang}
          game={game}
          onAnswer={(isCorrect) => {
            if (isCorrect) playCorrect();
            update({ deck: nextCard(), points: game.points + (isCorrect ? 1 : 0) });
          }}
          onEnd={() => {
            playTimeUp();
            update({
              phase: "done",
              deck: [...deck.slice(1), deck[0]],
              scores: game.scores.with(turn, game.points),
            });
          }}
        />
      )}
      {game.phase === "done" && (
        <>
          <Panel>
            <h1 className="font-display text-5xl leading-tight">{t.timeUp}</h1>
            <p className="text-2xl font-bold">
              {fill(t.gotPoints, { name: names[turn], n: formatNumber(lang, game.points) })}
            </p>
          </Panel>
          <button
            type="button"
            onClick={() =>
              update(isLast ? { phase: "end" } : { phase: "ready", turn: turn + 1 })
            }
            className="btn btn-main min-h-20 text-2xl"
          >
            {isLast ? t.results : t.next}
          </button>
        </>
      )}
      {game.phase === "end" && (
        <>
          <h1 className="mt-4 text-center font-display text-4xl text-saffron">{t.scores}</h1>
          <ul className="space-y-2">
            {names
              .map((name, i) => ({ name, score: game.scores[i] }))
              .sort((a, b) => b.score - a.score)
              .map(({ name, score }, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-2xl bg-cream px-5 py-2 text-lg font-bold text-night"
                >
                  <span className="truncate">{name}</span>
                  <span className="font-display text-3xl">{formatNumber(lang, score)}</span>
                </li>
              ))}
          </ul>
          <EndButtons
            lang={lang}
            onAgain={() => setGame(newGame(names, deck))}
            onChange={() => setGame(null)}
          />
        </>
      )}
    </Screen>
  );
}

function Turn({
  lang,
  game,
  onAnswer,
  onEnd,
}: GameProps & {
  game: State;
  onAnswer: (isCorrect: boolean) => void;
  onEnd: () => void;
}) {
  const t = partyText[lang];
  const left = useCountdown(game.startsAt + TURN_MS, onEnd);
  if (left > TURN_MS) {
    return (
      <Panel className="bg-saffron text-night">
        <p className="text-xl font-bold">{t.forehead}</p>
        <p className="font-display text-9xl">
          {formatNumber(lang, Math.ceil((left - TURN_MS) / 1000))}
        </p>
      </Panel>
    );
  }
  return (
    <>
      <Panel>
        <p role="timer" className="font-display text-4xl tabular-nums">
          {formatClock(lang, left)}
        </p>
        <h1 className="my-auto font-display text-[clamp(2.75rem,17vw,5.5rem)] leading-tight text-balance wrap-break-word">
          {game.deck[0].text}
        </h1>
      </Panel>
      <button
        type="button"
        onClick={() => onAnswer(true)}
        className="btn btn-main min-h-24 text-3xl"
      >
        {t.correct}
      </button>
      <button
        type="button"
        onClick={() => onAnswer(false)}
        className="btn btn-quiet min-h-16 text-xl"
      >
        {t.skip}
      </button>
    </>
  );
}
