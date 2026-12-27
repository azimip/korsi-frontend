import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Forehead } from "./Forehead";
import { HotPotato } from "./HotPotato";
import { MostLikely } from "./MostLikely";
import { Spy } from "./Spy";

const cards = Array.from({ length: 40 }, (_, id) => ({
  id,
  text: `card-${id}`,
  difficulty: 1 + (id % 3),
  forbidden: [],
}));
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const wait = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));

async function startWithNine() {
  for (let i = 0; i < 3; i++) tap("One more");
  await act(async () => tap("Let’s play"));
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => cards })));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Passes the phone around and returns who saw that they are a spy. */
function dealAll() {
  const spies: string[] = [];
  const words = new Set<string>();
  for (let i = 0; i < 9; i++) {
    const player = title()!;
    tap("Show me");
    if (title() === "You’re the spy!") spies.push(player);
    else words.add(title()!);
    tap("Got it, hide it");
  }
  expect(words.size).toBe(1);
  return { spies, word: [...words][0] };
}

it("Spy: hides the word from two of nine, and lets a caught spy guess", async () => {
  render(<Spy lang="en" />);
  await startWithNine();
  const { spies, word } = dealAll();
  expect(spies).toHaveLength(2);

  tap("Time to vote");
  tap(spies[0]);
  expect(document.body.textContent).not.toContain(word);
  tap("Got it wrong");
  expect(title()).toBe("The group wins!");
  expect(document.body.textContent).toContain(word);

  tap("Play again");
  const second = dealAll();
  expect(second.word).not.toBe(word);
  wait(301);
  const innocent = Array.from({ length: 9 }, (_, i) => `Player ${i + 1}`).find(
    (name) => !second.spies.includes(name),
  )!;
  tap(innocent);
  expect(title()).toBe("Spies win!");
});

it("Forehead: gives everyone a turn and ranks the scores", async () => {
  render(<Forehead lang="en" />);
  await startWithNine();
  const seen: string[] = [];
  for (let player = 1; player <= 9; player++) {
    expect(title()).toBe(`Player ${player}`);
    tap("Ready, go");
    wait(3.2);
    for (let i = 0; i < (player === 4 ? 2 : 1); i++) {
      seen.push(title()!);
      tap("Correct");
    }
    wait(46);
    tap(player === 9 ? "See the results" : "Next");
  }
  expect(new Set(seen).size).toBe(seen.length);
  expect(screen.getAllByRole("listitem")[0].textContent).toBe("Player 42");
});

it("Hot Potato: costs whoever holds it a life until one is left", async () => {
  render(<HotPotato lang="en" />);
  await startWithNine();
  for (let round = 0; round < 16; round++) {
    tap("Light it");
    wait(61);
    tap(`Player ${Math.floor(round / 2) + 1}`);
  }
  expect(title()).toBe("Player 9 wins!");
});

it("Most Likely To: shows who was picked for what after ten questions", async () => {
  render(<MostLikely lang="en" />);
  await startWithNine();
  const asked = new Set<string>();
  tap("Another question");
  for (let i = 0; i < 10; i++) {
    asked.add(title()!);
    tap(i < 7 ? "Player 2" : "Player 5");
  }
  expect(asked.size).toBe(10);
  expect(title()).toBe("The verdict");
  expect(screen.getAllByRole("listitem")[0].textContent).toContain("Player 2picked 7 times");
});

it("keeps the players between games and the game after a refresh", async () => {
  const { unmount } = render(<MostLikely lang="en" />);
  fireEvent.change(screen.getByLabelText("Name of player 1"), { target: { value: "Sara" } });
  await startWithNine();
  const question = title();
  unmount();
  render(<MostLikely lang="en" />);
  expect(title()).toBe(question);
  cleanup();
  render(<Spy lang="en" />);
  expect(screen.getByLabelText<HTMLInputElement>("Name of player 1").value).toBe("Sara");
  expect(screen.getByRole<HTMLInputElement>("radio", { name: "2" }).checked).toBe(true);
});
