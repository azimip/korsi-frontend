import { NextResponse, type NextRequest } from "next/server";
import { isLocale, preferredLocale } from "@/lib/i18n";

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  if (isLocale(url.pathname.split("/")[1])) return;
  const lang = preferredLocale(request.headers.get("accept-language"));
  url.pathname = `/${lang}${url.pathname === "/" ? "" : url.pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the API, Next.js internals and files such as favicon.ico
  matcher: "/((?!api/|_next|.*\\..*).*)",
};
