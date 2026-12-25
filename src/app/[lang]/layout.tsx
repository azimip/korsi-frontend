import type { Metadata, Viewport } from "next";
import { Lalezar, Vazirmatn } from "next/font/google";
import { notFound } from "next/navigation";
import { dictionaries, direction, isLocale, locales } from "@/lib/i18n";
import "../globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
});

const lalezar = Lalezar({
  variable: "--font-lalezar",
  subsets: ["arabic", "latin"],
  weight: "400",
});

export const viewport: Viewport = { themeColor: "#2b0a1a" };

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { brand, tagline } = dictionaries[lang];
  return {
    title: { default: brand, template: `%s | ${brand}` },
    description: tagline,
  };
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html
      lang={lang}
      dir={direction(lang)}
      className={`${vazirmatn.variable} ${lalezar.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
