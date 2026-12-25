export const locales = ["fa", "en"] as const;
export type Locale = (typeof locales)[number];

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

export const direction = (lang: Locale) => (lang === "fa" ? "rtl" : "ltr");

export const formatNumber = (lang: Locale, value: number) =>
  new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(value);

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
      "Split into teams of two and share one phone.",
      "One of you describes the word without saying it. The other guesses.",
      "You have 60 seconds. Every correct guess is one point; skipping is free.",
    ],
    teams: "Teams",
    team: "Team {n}",
    teamName: "Name of team {n}",
    addTeam: "Add a team",
    removeTeam: "Remove {name}",
    rounds: "Rounds",
    start: "Start the game",
    loading: "Getting the words…",
    loadError: "Couldn’t load the words. Check your connection and try again.",
    round: "Round {n} of {total}",
    upNext: "Up next",
    swap: "Swap who describes each round.",
    passPhone: "Give the phone to the person describing.",
    ready: "Start the clock",
    correct: "Correct",
    skip: "Skip",
    secondsLeft: "{n} seconds left",
    timeUp: "Time’s up",
    reviewHint: "Tap a word to change it.",
    points: "Points this turn",
    nextTeam: "Next team",
    seeResults: "See the results",
    scores: "Scores",
    winner: "{name} wins!",
    tie: "It’s a tie!",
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
      "تیم‌های دونفره بسازید. یک گوشی برای همه کافی است.",
      "یکی کلمه را بدون گفتن خودش توضیح می‌دهد و دیگری حدس می‌زند.",
      "۶۰ ثانیه وقت دارید. هر حدس درست یک امتیاز دارد و رد کردن امتیازی کم نمی‌کند.",
    ],
    teams: "تیم‌ها",
    team: "تیم {n}",
    teamName: "نام تیم {n}",
    addTeam: "افزودن تیم",
    removeTeam: "حذف {name}",
    rounds: "تعداد دور",
    start: "شروع بازی",
    loading: "در حال آوردن کلمه‌ها…",
    loadError: "کلمه‌ها بارگیری نشد. اینترنت را بررسی کنید و دوباره امتحان کنید.",
    round: "دور {n} از {total}",
    upNext: "نوبت",
    swap: "هر دور جای توضیح‌دهنده و حدس‌زننده را عوض کنید.",
    passPhone: "گوشی را به کسی بدهید که توضیح می‌دهد.",
    ready: "شروع زمان",
    correct: "درست",
    skip: "رد کن",
    secondsLeft: "{n} ثانیه مانده",
    timeUp: "وقت تمام شد",
    reviewHint: "برای تغییر، روی کلمه بزنید.",
    points: "امتیاز این نوبت",
    nextTeam: "تیم بعدی",
    seeResults: "دیدن نتیجه",
    scores: "امتیازها",
    winner: "{name} برنده شد!",
    tie: "مساوی شد!",
    rematch: "یک دست دیگر",
    newGame: "تغییر تیم‌ها",
    quit: "پایان بازی",
    quitConfirm: "بازی تمام شود؟ امتیازها پاک می‌شوند.",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { fa, en };
