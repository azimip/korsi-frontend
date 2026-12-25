const SIZE = 6;
const COLORS = ["#d92b45", "#17a79d", "#ffb727", "#3d5fd9", "#86bf4c", "#fff3df"];

/** The patchwork blanket of a korsi, seen from above. Decorative. */
export function Quilt({ className }: { className?: string }) {
  const patches = Array.from({ length: SIZE * SIZE }, (_, i) => {
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    // Fold the grid into quarters so the pattern is symmetrical.
    const a = Math.min(x, SIZE - 1 - x);
    const b = Math.min(y, SIZE - 1 - y);
    const ring = Math.min(a, b);
    return {
      x,
      y,
      base: COLORS[(a + b + ring) % COLORS.length],
      accent: COLORS[(a + b + ring + 2 + (a === b ? 1 : 0)) % COLORS.length],
      flipX: x >= SIZE / 2,
      flipY: y >= SIZE / 2,
    };
  });
  return (
    <svg viewBox="-0.15 -0.15 6.3 6.3" className={className} aria-hidden="true">
      <rect x="-0.15" y="-0.15" width="6.3" height="6.3" rx="0.45" fill="#451430" />
      {patches.map(({ x, y, base, accent, flipX, flipY }) => (
        <g
          key={`${x}-${y}`}
          transform={`translate(${flipX ? x + 1 : x} ${flipY ? y + 1 : y}) scale(${flipX ? -1 : 1} ${flipY ? -1 : 1})`}
        >
          <rect x="0.04" y="0.04" width="0.92" height="0.92" rx="0.08" fill={base} />
          <path d="M0.12 0.88 L0.88 0.88 L0.88 0.12 Z" fill={accent} />
        </g>
      ))}
    </svg>
  );
}
