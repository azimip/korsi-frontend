export const TURN_MS = 60_000;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 6;
// Even numbers only, so both partners describe equally often.
export const ROUND_OPTIONS = [2, 4, 6] as const;

export type Word = { id: number; text: string };
export type Team = { name: string; score: number };
export type Result = { word: Word; correct: boolean };

export type Game = {
  phase: "ready" | "playing" | "review" | "finished";
  teams: Team[];
  rounds: number;
  /** Turns completed so far, across all teams. */
  turn: number;
  words: Word[];
  /** Position in the shuffled words. Keeps advancing across rematches. */
  cursor: number;
  results: Result[];
  deadline: number;
};

export type Action =
  | { type: "start"; teams: string[]; rounds: number; words: Word[] }
  | { type: "beginTurn"; now: number }
  | { type: "mark"; correct: boolean; now: number }
  | { type: "timeUp" }
  | { type: "toggle"; index: number }
  | { type: "endTurn" }
  | { type: "rematch" }
  | { type: "quit" };

export const currentWord = (game: Game) =>
  game.words[game.cursor % game.words.length];
export const currentTeamIndex = (game: Game) => game.turn % game.teams.length;
export const currentRound = (game: Game) =>
  Math.floor(game.turn / game.teams.length) + 1;
export const isLastTurn = (game: Game) =>
  game.turn + 1 === game.teams.length * game.rounds;
export const turnPoints = (game: Game) =>
  game.results.filter((result) => result.correct).length;

export function winners(game: Game): Team[] {
  const best = Math.max(...game.teams.map((team) => team.score));
  return game.teams.filter((team) => team.score === best);
}

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const recordCurrentWord = (game: Game, correct: boolean): Game => ({
  ...game,
  results: [...game.results, { word: currentWord(game), correct }],
  cursor: game.cursor + 1,
});

/** The rules of Pich. `null` means no game is running (the setup screen). */
export function reduce(game: Game | null, action: Action): Game | null {
  if (action.type === "start") {
    return {
      phase: "ready",
      teams: action.teams.map((name) => ({ name, score: 0 })),
      rounds: action.rounds,
      turn: 0,
      words: action.words,
      cursor: 0,
      results: [],
      deadline: 0,
    };
  }
  if (!game || action.type === "quit") return null;

  switch (action.type) {
    case "beginTurn":
      if (game.phase !== "ready") return game;
      return {
        ...game,
        phase: "playing",
        results: [],
        deadline: action.now + TURN_MS,
      };
    case "mark":
      if (game.phase !== "playing" || action.now >= game.deadline) return game;
      return recordCurrentWord(game, action.correct);
    case "timeUp":
      if (game.phase !== "playing") return game;
      // The word on screen joins the list as missed. The group can still
      // count it during review if the guess beat the buzzer.
      return { ...recordCurrentWord(game, false), phase: "review" };
    case "toggle":
      if (game.phase !== "review") return game;
      return {
        ...game,
        results: game.results.map((result, i) =>
          i === action.index ? { ...result, correct: !result.correct } : result,
        ),
      };
    case "endTurn": {
      if (game.phase !== "review") return game;
      const team = currentTeamIndex(game);
      const points = turnPoints(game);
      return {
        ...game,
        phase: isLastTurn(game) ? "finished" : "ready",
        teams: game.teams.map((t, i) =>
          i === team ? { ...t, score: t.score + points } : t,
        ),
        turn: game.turn + 1,
        results: [],
      };
    }
    case "rematch":
      if (game.phase !== "finished") return game;
      return {
        ...game,
        phase: "ready",
        teams: game.teams.map((team) => ({ ...team, score: 0 })),
        turn: 0,
      };
  }
}
