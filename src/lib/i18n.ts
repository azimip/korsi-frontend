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
      hard: {
        name: "Hard Pich",
        hint: "Only the hard words, and every skip costs a point.",
        rules: [
          "No warm-up here: every single word is a hard one.",
          "Each skip costs your team 1 point, and your score can drop below zero.",
          "Your team’s clock only runs on your turn, and it keeps going when you skip.",
          "A team that runs out of time is out. The last team with time left wins.",
        ],
      },
      forbidden: {
        name: "Forbidden Pich",
        hint: "Every word comes with three words you can’t say.",
        rules: [
          "Three forbidden words show up under each word. Don’t say any of them while you describe.",
          "If one slips out, tap “Said it!”. You lose 5 seconds and get a new word. Everyone else, listen closely!",
          "A team that runs out of time is out. The last team with time left wins.",
        ],
      },
      twisted: {
        name: "Twisted Pich",
        hint: "A strange rule for describing, and a new one every lap.",
        rules: [
          "Follow the rule on the screen while you describe. Whisper, sing, whatever it says.",
          "Every team plays the same rule once, then it changes. Don’t like it? Tap “Another rule”.",
          "A team that runs out of time is out. The last team with time left wins.",
        ],
      },
      bomb: {
        name: "Bomb Pich",
        hint: "No clocks, just a bomb going around. Don’t be the one holding it.",
        rules: [
          "Don’t trust the ticking. It speeds up and slows down, and the bomb can go off at any moment.",
          "If it goes off in your team’s hands, you lose one of your 3 lives.",
          "The last team with a life left wins.",
        ],
      },
    },
    howToTitle: "How to play",
    howTo: [
      "Make teams of two and sit in a circle: one player from each team, then their partners in the same order.",
      "When the phone reaches you, describe the word without saying it. Once your partner gets it, tap Correct and pass the phone on.",
      "Tapped the wrong button? Undo brings back the word, the points and the clocks.",
    ],
    getsHarder: "The words get harder as the game goes on.",
    twist: "The rule",
    newTwist: "Another rule",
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
    undo: "Undo",
    correct: "Correct",
    skip: "Skip",
    skipCost: "−1 point",
    foul: "Said it!",
    foulCost: "−5 seconds",
    forbidden: "Don’t say",
    level: "Level {n}",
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
      hard: {
        name: "پیچ سخت",
        hint: "فقط کلمه‌های سخت، هر رد کردن هم یه امتیاز کم می‌کنه.",
        rules: [
          "اینجا از کلمه‌ی آسون خبری نیست، همه‌شون سختن.",
          "هر کلمه‌ای رو رد کنی، یه امتیاز از تیمت کم می‌شه. امتیازتون منفی هم می‌تونه بشه!",
          "وقت هر تیم فقط تو نوبت خودش می‌ره. رد کردن هم وقت رو نگه نمی‌داره.",
          "هر تیمی وقتش تموم بشه حذفه. آخرین تیمی که وقت داشته باشه می‌بره.",
        ],
      },
      forbidden: {
        name: "پیچ ممنوع",
        hint: "هر کلمه سه تا کلمه‌ی ممنوع داره که نباید بگی.",
        rules: [
          "زیر هر کلمه سه تا کلمه‌ی ممنوع میاد. موقع توضیح دادن نباید هیچ‌کدوم رو بگی.",
          "اگه از دهنت پرید، «گفت!» رو بزن. ۵ ثانیه کم می‌شه و کلمه عوض می‌شه. بقیه هم حواسشون جمع باشه!",
          "هر تیمی وقتش تموم بشه حذفه. آخرین تیمی که وقت داشته باشه می‌بره.",
        ],
      },
      twisted: {
        name: "پیچ در پیچ",
        hint: "یه قانون عجیب برای توضیح دادن، که هر دور عوض می‌شه.",
        rules: [
          "باید با قانونی که رو صفحه‌ست توضیح بدی: پچ‌پچ، آواز، هر چی که نوشته.",
          "هر تیم یه بار با اون قانون بازی می‌کنه، بعد عوض می‌شه. اگه باهاش حال نکردید، «یه قانون دیگه» رو بزنید.",
          "هر تیمی وقتش تموم بشه حذفه. آخرین تیمی که وقت داشته باشه می‌بره.",
        ],
      },
      bomb: {
        name: "پیچ بمبی",
        hint: "ساعت نداریم، یه بمب داریم که دست‌به‌دست می‌شه. دست شما نترکه!",
        rules: [
          "به تیک‌تیکش اعتماد نکن! یهو تند می‌شه، یهو آروم، و هر لحظه ممکنه بترکه.",
          "دست هر تیمی بترکه، یکی از ۳ تا جونش رو از دست می‌ده.",
          "آخرین تیمی که جون داشته باشه می‌بره.",
        ],
      },
    },
    howToTitle: "چطوری بازی کنیم؟",
    howTo: [
      "تیم‌های دونفره بشید و دور هم بشینید: اول یه نفر از هر تیم، بعد یارهاشون به همون ترتیب.",
      "گوشی که بهت رسید، کلمه رو توضیح بده ولی خودش رو نگو. یارت که درست گفت، «درسته» رو بزن و گوشی رو بده نفر بعدی.",
      "دکمه‌ی اشتباهی زدی؟ «برگردون» کلمه و امتیاز و وقت رو برمی‌گردونه.",
    ],
    getsHarder: "هر چی بازی جلوتر بره، کلمه‌ها سخت‌تر می‌شن.",
    twist: "قانون",
    newTwist: "یه قانون دیگه",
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
    undo: "برگردون",
    correct: "درسته",
    skip: "ردش کن",
    skipCost: "۱ امتیاز کم",
    foul: "گفت!",
    foulCost: "۵ ثانیه کم",
    forbidden: "نگو",
    level: "مرحله {n}",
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
