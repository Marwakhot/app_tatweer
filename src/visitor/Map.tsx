import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ApiError, getCalendar, getProducers, type CalEvent, type Passport, type ProducerCard } from "../api";
import { Dune, EventPin, LandmarkArt, Palm, ShopPin, type Landmark } from "./MapArt";
import { aed, areaName, categoryName, dayMonth, eventTypeName, longDate, shopPhoto, timeOf } from "./labels";

// The Al Dhafra map: a toy-like 3D island of the region (CSS 3D: a tilted land slab with sand cliffs, the sea along the
// north coast, Delma Island off it) with a landmark for each town, and a pin for every maker (Explore) and every event
// (What's on) the API has. It is a prototype, not a survey map: the API keeps no map position for the public, so each
// pin sits around its town (its `area`), always in the same spot, and an event sits next to the maker hosting it.
// Drag to move, pinch or scroll (or the buttons) to zoom, turn it a quarter at a time. A pin opens a card that leads
// to the shop or the event. Other tabs open the map on one shop or event (`focus`).

export type MapFocus = { kind: "shop" | "event"; id: string; n: number };
type Props = { passport: Passport | null; focus: MapFocus | null; onOpenShop: (id: string) => void; onOpenEvent: (id: string) => void };
type Filter = "all" | "shops" | "events" | "stamped";
type Sel = { kind: "shop" | "event"; id: string };

const W = 600; // the map's own units; the land fits in 600 x 600
/** How many pixels one map unit is drawn at: the map is drawn big so towns, pins and names have room between them.
 * styles/map.css sizes the world to W * S (1020px). */
const S = 1.7;
const LAND = "M38 176 L62 150 L84 162 L104 140 L128 158 L160 150 L186 166 L214 152 L246 160 L270 146 L300 162 L334 150 L362 166 L398 152 L430 160 L462 142 L494 156 L526 146 L566 158 L578 214 L570 262 L584 312 L572 368 L580 420 L556 470 L534 520 L494 548 L452 538 L414 560 L370 548 L330 566 L290 546 L248 556 L206 532 L168 538 L128 506 L92 494 L70 452 L48 420 L56 372 L36 330 L46 280 L30 232 Z";
const ISLAND = "M136 62 L154 46 L180 44 L200 54 L206 74 L194 92 L170 98 L148 92 L134 78 Z";
const ISLAND_Z = -9;

// each town: where it is, its landmark, and the ring around it where its pins go (angles in degrees, 0 = east, 90 = south)
const TOWNS: { area: string; x: number; y: number; art?: Landmark; a: [number, number]; r: [number, number]; z?: number }[] = [
  { area: "sila", x: 86, y: 196, art: "lighthouse", a: [-10, 110], r: [30, 62] },
  { area: "delma", x: 170, y: 70, art: "dhow", a: [0, 360], r: [14, 24], z: ISLAND_Z },
  { area: "ruwais", x: 206, y: 206, art: "refinery", a: [0, 180], r: [34, 66] },
  { area: "mirfa", x: 404, y: 198, art: "barjeel", a: [0, 180], r: [34, 68] },
  { area: "ghayathi", x: 232, y: 312, art: "watertower", a: [0, 360], r: [36, 70] },
  { area: "madinat_zayed", x: 392, y: 338, art: "mosque", a: [0, 360], r: [38, 74] },
  { area: "liwa", x: 400, y: 470, art: "fort", a: [0, 360], r: [38, 76] },
  { area: "other", x: 506, y: 290, a: [0, 360], r: [0, 60] },
];
const townOf = (area: string | null) => TOWNS.find((t) => t.area === area) ?? TOWNS[TOWNS.length - 1];

const ROADS = [
  "M70 196 C130 206 160 192 206 204 S330 212 404 198 S520 192 572 204",
  "M206 204 C214 240 222 272 232 312", "M232 312 C292 330 332 330 392 338", "M404 198 C388 248 398 290 392 338",
  "M392 338 C382 398 410 432 400 470", "M286 498 C338 472 376 466 400 470 S482 482 534 466", "M392 338 C460 338 520 326 576 306",
];
const PALMS: [number, number][] = [[300, 488], [322, 478], [352, 470], [374, 486], [430, 482], [456, 474], [484, 482], [510, 470], [338, 498], [470, 496],
  [370, 350], [414, 320], [426, 206], [380, 214], [258, 322], [60, 214], [184, 82], [156, 58], [214, 330]];
