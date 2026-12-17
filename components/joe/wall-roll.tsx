import { Face } from "./face";

/** Joe on his holder, seen from the front, so his paper can hang down the page. */
export function WallRoll({ smile }: { smile: number }) {
  return (
    <svg viewBox="0 0 420 176" className="relative z-10 block w-full" aria-hidden="true">
      <title>Joe on the wall</title>
      <path d="M6,20 H32 V92 H6 Z M388,20 H414 V92 H388 Z" fill="var(--line)" />
      <rect x="10" y="66" width="400" height="14" rx="7" fill="var(--quiet)" />
      <ellipse cx="38" cy="92" rx="20" ry="74" fill="#ead9bf" />
      <ellipse cx="38" cy="92" rx="8" ry="28" fill="#8a6240" />
      <path d="M38,18 H382 A20 74 0 0 1 382,166 H38 A20 74 0 0 0 38,18 Z" fill="#fff7ea" />
      <path d="M50,146 H390 Q386,160 382,166 H38 Q46,158 50,146 Z" fill="#f2e4cc" />
      <g transform="translate(216 92) scale(1.25)">
        <Face smile={smile} />
      </g>
    </svg>
  );
}
