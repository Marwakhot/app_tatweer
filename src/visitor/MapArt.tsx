// The pictures on the Al Dhafra map: a flat, chunky toy-town look (bold shapes, a light side and a shaded side), one
// landmark per town, plus dunes, palms and the pins for makers and events. Each stands upright on the map (Map.tsx).

import type { ReactNode } from "react";

export type Landmark = "fort" | "mosque" | "refinery" | "lighthouse" | "barjeel" | "watertower" | "dhow";

const SVG = ({ w, h, children }: { w: number; h: number; children: ReactNode }) => (
  <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" style={{ display: "block", overflow: "visible" }}>{children}</svg>
);

export function LandmarkArt({ kind }: { kind: Landmark }) {
  switch (kind) {
    case "fort": return ( // Liwa: a mud-brick fort with a round tower and a flag
      <SVG w={92} h={84}>
        <rect x="16" y="38" width="62" height="42" fill="#ebc48c" /><rect x="58" y="38" width="20" height="42" fill="#cf9d61" />
        {[16, 28, 40, 52, 64].map((x) => <rect key={x} x={x} y="32" width="7" height="7" fill={x >= 58 ? "#cf9d61" : "#ebc48c"} />)}
        <rect x="4" y="22" width="22" height="58" rx="2" fill="#e2b578" /><rect x="17" y="22" width="9" height="58" fill="#c48f52" />
        <ellipse cx="15" cy="22" rx="11" ry="4" fill="#f3d4a2" />
        {[4, 11, 18].map((x) => <rect key={x} x={x} y="14" width="5" height="7" fill="#e2b578" />)}
        <path d="M38 80 V62 a9 9 0 0 1 18 0 V80 Z" fill="#6b3d1d" />
        <rect x="11" y="40" width="5" height="9" rx="2" fill="#6b3d1d" /><rect x="30" y="48" width="5" height="8" rx="2" fill="#8a5428" />
        <path d="M15 14 V0" stroke="#5a3a20" strokeWidth="1.6" />
        <rect x="15" y="0" width="4" height="9" fill="#d3272e" /><rect x="19" y="0" width="12" height="3" fill="#1d9a4b" />
        <rect x="19" y="3" width="12" height="3" fill="#fff" /><rect x="19" y="6" width="12" height="3" fill="#1d1d1d" />
      </SVG>
    );
    case "mosque": return ( // Madinat Zayed: a white mosque with a gold dome and a minaret
      <SVG w={84} h={96}>
        <rect x="10" y="56" width="58" height="36" fill="#fbf7ef" /><rect x="48" y="56" width="20" height="36" fill="#dcd6cb" />
        <path d="M14 56 a25 25 0 0 1 50 0 Z" fill="#f0c048" /><path d="M39 31 a25 25 0 0 1 25 25 H44 a20 25 0 0 0 -5 -25 Z" fill="#d29b23" />
        <path d="M39 31 V22" stroke="#d29b23" strokeWidth="2" /><circle cx="39" cy="20" r="2.6" fill="#f0c048" />
        {[20, 32, 44].map((x) => <path key={x} d={`M${x} 92 V76 a5 5 0 0 1 10 0 V92 Z`} fill="#3a6f8f" />)}
        <rect x="70" y="18" width="10" height="74" fill="#fbf7ef" /><rect x="75" y="18" width="5" height="74" fill="#dcd6cb" />
        <rect x="67" y="40" width="16" height="4" fill="#f0c048" /><path d="M70 18 L75 4 L80 18 Z" fill="#f0c048" />
      </SVG>
    );
    case "refinery": return ( // Ruwais: tanks and a striped chimney
      <SVG w={96} h={92}>
        <circle cx="74" cy="10" r="7" fill="#eef1f4" /><circle cx="84" cy="4" r="5" fill="#eef1f4" /><circle cx="64" cy="4" r="4" fill="#eef1f4" />
        <path d="M64 92 L67 18 H75 L78 92 Z" fill="#fff" />
        {[24, 44, 64, 82].map((y) => <path key={y} d={`M${64 + (92 - y) * .03} ${y} H${78 - (92 - y) * .03} V${y + 9} H${64 + (92 - y - 9) * .03} Z`} fill="#e04a3a" />)}
        <rect x="4" y="52" width="34" height="40" fill="#cfd8e0" /><rect x="26" y="52" width="12" height="40" fill="#a7b4c0" />
        <ellipse cx="21" cy="52" rx="17" ry="5" fill="#e6ecf1" /><rect x="4" y="66" width="34" height="3" fill="#7d8c9a" />
        <rect x="40" y="64" width="22" height="28" fill="#dfe5ea" /><rect x="54" y="64" width="8" height="28" fill="#b7c2cc" />
        <ellipse cx="51" cy="64" rx="11" ry="3.6" fill="#f1f4f6" />
      </SVG>
    );
    case "lighthouse": return ( // Sila: a striped lighthouse by the water
      <SVG w={64} h={100}>
        <path d="M22 96 L27 20 H39 L44 96 Z" fill="#fff" /><path d="M33 20 H39 L44 96 H33 Z" fill="#e3e0da" />
        {[30, 54, 78].map((y) => <path key={y} d={`M${22 + (96 - y) * .066} ${y} H${44 - (96 - y) * .066} L${44 - (96 - y - 12) * .066} ${y + 12} H${22 + (96 - y - 12) * .066} Z`} fill="#d8323a" />)}
        <rect x="25" y="10" width="16" height="10" fill="#ffd84a" /><path d="M23 10 L33 1 L43 10 Z" fill="#d8323a" />
        <rect x="21" y="19" width="24" height="3" fill="#3b3b3b" />
        <path d="M6 10 L24 14 M60 10 L42 14" stroke="#ffe680" strokeWidth="3" strokeLinecap="round" opacity=".8" />
        <rect x="42" y="78" width="20" height="18" fill="#f3e2c2" /><path d="M40 78 L52 70 L64 78 Z" fill="#3a83b8" />
      </SVG>
    );
    case "barjeel": return ( // Mirfa: a house with a wind tower and a beach umbrella
      <SVG w={92} h={84}>
        <rect x="8" y="46" width="52" height="34" fill="#f2dcb2" /><rect x="42" y="46" width="18" height="34" fill="#d9bb87" />
        <rect x="20" y="16" width="22" height="30" fill="#ead0a0" /><rect x="34" y="16" width="8" height="30" fill="#cfae76" />
        {[22, 28, 34].map((x) => <rect key={x} x={x} y="20" width="3" height="18" fill="#7a5530" />)}
        <rect x="18" y="12" width="26" height="5" fill="#cfae76" />
        <path d="M26 80 V66 a5 5 0 0 1 10 0 V80 Z" fill="#2f6f8f" />
        <path d="M74 80 V40" stroke="#7a5530" strokeWidth="2" />
        <path d="M56 42 Q74 22 92 42 Z" fill="#ff6f61" /><path d="M68 42 Q74 22 80 42 Z" fill="#fff" />
      </SVG>
    );
    case "watertower": return ( // Ghayathi: the town water tower and low houses
      <SVG w={90} h={92}>
        <path d="M40 88 L46 40 M64 88 L58 40 M43 66 H61" stroke="#8796a3" strokeWidth="3" />
        <circle cx="52" cy="30" r="20" fill="#59b9c9" /><path d="M52 10 a20 20 0 0 1 0 40 a12 20 0 0 0 0 -40 Z" fill="#3a95a6" />
        <rect x="40" y="27" width="24" height="3" fill="#fff" opacity=".7" />
        <rect x="2" y="62" width="30" height="26" fill="#f3e3c4" /><rect x="22" y="62" width="10" height="26" fill="#d8c29b" />
        <rect x="66" y="68" width="24" height="20" fill="#efd5a9" /><rect x="82" y="68" width="8" height="20" fill="#d2b37f" />
        <rect x="8" y="70" width="6" height="6" fill="#3a83b8" /><rect x="70" y="74" width="5" height="5" fill="#3a83b8" />
      </SVG>
    );
    case "dhow": return ( // Delma Island: a pearling dhow on the water
      <SVG w={88} h={74}>
        <path d="M42 6 V56" stroke="#6b3d1d" strokeWidth="2.4" />
        <path d="M44 8 Q76 26 70 52 H44 Z" fill="#fbf1dc" /><path d="M58 18 Q74 32 70 52 H58 Z" fill="#e6d5b4" />
        <path d="M40 14 L18 50 H40 Z" fill="#f3e6c8" />
        <path d="M4 56 H84 L74 68 H16 Z" fill="#9a5a2b" /><path d="M4 56 H84 L80 61 H8 Z" fill="#c07a3e" />
        <path d="M0 72 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </SVG>
    );
  }
}

