import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { ApiError, getStorefront, placeOrder, type OrderResult, type Storefront } from "../api";
import { aed, areaName, categoryName, productPhoto, shopPhoto } from "./labels";

// One maker's shop: the cover, their story, today's opening hours, every available product with a quantity, the
// stories creators recorded with the family, and an order button. Ordering uses the website's order API: the order
// is recorded for the business (it shows in their portal) and, when the business has WhatsApp, the visitor can send
// it straight to them there.

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export default function Shop({ id, color, onBack, onMap }: { id: string; color?: [string, string]; onBack: () => void; onMap?: () => void }) {
  const [shop, setShop] = useState<Storefront | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [ordering, setOrdering] = useState(false);

  useEffect(() => { getStorefront(id).then(setShop).catch((e: ApiError) => setError(e.message)); }, [id]);

  const lines = useMemo(() => (shop?.products ?? []).filter((p) => cart[p.id]).map((p) => ({ p, qty: cart[p.id] })), [shop, cart]);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + l.qty * parseFloat(l.p.price_aed), 0);
  const add = (pid: string, d: number) => setCart((c) => {
    const qty = Math.max(0, Math.min(99, (c[pid] ?? 0) + d));
    const next = { ...c }; if (qty) next[pid] = qty; else delete next[pid]; return next;
  });

  const b = shop?.business;
  const today = b?.opening_hours?.[DAYS[new Date().getDay()]];
  const hours = !b?.opening_hours ? null : !today?.length ? "Closed today" : `Open today ${today.map((s) => `${s.open}–${s.close}`).join(", ")}`;

  return (
    <div className={`v-page shop${color ? " shop--color" : ""}`}
      style={color ? { "--shop-a": color[0], "--shop-b": color[1] } as CSSProperties : undefined}>
      <div className="shop-hero">
        <img src={shopPhoto(b?.category ?? "", b?.cover_url)} alt="" />
        <button type="button" className="v-back v-back--float" onClick={onBack} aria-label="Back to the makers">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>

      {error ? <p className="v-state v-state--error">{error}</p> : !shop || !b ? <p className="v-state">Opening the shop…</p> : (
        <>
          <div className="shop-head">
            <p className="v-kicker">{categoryName(b.category)} · {areaName(b.area)}</p>
            <h2 className="v-h">{b.name_en}</h2>
            <p className="shop-facts">
              {b.rating_count > 0 && <span>★ {parseFloat(b.rating_avg).toFixed(1)} ({b.rating_count})</span>}
              {hours && <span>{hours}</span>}
              {b.welcomes_visitors && <span>Visitors welcome</span>}
            </p>
            {onMap && <button type="button" className="map-link" onClick={onMap}><MapPinIcon /> See on the map</button>}
            {b.story_en && <p className="shop-story">{b.story_en}</p>}
          </div>

          <section className="shop-section">
            <h3>Products</h3>
            {shop.products.length === 0 ? <p className="v-state">Nothing for sale right now.</p> : (
              <ul className="prod-grid">
                {shop.products.map((p) => (
                  <li key={p.id} className="pg">
                    <span className="pg-pic">
                      <img src={productPhoto(p.name_en, p.image_url, b.category)} alt="" loading="lazy" />
                    </span>
                    <strong>{p.name_en}</strong>
                    <b>{aed(p.price_aed)}{p.unit ? <em> / {p.unit}</em> : null}</b>
                    {cart[p.id] ? (
                      <div className="qty" aria-label={`${p.name_en}: ${cart[p.id]}`}>
                        <button type="button" onClick={() => add(p.id, -1)} aria-label="One less">−</button>
                        <span>{cart[p.id]}</span>
                        <button type="button" onClick={() => add(p.id, 1)} aria-label="One more">+</button>
                      </div>
                    ) : (
                      <button type="button" className="prod-add" onClick={() => add(p.id, 1)} aria-label={`Add ${p.name_en}`}>Add</button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {shop.stories.length > 0 && (
            <section className="shop-section">
              <h3>Stories from the family</h3>
              {shop.stories.slice(0, 3).map((s) => (
                <blockquote key={s.id} className="shop-quote">
                  <p>{s.notes_en}</p>
                  {s.creator_first_name && <footer>Recorded by {String(s.creator_first_name)}, a young creator</footer>}
                </blockquote>
              ))}
            </section>
          )}

          {shop.content_posts.length > 0 && (
            <section className="shop-section">
              <h3>From the creators</h3>
              <ul className="post-list">
                {shop.content_posts.slice(0, 4).map((p) => (
                  <li key={p.id}><a href={p.url} target="_blank" rel="noreferrer">
                    <span>{p.caption_en || "A post"}</span><em>{p.creator_first_name} on {p.platform}</em></a></li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {count > 0 && !ordering && (
        <button type="button" className="order-bar" onClick={() => setOrdering(true)}>
          <span>{count} {count === 1 ? "item" : "items"}</span><strong>Order · {aed(total)}</strong>
        </button>
      )}
      {ordering && b && (
        <OrderSheet shopId={b.id} shopName={b.name_en} lines={lines} total={total}
          onClose={() => setOrdering(false)} onDone={() => setCart({})} />
      )}
    </div>
  );
}

type Line = { p: Storefront["products"][number]; qty: number };

function OrderSheet({ shopId, shopName, lines, total, onClose, onDone }: {
  shopId: string; shopName: string; lines: Line[]; total: number; onClose: () => void; onDone: () => void;
}) {
  const [name, setName] = useState(() => localStorage.getItem("liwa-name") ?? "");
  const [phone, setPhone] = useState(() => localStorage.getItem("liwa-phone") ?? "");
  const [channel, setChannel] = useState<"whatsapp" | "pickup">("whatsapp");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<OrderResult | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const r = await placeOrder(shopId, { customer_name: name.trim(), customer_phone: phone.trim(), channel,
        items: lines.map((l) => ({ product_id: l.p.id, qty: l.qty })) });
      try { localStorage.setItem("liwa-name", name.trim()); localStorage.setItem("liwa-phone", phone.trim()); } catch { /* storage blocked */ }
      setDone(r); onDone();
    } catch (err) {
      setError(err instanceof ApiError && err.code !== "VALIDATION_ERROR" ? err.message : "Check your name and phone number (e.g. 050 123 4567).");
    } finally { setBusy(false); }
  }

  return (
    <div className="sheet-wrap" role="dialog" aria-label={`Order from ${shopName}`}>
      <button type="button" className="sheet-scrim" onClick={onClose} aria-label="Close" />
      <div className="sheet">
        <span className="sheet-grip" aria-hidden="true" />
        {done ? (
          <div className="sheet-done">
            <p className="v-kicker">Order placed</p>
            <h3 className="v-h">Thank you!</h3>
            <p>{shopName} has your order <b>{done.reference}</b> for <b>{aed(done.total_aed)}</b>.
              {channel === "pickup" ? " Show the reference when you collect it." : done.whatsapp_url ? " Send it to them on WhatsApp to arrange delivery." : " They'll contact you to arrange it."}</p>
            {done.whatsapp_url && channel === "whatsapp" && (
              <a className="btn btn--wa" href={done.whatsapp_url} target="_blank" rel="noreferrer">Send on WhatsApp</a>
            )}
            <button type="button" className="btn btn--ghost" onClick={onClose}>Done</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h3 className="sheet-title">Your order from {shopName}</h3>
            <ul className="sheet-lines">
              {lines.map((l) => <li key={l.p.id}><span>{l.qty} × {l.p.name_en}</span><b>{aed(l.qty * parseFloat(l.p.price_aed))}</b></li>)}
              <li className="sheet-total"><span>Total</span><b>{aed(total)}</b></li>
            </ul>
            <div className="seg" role="radiogroup" aria-label="How to get it">
              <button type="button" role="radio" aria-checked={channel === "whatsapp"} className={channel === "whatsapp" ? "on" : ""} onClick={() => setChannel("whatsapp")}>Delivery via WhatsApp</button>
              <button type="button" role="radio" aria-checked={channel === "pickup"} className={channel === "pickup" ? "on" : ""} onClick={() => setChannel("pickup")}>Pick up</button>
            </div>
            <label className="field"><span>Your name</span><input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={100} autoComplete="name" /></label>
            <label className="field"><span>Phone</span><input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" placeholder="050 123 4567" autoComplete="tel" /></label>
            {error && <p className="sheet-error">{error}</p>}
            <button type="submit" className="btn" disabled={busy}>{busy ? "Placing your order…" : `Place order · ${aed(total)}`}</button>
          </form>
        )}
      </div>
    </div>
  );
}

export function MapPinIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.3" fill="currentColor" />
    </svg>
  );
}
