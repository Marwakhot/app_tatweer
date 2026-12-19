import { useState, type ReactNode } from "react";
import { ApiError, bookEvent, cancelTicket, placeOrder, type CalEvent, type MyOrder, type Passport, type ProducerCard, type Ticket } from "../api";
import { aed, areaName, eventTypeName, longDate, productPhoto, shopPhoto, timeOf } from "../visitor/labels";
import type { Card, Line } from "./agent";

// The cards Abood brings up to do things: events he can book, a booking to confirm, tickets, products he can order, an
// order to confirm, orders, the passport. When one books, orders or cancels something it reports it with `done`
// (a line for the history); "Not now" calls `close`.

export type Act = { book: (e: CalEvent, qty: number) => void; order: (shop: ProducerCard, product: string, qty: number) => void };
type Done = (line: string) => void;
type CardProps = { card: Card; name: string; act: Act; done: Done; close: () => void };

export function CardView(p: CardProps) {
  const c = p.card;
  switch (c.kind) {
    case "events": return <Events events={c.events} qty={c.qty} act={p.act} />;
    case "book": return <Book event={c.event} qty={c.qty} name={p.name} done={p.done} close={p.close} />;
    case "tickets": return c.tickets.length ? <Tickets tickets={c.tickets} cancel={c.cancel} done={p.done} /> : null;
    case "products": return <Products items={c.items} qty={c.qty} act={p.act} />;
    case "order": return <Order card={c} name={p.name} done={p.done} close={p.close} />;
    case "orders": return <Orders orders={c.orders} />;
    case "passport": return <PassportCard data={c.data} />;
  }
}

const when = (iso: string) => `${longDate(iso)} · ${timeOf(iso)}`;
const price = (v: string | number) => (parseFloat(String(v)) === 0 ? "Free" : aed(v));

function Stepper({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <span className="ab-step" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="Fewer">−</button>
      <output>{value}</output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="More">+</button>
    </span>
  );
}

function Events({ events, qty, act }: { events: CalEvent[]; qty: number; act: Act }) {
  return (
    <ul className="ab-list">
      {events.map((e) => {
        const off = parseFloat(e.discount_percent);
        return (
          <li key={e.id} className="ab-item">
            <div className="ab-item-main">
              <small>{eventTypeName(e.type)} · {areaName(e.area)}{e.family_friendly ? " · Family" : ""}</small>
              <strong>{e.title_en}</strong>
              <span>{when(e.starts_at)}</span>
              <span className="ab-price">{price(e.your_price_aed)}{off > 0 && parseFloat(e.base_price_aed) > 0 && <s>{aed(e.base_price_aed)}</s>}
                {e.seats_left !== null && <em>{e.seats_left > 0 ? `${e.seats_left} left` : "Sold out"}</em>}</span>
            </div>
            {e.my_booking?.status === "booked" ? <span className="ab-tag">Booked</span>
              : e.locked ? <span className="ab-tag ab-tag--muted">{e.min_tier?.name_en ?? "Locked"}</span>
              : <button type="button" className="ab-btn ab-btn--small" disabled={e.seats_left === 0} onClick={() => act.book(e, qty)}>Book{qty > 1 ? ` ${qty}` : ""}</button>}
          </li>
        );
      })}
    </ul>
  );
}

