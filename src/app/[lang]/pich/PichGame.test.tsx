import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PichGame } from "./PichGame";

const words = Array.from({ length: 30 }, (_, id) => ({
  id,
  text: `word-${id}`,
  difficulty: 1,
  // One word has no forbidden words yet, like a word just added in the admin.
  forbidden: id === 0 ? [] : [`no-${id}`, "never", "nope"],
}));
const twists = [{ text: "Sing it." }, { text: "Whisper." }, { text: "Mime it." }];
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const wait = (seconds: number) =>
  act(() => void vi.advanceTimersByTime(seconds * 1000));
const pick = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
const strip = () => screen.getAllByRole("listitem").map((row) => row.textContent);
const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
const reply = (ok: boolean) =>
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
    ok,
    status: ok ? 200 : 500,
    json: async () => (url.startsWith("/api/pich/twists?lang=en") ? twists : words),
  })));

async function startGame() {
  await act(async () => tap("Start the game"));
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  reply(true);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("plays a whole game from setup to the winner", async () => {
  render(<PichGame lang="en" />);
  type("Name of team 1", "Foxes");
  type("Name of player 1, team 1", "Sara");
  type("Name of player 2, team 1", "Ali");
  fireEvent.click(screen.getByRole("radio", { name: "1 min" }));
  fireEvent.click(screen.getByRole("radio", { name: "Relaxed" }));
  await startGame();

  expect(heading()).toBe("Sara");
  expect(screen.getByText("Ali guesses")).toBeTruthy();
  tap("Show the word");
  wait(10);
  expect(strip()).toEqual(["Foxes0:500 pts", "Team 21:000 pts"]);
  tap("Skip");
  wait(5);
  tap("Correct");

  // The clocks stand still while the phone is passed on.
  wait(30);
  expect(heading()).toBe("Player 1");
  expect(strip()).toEqual(["Foxes0:451 pts", "Team 21:000 pts"]);
  tap("Show the word");
  wait(20);
  tap("Correct");

  expect(heading()).toBe("Ali");
  tap("Show the word");
  wait(46);
  expect(heading()).toBe("Team 2 wins!");
  expect(screen.getByText("with 0:40 left on the clock")).toBeTruthy();
});

it("moves straight to the next team's word by default", async () => {
  render(<PichGame lang="en" />);
  await startGame();
  tap("Show the word");
  wait(10);
  tap("Correct");
  tap("Correct"); // An accidental double tap must not score for the next team.

  expect(strip()).toEqual(["Team 11:501 pts", "Team 22:000 pts"]);
  wait(1);
  expect(strip()[1]).toBe("Team 22:000 pts");
  wait(2);
  expect(strip()[1]).toBe("Team 21:580 pts");
  tap("Correct");
  expect(strip()[1]).toBe("Team 21:581 pts");

  wait(3);
  tap("Pause");
  wait(60);
  expect(strip()[0]).toBe("Team 11:481 pts");
  tap("Show the word");
  expect(screen.getByRole("timer").textContent).toBe("1:48");
});

it("carries on without a team that runs out of time", async () => {
  render(<PichGame lang="en" />);
  tap("Add a team");
  await startGame();
  tap("Show the word");
  wait(121);

  expect(screen.getByRole("status").textContent).toBe("Team 1 is out!");
  expect(strip()).toEqual(["Team 1Out0 pts", "Team 22:000 pts", "Team 32:000 pts"]);
});

it("plays forbidden mode and takes 5 seconds for a slip", async () => {
  render(<PichGame lang="en" />);
  pick("Forbidden Pich");
  await startGame();
  tap("Show the word");
  expect(screen.getByText(/^no-/)).toBeTruthy();
  expect(screen.getByText("never")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Said it!/ }));
  expect(screen.getByRole("timer").textContent).toBe("1:55");
  for (let i = 0; i < 40; i++) {
    tap("Skip");
    expect(screen.queryByText("word-0")).toBeNull();
  }
});

it("plays twisted mode with a rule that changes every lap or on request", async () => {
  render(<PichGame lang="en" />);
  pick("Twisted Pich");
  await startGame();
  const rule = () => screen.getByRole("status").textContent;
  const first = rule();
  expect(twists.map((twist) => twist.text)).toContain(first);
  tap("Show the word");
  tap("Correct");
  expect(rule()).toBe(first);
  wait(2);
  tap("Correct");
  const second = rule();
  expect(second).not.toBe(first);
  tap("Another rule");
  expect(rule()).not.toBe(second);
});

it("falls back to the original mode when the saved one is gone", () => {
  localStorage.setItem(
    "korsi:pich:setup:v1:en",
    JSON.stringify({ mode: "brutal", pace: "hectic", minutes: 2, teams: [
      { id: 0, name: "Foxes", players: ["", ""] },
      { id: 1, name: "", players: ["", ""] },
    ] }),
  );
  render(<PichGame lang="en" />);
  expect(screen.getByRole<HTMLInputElement>("radio", { name: "Original Pich" }).checked).toBe(true);
  expect(screen.getByLabelText<HTMLInputElement>("Name of team 1").value).toBe("Foxes");
});

