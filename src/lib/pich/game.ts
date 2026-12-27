export const MIN_TEAMS = 2;
export const MAX_TEAMS = 4;
export const MINUTE_OPTIONS = [1, 2, 3, 5] as const;
export const DEFAULT_MINUTES = 2;

/** Clocks wait this long after a correct guess, while the phone is passed on. */
export const PASS_MS = 1_000;
/** Longer wait when a new twist appears, so there is time to read it. */
export const NEW_TWIST_MS = 3_000;
/** Forbidden: what saying a forbidden word costs. */
export const PENALTY_MS = 5_000;
/** Hard: points lost for skipping a word. Scores can go below zero. */
export const SKIP_COST = 1;
export const BOMB_LIVES = 3;

/**
 * original: every team has a clock, the last one with time left wins.
 * hard: original, with only the hardest words, and skipping costs a point.
 * forbidden: original, plus three words per word that nobody may say.
 * twisted: original, plus a rule for describing that changes every lap.
 * bomb: no clocks. A hidden fuse burns; the team holding it loses a life.
 */
export const MODES = ["original", "hard", "forbidden", "twisted", "bomb"] as const;
export type Mode = (typeof MODES)[number];

/**
 * hectic: the next word shows as soon as a guess is correct, so the previous
 * player sees it too and nobody can fake a guess.
 * relaxed: the clocks stop until the next player asks for the word.
 */
export const PACES = ["hectic", "relaxed"] as const;
export type Pace = (typeof PACES)[number];

/** Words get harder in this many steps. Matches the ratings in the admin. */
export const LEVELS = 3;

/** The words a mode can use. */
export function wordsFor(mode: Mode, words: Word[]): Word[] {
  if (mode === "hard") return words.filter((word) => word.difficulty === LEVELS);
  if (mode === "forbidden") return words.filter((word) => word.forbidden.length > 0);
  return words;
}

export type Word = {
  id: number;
  text: string;
  /** 1 (easy) to 3 (hard). */
  difficulty: number;
  forbidden: string[];
};
export type TeamSetup = { name: string; players: [string, string] };
export type Team = TeamSetup & {
  score: number;
  /** Milliseconds left. Only updated when the team's turn ends. */
  timeLeft: number;
  lives: number;
};

type State = {
  phase: "handoff" | "playing" | "finished";
  mode: Mode;
  pace: Pace;
  teams: Team[];
  /** Milliseconds each team starts with. */
  timeLimit: number;
  /**
   * Who has the phone. Seats go around the circle: the first player of every
   * team, then the second player of every team (a1, b1, a2, b2).
   */
  seat: number;
  /** Shuffled rules for Twisted Pich. Moves on every lap, or when players ask. */
  twists: string[];
  twistCursor: number;
  word: Word;
  /** Index of the difficulty in use, from 0. Only changes between laps, so it is fair. */
  level: number;
  /** When the current clock or fuse starts. Taps before this are ignored. */
  startsAt: number;
  /** When the current clock or fuse hits zero. Only meaningful while playing. */
  deadline: number;
  /** Bomb: milliseconds on the fuse. 0 means the next turn lights a new one. */
  fuse: number;
  /** What the previous turn did, for the messages on screen. */
  lastTurn: {
    /** Teams that dropped out. */
    out: number[];
    /** Bomb: the team it went off on. */
    boom: number | null;
  };
};

export type Game = State & {
  /** Shuffled words nobody has seen yet, one pile per difficulty. */
  piles: Word[][];
  /** Words already seen, oldest first. Only used once every pile is empty. */
  seen: Word[];
  /** Everything as it was when the last button was tapped, for undo. */
  undo: State | null;
};

export type Action =
  | {
      type: "start";
      mode: Mode;
      pace: Pace;
      teams: TeamSetup[];
      minutes: number;
      words: Word[];
      /** Ids of words shown in earlier games, oldest first. */
      seen: number[];
      twists: string[];
    }
  /** `fuse` is only used when a new bomb has to be lit. */
  | { type: "beginTurn"; now: number; fuse: number }
  | { type: "correct"; now: number }
  | { type: "skip"; now: number }
  /** Forbidden: the describer said a forbidden word. */
  | { type: "foul"; now: number }
  /** Twisted: nobody likes the rule, so swap it. */
  | { type: "newTwist"; now: number }
  | { type: "timeUp" }
  | { type: "undo"; now: number }
  | { type: "pause"; now: number }
  | { type: "rematch" }
  | { type: "quit" };

const NOTHING: Game["lastTurn"] = { out: [], boom: null };

