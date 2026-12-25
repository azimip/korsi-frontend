import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PichGame } from "./PichGame";

const words = Array.from({ length: 30 }, (_, id) => ({ id, text: `word-${id}` }));
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const wait = (seconds: number) =>
  act(() => void vi.advanceTimersByTime(seconds * 1000));
const pick = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
const strip = () => screen.getAllByRole("listitem").map((row) => row.textContent);
const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
const reply = (ok: boolean) =>
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok, status: ok ? 200 : 500, json: async () => words })));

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

it("plays brutal mode: guesses hurt rivals, skips hurt you", async () => {
  render(<PichGame lang="en" />);
  pick("Brutal Pich");
  await startGame();
  tap("Show the word");
  tap("Skip (lose 5 seconds)");
  tap("Correct");
  expect(strip()).toEqual(["Team 11:551 pts", "Team 21:55−5 sec"]);
  wait(3);
  expect(strip()[1]).toBe("Team 21:530 pts");
});

it("plays twisted mode with a rule on screen that changes every lap", async () => {
  render(<PichGame lang="en" />);
  pick("Twisted Pich");
  await startGame();
  const rule = () => screen.getByRole("status").textContent;
  const first = rule();
  expect(first).toMatch(/^The rule.+/);
  tap("Show the word");
  tap("Correct");
  expect(rule()).toBe(first);
  wait(2);
  tap("Correct");
  expect(rule()).not.toBe(first);
});

it("plays bomb mode without clocks until one team has lives left", async () => {
  render(<PichGame lang="en" />);
  pick("Bomb Pich");
  expect(screen.queryByRole("radio", { name: "2 min" })).toBeNull();
  await startGame();
  for (const lives of [2, 1, 0]) {
    tap("Show the word"); // Team 1 always loses, team 2 passes the bomb on.
    expect(screen.queryByRole("timer")).toBeNull();
    wait(51);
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