const DUNES: [number, number, boolean?][] = [[452, 528, true], [526, 404], [140, 420], [212, 476], [486, 248], [118, 318], [300, 402], [560, 360], [96, 460], [270, 540], [250, 410]];

const CAT_COLOR: Record<string, string> = {
  farm: "#3f9b4f", date_grower: "#8a4b1f", food: "#e2563b", crafts: "#2f7fc1", family_business: "#c2478f", tour_guide: "#e39a17", experience: "#6b4fd0",
};

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; }

/** Where each pin goes: a spot on its town's ring, the same every time, moved on if it would sit on another pin. */
function layout(shops: ProducerCard[], events: CalEvent[]) {
  const pos = new Map<string, { x: number; y: number; z: number }>();
  const taken: { x: number; y: number }[] = [];
  const free = (x: number, y: number) => taken.every((p) => Math.hypot(p.x - x, p.y - y) > 22);
  const place = (key: string, near: (salt: number) => { x: number; y: number; z: number }) => {
    let p = near(0);
    for (let s = 1; s < 40 && !free(p.x, p.y); s++) p = near(s);
    taken.push(p); pos.set(key, p);
  };
  const onRing = (key: string, area: string | null) => (salt: number) => {
    const t = townOf(area), u = hash(key + salt), v = hash(salt + key + "r");
    const ang = ((t.a[0] + u * (t.a[1] - t.a[0])) * Math.PI) / 180, r = t.r[0] + v * (t.r[1] - t.r[0]);
    return { x: t.x + Math.cos(ang) * r, y: t.y + Math.sin(ang) * r, z: t.z ?? 0 };
  };
  for (const s of shops) place(`shop:${s.id}`, onRing(s.id, s.area));
  for (const e of events) {
    const host = pos.get(`shop:${e.host.id}`);
    place(`event:${e.id}`, host
      ? (salt) => { const a = hash(e.id + salt) * Math.PI * 2; return { x: host.x + Math.cos(a) * 24, y: host.y + Math.sin(a) * 24, z: host.z }; }
      : onRing(e.id, e.area));
  }
  return pos;
}

