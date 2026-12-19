import type { CSSProperties, ReactNode } from "react";

// Drawings for What's on's tickets (printed two-tone on them by the #vt-tone filters), one for what each event is about: falconry gets a chubby falcon, a
// date harvest a stack of dates, a pottery class a big vase. Thick dark outlines, flat bright fills and little daisies,
// like a gig poster. Drawn on a 120 x 170 box.

const O = "#2b211c";   // outline
const LINE = { stroke: O, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export type ArtKind = "falcon" | "flamingo" | "pearl" | "camera" | "weaving" | "pottery" | "dates" | "food" | "palm" | "desert" | "fort";

const RULES: [RegExp, ArtKind][] = [
  [/falcon/i, "falcon"], [/flamingo|bird/i, "flamingo"], [/pearl|diving|\bsea\b/i, "pearl"], [/photo|camera/i, "camera"],
  [/sadu|weav/i, "weaving"], [/potter|clay/i, "pottery"], [/\bdates?\b|date-|rutab|harvest/i, "dates"],
  [/cook|kitchen|breakfast|lunch|dinner|food|coffee/i, "food"], [/farm|palm|garden/i, "palm"],
  [/dune|desert|sunset|sunrise|safari/i, "desert"], [/fort|heritage|museum/i, "fort"],
];
const BY_TYPE: Record<string, ArtKind> = {
  tour: "desert", workshop: "pottery", farm_visit: "palm", harvest: "dates", heritage_site: "fort", seasonal_event: "desert",
};

/** The drawing for an event: from what its title is about, else its kind of event. */
export function artFor(title: string, type: string): ArtKind {
  return RULES.find(([re]) => re.test(title))?.[1] ?? BY_TYPE[type] ?? "desert";
}


export default function EventArt({ kind, className, style }: { kind: ArtKind; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 120 170" className={className} style={style} aria-hidden="true" overflow="visible">
      {DRAW[kind]()}
    </svg>
  );
}

// ------------------------------------------------------------------ faces

type Eyes = "dot" | "happy" | "squint" | "wink" | "sleepy";
type Mouth = "smile" | "w" | "o" | "open";

/** Faces are off in the funky ticket style; kept so a drawing can have one again. */
const FACES = false;

function Face({ animal, ...props }: { x: number; y: number; s?: number; eyes?: Eyes; mouth?: Mouth; animal?: boolean }) {
  if (FACES) return <CuteFace {...props} />;
  if (!animal) return null;
  // an animal keeps its eyes: two shiny dots
  const { x, y, s = 1 } = props;
  return <g>{[-1, 1].map((d) => <g key={d}><circle cx={x + d * 8 * s} cy={y} r={3.2 * s} fill={O} /><circle cx={x + d * 8 * s + 1 * s} cy={y - 1.1 * s} r={1 * s} fill="#fff" /></g>)}</g>;
}

function CuteFace({ x, y, s = 1, eyes = "dot", mouth = "smile" }: { x: number; y: number; s?: number; eyes?: Eyes; mouth?: Mouth }) {
  const ex = 8 * s, sw = 2.6 * s;
  const eye = (cx: number, left: boolean): ReactNode => {
    const kind = eyes === "wink" ? (left ? "dot" : "happy") : eyes;
    switch (kind) {
      case "dot": return <g key={cx}><circle cx={cx} cy={y} r={2.9 * s} fill={O} /><circle cx={cx + .9 * s} cy={y - 1 * s} r={.9 * s} fill="#fff" /></g>;
      case "happy": return <path key={cx} d={`M${cx - 3.2 * s} ${y + 1.2 * s} q${3.2 * s} ${-4.4 * s} ${6.4 * s} 0`} fill="none" stroke={O} strokeWidth={sw} strokeLinecap="round" />;
      case "sleepy": return <path key={cx} d={`M${cx - 3.2 * s} ${y - .6 * s} q${3.2 * s} ${3.8 * s} ${6.4 * s} 0`} fill="none" stroke={O} strokeWidth={sw} strokeLinecap="round" />;
      default: {   // > <
        const d = left ? 1 : -1;
        return <path key={cx} d={`M${cx - 2.8 * s * d} ${y - 2.6 * s} L${cx + 2.4 * s * d} ${y} L${cx - 2.8 * s * d} ${y + 2.6 * s}`} fill="none" stroke={O} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />;
      }
    }
  };
  const my = y + 5.5 * s;
  return (
    <g>
      {eye(x - ex, true)}{eye(x + ex, false)}
      {mouth === "smile" && <path d={`M${x - 3 * s} ${my} q${3 * s} ${3.2 * s} ${6 * s} 0`} fill="none" stroke={O} strokeWidth={sw * .9} strokeLinecap="round" />}
      {mouth === "w" && <path d={`M${x - 4 * s} ${my} q${2 * s} ${2.8 * s} ${4 * s} 0 q${2 * s} ${2.8 * s} ${4 * s} 0`} fill="none" stroke={O} strokeWidth={sw * .9} strokeLinecap="round" strokeLinejoin="round" />}
      {mouth === "o" && <ellipse cx={x} cy={my + 1 * s} rx={1.9 * s} ry={2.3 * s} fill={O} />}
      {mouth === "open" && <path d={`M${x - 3.6 * s} ${my - .6 * s} h${7.2 * s} q0 ${5 * s} ${-3.6 * s} ${5 * s} q${-3.6 * s} 0 ${-3.6 * s} ${-5 * s} Z`} fill="#c8453e" stroke={O} strokeWidth={sw * .8} strokeLinejoin="round" />}
      {/* cheeks: a pair of little red dots each side, as in a sticker */}
      {[-1, 1].map((d) => (
        <g key={d} fill="#e8473b">
          <circle cx={x + d * (13 * s)} cy={y + 4 * s} r={1.7 * s} />
          <circle cx={x + d * (16.5 * s)} cy={y + 2.6 * s} r={1.3 * s} />
        </g>
      ))}
    </g>
  );
}

/** A retro daisy: white petals around a yellow middle (the accents of a gig poster). */
const Sparkle = ({ x, y, s = 1 }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {Array.from({ length: 8 }, (_, i) => (
      <ellipse key={i} cx={0} cy={-6.5} rx={3.4} ry={5.4} transform={`rotate(${i * 45})`} fill="#fff" stroke={O} strokeWidth={1.8} />
    ))}
    <circle r={4.2} fill="#ffcf33" stroke={O} strokeWidth={1.8} />
  </g>
);

// ------------------------------------------------------------------ the drawings

function DateFruit({ x, y, r = 1, eyes, mouth }: { x: number; y: number; r?: number; eyes: Eyes; mouth: Mouth }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={35 * r} ry={25 * r} fill="#b4622e" {...LINE} />
      <path d={`M${x - 24 * r} ${y - 12 * r} Q${x} ${y - 24 * r} ${x + 22 * r} ${y - 13 * r}`} fill="none" stroke="#dc9258" strokeWidth={5 * r} strokeLinecap="round" />
      <path d={`M${x - 6 * r} ${y - 24 * r} q${6 * r} ${-8 * r} ${12 * r} 0 Z`} fill="#6b3d1c" {...LINE} strokeWidth={2.4} />
      <path d={`M${x + 18 * r} ${y + 12 * r} q${5 * r} ${-4 * r} ${7 * r} ${-11 * r}`} fill="none" stroke="#8f4920" strokeWidth={2} strokeLinecap="round" />
      <Face x={x - 2 * r} y={y + 1 * r} s={r} eyes={eyes} mouth={mouth} />
    </g>
  );
}

