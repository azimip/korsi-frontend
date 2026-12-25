export const locales = ["fa", "en"] as const;
export type Locale = (typeof locales)[number];

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

export const direction = (lang: Locale) => (lang === "fa" ? "rtl" : "ltr");

export const formatNumber = (lang: Locale, value: number) =>
  new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(value);

/** Formats milliseconds as m:ss, rounding up so 0:00 means the time is over. */
export function formatClock(lang: Locale, ms: number) {
  const seconds = Math.ceil(ms / 1000);
  const padded = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", {
    minimumIntegerDigits: 2,
  }).format(seconds % 60);
  return `${formatNumber(lang, Math.floor(seconds / 60))}:${padded}`;
}

/** Picks the first supported language in an Accept-Language header. */
export function preferredLocale(header: string | null): Locale {
  const ranked = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return {
        lang: tag.toLowerCase().split("-")[0],
        q: q ? Number(q.trim().slice(2)) : 1,
      };
    })
    .filter(({ q }) => q > 0)
    .sort((a, b) => b.q - a.q);
  const match = ranked.find(({ lang }) => isLocale(lang));
  return (match?.lang as Locale | undefined) ?? "en";
}

/** Fills {placeholders} in a dictionary string. */
export const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");

const en = {
  brand: "Korsi",
  tagline: "Quick games for people in the same room.",
  otherLanguage: "فارسی",
  more: "More games are on the way.",
  pich: {
    name: "Pich",
    blurb: "Describe the word. Your partner guesses it before the time runs out.",
    play: "Play Pich",
    howTo: [
      "Make teams of two and sit in a circle: one player from each team, then their partners in the same order.",
      "When the phone reaches you, describe the word without saying it. Once your partner gets it, tap Correct and pass the phone on.",
      "Your team’s clock only runs on your turn. Skipping is free, but the clock keeps going.",
      "A team that runs out of time is out. The last team with time left wins.",
    ],
    teams: "Teams",
    team: "Team {n}",
    teamName: "Name of team {n}",
    player: "Player {n}",
    playerName: "Name of player {n}, team {team}",
    addTeam: "Add a team",
    removeTeam: "Remove {name}",
    time: "Time for each team",
    minutes: "{n} min",
    start: "Start the game",
    loading: "Getting the words…",
    loadError: "Couldn’t load the words. Check your connection and try again.",
    teamOut: "{name} ran out of time.",
    passTo: "Pass the phone to",
    guesses: "{name} guesses",
    ready: "Show the word",
    correct: "Correct",
    skip: "Skip",
    points: "{n} pts",
    out: "Out",
    scores: "Scores",
    winner: "{name} wins!",
    rematch: "Play again",
    newGame: "Change teams",
    quit: "End game",
    quitConfirm: "End this game? The scores will be lost.",
  },
};

export type Dictionary = typeof en;

const fa: Dictionary = {
  brand: "کرسی",
  tagline: "بازی‌های کوتاه برای وقتی که دور هم هستید.",
  otherLanguage: "English",
  more: "بازی‌های بیشتری در راه است.",
  pich: {
    name: "پیچ",
    blurb: "کلمه را توضیح دهید تا هم‌تیمی‌تان قبل از تمام شدن وقت حدس بزند.",
    play: "بازی پیچ",
    howTo: [
      "تیم‌های دونفره بسازید و دور هم بنشینید: اول یک نفر از هر تیم، بعد هم‌تیمی‌ها به همان ترتیب.",
      "وقتی گوشی به شما رسید، کلمه را بدون گفتن خودش توضیح دهید. هم‌تیمی‌تان که حدس زد، «درست» را بزنید و گوشی را به نفر بعدی بدهید.",
      "زمان هر تیم فقط در نوبت خودش کم می‌شود. رد کردن کلمه امتیازی کم نمی‌کند، ولی زمان همچنان می‌گذرد.",
      "تیمی که وقتش تمام شود حذف می‌شود. آخرین تیمی که وقت دارد برنده است.",
    ],
    teams: "تیم‌ها",
    team: "تیم {n}",
    teamName: "نام تیم {n}",
    player: "بازیکن {n}",
    playerName: "نام بازیکن {n} از تیم {team}",
    addTeam: "افزودن تیم",
    removeTeam: "حذف {name}",
    time: "زمان هر تیم",
    minutes: "{n} دقیقه",
    start: "شروع بازی",
    loading: "در حال آوردن کلمه‌ها…",
    loadError: "کلمه‌ها بارگیری نشد. اینترنت را بررسی کنید و دوباره امتحان کنید.",
    teamOut: "وقت {name} تمام شد.",
    passTo: "گوشی را بدهید به",
    guesses: "{name} حدس می‌زند",
    ready: "نشان دادن کلمه",
    correct: "درست",
    skip: "رد کن",
    points: "{n} امتیاز",
    out: "حذف",
    scores: "امتیازها",
    winner: "{name} برنده شد!",
    rematch: "یک دست دیگر",
    newGame: "تغییر تیم‌ها",
    quit: "پایان بازی",
    quitConfirm: "بازی تمام شود؟ امتیازها پاک می‌شوند.",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { fa, en };