export default function DhafraMap({ passport, focus, onOpenShop, onOpenEvent }: Props) {
  const [shops, setShops] = useState<ProducerCard[] | null>(null);
  const [events, setEvents] = useState<CalEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [sel, setSel] = useState<Sel | null>(null);
  const [rz, setRz] = useState(-32);
  const [near, setNear] = useState(false); // zoomed in far enough to show the pins' names

  useEffect(() => {
    let live = true;
    setError(null);
    Promise.all([getProducers({}), getCalendar({})])
      .then(([p, c]) => { if (live) { setShops(p.items); setEvents(c.items); } })
      .catch((e: ApiError) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [retry]);

  const stamped = useMemo(() => new Set((passport?.producers ?? []).filter((p) => p.followed_via === "stamp" || p.stamped_at).map((p) => p.id)), [passport]);
  const pos = useMemo(() => layout(shops ?? [], events ?? []), [shops, events]);
  // palms and dunes never stand on a pin, so nothing hides one
  const clear = useCallback((x: number, y: number, r: number) => [...pos.values()].every((p) => Math.hypot(p.x - x, p.y - y) > r), [pos]);

  // ---------------------------------------------------------------- the camera: pan (px, py) and zoom (z), set straight on the DOM
  const view = useRef<HTMLDivElement>(null), cam = useRef<HTMLDivElement>(null);
  const c = useRef({ z: 1, px: 0, py: 0 });
  const apply = useCallback((animate = false) => {
    const el = cam.current; if (!el) return;
    const { z, px, py } = c.current;
    el.style.transition = animate ? "transform .7s cubic-bezier(.3, .8, .3, 1)" : "none";
    el.style.transform = `translate(${px}px, ${py}px) scale(${z})`;
    el.style.setProperty("--pin", String(0.75 / Math.sqrt(z)));
    setNear(z > .95);
  }, []);
  const size = () => { const v = view.current!; return { w: v.offsetWidth, h: v.offsetHeight, k: v.getBoundingClientRect().width / v.offsetWidth || 1 }; };
  const fit = useCallback((animate = false) => {
    const { w } = size();
    c.current = { z: Math.max(.34, w / 1000), px: 0, py: 0 };
    apply(animate);
  }, [apply]);
  useLayoutEffect(() => { fit(); }, [fit]);

  const clamp = () => {
    const { w, h } = size(), s = c.current, lim = (n: number) => Math.max(n * .6, 620 * s.z);
    s.px = Math.max(-lim(w), Math.min(lim(w), s.px)); s.py = Math.max(-lim(h), Math.min(lim(h), s.py));
  };
  /** Zoom to z2 keeping the point m (in the map box) where it is. */
  const zoomAt = useCallback((mx: number, my: number, z2: number, animate = false) => {
    const { w, h } = size(), s = c.current;
    z2 = Math.max(.3, Math.min(3, z2));
    s.px = mx - w / 2 - (z2 * (mx - w / 2 - s.px)) / s.z;
    s.py = my - h / 2 - (z2 * (my - h / 2 - s.py)) / s.z;
    s.z = z2; clamp(); apply(animate);
  }, [apply]);

  // dragging and pinching (pointer events), and the mouse wheel
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; mx: number; my: number } | null>(null);
  const moved = useRef(0), draggedAt = useRef(0);
  const local = (e: { clientX: number; clientY: number }) => {
    const r = view.current!.getBoundingClientRect(), k = size().k;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
  };
  const twoFinger = () => {
    const [a, b] = [...pts.current.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };
  const onDown = (e: React.PointerEvent) => {
    pts.current.set(e.pointerId, local(e));
    if (pts.current.size === 1) moved.current = 0;
    if (pts.current.size === 2) pinch.current = twoFinger();
  };
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const prev = pts.current.get(e.pointerId); if (!prev || !view.current) return;
      const p = local(e); pts.current.set(e.pointerId, p);
      if (pts.current.size === 1) {
        const dx = p.x - prev.x, dy = p.y - prev.y;
        moved.current += Math.abs(dx) + Math.abs(dy);
        if (moved.current > 6) draggedAt.current = Date.now();
        c.current.px += dx; c.current.py += dy; clamp(); apply();
      } else if (pts.current.size === 2 && pinch.current) {
        const now = twoFinger(), was = pinch.current;
        draggedAt.current = Date.now();
        c.current.px += now.mx - was.mx; c.current.py += now.my - was.my;
        zoomAt(now.mx, now.my, c.current.z * (now.d / (was.d || 1)));
        pinch.current = now;
      }
    };
    const up = (e: PointerEvent) => { pts.current.delete(e.pointerId); if (pts.current.size < 2) pinch.current = null; };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e);
      zoomAt(p.x, p.y, c.current.z * Math.exp(-e.deltaY * .0016));
    };
    const v = view.current;
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    v?.addEventListener("wheel", wheel, { passive: false });
    return () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      v?.removeEventListener("wheel", wheel);
    };
  }, [apply, zoomAt]);

  const zoomBy = (f: number) => { const { w, h } = size(); zoomAt(w / 2, h / 2, c.current.z * f, true); };

  /** Fly to a pin: zoom in and put it a little above the middle (the card sits below). */
  const flyTo = useCallback((key: string) => {
    const pin = cam.current?.querySelector<HTMLElement>(`[data-pin="${key}"]`);
    if (!pin || !view.current) return;
    const r = pin.getBoundingClientRect(), v = view.current.getBoundingClientRect(), { w, h, k } = size(), s = c.current;
    const cx = (r.left + r.width / 2 - v.left) / k, cy = (r.top + r.height / 2 - v.top) / k;
    const z2 = Math.max(s.z, 1.3), ty = h * .4;
    s.px = -z2 * (cx - w / 2 - s.px) / s.z;
    s.py = ty - h / 2 - z2 * (cy - h / 2 - s.py) / s.z;
    s.z = z2; apply(true);
  }, [apply]);

  // another tab asked to show a shop or an event: select it and fly there once its pin is on the map
  useEffect(() => {
    if (!focus || !shops || !events) return;
    setFilter("all");
    setSel({ kind: focus.kind, id: focus.id });
    const t = setTimeout(() => flyTo(`${focus.kind}:${focus.id}`), 80);
    return () => clearTimeout(t);
  }, [focus, shops, events, flyTo]);

  const pick = (s: Sel) => { if (Date.now() - draggedAt.current < 250) return; setSel(s); flyTo(`${s.kind}:${s.id}`); };

  const showShops = filter === "all" || filter === "shops" || filter === "stamped";
  const showEvents = filter === "all" || filter === "events";
  const selShop = sel?.kind === "shop" ? shops?.find((s) => s.id === sel.id) : undefined;
  const selEvent = sel?.kind === "event" ? events?.find((e) => e.id === sel.id) : undefined;

  return (
    <div className="mp">
      <div className="mp-view" ref={view} onPointerDown={onDown}
        onClick={() => { if (Date.now() - draggedAt.current > 250) setSel(null); }}>
        <div className="mp-cam" ref={cam}>
          <div className="mp-world" style={{ "--rz": `${rz}deg` } as CSSProperties}>
            <svg className="mp-shadow" viewBox={`0 0 ${W} ${W}`} aria-hidden="true"><path d={LAND} /></svg>
            <Sea />
            <Slab path={ISLAND} top={ISLAND_Z} depth={8} />
            <Slab path={LAND} top={0} depth={11} />
            <Ground />

            {TOWNS.filter((t) => t.art).map((t) => (
              <At key={t.area} x={t.x} y={t.y} z={t.z}>
                <div className="mp-town"><LandmarkArt kind={t.art!} /><span className="mp-town-name">{areaName(t.area)}</span></div>
              </At>
            ))}
            {PALMS.map(([x, y], i) => clear(x, y, 16) && <At key={`p${i}`} x={x} y={y} z={y < 110 ? ISLAND_Z : 0}><Palm size={.55 + hash(`p${i}`) * .3} /></At>)}
            {DUNES.map(([x, y, big], i) => clear(x, y, big ? 40 : 26) && <At key={`d${i}`} x={x} y={y}><Dune big={big} /></At>)}

            {showShops && shops?.filter((s) => filter !== "stamped" || stamped.has(s.id)).map((s) => {
              const p = pos.get(`shop:${s.id}`)!, on = sel?.kind === "shop" && sel.id === s.id;
              return (
                <At key={s.id} x={p.x} y={p.y} z={p.z} pin={`shop:${s.id}`} on={on}>
                  <button type="button" className="mp-pin" aria-label={`${s.name_en}, ${categoryName(s.category)} in ${areaName(s.area)}`}
                    onClick={(e) => { e.stopPropagation(); pick({ kind: "shop", id: s.id }); }}>
                    <ShopPin color={CAT_COLOR[s.category] ?? "#777"} glyph={s.category} stamped={stamped.has(s.id)} />
                    {(near || on) && <span className="mp-pin-name">{s.name_en}</span>}
                  </button>
                </At>
              );
            })}
            {showEvents && events?.map((e) => {
              const p = pos.get(`event:${e.id}`)!, on = sel?.kind === "event" && sel.id === e.id;
              return (
                <At key={e.id} x={p.x} y={p.y} z={p.z} pin={`event:${e.id}`} on={on}>
                  <button type="button" className="mp-pin mp-pin--event" aria-label={`Event: ${e.title_en}, ${longDate(e.starts_at)}`}
                    onClick={(ev) => { ev.stopPropagation(); pick({ kind: "event", id: e.id }); }}>
                    <EventPin />
                    {(near || on) && <span className="mp-pin-name">{e.title_en}</span>}
                  </button>
                </At>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mp-top">
        <div className="mp-chips" role="tablist" aria-label="Show on the map">
          {([["all", "Everything"], ["shops", "Makers"], ["events", "Events"], ["stamped", "My stamps"]] as [Filter, string][]).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? "on" : ""}
              onClick={() => { setFilter(k); setSel(null); }}>{label}</button>
          ))}
        </div>
      </div>

      <div className="mp-ctl">
        <button type="button" onClick={() => zoomBy(1.4)} aria-label="Zoom in">+</button>
        <button type="button" onClick={() => zoomBy(1 / 1.4)} aria-label="Zoom out">−</button>
        <button type="button" onClick={() => setRz((r) => r + 90)} aria-label="Turn the map">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.1-5M19 4v4h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button type="button" onClick={() => { setRz(-32); setSel(null); fit(true); }} aria-label="Show all of Al Dhafra">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>

      {error ? <p className="mp-state">{error} <button type="button" onClick={() => setRetry((n) => n + 1)}>Try again</button></p>
        : !shops ? <p className="mp-state">Drawing Al Dhafra…</p>
        : !sel && <p className="mp-hint">{shops.length} makers · {events?.length ?? 0} events · drag, pinch, tap a pin</p>}

      {selShop && (
        <Card onClose={() => setSel(null)} img={<img src={shopPhoto(selShop.category, selShop.cover_url)} alt="" />}
          kicker={`${categoryName(selShop.category)} · ${areaName(selShop.area)}`} title={selShop.name_en}
          facts={[
            selShop.products.length ? `From ${aed(Math.min(...selShop.products.map((x) => parseFloat(x.price_aed))))}` : null,
            `${selShop.product_count} ${selShop.product_count === 1 ? "product" : "products"}`,
            selShop.rating_count ? `★ ${parseFloat(selShop.rating_avg).toFixed(1)}` : null,
            stamped.has(selShop.id) ? "Stamped" : null,
          ]}
          extra={(() => {
            const hosted = events?.filter((e) => e.host.id === selShop.id) ?? [];
            return hosted.length ? (
              <button type="button" className="mp-card-link" onClick={() => { setSel({ kind: "event", id: hosted[0].id }); flyTo(`event:${hosted[0].id}`); }}>
                Hosts {hosted.length === 1 ? hosted[0].title_en : `${hosted.length} events`} →
              </button>
            ) : null;
          })()}
          action="Open the shop" onAction={() => onOpenShop(selShop.id)} />
      )}
      {selEvent && (
        <Card onClose={() => setSel(null)}
          img={<span className="mp-card-date"><b>{dayMonth(selEvent.starts_at).day}</b>{dayMonth(selEvent.starts_at).month}</span>}
          kicker={`${eventTypeName(selEvent.type)} · ${areaName(selEvent.area)}`} title={selEvent.title_en}
          facts={[
            `${longDate(selEvent.starts_at)}, ${timeOf(selEvent.starts_at)}`,
            parseFloat(selEvent.your_price_aed) ? aed(selEvent.your_price_aed) : "Free",
            selEvent.my_booking?.status === "booked" ? "You're going" : selEvent.locked ? "Locked" : selEvent.seats_left === 0 ? "Full" : null,
          ]}
          extra={
            <button type="button" className="mp-card-link" onClick={() => { setSel({ kind: "shop", id: selEvent.host.id }); flyTo(`shop:${selEvent.host.id}`); }}>
              Hosted by {selEvent.host.name_en}{selEvent.location_text ? `, ${selEvent.location_text}` : ""} →
            </button>
          }
          action={selEvent.my_booking?.status === "booked" ? "See my ticket" : "See the ticket"} onAction={() => onOpenEvent(selEvent.id)} />
      )}
    </div>
  );
}