const DRAW: Record<ArtKind, () => ReactNode> = {
  dates: () => (
    <>
      <DateFruit x={64} y={140} eyes="happy" mouth="w" />
      <DateFruit x={52} y={90} eyes="squint" mouth="open" />
      <DateFruit x={64} y={40} eyes="dot" mouth="smile" />
      <path d="M86 14 q10 -10 22 -6 q-6 12 -22 6 Z" fill="#7cc36a" {...LINE} strokeWidth={2.4} />
      <Sparkle x={18} y={36} s={.9} c="#fff3b0" />
    </>
  ),

  palm: () => (
    <>
      <path d="M48 168 C50 130 52 100 56 70 L70 70 C70 102 72 132 76 168 Z" fill="#c98b50" {...LINE} />
      {[86, 102, 118, 134, 150].map((y) => <path key={y} d={`M${53 - (168 - y) * .02} ${y} q9 4 ${20 + (168 - y) * .02} 0`} fill="none" stroke="#9a6533" strokeWidth={2} strokeLinecap="round" />)}
      <Face x={63} y={124} s={.85} eyes="happy" mouth="w" />
      {/* fronds */}
      {[
        "M62 66 C44 40 22 42 6 58 C24 52 40 56 62 70 Z",
        "M62 64 C52 30 34 16 16 18 C32 28 44 44 60 70 Z",
        "M64 64 C68 30 84 14 104 16 C88 28 78 44 66 70 Z",
        "M64 66 C82 42 104 44 116 60 C98 54 84 58 64 72 Z",
        "M62 64 C60 40 62 22 66 8 C70 24 70 42 64 66 Z",
      ].map((d) => <path key={d} d={d} fill="#7cc36a" {...LINE} strokeWidth={2.6} />)}
      {/* a bunch of dates under the fronds */}
      {[[50, 78], [57, 84], [46, 87], [53, 93], [80, 78], [74, 85], [84, 88]].map(([x, y]) => (
        <ellipse key={`${x}${y}`} cx={x} cy={y} rx={4.6} ry={5.6} fill="#e08a2c" stroke={O} strokeWidth={2} />
      ))}
      <Sparkle x={104} y={110} s={.8} c="#fff3b0" />
    </>
  ),

  desert: () => (
    <>
      <g>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return <line key={i} x1={78 + Math.cos(a) * 27} y1={38 + Math.sin(a) * 27} x2={78 + Math.cos(a) * 35} y2={38 + Math.sin(a) * 35} stroke={O} strokeWidth={3} strokeLinecap="round" />;
        })}
        <circle cx={78} cy={38} r={22} fill="#ffd24d" {...LINE} />
        <Face x={78} y={38} s={.85} eyes="sleepy" mouth="smile" />
      </g>
      <path d="M-4 168 Q14 112 46 120 Q64 124 70 168 Z" fill="#e59a4a" {...LINE} />
      <path d="M14 168 Q40 84 80 98 Q110 108 124 168 Z" fill="#f5be6a" {...LINE} />
      <path d="M44 110 q14 -6 26 -2" fill="none" stroke="#fff1cf" strokeWidth={4} strokeLinecap="round" />
      <Face x={72} y={134} s={1} eyes="happy" mouth="w" />
      {/* a little palm on the dune */}
      <path d="M100 102 q-1 -14 2 -24" fill="none" stroke={O} strokeWidth={3} strokeLinecap="round" />
      <path d="M102 78 q-12 -6 -20 2 q10 -2 20 0 q4 -12 16 -10 q-8 4 -16 10 q10 2 14 12 q-8 -6 -14 -12 Z" fill="#7cc36a" {...LINE} strokeWidth={2.2} />
      <Sparkle x={22} y={70} s={.8} c="#fff3b0" />
    </>
  ),

  food: () => (
    <>
      {/* the pot */}
      <path d="M18 120 h84 v18 q0 26 -42 26 q-42 0 -42 -26 Z" fill="#ec7a52" {...LINE} />
      <path d="M18 128 q-10 0 -10 -6 q0 -6 10 -4 M102 128 q10 0 10 -6 q0 -6 -10 -4" fill="none" {...LINE} />
      <rect x={12} y={112} width={96} height={11} rx={5.5} fill="#f6a07b" {...LINE} />
      <Face x={60} y={140} eyes="happy" mouth="open" />
      {/* a flatbread */}
      <ellipse cx={54} cy={93} rx={38} ry={14} fill="#f2c27a" {...LINE} />
      {[[38, 90], [56, 96], [70, 89], [46, 99]].map(([x, y]) => <ellipse key={`${x}`} cx={x} cy={y} rx={3} ry={1.6} fill="#c98a3d" />)}
      {/* a glass of karak on top */}
      <path d="M44 46 h36 l-4 32 q-14 5 -28 0 Z" fill="#fffaf2" {...LINE} />
      <path d="M46 56 h32 l-3 21 q-13 4 -26 0 Z" fill="#c98a52" />
      <path d="M44 46 h36 l-4 32 q-14 5 -28 0 Z" fill="none" {...LINE} />
      <Face x={62} y={64} s={.7} eyes="dot" mouth="o" />
      <path d="M54 38 q-6 -8 0 -14 q6 -6 0 -14 M68 38 q-6 -8 0 -14 q6 -6 0 -14" fill="none" stroke={O} strokeWidth={2.4} strokeLinecap="round" opacity=".8" />
      <Sparkle x={100} y={60} s={.8} c="#fff3b0" />
    </>
  ),

  falcon: () => (
    <>
      {/* glove */}
      <path d="M22 150 q0 -14 16 -14 h44 q16 0 16 14 v20 h-76 Z" fill="#eaa94a" {...LINE} />
      <path d="M22 158 h76" stroke={O} strokeWidth={2.4} />
      {/* body */}
      <path d="M60 22 C92 22 102 58 100 92 C98 126 84 144 60 144 C36 144 22 126 20 92 C18 58 28 22 60 22 Z" fill="#b98657" {...LINE} />
      <path d="M22 84 C10 100 14 128 34 140 C30 120 30 100 32 86 Z" fill="#8a5a33" {...LINE} strokeWidth={2.6} />
      <path d="M98 84 C110 100 106 128 86 140 C90 120 90 100 88 86 Z" fill="#8a5a33" {...LINE} strokeWidth={2.6} />
      <ellipse cx={60} cy={108} rx={24} ry={30} fill="#f6e4c4" {...LINE} strokeWidth={2.6} />
      {[[52, 100], [64, 98], [58, 112], [48, 118], [70, 114], [60, 126]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x - 3} ${y} l3 3 l3 -3`} fill="none" stroke="#9a6a3d" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {/* talons */}
      {[46, 74].map((x) => <path key={x} d={`M${x - 6} 146 q3 -6 6 0 q3 -6 6 0`} fill="#f2b632" {...LINE} strokeWidth={2.2} />)}
      <Face x={60} y={62} s={1.05} eyes="dot" mouth="smile" animal />
      <path d="M54 70 h12 q0 7 -6 11 q-6 -4 -6 -11 Z" fill="#f2b632" {...LINE} strokeWidth={2.4} />
      <path d="M48 26 q6 -12 12 -4 q6 -10 12 2" fill="#8a5a33" {...LINE} strokeWidth={2.4} />
      <Sparkle x={106} y={30} s={.85} c="#fff3b0" />
    </>
  ),

  flamingo: () => (
    <>
      <ellipse cx={60} cy={162} rx={46} ry={8} fill="#9ad6f0" {...LINE} strokeWidth={2.4} />
      <path d="M62 120 L58 160 M74 120 L80 140 L70 160" fill="none" stroke={O} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 46 C30 70 70 78 62 104" fill="none" stroke={O} strokeWidth={15} strokeLinecap="round" />
      <path d="M40 46 C30 70 70 78 62 104" fill="none" stroke="#f7899c" strokeWidth={9} strokeLinecap="round" />
      <path d="M38 104 C40 86 70 82 96 94 C108 100 104 122 82 124 C60 126 36 122 38 104 Z" fill="#f7899c" {...LINE} />
      <path d="M58 98 C70 94 84 98 90 106 C78 106 66 108 58 98 Z" fill="#f4637f" {...LINE} strokeWidth={2.4} />
      <circle cx={42} cy={38} r={17} fill="#f7899c" {...LINE} />
      <path d="M56 34 q14 -2 14 10 q0 6 -4 10 q-2 -8 -12 -8 Z" fill="#fff3f5" {...LINE} strokeWidth={2.4} />
      <path d="M68 48 q-1 5 -4 8 q-1 -4 -2 -6 Z" fill={O} />
      <Face x={40} y={38} s={.72} eyes="wink" mouth="smile" animal />
      <Sparkle x={94} y={36} s={.9} c="#fff3b0" />
      <Sparkle x={16} y={92} s={.6} />
    </>
  ),

  pearl: () => (
    <>
      <path d="M4 162 q14 -10 28 0 t28 0 t28 0 t28 0" fill="none" stroke="#5bb8e0" strokeWidth={4} strokeLinecap="round" />
      {/* open shell: the lid up, the base below, the pearl sitting in it */}
      <path d="M14 104 C14 56 106 56 106 104 Z" fill="#f6c9d6" {...LINE} />
      {[30, 46, 60, 74, 90].map((x) => <path key={x} d={`M60 102 L${x} ${x === 60 ? 64 : x < 60 ? 72 + (60 - x) * .3 : 72 + (x - 60) * .3}`} stroke="#d68ea3" strokeWidth={2} strokeLinecap="round" />)}
      <path d="M12 118 C12 160 108 160 108 118 Z" fill="#f6c9d6" {...LINE} />
      <path d="M12 118 h96" stroke={O} strokeWidth={3} />
      <circle cx={60} cy={110} r={22} fill="#fffaf6" {...LINE} />
      <path d="M48 98 q6 -6 14 -4" fill="none" stroke="#e8dff5" strokeWidth={4} strokeLinecap="round" />
      <Face x={60} y={110} s={.78} eyes="happy" mouth="w" />
      {[[94, 40, 6], [104, 24, 4], [86, 20, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#d8f1fb" stroke={O} strokeWidth={2} />)}
      <Sparkle x={22} y={40} s={.9} c="#fff3b0" />
    </>
  ),

  camera: () => (
    <>
      {/* a photo, then the camera */}
      <g transform="rotate(-10 60 44)">
        <rect x={30} y={8} width={60} height={64} rx={4} fill="#fffaf2" {...LINE} />
        <rect x={37} y={15} width={46} height={38} fill="#ffcf6a" stroke={O} strokeWidth={2} />
        <path d="M37 53 Q52 36 66 44 Q76 48 83 42 V53 Z" fill="#e59a4a" stroke={O} strokeWidth={2} strokeLinejoin="round" />
        <circle cx={72} cy={26} r={5} fill="#fff3b0" stroke={O} strokeWidth={1.8} />
      </g>
      <path d="M24 92 h16 l6 -10 h28 l6 10 h16 q8 0 8 8 v50 q0 8 -8 8 h-72 q-8 0 -8 -8 v-50 q0 -8 8 -8 Z" fill="#8ecfee" {...LINE} />
      <rect x={24} y={98} width={10} height={6} rx={2} fill="#f7899c" stroke={O} strokeWidth={2} />
      <circle cx={60} cy={124} r={24} fill="#fffaf2" {...LINE} />
      <circle cx={60} cy={124} r={17} fill="#d8eefa" stroke={O} strokeWidth={2.4} />
      <Face x={60} y={122} s={.72} eyes="dot" mouth="o" />
      <circle cx={92} cy={102} r={4} fill="#ffd24d" stroke={O} strokeWidth={2} />
      <Sparkle x={104} y={74} s={.8} c="#fff3b0" />
    </>
  ),

  weaving: () => (
    <>
      {/* a ball of red wool */}
      <circle cx={62} cy={134} r={30} fill="#e2504a" {...LINE} />
      <path d="M36 122 q26 -8 52 6 M38 144 q24 -14 50 -2 M54 106 q-10 26 2 56" fill="none" stroke="#b5322e" strokeWidth={2.4} strokeLinecap="round" />
      <Face x={62} y={136} s={.95} eyes="happy" mouth="w" />
      {/* a strip of sadu weave */}
      <g transform="rotate(-6 60 86)">
        <rect x={22} y={70} width={76} height={34} rx={3} fill="#fbeedd" {...LINE} />
        <rect x={22} y={70} width={76} height={8} fill="#c8352f" stroke={O} strokeWidth={2.4} />
        <rect x={22} y={96} width={76} height={8} fill="#c8352f" stroke={O} strokeWidth={2.4} />
        <path d="M26 87 l6 -7 l6 7 l6 -7 l6 7 l6 -7 l6 7 l6 -7 l6 7 l6 -7 l6 7 l6 -7 l6 7 M26 91 l6 4 l6 -4 l6 4 l6 -4 l6 4 l6 -4 l6 4 l6 -4 l6 4 l6 -4 l6 4 l6 -4"
          fill="none" stroke={O} strokeWidth={2} strokeLinejoin="round" />
        {[24, 96].map((x) => <path key={x} d={`M${x} 104 v8 M${x + (x < 60 ? 5 : -5)} 104 v6`} stroke={O} strokeWidth={2} strokeLinecap="round" />)}
      </g>
      {/* a small yellow ball on top, with its thread */}
      <path d="M78 46 C98 56 104 70 96 78" fill="none" stroke="#e0a92e" strokeWidth={3} strokeLinecap="round" />
      <circle cx={58} cy={40} r={22} fill="#f5cf4f" {...LINE} />
      <path d="M40 34 q18 -6 36 4 M42 50 q16 -10 34 -2" fill="none" stroke="#d6a52a" strokeWidth={2.2} strokeLinecap="round" />
      <Face x={58} y={42} s={.72} eyes="squint" mouth="smile" />
      <Sparkle x={16} y={40} s={.8} c="#fff3b0" />
    </>
  ),

  pottery: () => (
    <>
      {/* a big vase */}
      <path d="M44 66 h32 v8 q-2 6 4 10 C104 96 106 140 84 158 q-6 6 -24 6 q-18 0 -24 -6 C14 140 16 96 40 84 q6 -4 4 -10 Z" fill="#d9824f" {...LINE} />
      <rect x={40} y={60} width={40} height={9} rx={4.5} fill="#e9a171" {...LINE} />
      <path d="M26 120 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8" fill="none" stroke="#fbe3c4" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <Face x={60} y={136} s={1} eyes="happy" mouth="open" />
      {/* a small blue bowl on top */}
      <path d="M36 30 h48 q0 22 -24 22 q-24 0 -24 -22 Z" fill="#8ecfee" {...LINE} />
      <path d="M33 30 h54" stroke={O} strokeWidth={3} strokeLinecap="round" />
      <Face x={60} y={38} s={.6} eyes="dot" mouth="w" />
      <Sparkle x={100} y={44} s={.9} c="#fff3b0" />
      <Sparkle x={18} y={76} s={.6} />
    </>
  ),

  fort: () => (
    <>
      <path d="M58 12 v24" stroke={O} strokeWidth={3} strokeLinecap="round" />
      <path d="M58 13 l22 6 l-22 6 Z" fill="#e8473b" {...LINE} strokeWidth={2.4} />
      <path d="M26 44 h12 v-8 h10 v8 h20 v-8 h10 v8 h12 v120 h-64 Z" fill="#e8b47c" {...LINE} />
      <path d="M34 60 h52" stroke="#c98d54" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M50 164 v-22 q10 -12 20 0 v22" fill="#8a5a33" {...LINE} />
      <rect x={52} y={70} width={16} height={9} rx={4.5} fill={O} />
      <Face x={60} y={104} s={1} eyes="dot" mouth="smile" />
      <path d="M4 166 Q30 150 60 160 Q90 150 116 166" fill="#f5be6a" {...LINE} />
      <Sparkle x={100} y={48} s={.9} c="#fff3b0" />
    </>
  ),
};
