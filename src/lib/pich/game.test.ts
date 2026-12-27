import { describe, expect, it } from "vitest";
import {
  type Action,
  currentPlayers,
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
  wordsFor,
} from "./game";

const makeWords = (difficulty: number) =>
  Array.from({ length: 8 }, (_, i) => ({
    id: difficulty * 100 + i,
    text: `w${difficulty}-${i}`,
    difficulty,
    forbidden: ["x", "y", "z"],
  }));
const words = makeWords(1);
const LIMIT = 120_000;

const start = (
  count = 2,
  pace: Pace = "relaxed",
  mode: Mode = "original",
): Action => ({
  type: "start",
  mode,
  seen: [],
  twists: ["sing", "whisper", "mime"],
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
    expect(game.word).toEqual(words[1]);
    expect(game).toMatchObject({ phase: "playing", seat: before.seat, deadline: before.deadline });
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
    expect(game.word).toEqual(words[2]);
  });

  it("starts over with the oldest word instead of running out", () => {
    const game = run(null, start(), begin, ...words.map(() => skip()));
    expect(game.word).toEqual(words[0]);
    expect(run(game, skip()).word).toEqual(words[1]);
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
    expect(paused.word).toEqual(playing.word);
    expect(paused.seat).toBe(playing.seat);
    const early = run(playing, { type: "pause", now: 10_500 });
    expect(early.teams[1].timeLeft).toBe(LIMIT);
  });
});

describe("difficulty", () => {
  const all = [...makeWords(3), ...makeWords(1), ...makeWords(2)];
  const levels = (mode: Mode, turnMs: number, turns: number) => {
    let game = run(null, { ...start(2, "relaxed", mode), words: all } as Action);
    const seen = [];
    for (let i = 0; i < turns && game.phase !== "finished"; i++) {
      expect(game.word.difficulty).toBe(game.level + 1);
      seen.push(game.level + 1);
      game = run(game, begin, correct(turnMs));
    }
    return seen;
  };

  it("moves to harder words as the clocks run down, the same for every team", () => {
    expect(levels("original", 20_000, 10)).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 3, 3]);
  });

  it("follows lost lives in bomb mode", () => {
    let game = run(null, { ...start(2, "relaxed", "bomb"), words: all } as Action);
    const seen = [];
    for (let i = 0; i < 5; i++) {
      seen.push(game.level + 1);
      game = run(game, ...out);
    }
    expect(seen).toEqual([1, 1, 2, 2, 3]);
  });

  it("starts easy again on a rematch", () => {
    const game = run(null, { ...start(), words: all } as Action, ...out);
    expect(run({ ...game, level: 2 }, { type: "rematch" }).level).toBe(0);
  });

  it("stays on the hardest words in hard mode, also on a rematch", () => {
    const hard = wordsFor("hard", all);
    expect(hard).toHaveLength(8);
    let game = run(null, { ...start(2, "relaxed", "hard"), words: hard } as Action);
    // More turns than there are hard words, so they also have to be reused.
    for (let i = 0; i < 11; i++) {
      expect([game.level, game.word.difficulty]).toEqual([2, 3]);
      game = run(game, begin, correct());
    }
    game = run(game, ...out, { type: "rematch" });
    expect([game.phase, game.level, game.word.difficulty]).toEqual(["handoff", 2, 3]);
  });

  it("uses the closest difficulty when one has no new words", () => {
    const game = run(null, { ...start(), words: [...makeWords(1), ...makeWords(2)] } as Action, begin);
    expect(run({ ...game, level: 2 }, skip()).word.difficulty).toBe(2);
  });
});

describe("words from earlier games", () => {
  const all = [...makeWords(1), ...makeWords(2)];
  const draw = (seen: number[], turns: number) => {
    let game = run(null, { ...start(), words: all, seen } as Action, begin);
    const ids = [game.word.id];
    for (let i = 1; i < turns; i++) {
      game = run(game, skip());
      ids.push(game.word.id);
    }
    return ids;
  };

  it("stay away while there are new ones, even of another difficulty", () => {
    const seen = [103, 100, 201];
    const ids = draw(seen, all.length - seen.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of seen) expect(ids).not.toContain(id);
  });

  it("come back oldest first once everything has been seen", () => {
    const seen = [103, 100, 201];
    expect(draw(seen, all.length + 1).slice(-4, -1)).toEqual(seen);
  });

  it("may include words that no longer exist", () => {
    expect(draw([999, 100], 1)).toEqual([101]);
  });
});