/** Something standing up on the map at (x, y): it turns with the camera so it always faces you. */
function At({ x, y, z = 0, pin, on, children }: { x: number; y: number; z?: number; pin?: string; on?: boolean; children: ReactNode }) {
  return (
    <div className={`mp-at${pin ? " mp-at--pin" : ""}${on ? " on" : ""}`} data-pin={pin} style={{ left: x * S, top: y * S, transform: `translateZ(${z + 1}px)` }}>
      <div className="mp-bb">{children}</div>
    </div>
  );
}

/** A piece of land: its top and, under it, the sand cliffs (copies of the outline, a little lower and darker each time). */
function Slab({ path, top, depth }: { path: string; top: number; depth: number }) {
  return (
    <>
      {Array.from({ length: depth }, (_, i) => {
        const t = i / Math.max(1, depth - 1);
        return (
          <svg key={i} className="mp-layer" viewBox={`0 0 ${W} ${W}`} aria-hidden="true" style={{ transform: `translateZ(${top - 3.2 * (depth - i)}px)` }}>
            <path d={path} fill={`rgb(${Math.round(166 + 58 * t)} ${Math.round(104 + 64 * t)} ${Math.round(48 + 40 * t)})`} />
            {i % 3 === 1 && <path d={path} fill="none" stroke="rgb(255 240 210 / .35)" strokeWidth="1" />}
          </svg>
        );
      })}
      <svg className="mp-layer" viewBox={`0 0 ${W} ${W}`} aria-hidden="true" style={{ transform: `translateZ(${top}px)` }}>
        <path d={path} fill="#f3cf8a" />
      </svg>
    </>
  );
}

