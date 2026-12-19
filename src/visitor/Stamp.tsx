import type { Producer } from "../api";
import { CategoryIcon, hash } from "./art";

// One rubber-stamp impression per shop the visitor scanned. Each shop always gets the same shape, ink and tilt
// (picked from its id), so a passport looks the same every time it is opened. The worn, uneven ink comes from the
// #pp-ink filter in Passport.tsx.

const INKS = ["#2b56a8", "#b5302a", "#2c7a57", "#6a3d9e", "#c2622a", "#1f6f8b"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export const stampDate = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const short = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

export default function Stamp({ producer: p, fresh }: { producer: Producer; fresh?: boolean }) {
  const h = hash(p.id);
  const ink = INKS[h % INKS.length];
  const shape = (h >>> 3) % 3;
  const tilt = ((h >>> 7) % 31) - 15;
  const name = p.name_en.toUpperCase();
  const date = p.stamped_at ? stampDate(p.stamped_at) : "";
  const id = `st-${p.id}`;

  return (
    <div className={`stamp${fresh ? " stamp--fresh" : ""}`} style={{ color: ink, rotate: `${tilt}deg` }} title={`${p.name_en} · ${date}`}>
      <svg viewBox="0 0 120 120" aria-label={`Stamp: ${p.name_en}, ${date}`} role="img">
        <g filter="url(#pp-ink)">
          {shape === 0 && (
            <>
              <defs>
                <path id={`${id}-top`} d="M18 60 A42 42 0 0 1 102 60" />
                <path id={`${id}-bot`} d="M22 60 A38 38 0 0 0 98 60" />
              </defs>
              <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" strokeWidth="4" />
              <circle cx="60" cy="60" r="31" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <text fontSize="12.5" fontWeight="800" fill="currentColor" letterSpacing="1">
                <textPath href={`#${id}-top`} startOffset="50%" textAnchor="middle">{short(name, 20)}</textPath>
              </text>
              <text fontSize="10.5" fontWeight="700" fill="currentColor" letterSpacing="2">
                <textPath href={`#${id}-bot`} startOffset="50%" textAnchor="middle" dominantBaseline="hanging">★ LIWA 2026 ★</textPath>
              </text>
              <g transform="translate(46 37)"><CategoryIcon category={p.category} /></g>
              <text x="60" y="80" fontSize="8" fontWeight="800" textAnchor="middle" fill="currentColor">{date}</text>
            </>
          )}
          {shape === 1 && (
            <>
              <rect x="5" y="22" width="110" height="76" rx="7" fill="none" stroke="currentColor" strokeWidth="4" />
              <rect x="12" y="29" width="96" height="62" rx="3" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <text x="60" y="45" fontSize="11.5" fontWeight="800" textAnchor="middle" fill="currentColor"
                {...(name.length > 15 ? { textLength: 88, lengthAdjust: "spacingAndGlyphs" } : {})}>{short(name, 22)}</text>
              <g transform="translate(18 52) scale(.95)"><CategoryIcon category={p.category} /></g>
              <text x="74" y="64" fontSize="9.5" fontWeight="800" textAnchor="middle" fill="currentColor">ADMITTED</text>
              <text x="74" y="77" fontSize="9" fontWeight="700" textAnchor="middle" fill="currentColor">{date}</text>
              <text x="60" y="88" fontSize="6.5" fontWeight="700" textAnchor="middle" fill="currentColor" letterSpacing="1.5">MOREEB DUNE · LIWA</text>
            </>
          )}
          {shape === 2 && (
            <>
              <ellipse cx="60" cy="60" rx="56" ry="40" fill="none" stroke="currentColor" strokeWidth="4" />
              <ellipse cx="60" cy="60" rx="49" ry="33" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 3" />
              <g transform="translate(46 27) scale(1)"><CategoryIcon category={p.category} /></g>
              <text x="60" y="66" fontSize="11" fontWeight="800" textAnchor="middle" fill="currentColor"
                {...(name.length > 14 ? { textLength: 84, lengthAdjust: "spacingAndGlyphs" } : {})}>{short(name, 22)}</text>
              <line x1="26" y1="71" x2="94" y2="71" stroke="currentColor" strokeWidth="1.2" />
              <text x="60" y="83" fontSize="9" fontWeight="700" textAnchor="middle" fill="currentColor">{date}</text>
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