export function Palm({ size = 1 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 52" width={40 * size} height={52 * size} aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
      <path d="M19 52 C20 38 18 26 21 16" fill="none" stroke="#8a5a2e" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M21 16 C14 8 6 10 1 17 C8 13 14 14 21 16 Z M21 16 C28 7 36 9 40 17 C33 13 27 13 21 16 Z M21 16 C16 4 22 -1 28 2 C23 4 21 9 21 16 Z M21 16 C12 16 6 22 5 30 C10 23 15 19 21 16 Z M21 16 C30 16 35 22 36 30 C31 23 27 19 21 16 Z" fill="#4d9b3f" />
      <path d="M21 16 C28 7 36 9 40 17 C33 13 27 13 21 16 Z M21 16 C30 16 35 22 36 30 C31 23 27 19 21 16 Z" fill="#3a7d2f" />
      <circle cx="20" cy="19" r="2" fill="#b0571f" /><circle cx="23" cy="20" r="2" fill="#b0571f" />
    </svg>
  );
}

export function Dune({ big }: { big?: boolean }) {
  const w = big ? 120 : 64, h = big ? 54 : 26;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
      <path d={`M0 ${h} C${w * .25} ${h * .1} ${w * .45} 0 ${w * .55} 0 C${w * .7} 0 ${w * .82} ${h * .5} ${w} ${h} Z`} fill="#f0b25a" />
      <path d={`M${w * .55} 0 C${w * .7} 0 ${w * .82} ${h * .5} ${w} ${h} H${w * .5} C${w * .58} ${h * .6} ${w * .6} ${h * .3} ${w * .55} 0 Z`} fill="#d98c3a" />
      {big && <><path d={`M${w * .55} 0 V-16`} stroke="#5a3a20" strokeWidth="1.6" /><path d={`M${w * .55} -16 h12 l-3 4 l3 4 h-12 Z`} fill="#d3272e" /></>}
    </svg>
  );
}

