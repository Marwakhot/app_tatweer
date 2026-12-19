// Small pieces of passport artwork, all drawn in SVG so they stay crisp and need no image files.

/** Same input, same number: lets every stamp keep its own look (shape, ink, tilt) every time it is drawn. */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** The cover's gold emblem: the sun over Moreeb Dune with a date palm, inside a ring. */
export function CoverEmblem() {
  return (
    <svg viewBox="0 0 120 120" className="pp-emblem" aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="60" cy="60" r="47" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 4" />
      <circle cx="60" cy="52" r="15" fill="currentColor" />
      <path d="M14 78 C32 62 46 62 60 70 S88 82 106 66 L106 82 Q60 104 14 82 Z" fill="currentColor" />
      {/* the palm */}
      <path d="M84 72 C84 62 85 54 87 46" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M87 46 C80 42 74 44 70 49 M87 46 C83 38 77 36 72 38 M87 46 C93 39 99 39 103 43 M87 46 C94 44 99 48 101 54 M87 46 C88 39 92 34 97 33"
        fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** A barcode drawn from a number (decorative, like the strip at the top of a passport page). */
export function Barcode({ value, className }: { value: string; className?: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 0, h = hash(value || "liwa");
  for (let i = 0; i < 46; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const w = 1 + (h % 3), gap = 1 + ((h >>> 4) % 2);
    bars.push({ x, w }); x += w + gap;
  }
  return (
    <svg viewBox={`0 0 ${x} 20`} preserveAspectRatio="none" className={className} aria-hidden="true">
      {bars.map((b, i) => <rect key={i} x={b.x} y="0" width={b.w} height="20" fill="currentColor" />)}
    </svg>
  );
}

/** The holder's photo, until visitors can add their own: a figure in front of the dunes at sunset. */
export function HolderPhoto() {
  return (
    <svg viewBox="0 0 60 72" className="pp-photo-art" aria-hidden="true">
      <defs>
        <linearGradient id="pp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6b36b" /><stop offset=".6" stopColor="#f08a5d" /><stop offset="1" stopColor="#e46b4f" />
        </linearGradient>
      </defs>
      <rect width="60" height="72" fill="url(#pp-sky)" />
      <circle cx="44" cy="22" r="7" fill="#fff1c9" opacity=".9" />
      <path d="M0 50 C14 40 26 42 38 48 S54 52 60 46 V72 H0 Z" fill="#c9653e" />
      <path d="M0 58 C16 52 34 56 60 54 V72 H0 Z" fill="#a8482d" />
      <circle cx="28" cy="34" r="9" fill="#5a2a1f" />
      <path d="M12 72 C12 56 19 48 28 48 S44 56 44 72 Z" fill="#5a2a1f" />
    </svg>
  );
}

/** A small icon for each kind of business, drawn in a stamp's ink. */
export function CategoryIcon({ category }: { category: string }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (category) {
    case "farm":
    case "date_grower":                                   // a date palm with a cluster
      return <g {...s}><path d="M12 22 C12 16 12.5 12 14 8" /><path d="M14 8 C10 6 7 7 5 10 M14 8 C12 4 9 3 6 4 M14 8 C17 4 20 4 22 6 M14 8 C18 7 21 9 22 12" />
        <circle cx="15.5" cy="12" r="1.3" fill="currentColor" /><circle cx="13" cy="12.6" r="1.3" fill="currentColor" /></g>;
    case "food":                                           // a dallah coffee pot
      return <g {...s}><path d="M9 21 H19 L17.5 13 C17.5 10 16 9 14 9 S10.5 10 10.5 13 Z" /><path d="M14 9 V6.5 M12 6.5 H16" /><path d="M10.5 14 L5 10" /></g>;
    case "crafts":                                         // a clay pot
      return <g {...s}><path d="M10 5 H18 M11 5 C11 8 6 10 6 15 S10 22 14 22 S22 20 22 15 S17 8 17 5" /><path d="M7.5 14 H20.5" /></g>;
    case "family_business":                                // a tent
      return <g {...s}><path d="M3 21 L14 6 L25 21 Z" /><path d="M14 6 V21 M10.5 21 L14 15 L17.5 21" /></g>;
    case "tour_guide":                                     // a compass
      return <g {...s}><circle cx="14" cy="14" r="9" /><path d="M14 8 L16.5 14 L14 20 L11.5 14 Z" fill="currentColor" /></g>;
    case "experience":                                     // sun over a dune
      return <g {...s}><circle cx="14" cy="11" r="4" /><path d="M3 20 C9 15 16 15 25 19" /><path d="M14 3 V4.5 M7.5 6 L8.5 7 M20.5 6 L19.5 7" /></g>;
    default:                                               // a star
      return <g {...s}><path d="M14 4 L16.8 10.6 L24 11.2 L18.5 15.8 L20.2 22.8 L14 19 L7.8 22.8 L9.5 15.8 L4 11.2 L11.2 10.6 Z" /></g>;
  }
}

export function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d="M4 8.5 C4 7.4 4.9 6.5 6 6.5 H8 L9.6 4.5 H14.4 L16 6.5 H18 C19.1 6.5 20 7.4 20 8.5 V17 C20 18.1 19.1 19 18 19 H6 C4.9 19 4 18.1 4 17 Z"
        fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <circle cx="12" cy="12.6" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.9" />
    </svg>
  );
}

export function PassportTabIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <rect x="5" y="3" width="14" height="18" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="12" cy="10.5" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M9 16.5 H15" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}
