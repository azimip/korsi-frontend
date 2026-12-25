import { expect, it } from "vitest";
import { fill, formatNumber, preferredLocale } from "./i18n";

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

it("fills placeholders", () => {
  expect(fill("Round {n} of {total}", { n: "1", total: "4" })).toBe("Round 1 of 4");
});
