import type { Passport as PassportData, Producer } from "../api";
import RawiLogo from "../components/RawiLogo";
import { Barcode, CoverEmblem, HolderPhoto } from "./art";
import Stamp, { stampDate } from "./Stamp";

// The Rawi passport, drawn like a painted storybook prop: a worn red cover with gold foil, a festival ticket and
// coloured tabs tucked in, cream pages with a faint palm pattern. Closed it stands upright; opened, the cover swings
// back on its spine and the whole book turns sideways to fill the phone: the left-hand page on top, the right-hand
// page below. What is printed on each page is turned back the other way (.pp-sheet), so it reads straight.
//
// The first spread is the holder's data page (their profile: tap it to edit) and the first six stamps; every later
// spread holds twelve more. There is always one more spread than the stamps fill, with empty places to collect into.

const FIRST = 6, PER_PAGE = 6;

export function stampedProducers(p: PassportData | null): Producer[] {
  return (p?.producers ?? []).filter((x) => x.stamped_at)
    .sort((a, b) => Date.parse(a.stamped_at!) - Date.parse(b.stamped_at!));
}

/** The spread a stamp (by its place in the passport) is on. */
export function spreadOf(index: number) {
  return index < FIRST ? 0 : 1 + Math.floor((index - FIRST) / (PER_PAGE * 2));
}

/** Spreads to page through: up to the one the next stamp will land on, and at least two. */
export function spreadCount(stamps: number) {
  return Math.max(2, spreadOf(stamps) + 1);
}

export function countryName(code: string | null | undefined) {
  if (!code) return null;
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code; } catch { return code; }
}

type Props = {
  data: PassportData | null;
  open: boolean;
  spread: number;
  turn: "next" | "prev" | null;   // which way the pages were last turned, for the slide
  fresh: string | null;            // a stamp that just landed
  onOpen: () => void;
  onStamp: (p: Producer) => void;
  onProfile: () => void;
};