function Sea() {
  return (
    <svg className="mp-layer mp-sea" viewBox={`0 0 ${W} ${W}`} aria-hidden="true" style={{ transform: "translateZ(-40px)" }}>
      <path d="M-50 -60 H650 V230 C560 250 480 236 400 248 S200 240 100 252 S-20 240 -50 250 Z" fill="#62c3c7" />
      {[[40, 20], [260, 30], [470, 60], [330, 100], [80, 110], [540, 10], [230, 120], [500, 120]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} q8 -6 16 0 t16 0`} fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".7" />
      ))}
    </svg>
  );
}

/** The top of the land: sand with wind ripples, the Liwa oasis, salt flats near the coast, and the roads. */
function Ground() {
  return (
    <svg className="mp-layer mp-ground" viewBox={`0 0 ${W} ${W}`} aria-hidden="true" style={{ transform: "translateZ(.5px)" }}>
      <defs><clipPath id="mp-land"><path d={LAND} /></clipPath></defs>
      <g clipPath="url(#mp-land)">
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M0 ${200 + i * 30} q40 -10 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0`} fill="none" stroke="#e7b86a" strokeWidth="2" opacity=".55" />
        ))}
        <ellipse cx="300" cy="214" rx="46" ry="12" fill="#fbf2df" /><ellipse cx="140" cy="226" rx="30" ry="9" fill="#fbf2df" />
        <ellipse cx="520" cy="210" rx="36" ry="10" fill="#fbf2df" />
        <path d="M276 508 C330 470 380 456 410 462 S500 472 548 452 L552 476 C500 496 450 488 410 486 S330 498 284 526 Z" fill="#a8cc62" />
        <circle cx="392" cy="338" r="34" fill="#efd6a8" /><circle cx="232" cy="312" r="26" fill="#efd6a8" />
        {ROADS.map((d, i) => <path key={i} d={d} fill="none" stroke="#fffaf0" strokeWidth="6" strokeLinecap="round" />)}
      </g>
    </svg>
  );
}

function Card({ img, kicker, title, facts, extra, action, onAction, onClose }: {
  img: ReactNode; kicker: string; title: string; facts: (string | null)[]; extra?: ReactNode; action: string; onAction: () => void; onClose: () => void;
}) {
  return (
    <div className="mp-card" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <button type="button" className="mp-card-x" onClick={onClose} aria-label="Close">×</button>
      <div className="mp-card-row">
        <span className="mp-card-img">{img}</span>
        <span className="mp-card-text">
          <span className="mp-card-kicker">{kicker}</span>
          <strong>{title}</strong>
          <span className="mp-card-facts">{facts.filter(Boolean).map((f) => <em key={f}>{f}</em>)}</span>
        </span>
      </div>
      {extra}
      <button type="button" className="mp-card-go" onClick={onAction}>{action}</button>
    </div>
  );
}
