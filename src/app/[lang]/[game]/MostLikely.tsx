"use client";

import { type Card, loadPromptDeck } from "@/lib/deck";
import { fill, formatNumber } from "@/lib/i18n";
import { partyText } from "@/lib/party";
import { markSeen } from "@/lib/pich/seen";
import {
  EndButtons,
  type GameProps,
  Panel,
  PickPlayer,
  Screen,
  Setup,
  useSaved,
} from "./shared";

const QUESTIONS = 10;

type State = {
  names: string[];
  deck: Card[];
  /** One entry per answered question. */
  answers: { question: string; player: number }[];
};

export function MostLikely({ lang }: GameProps) {
  const t = partyText[lang];
  const [game, setGame] = useSaved<State | null>(`korsi:most:v1:${lang}`, null);

  const begin = (names: string[], deck: Card[]) => {
    markSeen(lang, deck[0].id, "prompts");
    setGame({ names, deck, answers: [] });
  };

  if (!game) {
    return (
      <Setup
        lang={lang}
        game="most"
        onStart={async (names) => begin(names, await loadPromptDeck(lang, "most"))}
      />
    );
  }

  const { names, deck, answers } = game;
  const quit = () => setGame(null);
  const rotated = [...deck.slice(1), deck[0]];

  if (answers.length === QUESTIONS) {
    const picked = names
      .map((name, i) => ({
        name,
        questions: answers.filter((a) => a.player === i).map((a) => a.question),
      }))
      .filter(({ questions }) => questions.length > 0)
      .sort((a, b) => b.questions.length - a.questions.length);
    return (
      <Screen lang={lang} game="most" onQuit={quit}>
        <h1 className="mt-2 text-center font-display text-4xl text-saffron">{t.verdict}</h1>
        <ul className="space-y-3">
          {picked.map(({ name, questions }, i) => (
            <li key={i} className="rounded-2xl bg-cream px-5 py-3 text-night">
              <p className="flex items-baseline justify-between gap-3">
                <span className="truncate font-display text-2xl">{name}</span>
                <span className="shrink-0 text-sm font-bold">
                  {fill(t.timesPicked, { n: formatNumber(lang, questions.length) })}
                </span>
              </p>
              {questions.map((question) => (
                <p key={question}>{question}</p>
              ))}
            </li>
          ))}
        </ul>
        <EndButtons lang={lang} onAgain={() => begin(names, deck)} onChange={quit} />
      </Screen>
    );
  }

  const next = (changes: Partial<State> = {}) => {
    if (changes.answers?.length !== QUESTIONS) markSeen(lang, deck[1].id, "prompts");
    setGame({ ...game, deck: rotated, ...changes });
  };

  return (
    <Screen lang={lang} game="most" onQuit={quit}>
      <Panel>
        <p className="font-bold">
          {fill(t.question, {
            n: formatNumber(lang, answers.length + 1),
            total: formatNumber(lang, QUESTIONS),
          })}
        </p>
        <h1 className="my-auto font-display text-4xl leading-tight text-balance">{deck[0].text}</h1>
        <p className="text-xl font-bold">{t.point}</p>
        <button
          type="button"
          onClick={() => next()}
          className="py-2 font-bold underline underline-offset-4"
        >
          {t.otherQuestion}
        </button>
      </Panel>
      <p className="text-center font-bold text-rose">{t.whoMost}</p>
      <PickPlayer
        names={names}
        onPick={(player) =>
          next({ answers: [...answers, { question: deck[0].text, player }] })
        }
      />
    </Screen>
  );
}
