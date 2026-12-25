import type { CSSProperties, Dispatch } from "react";
import type { Locale } from "@/lib/i18n";
import type { Action, Game } from "@/lib/pich/game";

export type ScreenProps = {
  lang: Locale;
  game: Game;
  dispatch: Dispatch<Action>;
};

// One quilt colour per team, with a text colour that stays readable on it.
const TEAM_COLORS = [
  ["#d92b45", "#ffffff"],
  ["#17a79d", "#2b0a1a"],
  ["#ffb727", "#2b0a1a"],
  ["#3d5fd9", "#ffffff"],
  ["#86bf4c", "#2b0a1a"],
  ["#e58ac0", "#2b0a1a"],
];

export function teamStyle(index: number): CSSProperties {
  const [backgroundColor, color] = TEAM_COLORS[index % TEAM_COLORS.length];
  return { backgroundColor, color };
}