export default function Passport({ data, open, spread, turn, fresh, onOpen, onStamp, onProfile }: Props) {
  const stamps = stampedProducers(data);
  const number = data?.holder?.number ?? "0000000000";
  const issued = data?.holder?.issued_at ? stampDate(data.holder.issued_at) : "—";

  // what each page of this spread shows, and the page number of its first stamp place
  let left: Producer[] | "data", right: Producer[];
  if (spread === 0) { left = "data"; right = stamps.slice(0, FIRST); }
  else {
    const from = FIRST + (spread - 1) * PER_PAGE * 2;
    left = stamps.slice(from, from + PER_PAGE); right = stamps.slice(from + PER_PAGE, from + PER_PAGE * 2);
  }
  const slide = turn ? ` pp-sheet--${turn}` : "";
  const grid = { fresh, onStamp, interactive: open };

  return (
    <div className="pp-stage">
      <InkFilters />
      <div className={`pp${open ? " pp--open" : ""}`}>
        <div className="pp-shadow" aria-hidden="true" />

        {/* tucked in behind the back cover: a festival ticket, two tabs and a ribbon */}
        <div className="pp-extras" aria-hidden="true">
          <div className="pp-ticket">
            <Barcode value={number + "t"} className="pp-ticket-code" />
            <span className="pp-ticket-end"><span>RAWI</span></span>
          </div>
          <span className="pp-tab pp-tab--orange" />
          <span className="pp-tab pp-tab--violet" />
          <span className="pp-ribbon" />
        </div>

        {/* the back cover and the right-hand page (below, when open) */}
        <div className="pp-half pp-half--right">
          <div className="pp-page pp-page--right">
            <div key={`r${spread}`} className={`pp-sheet pp-sheet--lower${slide}`}>
              {spread === 0 && stamps.length === 0
                ? <p className="pp-empty">Your first stamp is waiting at a stall. Tap the camera and scan the stall's QR code.</p>
                : <StampGrid stamps={right} {...grid} />}
              <span className="pp-folio">{spread * 2 + 2}</span>
            </div>
          </div>
        </div>

        {/* the front cover: its outside is the cover art, its inside is the left-hand page (on top, when open) */}
        <div className="pp-cover">
          <button type="button" className="pp-face pp-face--front" onClick={onOpen} disabled={open}
            aria-label="Open your passport">
            <RawiLogo className="pp-cover-logo" />
            <span className="pp-title">PASSPORT</span>
            <span className="pp-title-ar" lang="ar">جواز سفر</span>
            <CoverEmblem />
          </button>
          <div className="pp-face pp-face--back">
            <div className="pp-page pp-page--left">
              <div key={`l${spread}`} className={`pp-sheet pp-sheet--upper${slide}`}>
                {left === "data"
                  ? <DataPage data={data} number={number} issued={issued} stamps={stamps.length} onEdit={open ? onProfile : undefined} />
                  : <StampGrid stamps={left} {...grid} />}
                <span className="pp-folio">{spread * 2 + 1}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

type DataProps = { data: PassportData | null; number: string; issued: string; stamps: number; onEdit?: () => void };

function DataPage({ data, number, issued, stamps, onEdit }: DataProps) {
  const h = data?.holder;
  const name = h?.display_name ?? "Visitor";
  const country = countryName(h?.home_country);
  const mrzName = name.toUpperCase().normalize("NFD").replace(/[^A-Z]+/g, "<");
  const line1 = `P<RAWI${mrzName}`.padEnd(44, "<").slice(0, 44);
  const line2 = `${number}<${(h?.home_country ?? "XXX").toUpperCase().padEnd(3, "<")}2026${String(stamps).padStart(3, "0")}`.padEnd(44, "<").slice(0, 44);

  return (
    <button type="button" className="pp-data" onClick={onEdit} disabled={!onEdit} aria-label="Edit your profile">
      <span className="pp-head">
        <b>RAWI PASSPORT</b><span lang="ar">جواز راوي</span><span className="pp-head-no">No. {number}</span>
      </span>
      <span className="pp-data-body">
        <span className="pp-photo">
          {h?.photo ? <img src={h.photo} alt="" className="pp-photo-art" /> : <HolderPhoto />}
        </span>
        <SealStamp />
        <span className="pp-fields">
          <span className="pp-field pp-field--wide"><i>Name</i><b>{name}</b></span>
          <span className="pp-field"><i>Home</i><b>{country ?? "—"}</b></span>
          <span className="pp-field"><i>Issued</i><b>{issued}</b></span>
          <span className="pp-field"><i>Level</i><b>{data?.tier?.name_en ?? "New visitor"}</b></span>
          <span className="pp-field"><i>Stamps</i><b>{stamps}</b></span>
        </span>
      </span>
      {onEdit && <span className="pp-edit" aria-hidden="true"><PencilIcon /> Edit</span>}
      <span className="pp-mrz" aria-hidden="true"><span>{line1}</span><span>{line2}</span></span>
    </button>
  );
}

type GridProps = { stamps: Producer[]; fresh: string | null; onStamp: (p: Producer) => void; interactive: boolean };

function StampGrid({ stamps, fresh, onStamp, interactive }: GridProps) {
  const empty = Math.max(0, PER_PAGE - stamps.length);
  return (
    <div className="pp-stamps">
      {stamps.map((p) => (
        <button key={p.id} type="button" className="pp-stamp-btn" onClick={() => onStamp(p)} disabled={!interactive}
          aria-label={`${p.name_en}: see what you bought`}>
          <Stamp producer={p} fresh={p.id === fresh} />
        </button>
      ))}
      {Array.from({ length: empty }, (_, i) => <span key={`e${i}`} className="pp-slot" aria-hidden="true" />)}
    </div>
  );
}

export function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
      <path d="M4 20 L5 15.5 L15.5 5 A2.1 2.1 0 0 1 19 8.5 L8.5 19 Z M13.5 7 L17 10.5" fill="none" stroke="currentColor"
        strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** The issuing office's seal on the data page, half over the photo. */
function SealStamp() {
  return (
    <svg className="pp-seal" viewBox="0 0 100 100" aria-hidden="true">
      <g filter="url(#pp-ink)">
        <defs><path id="pp-seal-arc" d="M14 50 A36 36 0 0 1 86 50" /></defs>
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="50" cy="50" r="28" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <text fontSize="11" fontWeight="800" fill="currentColor" letterSpacing="1.5">
          <textPath href="#pp-seal-arc" startOffset="50%" textAnchor="middle">AL DHAFRA</textPath>
        </text>
        <text x="50" y="47" fontSize="12" fontWeight="800" textAnchor="middle" fill="currentColor">LIWA</text>
        <text x="50" y="60" fontSize="10" fontWeight="700" textAnchor="middle" fill="currentColor">2026</text>
      </g>
    </svg>
  );
}

/** Shared SVG filters: worn rubber-stamp ink, and the rough crayon edge of the painted shadow. */
export function InkFilters() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <filter id="pp-ink" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="grain" />
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="wobbly" />
        <feTurbulence type="fractalNoise" baseFrequency=".18" numOctaves="3" seed="11" result="blots" />
        <feColorMatrix in="blots" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.6 0 0 0 2.15" result="worn" />
        <feComposite in="wobbly" in2="worn" operator="in" />
      </filter>
      <filter id="pp-crayon" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="5" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="14" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="2" result="g" />
        <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.4 0 0 0 1.25" result="tooth" />
        <feComposite in="d" in2="tooth" operator="in" />
      </filter>
    </svg>
  );
}