/** A maker's pin: a teardrop in the colour of their kind of business, with its little picture. */
export function ShopPin({ color, glyph, stamped }: { color: string; glyph: string; stamped?: boolean }) {
  return (
    <svg viewBox="0 0 34 46" width="34" height="46" aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
      <ellipse cx="17" cy="44" rx="7" ry="2.4" fill="rgb(40 20 10 / .25)" />
      <path d="M17 44 C10 33 2 26 2 17 A15 15 0 0 1 32 17 C32 26 24 33 17 44 Z" fill={color} stroke={stamped ? "#ffd24a" : "#fff"} strokeWidth={stamped ? 3 : 2} />
      <circle cx="17" cy="17" r="10" fill="#fff" />
      {/* some glyphs have lines as well as shapes, so each is filled and stroked */}
      <path d={GLYPHS[glyph] ?? GLYPHS.other} fill={color} stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" transform="translate(17 17)" />
      {stamped && <g transform="translate(28 4)"><circle r="6.5" fill="#ffd24a" stroke="#fff" strokeWidth="1.5" /><path d="M-3 0 L-1 2.4 L3 -2.2" fill="none" stroke="#5a3a00" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></g>}
    </svg>
  );
}

/** An event's pin: a little ticket on a stick. */
export function EventPin() {
  return (
    <svg viewBox="0 0 40 46" width="40" height="46" aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
      <ellipse cx="20" cy="44" rx="6" ry="2.2" fill="rgb(40 20 10 / .25)" />
      <path d="M20 44 V28" stroke="#3a2400" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M2 6 H38 V12 a4 4 0 0 0 0 8 V26 H2 V20 a4 4 0 0 0 0 -8 Z" fill="#f4b63c" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M27 8 V24" stroke="#a8690a" strokeWidth="1.4" strokeDasharray="2 2" />
      <path d="M15 10 l1.6 3.4 3.7 .4 -2.8 2.5 .8 3.7 -3.3 -1.9 -3.3 1.9 .8 -3.7 -2.8 -2.5 3.7 -.4 Z" fill="#a8690a" />
    </svg>
  );
}

// little pictures (centred on 0,0, about 12 wide) for each kind of maker
const GLYPHS: Record<string, string> = {
  farm: "M0 6 V-1 M0 -1 C-1 -5 -5 -6 -6 -5 C-6 -2 -3 0 0 -1 Z M0 -1 C1 -6 5 -7 6 -6 C6 -3 3 -1 0 -1 Z M-1 5 H1 V6 H-1 Z",
  date_grower: "M-3 -1 a2.4 3.2 0 1 0 0.01 0 Z M3 -1 a2.4 3.2 0 1 0 0.01 0 Z M0 3 a2.4 3.2 0 1 0 0.01 0 Z M-1 -6 H1 V-2 H-1 Z",
  food: "M-6 -1 H6 A6 6 0 0 1 -6 -1 Z M-3 -3 q1 -2 0 -4 M0 -3 q1 -2 0 -4 M3 -3 q1 -2 0 -4",
  crafts: "M-3 -6 H3 V-4 C6 -2 6 4 3 6 H-3 C-6 4 -6 -2 -3 -4 Z",
  family_business: "M-6 0 L0 -6 L6 0 V6 H-6 Z",
  tour_guide: "M-4 6 V-6 M-4 -6 H5 L2 -3 L5 0 H-4",
  experience: "M0 -6 l1.8 3.8 4.2 .5 -3.1 2.8 .9 4.1 -3.8 -2.1 -3.8 2.1 .9 -4.1 -3.1 -2.8 4.2 -.5 Z",
  other: "M-4 -4 H4 V4 H-4 Z",
};
