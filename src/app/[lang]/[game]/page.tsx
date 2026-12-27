import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { isPartyGame, PARTY_GAMES, partyText } from "@/lib/party";
import { PartyLoader } from "./PartyLoader";

export function generateStaticParams() {
  return PARTY_GAMES.map((game) => ({ game }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[game]">): Promise<Metadata> {
  const { lang, game } = await params;
  if (!isLocale(lang) || !isPartyGame(game)) return {};
  const { name, hint } = partyText[lang].games[game];
  return { title: name, description: hint };
}

export default async function PartyPage({ params }: PageProps<"/[lang]/[game]">) {
  const { lang, game } = await params;
  if (!isLocale(lang) || !isPartyGame(game)) notFound();
  return <PartyLoader lang={lang} game={game} />;
}