describe("undo", () => {
  const undo = (now: number): Action => ({ type: "undo", now });

  it("takes back a mistaken Correct: word, points, clocks and player", () => {
    const before = run(null, start(2, "hectic"), begin);
    const game = run(before, correct(10_000), undo(14_000));
    expect(game.word).toEqual(before.word);
    expect(game.seat).toBe(0);
    expect(game.teams.map((t) => t.score)).toEqual([0, 0]);
    expect(game.phase).toBe("playing");
    expect(timeLeft(game, 0, 14_000 + PASS_MS)).toBe(LIMIT - 10_000);
    expect(timeLeft(game, 1, 14_000 + PASS_MS)).toBe(LIMIT);
  });

  it("does not show the word that was revealed by mistake again", () => {
    const wrong = run(null, start(2, "hectic"), begin, correct(10_000));
    const game = run(wrong, undo(10_200), correct(20_000));
    expect([words[0], wrong.word]).not.toContainEqual(game.word);
  });

  it("waits for the previous player in relaxed pace", () => {
    const game = run(null, start(), begin, correct(10_000), undo(12_000));
    expect(game.phase).toBe("handoff");
    expect(currentPlayers(game).describer).toBe("a1");
    expect(game.teams[0].timeLeft).toBe(LIMIT - 10_000);
  });

  it("takes back a skip and a foul", () => {
    const skipped = run(null, start(), begin, skip(3_000), undo(4_000));
    expect(skipped.word).toEqual(words[0]);
    expect(skipped.phase).toBe("playing");

    const foul: Action = { type: "foul", now: LIMIT - 2_000 };
    const lost = run(null, start(2, "hectic", "forbidden"), begin, foul);
    expect(lost.phase).toBe("finished");
    const game = run(lost, undo(LIMIT));
    expect(game.phase).toBe("handoff");
    expect(game.teams[0].timeLeft).toBe(2_000);
  });

  it("puts the bomb back to how long it had", () => {
    const game = run(null, start(2, "hectic", "bomb"), begin, correct(10_000), undo(15_000));
    expect(game.deadline - game.startsAt).toBe(20_000);
  });

  it("works once, and not after the time ran out", () => {
    const undone = run(null, start(), begin, skip(3_000), undo(4_000));
    expect(reduce(undone, undo(5_000))).toBe(undone);
    const timedOut = run(null, start(3, "hectic"), begin, skip(3_000), { type: "timeUp" });
    expect(reduce(timedOut, undo(5_000))).toBe(timedOut);
  });
});

describe("hard mode", () => {
  const hard = run(null, start(2, "hectic", "hard"), begin);

  it("takes a point from the team that skips, even below zero", () => {
    const game = run(hard, skip(1_000), skip(2_000), correct(3_000), skip(5_000));
    expect(game.teams.map((t) => t.score)).toEqual([-1, -1]);
    expect(timeLeft(game, 0, 5_000)).toBe(LIMIT - 3_000);
  });

  it("gives the point back on undo", () => {
    const game = run(hard, skip(1_000), skip(2_000), { type: "undo", now: 3_000 });
    expect(game.teams.map((t) => t.score)).toEqual([-1, 0]);
  });

  it("keeps skipping free of points in the other modes", () => {
    for (const mode of ["original", "forbidden", "twisted", "bomb"] as const) {
      const game = run(null, start(2, "hectic", mode), begin, skip());
      expect(game.teams[0].score).toBe(0);
    }
  });
});

describe("forbidden mode", () => {
  const foul = (now: number): Action => ({ type: "foul", now });
  const forbidden = (count = 2) => run(null, start(count, "relaxed", "forbidden"), begin);

  it("costs 5 seconds and the word when a forbidden word is said", () => {
    const game = run(forbidden(), foul(1_000));
    expect(timeLeft(game, 0, 1_000)).toBe(LIMIT - 6_000);
    expect(game.word).toEqual(words[1]);
    expect(run(game, correct(2_000)).teams[0]).toMatchObject({ score: 1, timeLeft: LIMIT - 7_000 });
  });

  it("knocks out a team that slips with less than 5 seconds left", () => {
    const game = run(forbidden(3), foul(LIMIT - 4_000));
    expect(game.phase).toBe("handoff");
    expect(game.lastTurn.out).toEqual([0]);
  });

  it("does not exist in other modes, and skipping stays free", () => {
    const original = run(null, start(), begin);
    expect(reduce(original, foul(1_000))).toBe(original);
    expect(run(forbidden(), skip(1_000)).deadline).toBe(LIMIT);
  });
});

describe("twisted mode", () => {
  const twistsSeen = (game: Game, turns: number) => {
    const seen = [];
    for (let i = 0; i < turns; i++) {
      seen.push(currentTwist(game));
      game = run(game, begin, correct());
    }
    return seen;
  };
  const newTwist = (now: number): Action => ({ type: "newTwist", now });

  it("gives every team the same twist, then changes it", () => {
    expect(twistsSeen(run(null, start(3, "relaxed", "twisted")), 7)).toEqual([
      "sing", "sing", "sing", "whisper", "whisper", "whisper", "mime",
    ]);
  });

  it("still changes every lap after a team is out", () => {
    const game = run(null, start(3, "relaxed", "twisted"), ...out);
    expect(twistsSeen(game, 4)).toEqual(["sing", "sing", "whisper", "whisper"]);
  });

  it("leaves extra time to read a new twist", () => {
    let game = run(null, start(2, "hectic", "twisted"), begin, correct(10_000));
    expect(game.startsAt).toBe(10_000 + PASS_MS);
    game = run(game, correct(20_000));
    expect(game.startsAt).toBe(20_000 + NEW_TWIST_MS);
  });

  it("swaps an unpopular twist without costing time or the word", () => {
    const handoff = run(null, start(2, "hectic", "twisted"));
    expect(currentTwist(run(handoff, newTwist(0)))).toBe("whisper");

    const game = run(handoff, begin, newTwist(10_000));
    expect(currentTwist(game)).toBe("whisper");
    expect(game.phase).toBe("playing");
    expect(game.startsAt).toBe(10_000 + NEW_TWIST_MS);
    expect(timeLeft(game, 0, 10_000 + NEW_TWIST_MS)).toBe(LIMIT - 10_000);
    expect(game.word).toEqual(handoff.word);
  });

  it("only swaps twists in this mode", () => {
    const game = run(null, start());
    expect(reduce(game, newTwist(0))).toBe(game);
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
