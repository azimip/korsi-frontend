"use client";

import dynamic from "next/dynamic";

// The game restores itself from localStorage, which only exists in the browser.
export const PichLoader = dynamic(
  () => import("./PichGame").then((module) => module.PichGame),
  { ssr: false },
);
