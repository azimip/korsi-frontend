import { describe, expect, it } from "vitest";
import {
  type Action,
  currentRound,
  currentTeamIndex,
  currentWord,
  type Game,
  reduce,
  shuffle,
  TURN_MS,
  winners,
} from "./game";

const words = Array.from({ length: 8 }, (_, id) => ({ id, text: `w${id}` }));
const start: Action = { type: "start", teams: ["A", "B"], rounds: 2, words };
const run = (game: Game | null, ...actions: Action[]) =>
  actions.reduce(reduce, game) as Game;
const mark = (correct: boolean, now = 1): Action => ({ type: "mark", correct, now });
const begin: Action = { type: "beginTurn", now: 0 };
const turn = (points: number): Action[] => [
  begin,
  ...Array.from({ length: points }, () => mark(true)),
  { type: "timeUp" },
  { type: "endTurn" },
];

describe("Pich rules", () => {
  it("scores correct words and gives nothing for skips", () => {
    const game = run(null, start, begin, mark(true), mark(false), mark(true), { type: "timeUp" }, { type: "endTurn" });
    expect(game.teams.map((t) => t.score)).toEqual([2, 0]);
    expect(game.phase).toBe("ready");
    expect(currentTeamIndex(game)).toBe(1);
  });

  it("ignores taps once the 60 seconds are over", () => {
    const game = run(null, start, begin, mark(true, TURN_MS - 1), mark(true, TURN_MS));
    expect(game.results).toHaveLength(1);
  });

  it("lists the unfinished word as missed, and lets the group correct it", () => {
    const review = run(null, start, begin, { type: "timeUp" });
    expect(review.results).toEqual([{ word: words[0], correct: false }]);
    const game = run(review, { type: "toggle", index: 0 }, { type: "endTurn" });
    expect(game.teams[0].score).toBe(1);
  });

  it("gives every team one turn per round, then finishes", () => {
    let game = run(null, start, ...turn(1), ...turn(0));
    expect(currentRound(game)).toBe(2);
    game = run(game, ...turn(1));
    expect(game.phase).toBe("ready");
    game = run(game, ...turn(1));
    expect(game.phase).toBe("finished");
    expect(winners(game).map((t) => t.name)).toEqual(["A"]);
  });

  it("reports every tied team as a winner", () => {
    const game = run(null, start, ...turn(1), ...turn(1), ...turn(0), ...turn(0));
    expect(winners(game)).toHaveLength(2);
  });

  it("resets scores on a rematch but does not replay used words", () => {
    const finished = run(null, start, ...turn(1), ...turn(0), ...turn(0), ...turn(0));
    const game = run(finished, { type: "rematch" });
    expect(game.teams.map((t) => t.score)).toEqual([0, 0]);
    expect(game.turn).toBe(0);
    expect(currentWord(game)).toEqual(words[5]);
  });

  it("starts the word pile over instead of running out", () => {
    const game = run(null, start, begin, ...words.map(() => mark(true)));
    expect(currentWord(game)).toEqual(words[0]);
  });

  it("ignores actions that do not fit the phase", () => {
    const ready = run(null, start);
    for (const action of [mark(true), { type: "timeUp" }, { type: "endTurn" }, { type: "rematch" }] as Action[]) {
      expect(reduce(ready, action)).toBe(ready);
    }
    expect(reduce(ready, { type: "quit" })).toBeNull();
  });
});

it("shuffle keeps every item and leaves the original alone", () => {
  const original = [...words];
  expect(shuffle(words).map((w) => w.id).sort()).toEqual(words.map((w) => w.id));
  expect(words).toEqual(original);
});
