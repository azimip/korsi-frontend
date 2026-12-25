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
    pickMode: "Pick a mode",
    modes: {
      original: {
        name: "Original Pich",
        hint: "Every team has its own clock. Last one with time left wins.",
        rules: [
          "Your team’s clock only runs on your turn. Skipping is free, but the clock keeps going.",
          "A team that runs out of time is out. The last team with time left wins.",
        ],
      },
      brutal: {
        name: "Brutal Pich",
        hint: "Guess right and everyone else loses 5 seconds. Skip and you do.",
        rules: [
          "Every correct guess takes 5 seconds off all the other teams’ clocks.",
          "Every skip takes 5 seconds off your own.",
          "A team that runs out of time is out. The last team with time left wins.",
        ],
      },
      twisted: {
        name: "Twisted Pich",
        hint: "A strange rule for describing, and a new one every lap.",
        rules: [
          "Follow the rule on the screen while you describe. Whisper, sing, whatever it says.",
          "Every team plays the same rule once, then it changes.",
          "A team that runs out of time is out. The last team with time left wins.",
        ],
      },
      bomb: {
        name: "Bomb Pich",
        hint: "No clocks, just a bomb going around. Don’t be the one holding it.",
        rules: [
          "Nobody knows when the bomb goes off, but it ticks faster near the end.",
          "If it goes off in your team’s hands, you lose one of your 3 lives.",
          "The last team with a life left wins.",
        ],
      },
    },
    howToTitle: "How to play",
    howTo: [
      "Make teams of two and sit in a circle: one player from each team, then their partners in the same order.",
      "When the phone reaches you, describe the word without saying it. Once your partner gets it, tap Correct and pass the phone on.",
    ],
    twist: "The rule",
    twists: [
      "One-word clues only. No sentences.",
      "Act it out. No talking.",
      "Whisper.",
      "Only say what it isn’t.",
      "Only ask questions.",
      "Sing it.",
      "Read it like the evening news.",
      "Talk like a robot.",
      "Complain about it.",
      "Talk in slow motion.",
      "Don’t let your lips touch.",
      "Tell it like a childhood memory.",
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
    pace: "Pace",
    paces: {
      hectic: {
        name: "Hectic",
        hint: "The next word shows right away. Pass the phone fast!",
      },
      relaxed: {
        name: "Relaxed",
        hint: "The clocks wait until the next player is ready.",
      },
    },
    start: "Start the game",
    loading: "Getting the words…",
    loadError: "Couldn’t load the words. Check your connection and try again.",
    teamOut: "{name} is out!",
    boom: "Boom! {name} lost a life.",
    passTo: "Pass the phone to",
    guesses: "{name} guesses",
    whoPlays: "{describer} describes, {guesser} guesses",
    ready: "Show the word",
    pause: "Pause",
    correct: "Correct",
    skip: "Skip",
    skipPenalty: "Skip (lose 5 seconds)",
    hit: "−5 sec",
    lives: "{n} of 3 lives left",
    points: "{n} pts",
    out: "Out",
    scores: "Scores",
    winner: "{name} wins!",
    timeRemaining: "with {time} left on the clock",
    rematch: "Play again",
    newGame: "Change mode or teams",
    quit: "End game",
    quitConfirm: "End this game? The scores will be lost.",
  },
};

export type Dictionary = typeof en;

