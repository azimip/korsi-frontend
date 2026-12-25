import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TURN_MS } from "@/lib/pich/game";
import { PichGame } from "./PichGame";

const words = Array.from({ length: 30 }, (_, id) => ({ id, text: `word-${id}` }));
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const reply = (ok: boolean) =>
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok, status: ok ? 200 : 500, json: async () => words })));

async function startGame() {
  await act(async () => tap("Start the game"));
}

function playTurn(correct: number) {
  tap("Start the clock");
  for (let i = 0; i < correct; i++) tap("Correct");
  tap("Skip");
  act(() => void vi.advanceTimersByTime(TURN_MS + 200));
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
  fireEvent.change(screen.getByLabelText("Name of team 1"), { target: { value: "Foxes" } });
  fireEvent.click(screen.getByRole("radio", { name: "2" }));
  await startGame();

  for (const [points, next] of [[3, "Next team"], [1, "Next team"], [2, "Next team"], [1, "See the results"]] as const) {
    playTurn(points);
    expect(screen.getByRole("heading", { name: "Time’s up" })).toBeTruthy();
    tap(next);
  }

  expect(screen.getByRole("heading", { name: "Foxes wins!" })).toBeTruthy();
  expect(screen.getAllByRole("listitem").map((row) => row.textContent)).toEqual(["Foxes5", "Team 22"]);
});

it("restores the game after a refresh", async () => {
  const { unmount } = render(<PichGame lang="en" />);
  await startGame();
  tap("Start the clock");
  tap("Correct");
  unmount();

  render(<PichGame lang="en" />);
  expect(screen.getByRole("timer")).toBeTruthy();
  act(() => void vi.advanceTimersByTime(TURN_MS + 200));
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

it("lets people retry when the words fail to load", async () => {
  reply(false);
  render(<PichGame lang="en" />);
  await startGame();
  expect(screen.getByRole("alert").textContent).toContain("Couldn’t load the words");

  reply(true);
  await startGame();
  expect(screen.getByRole("button", { name: "Start the clock" })).toBeTruthy();
});
