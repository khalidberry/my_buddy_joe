const PATHS = {
  pencil: "M3,17 l1,-4.2 L13.6,3.2 l3.2,3.2 L7.2,16 Z M11.6,5.2 l3.2,3.2",
  camera:
    "M2.5,6.5 h3.4 l1.5,-2.4 h5.2 l1.5,2.4 h3.4 v9.6 h-15 Z M10,14 a2.9,2.9 0 1 0 0,-5.8 a2.9,2.9 0 0 0 0,5.8",
  care: "M3,3.5 h14 v10 h-7.5 L6,17 v-3.5 H3 Z M10,6 v3.2 M10,11.2 v.3",
  mic: "M10,2.5 a2.5,2.5 0 0 1 2.5,2.5 v4.5 a2.5,2.5 0 0 1 -5,0 V5 A2.5,2.5 0 0 1 10,2.5 M4.8,9.5 a5.2,5.2 0 0 0 10.4,0 M10,14.7 V17.5",
} as const;

/** Decoration only. The words beside it carry the meaning. */
export function Icon({ name, size = 22 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
