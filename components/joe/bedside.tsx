import { Face } from "./face";

/** Joe on the bedside table. The room's colours come from the light around him. */
export function Bedside({ smile = 0.2, rough = false }: { smile?: number; rough?: boolean }) {
  return (
    <div className="relative mt-auto w-full pt-6" aria-hidden="true">
      <div className="absolute inset-x-0 bottom-0 h-[23%] bg-[var(--table)]">
        <div className="h-2.5 bg-[var(--table-edge)]" />
      </div>
      <svg
        viewBox="0 0 640 330"
        className="relative mx-auto block w-full max-w-3xl overflow-visible"
      >
        <title>Joe on the bedside table</title>
        <circle cx="520" cy="92" r="210" fill="var(--wall-lit)" opacity={rough ? 0.35 : 0.55} />
        <circle cx="520" cy="92" r="120" fill="var(--wall-lit)" />
        <g>
          <path d="M514,128 h12 v130 h-12 z" fill="#c79a5b" />
          <ellipse cx="520" cy="262" rx="46" ry="11" fill="#a97c42" />
          <path d="M468,132 L488,52 H552 L572,132 Z" fill="var(--press)" />
          <path d="M468,132 Q520,146 572,132" fill="none" stroke="#a97c42" strokeWidth="3" />
        </g>
        <g>
          <path d="M392,196 h46 l-5,70 q-18,7 -36,0 z" fill="#bcd9dd" opacity="0.8" />
          <path d="M394,222 h42 l-4,44 q-17,6 -34,0 z" fill="#8fbcc4" opacity="0.85" />
          <ellipse cx="415" cy="196" rx="23" ry="5" fill="#dff0f1" opacity="0.9" />
        </g>
        <g transform="translate(112 58)">
          <path
            d="M150,20 C188,24 196,42 196,70 L198,212 Q184,219 168,210 Q158,206 150,211 Z"
            fill="#ead9bf"
          />
          <path d="M152,146 H197" stroke="#c7ad86" strokeWidth="2.5" strokeDasharray="5 6" />
          <path d="M14,34 V190 A76 22 0 0 0 166,190 V34 Z" fill="#fff7ea" />
          <path d="M140,50 V206 Q160,200 166,190 V34 Z" fill="#f2e4cc" />
          <g fill="none" stroke="#ecdcc2" strokeWidth="2.5" strokeLinecap="round">
            <path d="M28,84 q5,6 10,0 M28,172 q5,6 10,0 M54,196 q5,6 10,0 M112,194 q5,6 10,0 M130,86 q5,6 10,0" />
          </g>
          <ellipse
            cx="90"
            cy="34"
            rx="76"
            ry="23"
            fill="#fffdf8"
            stroke="#ead9bf"
            strokeWidth="2"
          />
          <ellipse cx="90" cy="34" rx="56" ry="16" fill="none" stroke="#f0e2ca" strokeWidth="2" />
          <ellipse cx="90" cy="34" rx="27" ry="8.5" fill="#b98a5e" />
          <ellipse cx="90" cy="36" rx="19" ry="5" fill="#8a6240" />
          <g transform="translate(86 124)">
            <Face smile={smile} tired={rough} />
          </g>
          {rough && (
            <g>
              <path
                d="M-14,216 Q-16,160 14,154 Q48,168 90,166 Q140,166 176,150 Q206,164 204,216 Z"
                fill="#b8604b"
              />
              <path
                d="M2,190 Q90,206 192,186 M8,172 Q90,188 184,168"
                fill="none"
                stroke="#e0a08e"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