/**
 * Takes the next word: from the current difficulty if it has any left, then
 * from the closest one, and only then from the words seen longest ago.
 */
function drawWord(game: Game): Game {
  const [pile] = game.piles
    .map((words, level) => ({ words, level, distance: Math.abs(level - game.level) }))
    .filter(({ words }) => words.length > 0)
    .sort((a, b) => a.distance - b.distance);
  if (!pile) {
    const [word, ...rest] = game.seen;
    return { ...game, word, seen: [...rest, word] };
  }
  const [word, ...rest] = pile.words;
  return {
    ...game,
    word,
    piles: game.piles.map((words, level) => (level === pile.level ? rest : words)),
    seen: [...game.seen, word],
  };
}

function sortWords(words: Word[], seenIds: number[]) {
  const byId = new Map(words.map((word) => [word.id, word]));
  const seen = [...new Set(seenIds)].flatMap((id) => byId.get(id) ?? []);
  const isSeen = new Set(seen);
  const piles = Array.from({ length: LEVELS }, (_, i) =>
    words.filter((word) => word.difficulty === i + 1 && !isSeen.has(word)),
  );
  return { piles, seen };
}

export const currentTwist = (game: Game) =>
  game.twists[game.twistCursor % game.twists.length];

export const currentTeamIndex = (game: Game) => game.seat % game.teams.length;

export function currentPlayers(game: Game) {
  const { players } = game.teams[currentTeamIndex(game)];
  const describer = Math.floor(game.seat / game.teams.length);
  return { describer: players[describer], guesser: players[1 - describer] };
}

export const isIn = (team: Team) => team.timeLeft > 0 && team.lives > 0;

/** What is left on the running clock or fuse. */
const untilDeadline = (game: Game, now: number) =>
  Math.min(game.deadline - game.startsAt, Math.max(0, game.deadline - now));

/** Time left for a team right now, including the turn in progress. */
export function timeLeft(game: Game, team: number, now: number): number {
  const isRunning =
    game.phase === "playing" &&
    game.mode !== "bomb" &&
    team === currentTeamIndex(game);
  return isRunning ? untilDeadline(game, now) : game.teams[team].timeLeft;
}

/** The last team standing. Only meaningful once the game is finished. */
export const winnerIndex = (game: Game) => game.teams.findIndex(isIn);

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const firstLevel = (mode: Mode) => (mode === "hard" ? LEVELS - 1 : 0);

/** Which pile fits how much of all the time (or lives) has been used up. */
function levelFor({ mode, teams, timeLimit }: Game): number {
  if (mode === "hard") return firstLevel(mode);
  const left = teams.reduce(
    (sum, team) =>
      sum + (mode === "bomb" ? team.lives / BOMB_LIVES : team.timeLeft / timeLimit),
    0,
  );
  return Math.min(LEVELS - 1, Math.floor((1 - left / teams.length) * LEVELS));
}

const startTurn = (game: Game, startsAt: number): Game => ({
  ...game,
  phase: "playing",
  startsAt,
  deadline:
    startsAt +
    (game.mode === "bomb" ? game.fuse : game.teams[currentTeamIndex(game)].timeLeft),
});

/** Ends the current turn and passes the phone to the next team still in. */
function endTurn(
  game: Game,
  teams: Team[],
  now: number,
  events: Partial<Game["lastTurn"]> = {},
): Game {
  const out = teams.flatMap((team, i) => (isIn(game.teams[i]) && !isIn(team) ? [i] : []));
  const next: Game = {
    ...game,
    teams,
    lastTurn: { ...NOTHING, ...events, out },
  };
  if (teams.filter(isIn).length <= 1) return { ...next, phase: "finished" };

  do next.seat = (next.seat + 1) % (teams.length * 2);
  while (!isIn(teams[currentTeamIndex(next)]));

  const isNewLap = currentTeamIndex(next) <= currentTeamIndex(game);
  if (isNewLap) {
    next.twistCursor++;
    next.level = levelFor(next);
  }
  Object.assign(next, drawWord(next));

  // Hectic goes straight on, except after a bang or a knockout.
  if (game.pace === "relaxed" || out.length > 0 || next.lastTurn.boom !== null) {
    return { ...next, phase: "handoff" };
  }
  const wait = game.mode === "twisted" && isNewLap ? NEW_TWIST_MS : PASS_MS;
  return startTurn(next, now + wait);
}