it("plays bomb mode without clocks until one team has lives left", async () => {
  render(<PichGame lang="en" />);
  pick("Bomb Pich");
  expect(screen.queryByRole("radio", { name: "2 min" })).toBeNull();
  await startGame();
  for (const lives of [2, 1, 0]) {
    tap("Show the word"); // Team 1 always loses, team 2 passes the bomb on.
    expect(screen.queryByRole("timer")).toBeNull();
    wait(61);
    if (lives === 0) break;
    expect(screen.getByRole("status").textContent).toBe("Boom! Team 1 lost a life.");
    expect(screen.getByRole("img", { name: `${lives} of 3 lives left` })).toBeTruthy();
    tap("Show the word");
    tap("Correct");
    tap("Pause");
  }
  expect(heading()).toBe("Team 2 wins!");
  expect(screen.getByText("3 of 3 lives left")).toBeTruthy();
});

it("remembers names and mode for the next game", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  render(<PichGame lang="en" />);
  type("Name of player 1, team 1", "Sara");
  pick("Bomb Pich");
  await startGame();
  tap("End game");
  expect(screen.getByLabelText<HTMLInputElement>("Name of player 1, team 1").value).toBe("Sara");
  expect(screen.getByRole<HTMLInputElement>("radio", { name: "Bomb Pich" }).checked).toBe(true);
  tap("Add a team");
  type("Name of team 3", "Late");
  expect(screen.getByLabelText<HTMLInputElement>("Name of team 2").value).toBe("");
});

it("allows two to four teams", () => {
  render(<PichGame lang="en" />);
  expect(screen.queryByRole("button", { name: "Remove Team 1" })).toBeNull();
  tap("Add a team");
  tap("Add a team");
  expect(screen.queryByRole("button", { name: "Add a team" })).toBeNull();
  expect(screen.getByRole("button", { name: "Remove Team 4" })).toBeTruthy();
});

it("undoes a mistaken tap", async () => {
  render(<PichGame lang="en" />);
  await startGame();
  tap("Show the word");
  const undo = () => screen.getByRole<HTMLButtonElement>("button", { name: "Undo" });
  expect(undo().disabled).toBe(true);
  const word = screen.getByText(/^word-/).textContent;
  tap("Correct");
  expect(undo().disabled).toBe(false);
  tap("Undo");
  expect(strip()[0]).toBe("Team 12:000 pts");
  expect(screen.getByText(/^word-/).textContent).toBe(word);
});

it("never repeats a word in later games, in any mode", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  render(<PichGame lang="en" />);
  const shown: string[] = [];
  for (const mode of ["Original Pich", "Bomb Pich", "Original Pich"]) {
    pick(mode);
    await startGame();
    tap("Show the word");
    for (let i = 0; i < 9; i++) {
      if (i > 0) tap("Skip");
      shown.push(screen.getByText(/^word-/).textContent!);
    }
    tap("Pause");
    tap("End game");
  }
  expect(new Set(shown).size).toBe(27);
});

it("restores the game and its clock after a refresh", async () => {
  const { unmount } = render(<PichGame lang="en" />);
  await startGame();
  tap("Show the word");
  wait(10);
  unmount();
  wait(5);

  render(<PichGame lang="en" />);
  expect(screen.getByRole("timer").textContent).toBe("1:45");
});

it("lets people retry when the words fail to load", async () => {
  reply(false);
  render(<PichGame lang="en" />);
  await startGame();
  expect(screen.getByRole("alert").textContent).toContain("Couldn’t load the words");

  reply(true);
  await startGame();
  expect(screen.getByRole("button", { name: "Show the word" })).toBeTruthy();
});

it("plays Hard Pich with hard words only", async () => {
  const mixed = words.map((word, i) => ({ ...word, difficulty: (i % 3) + 1 }));
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, json: async () => mixed })));
  render(<PichGame lang="en" />);
  expect(screen.getByText("The words get harder as the game goes on.")).toBeTruthy();
  pick("Hard Pich");
  expect(screen.queryByText("The words get harder as the game goes on.")).toBeNull();
  await startGame();
  tap("Show the word");
  expect(screen.getByText("Level 3")).toBeTruthy();
  for (let i = 0; i < 12; i++) {
    const id = Number(screen.getByText(/^word-/).textContent!.split("-")[1]);
    expect(mixed[id].difficulty).toBe(3);
    fireEvent.click(screen.getByRole("button", { name: /^Skip.*−1 point$/ }));
  }
  expect(strip()[0]).toMatch(/[-−]12 pts$/);
});
