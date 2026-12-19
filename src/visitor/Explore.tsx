import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ApiError, getProducers, saveProducer, type ProducerCard } from "../api";
import { CATEGORIES, aed, areaName, categoryName, shopPhoto } from "./labels";
import Shop from "./Shop";

// Explore: the makers of Al Dhafra (the businesses approved by the organiser), searchable by name or by what they
// sell ("dates", "honey"). A card opens the shop: its products, its stories, and ordering.

type Props = { initialShop?: string | null; onSaved: () => void; onShop: (open: boolean) => void; onMap: (id: string) => void };

export default function Explore({ initialShop, onSaved, onShop, onMap }: Props) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [items, setItems] = useState<ProducerCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(initialShop ?? null);   // a stamp's "Visit the shop" opens one
  const [retry, setRetry] = useState(0);
  useEffect(() => { onShop(!!open); }, [open, onShop]);

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      setError(null);
      getProducers({ q: q.trim() || undefined, category: category || undefined })
        .then((r) => { if (live) setItems(r.items); })
        .catch((e: ApiError) => { if (live) setError(e.message); });
    }, q ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [q, category, retry]);

  async function toggleSave(p: ProducerCard) {
    setItems((list) => list?.map((x) => (x.id === p.id ? { ...x, saved: !p.saved } : x)) ?? null);
    const r = await saveProducer(p.id, !p.saved).catch(() => null);
    if (!r?.ok) setItems((list) => list?.map((x) => (x.id === p.id ? { ...x, saved: p.saved } : x)) ?? null);
    else onSaved();
  }

  // the carousel: which card is in the middle, kept in step with the scroll
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => { setAt(0); track.current?.scrollTo({ left: 0 }); }, [items]);
  const onScroll = () => {
    const el = track.current, card = el?.querySelector<HTMLElement>(".xc-card");
    if (!el || !card) return;
    setAt(Math.round(el.scrollLeft / (card.offsetWidth + 14)));
  };
  const go = (i: number) => {
    const el = track.current, card = el?.querySelector<HTMLElement>(".xc-card");
    if (el && card) el.scrollTo({ left: i * (card.offsetWidth + 14), behavior: "smooth" });
  };

  // opening a shop: the card itself grows, slowly, until its colour fills the whole screen, then the shop is there
  const [grow, setGrow] = useState<{ id: string; i: number; box: CSSProperties; host: HTMLElement; big: boolean } | null>(null);
  const openShop = (id: string, i: number) => {
    const card = track.current?.children[i] as HTMLElement | undefined, host = card?.closest<HTMLElement>(".visitor");
    if (!card || !host || matchMedia("(prefers-reduced-motion: reduce)").matches) { setOpen(id); return; }
    const c = card.getBoundingClientRect(), h = host.getBoundingClientRect(), k = h.width / host.offsetWidth || 1;
    setGrow({ id, i, host, big: false, box: { left: (c.left - h.left) / k, top: (c.top - h.top) / k, width: c.width / k, height: c.height / k } });
  };
  useLayoutEffect(() => {
    if (!grow || grow.big) return;
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setGrow((g) => g && { ...g, big: true })));
    return () => cancelAnimationFrame(r);
  }, [grow]);
  useEffect(() => {
    if (!grow?.big) return;
    const t = setTimeout(() => { setOpen(grow.id); setTimeout(() => setGrow(null), 260); }, 640);
    return () => clearTimeout(t);
  }, [grow?.big, grow?.id]);
  const growLayer = grow && createPortal(
    <div className={`xc-grow${grow.big ? " big" : ""}${open ? " done" : ""}`} aria-hidden="true"
      style={{ ...(grow.big ? {} : grow.box), background: grad(grow.i) }}>
      <span className="xc-name">{items?.[grow.i]?.name_en}</span>
    </div>, grow.host);

  if (open) {
    const i = items?.findIndex((x) => x.id === open) ?? -1;
    return <>{growLayer}<Shop id={open} color={shopColor(Math.max(0, i))} onBack={() => { setOpen(null); setRetry((n) => n + 1); }} onMap={() => onMap(open)} /></>;
  }

  const cur = items?.[Math.min(at, (items?.length ?? 1) - 1)];
  const fromPrice = (p: ProducerCard) => p.products.length ? Math.min(...p.products.map((x) => parseFloat(x.price_aed))) : null;

  return (
    <div className="v-page xc-page">
      {growLayer}
      <div className="v-page-head">
        <p className="v-kicker">Explore</p>
        <h2 className="v-h xc-h">Makers of Al Dhafra</h2>
        <label className="v-search">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <input type="search" placeholder="Dates, honey, pottery…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the makers" />
        </label>
        <div className="v-chips" role="tablist" aria-label="Kind of maker">
          {[["", "All"] as [string, string], ...CATEGORIES].map(([k, label]) => (
            <button key={k || "all"} type="button" role="tab" aria-selected={category === k}
              className={`v-chip${category === k ? " v-chip--on" : ""}`} onClick={() => setCategory(k)}>{label}</button>
          ))}
        </div>
      </div>

      {error ? <p className="v-state v-state--error">{error} <button type="button" onClick={() => setRetry((n) => n + 1)}>Try again</button></p>
        : !items ? <p className="v-state">Finding the makers…</p>
        : items.length === 0 ? <p className="v-state">No makers match that yet. Try another word.</p>
        : (
          <div className="xc">
            <div className="xc-track" ref={track} onScroll={onScroll}>
              {items.map((p, i) => {
                const from = fromPrice(p);
                return (
                  <button key={p.id} type="button" className={`xc-card${i === at ? " on" : ""}${grow?.id === p.id ? " gone" : ""}`} style={{ background: grad(i) }}
                    onClick={() => (i === at ? openShop(p.id, i) : go(i))} aria-label={i === at ? `Open ${p.name_en}` : `Show ${p.name_en}`}>
                    <span className="xc-text">
                      <span className="xc-cat">{categoryName(p.category)}</span>
                      <span className="xc-name">{p.name_en}</span>
                      <span className="xc-bottom">
                        <span className="xc-area">{areaName(p.area)}<br />{p.product_count} {p.product_count === 1 ? "product" : "products"}</span>
                        <span className="xc-from"><small>{from != null ? "From" : "Products"}</small><b>{from != null ? aed(from) : "Soon"}</b></span>
                      </span>
                    </span>
                    <img className="xc-photo" src={shopPhoto(p.category, p.cover_url)} alt="" loading="lazy" />
                  </button>
                );
              })}
            </div>
            <div className="xc-nav">
              <button type="button" onClick={() => go(at - 1)} disabled={at <= 0} aria-label="Previous maker"><Chev flip /></button>
              <span>{Math.min(at + 1, items.length)} / {items.length}</span>
              <button type="button" onClick={() => go(at + 1)} disabled={at >= items.length - 1} aria-label="Next maker"><Chev /></button>
            </div>
            {cur && (
              <div className="xc-info">
                <span className="xc-info-row">
                  <button type="button" className="xc-open" onClick={() => openShop(cur.id, items.indexOf(cur))}>See the shop</button>
                  <button type="button" className={`xc-save${cur.saved ? " xc-save--on" : ""}`} onClick={() => toggleSave(cur)}
                    aria-pressed={cur.saved} aria-label={cur.saved ? `Remove ${cur.name_en} from saved` : `Save ${cur.name_en}`}>
                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" fill={cur.saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
                  </button>
                </span>
              </div>
            )}
          </div>
        )}
    </div>
  );
}

/** Each maker's card colour (a soft two-tone gradient), in turn along the carousel; their shop page takes it too. */
const SHOP_COLORS: [string, string][] = [
  ["#ffe3bf", "#f5a85a"], ["#cdf3e4", "#4fbf98"], ["#d6e8ff", "#6da6f0"],
  ["#ffd9e4", "#ef7f9f"], ["#fff2b3", "#f0c43f"], ["#e9e0ff", "#a88cf2"],
];
export const shopColor = (i: number) => SHOP_COLORS[i % SHOP_COLORS.length];
const grad = (i: number) => `linear-gradient(165deg, ${shopColor(i)[0]}, ${shopColor(i)[1]})`;

function Chev({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