function Book({ event: e, qty, name, done, close }: { event: CalEvent; qty: number; name: string; done: Done; close: () => void }) {
  const [n, setN] = useState(qty);
  const [state, setState] = useState<"ready" | "busy" | "done">("ready");
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<{ code: string; total: string } | null>(null);
  const unit = parseFloat(e.your_price_aed), off = parseFloat(e.discount_percent);
  const max = Math.max(1, Math.min(10, e.seats_left ?? 10));

  async function go() {
    setState("busy"); setError(null);
    try {
      const r = await bookEvent(e.id, n, name.trim().length >= 2 ? name.trim() : undefined);
      setTicket({ code: r.ticket_code, total: r.total_aed }); setState("done");
      done(`Booked ${n === 1 ? "1 ticket" : `${n} tickets`} for ${e.title_en} · code ${r.ticket_code} · ${price(r.total_aed)}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "I couldn't book it. Try again?"); setState("ready");
    }
  }

  if (state === "done" && ticket) {
    return (
      <div className="ab-card ab-ticket">
        <div className="ab-ticket-main">
          <small>Booked · {n === 1 ? "1 person" : `${n} people`}</small>
          <strong>{e.title_en}</strong>
          <span>{when(e.starts_at)}</span>
          <span>{e.location_text ?? areaName(e.area)}</span>
        </div>
        <div className="ab-ticket-stub"><small>Code</small><b>{ticket.code}</b><small>{price(ticket.total)}</small></div>
        <p className="ab-fine">Show this code at the door. It's under What's on › My tickets too.</p>
      </div>
    );
  }
  return (
    <div className="ab-card">
      <small className="ab-kicker">{eventTypeName(e.type)} · hosted by {e.host.name_en}</small>
      <strong className="ab-title">{e.title_en}</strong>
      <ul className="ab-facts">
        <li>{when(e.starts_at)}</li>
        <li>{e.location_text ?? areaName(e.area)}</li>
        {e.gives_stamp && <li>You get a stamp for going</li>}
      </ul>
      <div className="ab-row">
        <span>Tickets</span>
        <Stepper value={n} max={max} onChange={setN} label="How many tickets" />
      </div>
      <div className="ab-row ab-row--total">
        <span>{unit ? `${aed(unit)} each${off > 0 ? ` · ${Math.round(off)}% off with your passport` : ""}` : "Free entry"}</span>
        <b>{price(unit * n)}</b>
      </div>
      {error && <p className="ab-error">{error}</p>}
      <div className="ab-acts">
        <button type="button" className="ab-btn" onClick={go} disabled={state === "busy"}>{state === "busy" ? "Booking…" : `Book ${n === 1 ? "it" : `${n} tickets`} · ${price(unit * n)}`}</button>
        <button type="button" className="ab-btn ab-btn--ghost" onClick={close} disabled={state === "busy"}>Not now</button>
      </div>
    </div>
  );
}

function Tickets({ tickets, cancel, done }: { tickets: Ticket[]; cancel?: boolean; done: Done }) {
  return <ul className="ab-list">{tickets.map((t) => <TicketRow key={t.id} t={t} cancel={!!cancel} done={done} />)}</ul>;
}
function TicketRow({ t, cancel, done }: { t: Ticket; cancel: boolean; done: Done }) {
  const [status, setStatus] = useState(t.status);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function drop() {
    setBusy(true); setError(null);
    try { await cancelTicket(t.id); setStatus("cancelled"); setAsk(false); done(`Cancelled ${t.event.title_en} (code ${t.ticket_code})`); }
    catch (err) { setError(err instanceof ApiError ? err.message : "Couldn't cancel. Try again?"); }
    finally { setBusy(false); }
  }
  const off = status === "cancelled";
  return (
    <li className={`ab-item ab-item--ticket${off ? " ab-item--off" : ""}`}>
      <div className="ab-item-main">
        <small>{off ? "Cancelled" : t.checked_in_at ? "Used" : t.upcoming ? "Upcoming" : "Past"} · {t.party_size === 1 ? "1 person" : `${t.party_size} people`} · {price(t.total_aed)}</small>
        <strong>{t.event.title_en}</strong>
        <span>{when(t.event.starts_at)}</span>
        {error && <span className="ab-error">{error}</span>}
      </div>
      <div className="ab-code"><small>Code</small><b>{t.ticket_code}</b></div>
      {!off && (cancel || t.can_cancel) && t.can_cancel && (
        ask ? (
          <span className="ab-confirm">
            <span>Cancel this booking?</span>
            <button type="button" className="ab-btn ab-btn--small ab-btn--danger" onClick={drop} disabled={busy}>{busy ? "…" : "Yes, cancel"}</button>
            <button type="button" className="ab-btn ab-btn--small ab-btn--ghost" onClick={() => setAsk(false)} disabled={busy}>Keep it</button>
          </span>
        ) : cancel && <button type="button" className="ab-btn ab-btn--small ab-btn--ghost ab-item-wide" onClick={() => setAsk(true)}>Cancel booking</button>
      )}
    </li>
  );
}

function Products({ items, qty, act }: { items: { shop: ProducerCard; name: string; price: string }[]; qty: number; act: Act }) {
  return (
    <ul className="ab-list">
      {items.map((i) => (
        <li key={`${i.shop.id}-${i.name}`} className="ab-item ab-item--product">
          <img src={productPhoto(i.name, null, i.shop.category)} alt="" onError={(e) => { (e.target as HTMLImageElement).src = shopPhoto(i.shop.category, i.shop.cover_url); }} />
          <div className="ab-item-main">
            <small>{i.shop.name_en}</small>
            <strong>{i.name}</strong>
            <span className="ab-price">{aed(i.price)}</span>
          </div>
          <button type="button" className="ab-btn ab-btn--small" onClick={() => act.order(i.shop, i.name, qty)}>Order{qty > 1 ? ` ${qty}` : ""}</button>
        </li>
      ))}
    </ul>
  );
}

const PHONE = /^\+?[\d\s-]{7,16}$/;
function Order({ card, name: given, done: report, close }: { card: Extract<Card, { kind: "order" }>; name: string; done: Done; close: () => void }) {
  const [lines, setLines] = useState<Line[]>(card.lines);
  const [name, setName] = useState(given);
  const [phone, setPhone] = useState(() => { try { return localStorage.getItem("liwa-phone") ?? ""; } catch { return ""; } });
  const [channel, setChannel] = useState<"whatsapp" | "pickup">("whatsapp");
  const [state, setState] = useState<"ready" | "busy" | "done">("ready");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ reference: string; total_aed: string; whatsapp_url: string | null } | null>(null);
  const total = lines.reduce((s, l) => s + parseFloat(l.product.price_aed) * l.qty, 0);
  const others = card.others.filter((p) => !lines.some((l) => l.product.id === p.id)).slice(0, 4);
  const setQty = (id: string, q: number) => setLines((ls) => ls.map((l) => (l.product.id === id ? { ...l, qty: q } : l)));

  async function go() {
    if (name.trim().length < 2 || !PHONE.test(phone.trim())) { setError("I need your name and a phone number (e.g. 050 123 4567) so the maker can reach you."); return; }
    setState("busy"); setError(null);
    try {
      const r = await placeOrder(card.shop.id, { customer_name: name.trim(), customer_phone: phone.trim(), channel, items: lines.map((l) => ({ product_id: l.product.id, qty: l.qty })) });
      try { localStorage.setItem("liwa-name", name.trim()); localStorage.setItem("liwa-phone", phone.trim()); } catch { /* storage blocked */ }
      setDone(r); setState("done");
      report(`Ordered ${lines.map((l) => `${l.qty} × ${l.product.name_en}`).join(", ")} from ${card.shop.name} · ref ${r.reference} · ${aed(r.total_aed)}`);
    } catch (err) {
      setError(err instanceof ApiError && err.code !== "VALIDATION_ERROR" ? err.message : "Check your name and phone number (e.g. 050 123 4567)."); setState("ready");
    }
  }

  if (state === "done" && done) {
    return (
      <div className="ab-card ab-ticket">
        <div className="ab-ticket-main">
          <small>Order placed · {card.shop.name}</small>
          <strong>{lines.map((l) => `${l.qty} × ${l.product.name_en}`).join(", ")}</strong>
          <span>{channel === "pickup" ? "Show the reference when you collect it." : done.whatsapp_url ? "Send it to them on WhatsApp to arrange delivery." : "They'll contact you to arrange delivery."}</span>
        </div>
        <div className="ab-ticket-stub"><small>Ref</small><b>{done.reference}</b><small>{aed(done.total_aed)}</small></div>
        {channel === "whatsapp" && done.whatsapp_url && <a className="ab-btn ab-btn--wa" href={done.whatsapp_url} target="_blank" rel="noreferrer">Send on WhatsApp</a>}
      </div>
    );
  }
  return (
    <div className="ab-card">
      <small className="ab-kicker">Order from {card.shop.name}</small>
      <ul className="ab-lines">
        {lines.map((l) => (
          <li key={l.product.id}>
            <span><b>{l.product.name_en}</b><small>{aed(l.product.price_aed)}{l.product.unit ? ` / ${l.product.unit}` : ""}</small></span>
            <Stepper value={l.qty} max={20} onChange={(q) => setQty(l.product.id, q)} label={`How many ${l.product.name_en}`} />
            {lines.length > 1 && <button type="button" className="ab-x" onClick={() => setLines((ls) => ls.filter((x) => x.product.id !== l.product.id))} aria-label={`Remove ${l.product.name_en}`}>×</button>}
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <div className="ab-add"><small>Add from this shop</small>
          {others.map((p) => <button key={p.id} type="button" onClick={() => setLines((ls) => [...ls, { product: p, qty: 1 }])}>+ {p.name_en} · {aed(p.price_aed)}</button>)}
        </div>
      )}
      <div className="ab-seg" role="radiogroup" aria-label="How you get it">
        <button type="button" role="radio" aria-checked={channel === "whatsapp"} className={channel === "whatsapp" ? "on" : ""} onClick={() => setChannel("whatsapp")}>WhatsApp</button>
        <button type="button" role="radio" aria-checked={channel === "pickup"} className={channel === "pickup" ? "on" : ""} onClick={() => setChannel("pickup")}>Pick up</button>
      </div>
      <div className="ab-fields">
        <label><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
        <label><span>Phone</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="050 123 4567" autoComplete="tel" /></label>
      </div>
      <div className="ab-row ab-row--total"><span>{lines.reduce((n, l) => n + l.qty, 0)} {lines.reduce((n, l) => n + l.qty, 0) === 1 ? "item" : "items"} · {channel === "pickup" ? "you collect it" : "they'll arrange it on WhatsApp"}</span><b>{aed(total)}</b></div>
      {error && <p className="ab-error">{error}</p>}
      <div className="ab-acts">
        <button type="button" className="ab-btn" onClick={go} disabled={state === "busy" || !lines.length}>{state === "busy" ? "Ordering…" : `Place order · ${aed(total)}`}</button>
        <button type="button" className="ab-btn ab-btn--ghost" onClick={close} disabled={state === "busy"}>Not now</button>
      </div>
    </div>
  );
}

function Orders({ orders }: { orders: MyOrder[] }) {
  const label: Record<MyOrder["status"], string> = { pending: "Waiting for the maker", confirmed: "Confirmed", fulfilled: "Done", cancelled: "Cancelled" };
  return (
    <ul className="ab-list">
      {orders.slice(0, 6).map((o) => (
        <li key={o.id} className="ab-item">
          <div className="ab-item-main">
            <small>{o.business_name_en ?? "Order"} · {label[o.status]}</small>
            <strong>{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</strong>
            <span>{aed(o.total_aed)} · ref {o.reference}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PassportCard({ data }: { data: Passport }) {
  const next = data.next_tier, from = data.tier?.min_stamps ?? 0;
  const pct = next ? Math.min(100, ((data.stamps - from) / Math.max(1, next.min_stamps - from)) * 100) : 100;
  const Row = ({ k, v }: { k: string; v: ReactNode }) => <div className="ab-row"><span>{k}</span><b>{v}</b></div>;
  return (
    <div className="ab-card">
      <Row k="Stamps" v={data.stamps} />
      {data.tier && <Row k="Level" v={`${data.tier.name_en} · ${Math.round(parseFloat(data.tier.discount_percent))}% off events`} />}
      {next && (
        <>
          <div className="ab-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
          <p className="ab-fine">{next.min_stamps - data.stamps} more to {next.name_en} ({Math.round(parseFloat(next.discount_percent))}% off events). Scan a stall's QR code to collect one.</p>
        </>
      )}
    </div>
  );
}
