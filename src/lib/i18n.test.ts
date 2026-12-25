import { expect, it } from "vitest";
import { fill, formatClock, formatNumber, preferredLocale } from "./i18n";

it("picks the visitor's language", () => {
  expect(preferredLocale("fa-IR,fa;q=0.9,en;q=0.8")).toBe("fa");
  expect(preferredLocale("en;q=0.5,fa;q=0.9")).toBe("fa");
  expect(preferredLocale("de-DE,de;q=0.9,fa;q=0.4")).toBe("fa");
  expect(preferredLocale("en-CA,en;q=0.9,fa;q=0.8")).toBe("en");
  expect(preferredLocale("de")).toBe("en");
  expect(preferredLocale(null)).toBe("en");
});

it("formats numbers with Persian digits", () => {
  expect(formatNumber("fa", 60)).toBe("۶۰");
  expect(formatNumber("en", 60)).toBe("60");
});

it("formats clocks", () => {
  expect(formatClock("en", 120_000)).toBe("2:00");
  expect(formatClock("en", 64_100)).toBe("1:05");
  expect(formatClock("en", 1)).toBe("0:01");
  expect(formatClock("fa", 65_000)).toBe("۱:۰۵");
});

it("fills placeholders", () => {
  expect(fill("Round {n} of {total}", { n: "1", total: "4" })).toBe("Round 1 of 4");
});
