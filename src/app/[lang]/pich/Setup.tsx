"use client";

import Link from "next/link";
import { type Dispatch, type FormEvent, useRef, useState } from "react";
import { dictionaries, fill, formatNumber, type Locale } from "@/lib/i18n";
import { fetchWords } from "@/lib/pich/api";
import {
  type Action,
  DEFAULT_MINUTES,
  MAX_TEAMS,
  MIN_TEAMS,
  MINUTE_OPTIONS,
  shuffle,
} from "@/lib/pich/game";
import { teamStyle } from "./shared";

type TeamForm = { id: number; name: string; players: [string, string] };

const emptyTeam = (id: number): TeamForm => ({ id, name: "", players: ["", ""] });

export function Setup({
  lang,
  dispatch,
}: {
  lang: Locale;
  dispatch: Dispatch<Action>;
}) {
  const t = dictionaries[lang];
  const nextId = useRef(MIN_TEAMS);
  const [teams, setTeams] = useState(() =>
    Array.from({ length: MIN_TEAMS }, (_, id) => emptyTeam(id)),
  );
  const [minutes, setMinutes] = useState<number>(DEFAULT_MINUTES);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  const defaultName = (index: number) =>
    fill(t.pich.team, { n: formatNumber(lang, index + 1) });
  const defaultPlayer = (index: number) =>
    fill(t.pich.player, { n: formatNumber(lang, index + 1) });

  const updateTeam = (id: number, changes: Partial<TeamForm>) =>
    setTeams(teams.map((team) => (team.id === id ? { ...team, ...changes } : team)));

  async function start(event: FormEvent) {
    event.preventDefault();
    setStatus("loading");
    try {
      const words = shuffle(await fetchWords(lang));
      dispatch({
        type: "start",
        teams: teams.map(({ name, players: [first, second] }, i) => ({
          name: name.trim() || defaultName(i),
          players: [
            first.trim() || defaultPlayer(0),
            second.trim() || defaultPlayer(1),
          ],
        })),
        minutes,
        words,
      });
    } catch {
      setStatus("error");
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-6 pt-5 pb-10">
      <Link href={`/${lang}`} className="inline-block py-3 font-bold text-rose">
        {t.brand}
      </Link>
      <h1 className="font-display text-6xl leading-tight text-saffron">{t.pich.name}</h1>
      <ol className="mt-3 list-decimal space-y-2 lang-fa:list-[persian] ps-5 leading-relaxed marker:font-bold marker:text-saffron">
        {t.pich.howTo.map((step) => (
          <li key={step} className="ps-1">
            {step}
          </li>
        ))}
      </ol>

      <form onSubmit={start} className="mt-8">
        <fieldset>
          <legend className="font-display text-2xl">{t.pich.teams}</legend>
          <ul className="mt-3 space-y-3">
            {teams.map((team, i) => (
              <li key={team.id} className="rounded-2xl pb-3" style={teamStyle(i)}>
                <div className="flex">
                  <input
                    value={team.name}
                    onChange={(event) => updateTeam(team.id, { name: event.target.value })}
                    placeholder={defaultName(i)}
                    aria-label={fill(t.pich.teamName, { n: formatNumber(lang, i + 1) })}
                    maxLength={20}
                    className="min-h-14 w-full min-w-0 rounded-2xl bg-transparent px-5 text-lg font-bold placeholder:text-current placeholder:opacity-80"
                  />
                  {teams.length > MIN_TEAMS && (
                    <button
                      type="button"
                      onClick={() => setTeams(teams.filter((other) => other !== team))}
                      aria-label={fill(t.pich.removeTeam, {
                        name: team.name.trim() || defaultName(i),
                      })}
                      className="w-14 shrink-0 rounded-2xl text-2xl"
                    >
                      ×
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 px-3">
                  {team.players.map((player, p) => (
                    <input
                      key={p}
                      value={player}
                      onChange={(event) =>
                        updateTeam(team.id, {
                          players:
                            p === 0
                              ? [event.target.value, team.players[1]]
                              : [team.players[0], event.target.value],
                        })
                      }
                      placeholder={defaultPlayer(p)}
                      aria-label={fill(t.pich.playerName, {
                        n: formatNumber(lang, p + 1),
                        team: formatNumber(lang, i + 1),
                      })}
                      maxLength={20}
                      className="min-h-12 min-w-0 rounded-xl bg-cream px-3 text-night placeholder:text-night/70"
                    />
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {teams.length < MAX_TEAMS && (
            <button
              type="button"
              onClick={() => setTeams([...teams, emptyTeam(nextId.current++)])}
              className="btn btn-quiet mt-3"
            >
              {t.pich.addTeam}
            </button>
          )}
        </fieldset>

        <fieldset className="mt-8">
          <legend className="font-display text-2xl">{t.pich.time}</legend>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {MINUTE_OPTIONS.map((option) => (
              <label
                key={option}
                className="btn btn-quiet cursor-pointer px-1 text-base has-checked:border-cream has-checked:bg-cream has-checked:text-night has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-saffron"
              >
                <input
                  type="radio"
                  name="minutes"
                  checked={minutes === option}
                  onChange={() => setMinutes(option)}
                  className="sr-only"
                />
                {fill(t.pich.minutes, { n: formatNumber(lang, option) })}
              </label>
            ))}
          </div>
        </fieldset>

        {status === "error" && (
          <p role="alert" className="mt-6 rounded-2xl bg-dusk p-4">
            {t.pich.loadError}
          </p>
        )}
        <button
          type="submit"
          disabled={status === "loading"}
          className="btn btn-main mt-8 disabled:opacity-70"
        >
          {status === "loading" ? t.pich.loading : t.pich.start}
        </button>
      </form>
    </main>
  );
}