// Everyday spoken Persian, not written Persian. Keep new text in the same tone.
const fa: Dictionary = {
  brand: "کرسی",
  tagline: "بازی‌های کوتاه برای وقتی که دور همید.",
  otherLanguage: "English",
  more: "بازی‌های دیگه هم تو راهه.",
  pich: {
    name: "پیچ",
    blurb: "کلمه رو توضیح بده، یارت حدس بزنه، گوشی رو رد کن بره.",
    play: "پیچ بازی کنیم",
    pickMode: "کدوم پیچ؟",
    modes: {
      original: {
        name: "پیچ اصلی",
        hint: "هر تیم وقت خودش رو داره. هر کی آخر وقت داشته باشه می‌بره.",
        rules: [
          "وقت هر تیم فقط تو نوبت خودش می‌ره. کلمه‌ی سخت رو می‌تونی رد کنی، فقط وقتت می‌ره.",
          "هر تیمی وقتش تموم بشه حذفه. آخرین تیمی که وقت داشته باشه می‌بره.",
        ],
      },
      brutal: {
        name: "پیچ بی‌رحم",
        hint: "درست بگید، بقیه ۵ ثانیه از دست می‌دن. رد کنید، خودتون.",
        rules: [
          "هر جواب درست، ۵ ثانیه از وقت همه‌ی تیم‌های دیگه کم می‌کنه.",
          "هر کلمه‌ای که رد کنید، ۵ ثانیه از وقت خودتون کم می‌شه.",
          "هر تیمی وقتش تموم بشه حذفه. آخرین تیمی که وقت داشته باشه می‌بره.",
        ],
      },
      twisted: {
        name: "پیچ در پیچ",
        hint: "یه قانون عجیب برای توضیح دادن، که هر دور عوض می‌شه.",
        rules: [
          "باید با قانونی که رو صفحه‌ست توضیح بدی: پچ‌پچ، آواز، هر چی که نوشته.",
          "هر تیم یه بار با اون قانون بازی می‌کنه، بعد قانون عوض می‌شه.",
          "هر تیمی وقتش تموم بشه حذفه. آخرین تیمی که وقت داشته باشه می‌بره.",
        ],
      },
      bomb: {
        name: "پیچ بمبی",
        hint: "ساعت نداریم، یه بمب داریم که دست‌به‌دست می‌شه. دست شما نترکه!",
        rules: [
          "هیچ‌کس نمی‌دونه بمب کی می‌ترکه، ولی آخراش تندتر تیک‌تیک می‌کنه.",
          "دست هر تیمی بترکه، یکی از ۳ تا جونش رو از دست می‌ده.",
          "آخرین تیمی که جون داشته باشه می‌بره.",
        ],
      },
    },
    howToTitle: "چطوری بازی کنیم؟",
    howTo: [
      "تیم‌های دونفره بشید و دور هم بشینید: اول یه نفر از هر تیم، بعد یارهاشون به همون ترتیب.",
      "گوشی که بهت رسید، کلمه رو توضیح بده ولی خودش رو نگو. یارت که درست گفت، «درسته» رو بزن و گوشی رو بده نفر بعدی.",
    ],
    twist: "قانون",
    twists: [
      "فقط تک‌کلمه بگو. جمله نداریم.",
      "فقط ادا دربیار. حرف نزن.",
      "پچ‌پچ کن.",
      "فقط بگو چی نیست.",
      "فقط سؤال بپرس.",
      "با آواز بگو.",
      "مثل گوینده‌ی اخبار بگو.",
      "مثل ربات حرف بزن.",
      "با غر زدن بگو.",
      "خیلی آروم و کش‌دار حرف بزن.",
      "حرف بزن، ولی لب‌هات به هم نخوره.",
      "مثل یه خاطره‌ی بچگی تعریفش کن.",
    ],
    teams: "تیم‌ها",
    team: "تیم {n}",
    teamName: "اسم تیم {n}",
    player: "نفر {n}",
    playerName: "اسم نفر {n} از تیم {team}",
    addTeam: "یه تیم دیگه",
    removeTeam: "حذف {name}",
    time: "وقت هر تیم",
    minutes: "{n} دقیقه",
    pace: "سرعت بازی",
    paces: {
      hectic: {
        name: "تند",
        hint: "کلمه‌ی بعدی همون لحظه میاد. گوشی رو سریع رد کنید!",
      },
      relaxed: {
        name: "ریلکس",
        hint: "تا نفر بعدی آماده نشه، وقت کسی نمی‌ره.",
      },
    },
    start: "شروع کنیم",
    loading: "دارم کلمه‌ها رو میارم…",
    loadError: "کلمه‌ها نیومد. اینترنت رو چک کنید و دوباره بزنید.",
    teamOut: "{name} حذف شد!",
    boom: "بوم! {name} یه جون از دست داد.",
    passTo: "گوشی رو بده به",
    guesses: "{name} حدس می‌زنه",
    whoPlays: "{describer} توضیح می‌ده، {guesser} حدس می‌زنه",
    ready: "کلمه رو نشون بده",
    pause: "صبر کن",
    correct: "درسته",
    skip: "ردش کن",
    skipPenalty: "ردش کن (۵ ثانیه کم می‌شه)",
    hit: "۵ ثانیه رفت",
    lives: "{n} تا جون از ۳ تا مونده",
    points: "{n} امتیاز",
    out: "حذف",
    scores: "امتیازها",
    winner: "{name} برد!",
    timeRemaining: "{time} هم وقت اضافه آورد",
    rematch: "یه دست دیگه",
    newGame: "عوض کردن مدل بازی یا تیم‌ها",
    quit: "تموم کردن بازی",
    quitConfirm: "بازی رو تموم کنیم؟ امتیازها پاک می‌شه.",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { fa, en };
