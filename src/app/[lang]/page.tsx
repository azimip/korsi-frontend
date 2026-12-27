import Link from "next/link";
import { notFound } from "next/navigation";
import { Quilt } from "@/components/Quilt";
import { dictionaries, isLocale } from "@/lib/i18n";
import { PARTY_GAMES, partyText } from "@/lib/party";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionaries[lang];
  const other = lang === "fa" ? "en" : "fa";

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col px-6 py-5">
      <nav className="flex justify-end">
        <Link href={`/${other}`} lang={other} className="px-2 py-3 font-bold text-rose">
          {t.otherLanguage}
        </Link>
      </nav>
      <div className="flex grow flex-col items-center justify-center gap-10 pb-10 md:flex-row md:gap-20">
        <Quilt className="w-52 rotate-6 sm:w-64 md:w-96" />
        <div className="w-full max-w-sm">
          <h1 className="font-display text-7xl leading-none md:text-8xl">{t.brand}</h1>
          <p className="mt-3 text-lg text-rose">{t.tagline}</p>
          <section className="mt-9">
            <h2 className="font-display text-3xl text-saffron">{t.pich.name}</h2>
            <p className="mt-1 leading-relaxed">{t.pich.blurb}</p>
            <Link href={`/${lang}/pich`} className="btn btn-main mt-5">
              {t.pich.play}
            </Link>
          </section>
          <ul className="mt-8 space-y-3">
            {PARTY_GAMES.map((game) => (
              <li key={game}>
                <Link
                  href={`/${lang}/${game}`}
                  className="block rounded-2xl border-2 border-rose/40 px-5 py-3"
                >
                  <span className="font-display text-2xl">{partyText[lang].games[game].name}</span>
                  <span className="block text-sm leading-relaxed text-rose">
                    {partyText[lang].games[game].hint}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-rose">{t.more}</p>
        </div>
      </div>
    </main>
  );
}
