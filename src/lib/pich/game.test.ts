import { describe, expect, it } from "vitest";
import {
  type Action,
  currentPlayers,
  currentWord,
  currentTwist,
  type Game,
  type Mode,
  NEW_TWIST_MS,
  type Pace,
  PASS_MS,
  reduce,
  shuffle,
  timeLeft,
  winnerIndex,
} from "./game";

const words = Array.from({ length: 8 }, (_, id) => ({ id, text: `w${id}` }));
const LIMIT = 120_000;

const start = (
  count = 2,
  pace: Pace = "relaxed",
  mode: Mode = "original",
): Action => ({
  type: "start",
  mode,
  twists: [4, 2, 7],
  teams: ["a", "b", "c", "d"].slice(0, count).map((t) => ({
    name: t.toUpperCase(),
    players: [`${t}1`, `${t}2`] as [string, string],
  })),
  minutes: 2,
  pace,
  words,
});
const run = (game: Game | null, ...actions: Action[]) =>
  actions.reduce(reduce, game) as Game;
const begin: Action = { type: "beginTurn", now: 0, fuse: 30_000 };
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
      fuse: 0,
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
    expect(game.lastTurn.out).toEqual([1]);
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

describe("hectic pace", () => {
  const playing = run(null, start(2, "hectic"), begin, correct(10_000));

  it("shows the next team's word right away and holds their clock for a second", () => {
    expect(playing.phase).toBe("playing");
    expect(currentPlayers(playing).describer).toBe("b1");
    expect(timeLeft(playing, 1, 10_000 + PASS_MS)).toBe(LIMIT);
    expect(timeLeft(playing, 1, 10_000 + PASS_MS + 3_000)).toBe(LIMIT - 3_000);
  });

  it("ignores a double tap while the phone is being passed", () => {
    expect(reduce(playing, correct(10_300))).toBe(playing);
    expect(reduce(playing, skip(10_300))).toBe(playing);
    expect(run(playing, correct(10_000 + PASS_MS)).teams[1].score).toBe(1);
  });

  it("gives no extra second after a skip", () => {
    expect(run(playing, skip(12_000)).deadline).toBe(playing.deadline);
  });

  it("stops for a breath when a team is out", () => {
    const game = run(null, start(3, "hectic"), begin, { type: "timeUp" });
    expect(game.phase).toBe("handoff");
    expect(game.lastTurn.out).toEqual([0]);
  });

  it("pauses without changing the player, the word or the time left", () => {
    const paused = run(playing, { type: "pause", now: 15_000 });
    expect(paused.phase).toBe("handoff");
    expect(paused.teams[1].timeLeft).toBe(LIMIT - 4_000);
    expect(currentWord(paused)).toEqual(currentWord(playing));
    expect(paused.seat).toBe(playing.seat);
    const early = run(playing, { type: "pause", now: 10_500 });
    expect(early.teams[1].timeLeft).toBe(LIMIT);
  });
});

describe("brutal mode", () => {
  const brutal = (count = 2, pace: Pace = "relaxed") => run(null, start(count, pace, "brutal"));

  it("takes 5 seconds from every rival on a correct guess", () => {
    const game = run(brutal(3), begin, correct(10_000));
    expect(game.teams.map((t) => t.timeLeft)).toEqual([LIMIT - 10_000, LIMIT - 5_000, LIMIT - 5_000]);
    expect(game.lastTurn.attacker).toBe(0);
  });

  it("takes 5 seconds from your own clock on a skip", () => {
    const game = run(brutal(), begin, skip(1_000));
    expect(timeLeft(game, 0, 1_000)).toBe(LIMIT - 6_000);
    expect(run(game, correct(2_000)).teams[0].timeLeft).toBe(LIMIT - 7_000);
  });

  it("knocks out a team that skips with less than 5 seconds left", () => {
    const game = run(brutal(3), begin, skip(LIMIT - 4_000));
    expect(game.phase).toBe("handoff");
    expect(game.lastTurn.out).toEqual([0]);
  });

  it("can knock out several rivals with one guess and win", () => {
    const game = brutal(3, "hectic");
    game.teams[1].timeLeft = 4_000;
    game.teams[2].timeLeft = 5_000;
    const end = run(game, begin, correct());
    expect(end.phase).toBe("finished");
    expect(end.lastTurn.out).toEqual([1, 2]);
    expect(winnerIndex(end)).toBe(0);
  });
});

describe("twisted mode", () => {
  it("gives every team the same twist, then changes it", () => {
    let game = run(null, start(3, "relaxed", "twisted"));
    const seen = [];
    for (let i = 0; i < 7; i++) {
      seen.push(currentTwist(game));
      game = run(game, begin, correct());
    }
    expect(seen).toEqual([4, 4, 4, 2, 2, 2, 7]);
  });

  it("still changes every lap after a team is out", () => {
    let game = run(null, start(3, "relaxed", "twisted"), ...out);
    const seen = [];
    for (let i = 0; i < 4; i++) {
      seen.push(currentTwist(game));
      game = run(game, begin, correct());
    }
    expect(seen).toEqual([4, 4, 2, 2]);
  });

  it("leaves extra time to read a new twist", () => {
    let game = run(null, start(2, "hectic", "twisted"), begin, correct(10_000));
    expect(game.startsAt).toBe(10_000 + PASS_MS);
    game = run(game, correct(20_000));
    expect(game.startsAt).toBe(20_000 + NEW_TWIST_MS);
  });
});

describe("bomb mode", () => {
  const bomb = (count = 2, pace: Pace = "hectic") => run(null, start(count, pace, "bomb"), begin);

  it("keeps one fuse burning across turns, except while passing", () => {
    const game = run(bomb(), correct(10_000));
    expect(game.phase).toBe("playing");
    expect(game.deadline).toBe(30_000 + PASS_MS);
  });

  it("keeps the fuse across relaxed handoffs and pauses", () => {
    const relaxed = run(bomb(2, "relaxed"), correct(10_000), { type: "beginTurn", now: 60_000, fuse: 99_000 });
    expect(relaxed.deadline).toBe(80_000);
    const paused = run(bomb(), { type: "pause", now: 12_000 }, { type: "beginTurn", now: 60_000, fuse: 99_000 });
    expect(paused.deadline).toBe(78_000);
  });

  it("costs the team holding it a life, then lights a new fuse", () => {
    const game = run(bomb(), correct(10_000), { type: "timeUp" });
    expect(game.teams.map((t) => t.lives)).toEqual([3, 2]);
    expect(game.lastTurn).toMatchObject({ boom: 1, out: [] });
    expect(game.phase).toBe("handoff");
    expect(run(game, { type: "beginTurn", now: 0, fuse: 42_000 }).deadline).toBe(42_000);
  });

  it("ends when only one team has lives left", () => {
    let game = bomb();
    for (let i = 0; i < 5; i++) game = run(game, { type: "timeUp" }, begin);
    expect(game.phase).toBe("finished");
    expect(game.teams.map((t) => t.lives)).toEqual([0, 1]);
    expect(winnerIndex(game)).toBe(1);
    expect(run(game, { type: "rematch" }).teams.map((t) => t.lives)).toEqual([3, 3]);
  });

  it("does not touch the team clocks", () => {
    const game = run(bomb(), correct(10_000), skip(12_000));
    expect(game.teams.every((t) => t.timeLeft === LIMIT)).toBe(true);
  });
});

it("shuffle keeps every item and leaves the original alone", () => {
  const original = [...words];
  expect(shuffle(words).map((w) => w.id).sort()).toEqual(words.map((w) => w.id));
  expect(words).toEqual(original);
});
