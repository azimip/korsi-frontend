export const MIN_TEAMS = 2;
export const MAX_TEAMS = 4;
export const MINUTE_OPTIONS = [1, 2, 3, 5] as const;
export const DEFAULT_MINUTES = 2;

/** Clocks wait this long after a correct guess, while the phone is passed on. */
export const PASS_MS = 1_000;
/** Longer wait when a new twist appears, so there is time to read it. */
export const NEW_TWIST_MS = 3_000;
/** Brutal: what a skip costs you, and what a correct guess costs every rival. */
export const PENALTY_MS = 5_000;
export const BOMB_LIVES = 3;

/**
 * original: every team has a clock, the last one with time left wins.
 * brutal: original, but skips cost time and correct guesses hurt the rivals.
 * twisted: original, plus a rule for describing that changes every lap.
 * bomb: no clocks. A hidden fuse burns; the team holding it loses a life.
 */
export const MODES = ["original", "brutal", "twisted", "bomb"] as const;
export type Mode = (typeof MODES)[number];

/**
 * hectic: the next word shows as soon as a guess is correct, so the previous
 * player sees it too and nobody can fake a guess.
 * relaxed: the clocks stop until the next player asks for the word.
 */
export const PACES = ["hectic", "relaxed"] as const;
export type Pace = (typeof PACES)[number];

export type Word = { id: number; text: string };
export type TeamSetup = { name: string; players: [string, string] };
export type Team = TeamSetup & {
  score: number;
  /** Milliseconds left. Only updated when the team's turn ends. */
  timeLeft: number;
  lives: number;
};

export type Game = {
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
  /** Goes up each time every team has had a turn. */
  lap: number;
  /** Shuffled positions in the list of twists, one per lap. */
  twists: number[];
  words: Word[];
  /** Position in the shuffled words. Keeps advancing across rematches. */
  cursor: number;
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
    /** Brutal: the team that took time from the others. */
    attacker: number | null;
  };
};

export type Action =
  | {
      type: "start";
      mode: Mode;
      pace: Pace;
      teams: TeamSetup[];
      minutes: number;
      words: Word[];
      twists: number[];
    }
  /** `fuse` is only used when a new bomb has to be lit. */
  | { type: "beginTurn"; now: number; fuse: number }
  | { type: "correct"; now: number }
  | { type: "skip"; now: number }
  | { type: "timeUp" }
  | { type: "pause"; now: number }
  | { type: "rematch" }
  | { type: "quit" };

const NOTHING: Game["lastTurn"] = { out: [], boom: null, attacker: null };

export const currentWord = (game: Game) =>
  game.words[game.cursor % game.words.length];

export const currentTwist = (game: Game) =>
  game.twists[game.lap % game.twists.length];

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

/** Somewhere between 20 and 50 seconds. */
export const randomFuse = (random = Math.random) =>
  20_000 + Math.floor(random() * 30_000);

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
    cursor: game.cursor + 1,
    lastTurn: { ...NOTHING, ...events, out },
  };
  if (teams.filter(isIn).length <= 1) return { ...next, phase: "finished" };

  do next.seat = (next.seat + 1) % (teams.length * 2);
  while (!isIn(teams[currentTeamIndex(next)]));

  const isNewLap = currentTeamIndex(next) <= currentTeamIndex(game);
  if (isNewLap) next.lap++;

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

/** The rules of Pich. `null` means no game is running (the setup screen). */
export function reduce(game: Game | null, action: Action): Game | null {
  if (action.type === "start") {
    const timeLimit = action.minutes * 60_000;
    return {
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
      lap: 0,
      twists: action.twists,
      words: action.words,
      cursor: 0,
      startsAt: 0,
      deadline: 0,
      fuse: 0,
      lastTurn: NOTHING,
    };
  }
  if (!game || action.type === "quit") return null;

  const current = currentTeamIndex(game);
  const canTap = (now: number) =>
    game.phase === "playing" && now >= game.startsAt && now < game.deadline;
  const fuseLeft = (now: number) =>
    game.mode === "bomb" ? untilDeadline(game, now) : 0;

  switch (action.type) {
    case "beginTurn":
      if (game.phase !== "handoff") return game;
      return startTurn({ ...game, fuse: game.fuse || action.fuse }, action.now);
    case "correct": {
      if (!canTap(action.now)) return game;
      const isBrutal = game.mode === "brutal";
      const teams = game.teams.map((team, i) => {
        if (i === current) {
          return {
            ...team,
            score: team.score + 1,
            timeLeft: timeLeft(game, i, action.now),
          };
        }
        return isBrutal
          ? { ...team, timeLeft: Math.max(0, team.timeLeft - PENALTY_MS) }
          : team;
      });
      return endTurn({ ...game, fuse: fuseLeft(action.now) }, teams, action.now, {
        attacker: isBrutal ? current : null,
      });
    }
    case "skip": {
      if (!canTap(action.now)) return game;
      if (game.mode !== "brutal") return { ...game, cursor: game.cursor + 1 };
      const deadline = game.deadline - PENALTY_MS;
      if (action.now >= deadline) return timeUp(game);
      return { ...game, deadline, cursor: game.cursor + 1 };
    }
    case "timeUp":
      return game.phase === "playing" ? timeUp(game) : game;
    case "pause":
      // Same player, same word: pausing must not work as a free skip.
      if (game.phase !== "playing" || action.now >= game.deadline) return game;
      return {
        ...game,
        phase: "handoff",
        teams: game.teams.map((team, i) => ({
          ...team,
          timeLeft: timeLeft(game, i, action.now),
        })),
        fuse: fuseLeft(action.now),
        lastTurn: NOTHING,
      };
    case "rematch":
      if (game.phase !== "finished") return game;
      return {
        ...game,
        phase: "handoff",
        teams: game.teams.map((team) => ({
          ...team,
          score: 0,
          timeLeft: game.timeLimit,
          lives: BOMB_LIVES,
        })),
        seat: 0,
        lap: game.lap + 1,
        fuse: 0,
        lastTurn: NOTHING,
      };
  }
}
