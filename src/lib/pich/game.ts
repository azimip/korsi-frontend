export const MIN_TEAMS = 2;
export const MAX_TEAMS = 4;
export const MINUTE_OPTIONS = [1, 2, 3, 5] as const;
export const DEFAULT_MINUTES = 2;

/** Clocks wait this long after a correct guess, while the phone is passed on. */
export const PASS_MS = 1_000;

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
};

export type Game = {
  phase: "handoff" | "playing" | "finished";
  pace: Pace;
  teams: Team[];
  /** Milliseconds each team starts with. */
  timeLimit: number;
  /**
   * Who has the phone. Seats go around the circle: the first player of every
   * team, then the second player of every team (a1, b1, a2, b2).
   */
  seat: number;
  words: Word[];
  /** Position in the shuffled words. Keeps advancing across rematches. */
  cursor: number;
  /** When the current team's clock starts. Taps before this are ignored. */
  startsAt: number;
  /** When the current team's clock hits zero. Only meaningful while playing. */
  deadline: number;
  /** The team that ran out of time on the previous turn, if any. */
  justOut: number | null;
};

export type Action =
  | { type: "start"; teams: TeamSetup[]; minutes: number; pace: Pace; words: Word[] }
  | { type: "beginTurn"; now: number }
  | { type: "correct"; now: number }
  | { type: "skip"; now: number }
  | { type: "timeUp" }
  | { type: "pause"; now: number }
  | { type: "rematch" }
  | { type: "quit" };

export const currentWord = (game: Game) =>
  game.words[game.cursor % game.words.length];

export const currentTeamIndex = (game: Game) => game.seat % game.teams.length;

export function currentPlayers(game: Game) {
  const { players } = game.teams[currentTeamIndex(game)];
  const describer = Math.floor(game.seat / game.teams.length);
  return { describer: players[describer], guesser: players[1 - describer] };
}

/** Time left for a team right now, including the turn in progress. */
export function timeLeft(game: Game, team: number, now: number): number {
  if (game.phase !== "playing" || team !== currentTeamIndex(game)) {
    return game.teams[team].timeLeft;
  }
  return Math.min(game.teams[team].timeLeft, Math.max(0, game.deadline - now));
}

/** The last team with time left. Only meaningful once the game is finished. */
export const winnerIndex = (game: Game) =>
  game.teams.findIndex((team) => team.timeLeft > 0);

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** The next seat around the circle whose team still has time. */
function nextSeat(teams: Team[], seat: number): number {
  const seats = teams.length * 2;
  let next = (seat + 1) % seats;
  while (teams[next % teams.length].timeLeft === 0) next = (next + 1) % seats;
  return next;
}

const startTurn = (game: Game, startsAt: number): Game => ({
  ...game,
  phase: "playing",
  startsAt,
  deadline: startsAt + game.teams[currentTeamIndex(game)].timeLeft,
});

/** Ends the current turn, saves the team's changes and passes the phone on. */
function endTurn(game: Game, changes: Partial<Team>, now: number): Game {
  const current = currentTeamIndex(game);
  const teams = game.teams.map((team, i) =>
    i === current ? { ...team, ...changes } : team,
  );
  const teamsLeft = teams.filter((team) => team.timeLeft > 0).length;
  const next: Game = {
    ...game,
    phase: teamsLeft > 1 ? "handoff" : "finished",
    teams,
    // With no other team left there is no next seat to look for.
    seat: teamsLeft > 1 ? nextSeat(teams, game.seat) : game.seat,
    cursor: game.cursor + 1,
    justOut: teams[current].timeLeft === 0 ? current : null,
  };
  const keepGoing =
    next.phase === "handoff" && next.pace === "hectic" && next.justOut === null;
  return keepGoing ? startTurn(next, now + PASS_MS) : next;
}

/** The rules of Pich. `null` means no game is running (the setup screen). */
export function reduce(game: Game | null, action: Action): Game | null {
  if (action.type === "start") {
    const timeLimit = action.minutes * 60_000;
    return {
      phase: "handoff",
      teams: action.teams.map((team) => ({ ...team, score: 0, timeLeft: timeLimit })),
      timeLimit,
      pace: action.pace,
      seat: 0,
      words: action.words,
      cursor: 0,
      startsAt: 0,
      deadline: 0,
      justOut: null,
    };
  }
  if (!game || action.type === "quit") return null;

  const current = currentTeamIndex(game);
  const team = game.teams[current];
  const canTap = (now: number) =>
    game.phase === "playing" && now >= game.startsAt && now < game.deadline;

  switch (action.type) {
    case "beginTurn":
      if (game.phase !== "handoff") return game;
      return startTurn(game, action.now);
    case "correct":
      if (!canTap(action.now)) return game;
      return endTurn(
        game,
        { score: team.score + 1, timeLeft: timeLeft(game, current, action.now) },
        action.now,
      );
    case "skip":
      if (!canTap(action.now)) return game;
      return { ...game, cursor: game.cursor + 1 };
    case "timeUp":
      if (game.phase !== "playing") return game;
      return endTurn(game, { timeLeft: 0 }, game.deadline);
    case "pause":
      // Same player, same word: pausing must not work as a free skip.
      if (game.phase !== "playing" || action.now >= game.deadline) return game;
      return {
        ...game,
        phase: "handoff",
        teams: game.teams.map((t, i) => ({ ...t, timeLeft: timeLeft(game, i, action.now) })),
        justOut: null,
      };
    case "rematch":
      if (game.phase !== "finished") return game;
      return {
        ...game,
        phase: "handoff",
        teams: game.teams.map((t) => ({ ...t, score: 0, timeLeft: game.timeLimit })),
        seat: 0,
        justOut: null,
      };
  }
}