/** The current team's clock or fuse ran out. */
function timeUp(game: Game): Game {
  const current = currentTeamIndex(game);
  const isBomb = game.mode === "bomb";
  const teams = game.teams.map((team, i) => {
    if (i !== current) return team;
    return isBomb ? { ...team, lives: team.lives - 1 } : { ...team, timeLeft: 0 };
  });
  return endTurn({ ...game, fuse: 0 }, teams, game.deadline, {
    boom: isBomb ? current : null,
  });
}

/** Stops the clock or fuse without changing the player or the word. */
const freeze = (game: Game, now: number): Game => ({
  ...game,
  phase: "handoff",
  teams: game.teams.map((team, i) => ({ ...team, timeLeft: timeLeft(game, i, now) })),
  fuse: game.mode === "bomb" ? untilDeadline(game, now) : 0,
  lastTurn: NOTHING,
});

/** Remembers this moment, so that the tap that follows can be undone. */
function snapshot(game: Game, now: number): State {
  const { piles, seen, undo, ...state } = freeze(game, now);
  return state;
}

/** The rules of Pich. `null` means no game is running (the setup screen). */
export function reduce(game: Game | null, action: Action): Game | null {
  if (action.type === "start") {
    const timeLimit = action.minutes * 60_000;
    return drawWord({
      ...sortWords(action.words, action.seen),
      word: action.words[0],
      phase: "handoff",
      mode: action.mode,
      pace: action.pace,
      teams: action.teams.map((team) => ({
        ...team,
        score: 0,
        timeLeft: timeLimit,
        lives: BOMB_LIVES,
      })),
      timeLimit,
      seat: 0,
      twists: action.twists,
      twistCursor: 0,
      level: firstLevel(action.mode),
      startsAt: 0,
      deadline: 0,
      fuse: 0,
      lastTurn: NOTHING,
      undo: null,
    });
  }
  if (!game || action.type === "quit") return null;

  const current = currentTeamIndex(game);
  const canTap = (now: number) =>
    game.phase === "playing" && now >= game.startsAt && now < game.deadline;

  switch (action.type) {
    case "beginTurn":
      if (game.phase !== "handoff") return game;
      return startTurn({ ...game, fuse: game.fuse || action.fuse }, action.now);
    case "correct": {
      if (!canTap(action.now)) return game;
      const { teams, fuse } = freeze(game, action.now);
      return endTurn(
        { ...game, fuse, undo: snapshot(game, action.now) },
        teams.map((team, i) => (i === current ? { ...team, score: team.score + 1 } : team)),
        action.now,
      );
    }
    case "skip": {
      if (!canTap(action.now)) return game;
      const cost = game.mode === "hard" ? SKIP_COST : 0;
      return drawWord({
        ...game,
        teams: game.teams.map((team, i) =>
          i === current ? { ...team, score: team.score - cost } : team,
        ),
        undo: snapshot(game, action.now),
      });
    }
    case "foul": {
      if (game.mode !== "forbidden" || !canTap(action.now)) return game;
      const deadline = game.deadline - PENALTY_MS;
      const next = { ...game, undo: snapshot(game, action.now) };
      return action.now >= deadline ? timeUp(next) : { ...drawWord(next), deadline };
    }
    case "newTwist": {
      if (game.mode !== "twisted") return game;
      // Undo would bring the old twist back, so it has to go.
      const next = { ...game, twistCursor: game.twistCursor + 1, undo: null };
      if (game.phase === "handoff") return next;
      if (game.phase !== "playing" || action.now >= game.deadline) return game;
      return startTurn(freeze(next, action.now), action.now + NEW_TWIST_MS);
    }
    case "timeUp":
      return game.phase === "playing" ? timeUp({ ...game, undo: null }) : game;
    case "undo": {
      if (!game.undo) return game;
      // The word that replaced it has been seen, so it stays used.
      const restored: Game = { ...game, ...game.undo, undo: null };
      const isSamePlayer = game.undo.seat === game.seat;
      const keepGoing =
        game.phase === "playing" && (game.pace === "hectic" || isSamePlayer);
      return keepGoing ? startTurn(restored, action.now + PASS_MS) : restored;
    }
    case "pause":
      // Same player, same word: pausing must not work as a free skip.
      if (game.phase !== "playing" || action.now >= game.deadline) return game;
      return freeze(game, action.now);
    case "rematch":
      if (game.phase !== "finished") return game;
      return drawWord({
        ...game,
        phase: "handoff",
        teams: game.teams.map((team) => ({
          ...team,
          score: 0,
          timeLeft: game.timeLimit,
          lives: BOMB_LIVES,
        })),
        seat: 0,
        twistCursor: game.twistCursor + 1,
        level: firstLevel(game.mode),
        fuse: 0,
        lastTurn: NOTHING,
        undo: null,
      });
  }
}
