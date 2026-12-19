import { useCallback, useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { ApiError, bookEvent, cancelTicket, getCalendar, getTickets, type CalEvent, type Calendar, type StampOffer, type Ticket } from "../api";
import EventArt, { artFor, type ArtKind } from "./EventArt";
import { MapPinIcon } from "./Shop";
import { EVENT_TYPES, aed, areaName, dotDate, eventTypeName, longDate, timeOf } from "./labels";

// What's on: the year-round events the businesses host (tours, workshops, farm visits, harvests). Every event is a
// vintage printed ticket: a cream panel with a fine frame, a two-tone drawing of what it is about in front of a
// mustard sun, the name in a serif with a script line under it, a date bar, and a coloured stub with the stamp offer
// the host gives it, printed sideways. Hosts set their own offers (4 stamps for 15% off here, 10 stamps for a
// free ticket there), so the visitor's stamps buy different things at different events. Tapping a ticket shows the
// rest and books it; booking gives a ticket code for the door. "My tickets" lists them.

// The stub and frame colours, in turn: warm gold, coral, mint, all bright against the visitor's purple, each with
// a deeper shade (date bar, title, edge) and the text colour that reads on it. Drawings are toned to match (#vt-tone-n).
const TONES = [["#f4b63c", "#a8690a", "#3a2400"], ["#f2734f", "#b2401f", "#fff"], ["#45c4a0", "#1d7f63", "#0d3328"]];
const ticketStyle = (i: number) => {
  const [c, deep, text] = TONES[i % TONES.length];
  return { "--vt": c, "--vt-deep": deep, "--vt-on": text } as CSSProperties;
};

const offerWord = (o: StampOffer) => (o.percent >= 100 ? "Free" : `${o.percent}%`);
const stampsWord = (n: number) => `${n} ${n === 1 ? "stamp" : "stamps"}`;

export default function WhatsOn({ onBooked, onMap, initialEvent }: { onBooked: () => void; onMap: (id: string) => void; initialEvent?: string | null }) {
  const [view, setView] = useState<"events" | "tickets">("events");
  const [type, setType] = useState("");
  const [family, setFamily] = useState(false);
  const [cal, setCal] = useState<Calendar | null>(null);
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<{ event: CalEvent; index: number } | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    setError(null);
    getCalendar({ type: type || undefined, family }).then((c) => { if (live) setCal(c); }).catch((e: ApiError) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [type, family, reload]);
  useEffect(() => {
    if (view !== "tickets") return;
    getTickets().then(setTickets).catch((e: ApiError) => setError(e.message));
  }, [view, reload]);

  // the map's "See the ticket" opens that event's sheet as soon as the calendar is here
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!initialEvent || opened || !cal) return;
    const index = cal.items.findIndex((x) => x.id === initialEvent);
    if (index >= 0) setOpen({ event: cal.items[index], index });
    setOpened(true);
  }, [initialEvent, opened, cal]);

  const refresh = useCallback(() => { setReload((n) => n + 1); onBooked(); }, [onBooked]);

  return (
    <div className="v-page">
      <div className="won-head">
        <p className="won-kicker">Events by the makers</p>
        <h2 className="won-title">Around Al Dhafra</h2>
        {cal && <p className="won-sub">You have <b>{stampsWord(cal.passport.stamps)}</b>. Every host has its own stamp offer.</p>}
        <div className="won-seg" role="tablist" aria-label="Show">
          <button type="button" role="tab" aria-selected={view === "events"} className={view === "events" ? "on" : ""} onClick={() => setView("events")}>Upcoming</button>
          <button type="button" role="tab" aria-selected={view === "tickets"} className={view === "tickets" ? "on" : ""} onClick={() => setView("tickets")}>My tickets</button>
        </div>
        {view === "events" && (
          <div className="won-chips">
            <button type="button" className={!type && !family ? "on" : ""} onClick={() => { setType(""); setFamily(false); }}>All</button>
            <button type="button" className={family ? "on" : ""} onClick={() => setFamily((f) => !f)}>Family</button>
            {EVENT_TYPES.map(([k, label]) => (
              <button key={k} type="button" className={type === k ? "on" : ""} onClick={() => setType(type === k ? "" : k)}>{label}</button>
            ))}
          </div>
        )}
      </div>

      {error ? <p className="v-state v-state--error">{error} <button type="button" onClick={() => setReload((n) => n + 1)}>Try again</button></p>
        : view === "events" ? <EventList cal={cal} onOpen={(event, index) => setOpen({ event, index })} />
        : <TicketList tickets={tickets} onChanged={refresh} onMap={onMap} />}

      {open && <EventSheet event={open.event} index={open.index} stamps={cal?.passport.stamps ?? 0} onClose={() => setOpen(null)} onBooked={refresh} onMap={() => onMap(open.event.id)} />}
    </div>
  );
}

