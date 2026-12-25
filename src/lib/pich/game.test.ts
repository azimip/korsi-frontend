import { describe, expect, it } from "vitest";
import {
  type Action,
  currentPlayers,
  currentWord,
  type Game,
  reduce,
  shuffle,
  timeLeft,
  winnerIndex,
} from "./game";

const words = Array.from({ length: 8 }, (_, id) => ({ id, text: `w${id}` }));
const LIMIT = 120_000;

const start = (count = 2): Action => ({
  type: "start",
  teams: ["a", "b", "c", "d"].slice(0, count).map((t) => ({
    name: t.toUpperCase(),
    players: [`${t}1`, `${t}2`] as [string, string],
  })),
  minutes: 2,
  words,
});
const run = (game: Game | null, ...actions: Action[]) =>
  actions.reduce(reduce, game) as Game;
const begin: Action = { type: "beginTurn", now: 0 };
const correct = (now = 10_000): Action => ({ type: "correct", now });
const skip = (now = 1_000): Action => ({ type: "skip", now });
const out: Action[] = [begin, { type: "timeUp" }];

/** Plays correct guesses and lists who described, in order. */
function describers(game: Game, turns: number) {
  const order: string[] = [];
  for (let i = 0; i < turns; i++) {
    order.push(currentPlayers(game).describer);
    game = run(game, begin, correct());
  }
  return order;
}

describe("Pich rules", () => {
  it("passes the phone around the circle after each correct guess", () => {
    expect(describers(run(null, start(2)), 5)).toEqual(["a1", "b1", "a2", "b2", "a1"]);
    expect(describers(run(null, start(4)), 9)).toEqual([
      "a1", "b1", "c1", "d1", "a2", "b2", "c2", "d2", "a1",
    ]);
  });

  it("only uses up the time of the team that is playing", () => {
    const game = run(null, start(), begin, correct(10_000), begin, correct(25_000));
    expect(game.teams.map((t) => t.timeLeft)).toEqual([LIMIT - 10_000, LIMIT - 25_000]);
    expect(game.teams.map((t) => t.score)).toEqual([1, 1]);
  });

  it("continues a team's clock from where it stopped", () => {
    const game = run(null, start(), begin, correct(10_000), begin, correct(5_000), {
      type: "beginTurn",
      now: 500_000,
    });
    expect(timeLeft(game, 0, 501_000)).toBe(LIMIT - 11_000);
    expect(timeLeft(game, 1, 501_000)).toBe(LIMIT - 5_000);
  });

  it("keeps the same player and clock running after a skip", () => {
    const before = run(null, start(), begin);
    const game = run(before, skip());
    expect(currentWord(game)).toEqual(words[1]);
    expect({ ...game, cursor: 0 }).toEqual(before);
  });

  it("drops a team that runs out of time and skips its seats", () => {
    const game = run(null, start(3), begin, correct(), ...out);
    expect(game.phase).toBe("handoff");
    expect(game.justOut).toBe(1);
    expect(describers(game, 5)).toEqual(["c1", "a2", "c2", "a1", "c1"]);
  });

  it("ends when one team has time left, whatever the scores", () => {
    const game = run(null, start(3), begin, correct(), ...out, ...out);
    expect(game.phase).toBe("finished");
    expect(winnerIndex(game)).toBe(0);

    const lowScoreWins = run(null, start(2), begin, correct(), ...out);
    expect(winnerIndex(lowScoreWins)).toBe(0);
    const zeroPointWinner = run(null, start(2), ...out);
    expect(zeroPointWinner.phase).toBe("finished");
    expect(winnerIndex(zeroPointWinner)).toBe(1);
  });

  it("ignores taps once the clock has hit zero", () => {
    const game = run(null, start(), begin);
    expect(reduce(game, correct(LIMIT))).toBe(game);
    expect(reduce(game, skip(LIMIT))).toBe(game);
    expect(run(game, correct(LIMIT - 1)).teams[0].timeLeft).toBe(1);
  });

  it("resets clocks and scores on a rematch but does not replay used words", () => {
    const game = run(null, start(), begin, correct(), ...out, { type: "rematch" });
    expect(game.teams.map(({ score, timeLeft }) => [score, timeLeft])).toEqual([[0, LIMIT], [0, LIMIT]]);
    expect(currentPlayers(game)).toEqual({ describer: "a1", guesser: "a2" });
    expect(currentWord(game)).toEqual(words[2]);
  });

  it("starts the word pile over instead of running out", () => {
    const game = run(null, start(), begin, ...words.map(() => skip()));
    expect(currentWord(game)).toEqual(words[0]);
  });

  it("ignores actions that do not fit the phase", () => {
    const handoff = run(null, start());
    for (const action of [correct(), skip(), { type: "timeUp" }, { type: "rematch" }] as Action[]) {
      expect(reduce(handoff, action)).toBe(handoff);
    }
    expect(reduce(handoff, { type: "quit" })).toBeNull();
  });
});

it("shuffle keeps every item and leaves the original alone", () => {
  const original = [...words];
  expect(shuffle(words).map((w) => w.id).sort()).toEqual(words.map((w) => w.id));
  expect(words).toEqual(original);
});
