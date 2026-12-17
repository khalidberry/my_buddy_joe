"use client";
import { useSpring } from "./use-spring";

const INK = "#2a1f2d";

/** Joe's face. `smile` runs from 0 (listening) to 1 (the widest grin he has). */
export function Face({ smile, tired = false }: { smile: number; tired?: boolean }) {
  const s = Math.max(0, useSpring(tired ? 0 : smile));
  const half = 9 + s * 25;
  const drop = 4 + s * 30;
  const open = s > 0.45;
  const squint = s > 0.8;
  const lift = s * 5;

  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {tired ? (
        <g stroke={INK} strokeWidth="4" fill="none">
          <path d="M-32,-11 q8,6 16,0" />
          <path d="M16,-11 q8,6 16,0" />
          <path d="M-8,14 q8,4 16,0" />
        </g>
      ) : (
        <>
          <g stroke={INK} strokeWidth="3.5" fill="none">
            <path d={`M-33,${-29 - lift} q9,-6 17,-1`} />
            <path d={`M16,${-30 - lift} q9,-5 17,1`} />
          </g>
          {squint ? (
            <g stroke={INK} strokeWidth="4.5" fill="none">
              <path d="M-32,-11 q8,-11 16,0" />
              <path d="M16,-11 q8,-11 16,0" />
            </g>
          ) : (
            <g className="joe-blink">
              <ellipse cx="-24" cy="-13" rx="5" ry="6.5" fill={INK} />
              <ellipse cx="24" cy="-13" rx="5" ry="6.5" fill={INK} />
              <circle cx="-22" cy="-16" r="1.8" fill="#fff" />
              <circle cx="26" cy="-16" r="1.8" fill="#fff" />
            </g>
          )}
          {open ? (
            <>
              <path
                d={`M${-half},4 Q0,${4 + drop * 0.22} ${half},4 Q${half * 0.72},${4 + drop} 0,${4 + drop} Q${-half * 0.72},${4 + drop} ${-half},4 Z`}
                fill={INK}
                stroke={INK}
                strokeWidth="3"
              />
              <ellipse
                cx="0"
                cy={drop - 2}
                rx={half * 0.45}
                ry={Math.max(0, drop * 0.2)}
                fill="#d9705b"
              />
            </>
          ) : (
            <path
              d={`M${-half},6 Q0,${6 + drop} ${half},6`}
              stroke={INK}
              strokeWidth="4"
              fill="none"
            />
          )}
          <g fill="#f0a283" opacity={0.45 + Math.min(s, 1) * 0.55}>
            <ellipse cx="-43" cy="3" rx={7 + s * 2} ry={5 + s} />
            <ellipse cx="43" cy="3" rx={7 + s * 2} ry={5 + s} />
          </g>
        </>
      )}
    </g>
  );
}
