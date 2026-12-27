"use client";

import { useState } from "react";
import { type Card, loadWordDeck } from "@/lib/deck";
import { fill, formatClock, formatNumber } from "@/lib/i18n";
import { partyText } from "@/lib/party";
import { shuffle } from "@/lib/pich/game";
import { markSeen } from "@/lib/pich/seen";
import { playTimeUp, unlockSound } from "@/lib/pich/sound";
import { Choice } from "../pich/Choice";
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

const TALK_MS = 5 * 60_000;

type State = {
  phase: "deal" | "talk" | "vote" | "caught" | "end";
  names: string[];
  deck: Card[];
  spies: number[];
  /** Whose turn it is to look at the word. */
  turn: number;
  isShown: boolean;
  starter: number;
  deadline: number;
  accused: number;
  spiesWin: boolean;
};

function deal(names: string[], deck: Card[], spyCount: number): State {
  const order = shuffle(names.map((_, i) => i));
  return {
    phase: "deal",
    names,
    deck,
    spies: order.slice(0, spyCount),
    turn: 0,
    isShown: false,
    starter: Math.floor(Math.random() * names.length),
    deadline: 0,
    accused: 0,
    spiesWin: false,
  };
}

/** Two spies keep it tense from seven people up. */
const suggestedSpies = (players: number) => (players >= 7 ? 2 : 1);

export function Spy({ lang }: GameProps) {
  const t = partyText[lang];
  const [game, setGame] = useSaved<State | null>(`korsi:spy:v1:${lang}`, null);
  const [chosenSpies, setChosenSpies] = useState<number | null>(null);

  if (!game) {
    return (
      <Setup
        lang={lang}
        game="spy"
        onStart={async (names) => {
          const deck = await loadWordDeck(lang);
          const most = Math.floor((names.length - 1) / 2);
          setGame(
            deal(names, deck, Math.min(most, chosenSpies ?? suggestedSpies(names.length))),
          );
        }}
      >
        {(count) => (
          <Choice
            legend={t.spies}
            name="spies"
            value={chosenSpies ?? suggestedSpies(count)}
            onChange={setChosenSpies}
            options={[1, 2, 3]
              .filter((n) => n <= (count - 1) / 2)
              .map((n) => ({ value: n, label: formatNumber(lang, n) }))}
          />
        )}
      </Setup>
    );
  }

  const { names, spies, turn } = game;
  const word = game.deck[0];
  const update = (changes: Partial<State>) => setGame({ ...game, ...changes });
  const quit = () => setGame(null);

  if (game.phase === "deal") {
    const isSpy = spies.includes(turn);
    return (
      <Screen lang={lang} game="spy" onQuit={quit}>
        {!game.isShown ? (
          <>
            <Panel className="bg-dusk">
              <p className="text-lg font-bold">{t.passTo}</p>
              <h1 className="font-display text-6xl leading-tight wrap-break-word">{names[turn]}</h1>
              <p className="text-rose">{t.onlyYou}</p>
            </Panel>
            <button
              type="button"
              onClick={() => {
                unlockSound();
                markSeen(lang, word.id);
                update({ isShown: true });
              }}
              className="btn min-h-20 bg-cream text-2xl text-night"
            >
              {t.peek}
            </button>
          </>
        ) : (
          <>
            {/* Same colours for everyone, so nobody can spot the spy from across the table. */}
            <Panel>
              {!isSpy && <p className="text-lg font-bold">{t.yourWord}</p>}
              <h1 className="font-display text-5xl leading-tight text-balance wrap-break-word">
                {isSpy ? t.youAreSpy : word.text}
              </h1>
              {isSpy && <p className="text-lg">{t.spyTip}</p>}
            </Panel>
            <button
              type="button"
              onClick={() =>
                turn + 1 < names.length
                  ? update({ turn: turn + 1, isShown: false })
                  : update({ phase: "talk", isShown: false, deadline: Date.now() + TALK_MS })
              }
              className="btn btn-main min-h-20 text-2xl"
            >
              {t.hide}
            </button>
          </>
        )}
      </Screen>
    );
  }

  if (game.phase === "talk") {
    return (
      <Screen lang={lang} game="spy" onQuit={quit}>
        <Panel>
          <h1 className="font-display text-4xl leading-tight">
            {spies.length > 1
              ? fill(t.talkMany, { n: formatNumber(lang, spies.length) })
              : t.talk}
          </h1>
          <Clock
            lang={lang}
            deadline={game.deadline}
            onEnd={() => {
              playTimeUp();
              update({ phase: "vote" });
            }}
          />
          <p className="text-lg font-bold">{fill(t.firstAsk, { name: names[game.starter] })}</p>
        </Panel>
        <button
          type="button"
          onClick={() => update({ phase: "vote" })}
          className="btn btn-main min-h-20 text-2xl"
        >
          {t.vote}
        </button>
      </Screen>
    );
  }

  if (game.phase === "vote") {
    return (
      <Screen lang={lang} game="spy" onQuit={quit}>
        <h1 className="my-4 text-center font-display text-4xl leading-tight">{t.whoSpy}</h1>
        <PickPlayer
          names={names}
          onPick={(accused) =>
            spies.includes(accused)
              ? update({ phase: "caught", accused })
              : update({ phase: "end", accused, spiesWin: true })
          }
        />
      </Screen>
    );
  }

  if (game.phase === "caught") {
    return (
      <Screen lang={lang} game="spy" onQuit={quit}>
        <Panel>
          <h1 className="font-display text-4xl leading-tight text-balance">
            {fill(t.caught, { name: names[game.accused] })}
          </h1>
          <p className="text-xl font-bold">{t.lastChance}</p>
        </Panel>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => update({ phase: "end", spiesWin: true })}
            className="btn btn-main text-xl"
          >
            {t.guessedRight}
          </button>
          <button
            type="button"
            onClick={() => update({ phase: "end", spiesWin: false })}
            className="btn btn-quiet text-xl"
          >
            {t.guessedWrong}
          </button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen lang={lang} game="spy" onQuit={quit}>
      <Panel>
        {!spies.includes(game.accused) && (
          <p className="text-xl font-bold">{fill(t.wrongVote, { name: names[game.accused] })}</p>
        )}
        <h1 className="font-display text-5xl leading-tight">
          {game.spiesWin ? t.spiesWin : t.groupWins}
        </h1>
        <p className="text-xl font-bold">
          {fill(t.spiesWere, {
            names: spies.map((spy) => names[spy]).join(lang === "fa" ? "، " : ", "),
          })}
        </p>
        <p className="text-xl">{fill(t.wordWas, { word: word.text })}</p>
      </Panel>
      <EndButtons
        lang={lang}
        onAgain={() =>
          setGame(deal(names, [...game.deck.slice(1), word], spies.length))
        }
        onChange={quit}
      />
    </Screen>
  );
}

function Clock({
  lang,
  deadline,
  onEnd,
}: GameProps & { deadline: number; onEnd: () => void }) {
  const left = useCountdown(deadline, onEnd);
  return (
    <p role="timer" className="font-display text-7xl tabular-nums">
      {formatClock(lang, left)}
    </p>
  );
}
