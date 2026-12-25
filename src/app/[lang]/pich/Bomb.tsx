/** The bomb that replaces the clock in Bomb Pich. It gives no hint of the time left. */
export function Bomb({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M38 20 C40 9 50 7 53 14"
        fill="none"
        stroke="#a8763e"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect x="31" y="15" width="13" height="9" rx="2" transform="rotate(30 37 19)" fill="#451430" />
      <circle cx="28" cy="38" r="20" fill="#2b0a1a" />
      <path d="M16 34 A13 13 0 0 1 25 25" fill="none" stroke="#fff3df" strokeWidth="3" strokeLinecap="round" />
      <path
        className="origin-[54px_15px] motion-safe:animate-ping"
        d="M54 7 L56 13 L62 15 L56 17 L54 23 L52 17 L46 15 L52 13 Z"
        fill="#ffb727"
      />
      <path d="M54 7 L56 13 L62 15 L56 17 L54 23 L52 17 L46 15 L52 13 Z" fill="#d92b45" />
    </svg>
  );
}