/** A vintage ticket: the cream panel (drawing, name, script line, place and a date bar) and the stub. */
function TicketShape({ index, kind, title, script, place, date, stub, muted, onClick }: {
  index: number; kind: ArtKind; title: string; script: string; place: string; date: string; stub: ReactNode;
  muted?: boolean; onClick?: () => void;
}) {
  const inner = (
    <>
      <span className="vt-panel">
        <span className="vt-art">
          <Sun className="vt-sun" />
          <Cloud className="vt-cloud" />
          <EventArt kind={kind} className="vt-draw" style={{ filter: `url(#vt-tone-${index % TONES.length})` }} />
        </span>
        <span className="vt-text">
          <span className={`vt-title${title.length > 22 || title.split(" ").some((w) => w.length > 10) ? " vt-title--long" : ""}`}>{title}</span>
          <span className="vt-script">{script}<small>{date.slice(-2) ? <>20<br />{date.slice(-2)}</> : null}</small></span>
          <span className="vt-place">{place}</span>
        </span>
        <span className="vt-date">Date : {date}</span>
      </span>
      <span className="vt-stub">
        <Sun className="vt-stub-sun" />
        <span className="vt-stub-text">{stub}</span>
        <Cloud className="vt-stub-cloud" />
      </span>
    </>
  );
  const cls = `vt${muted ? " vt--muted" : ""}`;
  return onClick
    ? <button type="button" className={cls} style={ticketStyle(index)} onClick={onClick}>{inner}</button>
    : <div className={cls} style={ticketStyle(index)}>{inner}</div>;
}

