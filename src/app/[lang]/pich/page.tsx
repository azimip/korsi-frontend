import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dictionaries, isLocale } from "@/lib/i18n";
import { PichLoader } from "./PichLoader";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/pich">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { name, blurb } = dictionaries[lang].pich;
  return { title: name, description: blurb };
}

export default async function PichPage({ params }: PageProps<"/[lang]/pich">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <PichLoader lang={lang} />;
}