/** The mustard sun with its ring lines, behind the drawing and in the stub's corner. */
function Sun({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#e7b04a" />
      {[40, 32, 24, 16].map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#cf9433" strokeWidth="2.2" strokeDasharray="14 5" transform={`rotate(${r * 7} 50 50)`} />)}
    </svg>
  );
}

function Cloud({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 120 50" className={className} aria-hidden="true">
      <path d="M6 46 C0 34 14 26 24 30 C26 16 44 12 52 22 C58 8 82 8 86 24 C96 18 112 24 110 36 C118 38 118 46 112 46 Z" fill="#f6e7bd" stroke="#d9c38f" strokeWidth="2" />
      <path d="M30 40 q10 -8 20 0 M64 38 q10 -9 22 -1" fill="none" stroke="#e3cf9c" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Two-tone filters that print each drawing in its ticket's ink: dark lines, the ticket colour, cream. */
function ToneFilters() {
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      {TONES.map(([c, deep], i) => {
        const [d, m, l] = [hex(deep).map((v) => v * .62), hex(c), hex("#f7efdc")];
        return (
          <filter key={i} id={`vt-tone-${i}`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              {(["R", "G", "B"] as const).map((ch, k) => {
                const vals = `${d[k]} ${m[k]} ${l[k]} ${l[k]}`;
                return ch === "R" ? <feFuncR key={ch} type="table" tableValues={vals} />
                  : ch === "G" ? <feFuncG key={ch} type="table" tableValues={vals} /> : <feFuncB key={ch} type="table" tableValues={vals} />;
              })}
            </feComponentTransfer>
          </filter>
        );
      })}
    </svg>
  );
}

/** The offer, big and level: the amount on one line, what it is under it. */
const Big = ({ main, word, goal }: { main: string; word?: string; goal?: boolean }) => (
  <span className={`vt-big${goal ? " vt-goal" : ""}`}><b>{main}</b>{word && <em>{word}</em>}</span>
);
const offerBig = (o: StampOffer, goal?: boolean) =>
  o.percent >= 100 ? <Big main="Free" word="ticket" goal={goal} /> : <Big main={`${o.percent}%`} word="off" goal={goal} />;

function OfferStub({ e, stamps }: { e: CalEvent; stamps: number }) {
  if (e.my_booking?.status === "booked") return <><small>You're going</small><Big main="Booked" /></>;
  if (e.locked) return <><small>{e.min_tier?.name_en} only</small><Big main="Locked" /></>;
  if (e.seats_left === 0) return <><small>Sorry</small><Big main="Full" /></>;
  if (e.offer) {
    return (
      <>
        <small>With {stampsWord(e.offer.stamps)}</small>
        {offerBig(e.offer)}
        {e.next_offer && <small className="vt-next">{offerWord(e.next_offer)}{e.next_offer.percent >= 100 ? "" : " off"} at {e.next_offer.stamps}</small>}
      </>
    );
  }
  const goal = e.next_offer ?? e.stamp_offers?.[0];
  if (goal) return <><small>At {stampsWord(goal.stamps)}</small>{offerBig(goal, true)}<small className="vt-next">{goal.stamps - stamps} to go</small></>;
  const off = Math.round(parseFloat(e.discount_percent));
  return off > 0 ? <><small>Passport</small><Big main={`${off}%`} word="off" /></>
    : <><small>Price</small><Big main={parseFloat(e.base_price_aed) ? aed(e.base_price_aed).replace("AED ", "") : "Free"} word={parseFloat(e.base_price_aed) ? "AED" : undefined} /></>;
}

function EventList({ cal, onOpen }: { cal: Calendar | null; onOpen: (e: CalEvent, index: number) => void }) {
  if (!cal) return <p className="v-state">Looking at the calendar…</p>;
  if (cal.items.length === 0) return <p className="v-state">Nothing like that coming up. Try another filter.</p>;
  return (
    <ul className="vt-list">
      <li className="vt-defs" aria-hidden="true"><ToneFilters /></li>
      {cal.items.map((e, i) => (
        <li key={e.id}>
          <TicketShape index={i} muted={e.locked || e.seats_left === 0} onClick={() => onOpen(e, i)}
            kind={artFor(e.title_en, e.type)} title={e.title_en} script={eventTypeName(e.type)}
            place={`${e.location_text || areaName(e.area)} · ${timeOf(e.starts_at)}`} date={dotDate(e.starts_at)}
            stub={<OfferStub e={e} stamps={cal.passport.stamps} />} />
        </li>
      ))}
    </ul>
  );
}

function EventSheet({ event: e, index, stamps, onClose, onBooked, onMap }: {
  event: CalEvent; index: number; stamps: number; onClose: () => void; onBooked: () => void; onMap: () => void;
}) {
  const [party, setParty] = useState(1);
  const [name, setName] = useState(() => localStorage.getItem("liwa-name") ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<{ code: string; total: string } | null>(
    e.my_booking?.status === "booked" ? { code: e.my_booking.ticket_code, total: e.my_booking.total_aed } : null);
  const max = Math.min(10, e.seats_left ?? 10), unit = parseFloat(e.your_price_aed), off = parseFloat(e.discount_percent);

  async function book(ev: FormEvent) {
    ev.preventDefault();
    setBusy(true); setError(null);
    try {
      const r = await bookEvent(e.id, party, name.trim().length >= 2 ? name.trim() : undefined);
      setTicket({ code: r.ticket_code, total: r.total_aed }); onBooked();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't book. Try again.");
    } finally { setBusy(false); }
  }

  return (
    <div className="sheet-wrap" role="dialog" aria-label={e.title_en}>
      <button type="button" className="sheet-scrim" onClick={onClose} aria-label="Close" />
      <div className="sheet sheet--tall">
        <span className="sheet-grip" aria-hidden="true" />
        <div className="ev-sheet-art" style={ticketStyle(index)}>
          <ToneFilters />
          <Sun className="vt-sun" /><Cloud className="vt-cloud" />
          <EventArt kind={artFor(e.title_en, e.type)} className="ev-sheet-draw" style={{ filter: `url(#vt-tone-${index % TONES.length})` }} />
        </div>
        <p className="v-kicker">{eventTypeName(e.type)} · {areaName(e.area)}</p>
        <h3 className="v-h">{e.title_en}</h3>
        <ul className="ev-facts">
          <li>{longDate(e.starts_at)}, {timeOf(e.starts_at)}–{timeOf(e.ends_at)}</li>
          <li>Hosted by {e.host.name_en}{e.location_text ? `, ${e.location_text}` : ""}</li>
          {e.seats_left != null && <li>{e.seats_left} {e.seats_left === 1 ? "place" : "places"} left</li>}
          {e.min_age ? <li>Ages {e.min_age}+</li> : e.family_friendly ? <li>Family friendly</li> : null}
          {e.gives_stamp && <li>Checking in adds a stamp to your passport</li>}
          {e.accessibility_notes_en && <li>{e.accessibility_notes_en}</li>}
        </ul>
        <button type="button" className="map-link" onClick={onMap}><MapPinIcon /> See on the map</button>
        {e.description_en && <p className="ev-desc">{e.description_en}</p>}

        {e.stamp_offers && e.stamp_offers.length > 0 && (
          <div className="ev-offers">
            <p className="ev-offers-h">{e.host.name_en}'s stamp offers <span>You have {stampsWord(stamps)}</span></p>
            <ul>
              {e.stamp_offers.map((o) => {
                const got = stamps >= o.stamps, used = e.offer?.stamps === o.stamps;
                return (
                  <li key={o.stamps} className={used ? "on" : got ? "got" : ""}>
                    <span>{stampsWord(o.stamps)}</span>
                    <b>{o.percent >= 100 ? "Free ticket" : `${o.percent}% off`}</b>
                    <em>{used ? "Yours" : got ? "Reached" : `${o.stamps - stamps} to go`}</em>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {ticket ? (
          <div className="ticket">
            <div className="ticket-main">
              <span className="v-kicker">Your ticket</span>
              <strong>{e.title_en}</strong>
              <span>{longDate(e.starts_at)} · {timeOf(e.starts_at)}</span>
              <code>{ticket.code}</code>
            </div>
            <div className="ticket-end"><span>{parseFloat(ticket.total) ? aed(ticket.total) : "Free"}</span></div>
            <p className="ticket-note">Show this code at the door. It's also under My tickets.</p>
          </div>
        ) : e.locked ? (
          <p className="ev-locked">This one is kept for <b>{e.min_tier?.name_en}</b> passports ({e.min_tier?.min_stamps} stamps). Scan more stalls to unlock it.</p>
        ) : e.seats_left === 0 ? (
          <p className="ev-locked">This event is full.</p>
        ) : (
          <form className="ev-book" onSubmit={book}>
            <div className="ev-price">
              <span>{off > 0 && <s>{aed(e.base_price_aed)}</s>} <b>{unit ? aed(e.your_price_aed) : "Free"}</b> per person</span>
              {off > 0 && <em className="tag tag--ok">{off >= 100 ? "Free with your stamps" : `${Math.round(off)}% off with your stamps`}</em>}
            </div>
            <div className="ev-party">
              <span>People</span>
              <div className="qty">
                <button type="button" onClick={() => setParty((n) => Math.max(1, n - 1))} aria-label="One fewer">−</button>
                <span>{party}</span>
                <button type="button" onClick={() => setParty((n) => Math.min(max, n + 1))} aria-label="One more">+</button>
              </div>
            </div>
            <label className="field"><span>Name for the host's list (optional)</span><input value={name} onChange={(x) => setName(x.target.value)} maxLength={100} autoComplete="name" /></label>
            {error && <p className="sheet-error">{error}</p>}
            <button type="submit" className="btn" disabled={busy}>{busy ? "Booking…" : `Book · ${unit ? aed(unit * party) : "Free"}`}</button>
          </form>
        )}
      </div>
    </div>
  );
}

function TicketList({ tickets, onChanged, onMap }: { tickets: Ticket[] | null; onChanged: () => void; onMap: (id: string) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  if (!tickets) return <p className="v-state">Finding your tickets…</p>;
  if (tickets.length === 0) return <p className="v-state">No tickets yet. Book something under Upcoming.</p>;
  async function cancel(t: Ticket) {
    if (!confirm(`Cancel your ticket for ${t.event.title_en}?`)) return;
    setBusy(t.id);
    try { await cancelTicket(t.id); onChanged(); } catch (e) { alert(e instanceof ApiError ? e.message : "Couldn't cancel."); } finally { setBusy(null); }
  }
  return (
    <ul className="vt-list">
      <li className="vt-defs" aria-hidden="true"><ToneFilters /></li>
      {tickets.map((t, i) => {
        const past = t.status !== "booked" || !t.upcoming;
        const state = t.status === "cancelled" ? "Cancelled" : t.checked_in_at ? "Checked in" : t.upcoming ? "Admit" : "Past";
        return (
          <li key={t.id} className="tk-mine">
            <TicketShape index={i} muted={past}
              kind={artFor(t.event.title_en, t.event.type)} title={t.event.title_en} script={eventTypeName(t.event.type)}
              place={`${t.event.location_text || areaName(t.event.area)} · ${timeOf(t.event.starts_at)}`} date={dotDate(t.event.starts_at)}
              stub={<><small>{state}</small><Big main={String(t.party_size)} word={t.party_size === 1 ? "person" : "people"} /></>} />
            <div className="tk-mine-foot">
              <span>Ticket <code>{t.ticket_code}</code> · {parseFloat(t.total_aed) ? aed(t.total_aed) : "Free"}</span>
              <button type="button" onClick={() => onMap(t.event.id)}>Map</button>
              {t.can_cancel && <button type="button" disabled={busy === t.id} onClick={() => cancel(t)}>Cancel</button>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
