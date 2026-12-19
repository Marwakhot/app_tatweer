import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { ApiError, DEMO, getPassport, stampPassport, startDemoPassport, type Passport as PassportData, type Producer } from "../api";
import { CameraIcon, PassportTabIcon } from "./art";
import Explore from "./Explore";
import DhafraMap, { type MapFocus } from "./Map";
import WhatsOn from "./WhatsOn";
import Passport, { spreadCount, spreadOf, stampedProducers } from "./Passport";
import Profile from "./Profile";
import Scanner from "./Scanner";
import StampDetails from "./StampDetails";
import CamelGuide from "../guide/CamelGuide";
import type { GuideCommand } from "../guide/brain";

// The visitor's side of the app, with three tabs: "Passport" (the passport, closed until tapped, and a camera button
// that scans a stall's QR code to stamp it), "Explore" (the makers and their shops), "What's on" (events and tickets)
// and "Map" (all of Al Dhafra in 3D, with every maker and event on it; shops and events open the map on themselves). Stamps come from the website's API, so a stall scanned here and
// one scanned with the phone's own camera on the website end up in the same passport.

type Tab = "passport" | "explore" | "whatson" | "map";
const TABS: [Tab, string][] = [["passport", "Passport"], ["explore", "Explore"], ["whatson", "What's on"], ["map", "Map"]];

export default function VisitorApp({ demo, onBack }: { demo: boolean; onBack: () => void }) {
  const [tab, setTab] = useState<Tab>("passport");
  const [inShop, setInShop] = useState(false);
  const [data, setData] = useState<PassportData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [spread, setSpread] = useState(0);
  const [turn, setTurn] = useState<"next" | "prev" | null>(null);
  const [picked, setPicked] = useState<Producer | null>(null);
  const [editing, setEditing] = useState(false);
  const [shopToOpen, setShopToOpen] = useState<string | null>(null);
  const [eventToOpen, setEventToOpen] = useState<string | null>(null);
  const [mapFocus, setMapFocus] = useState<MapFocus | null>(null);
  const showOnMap = useCallback((kind: MapFocus["kind"], id: string) => {
    setMapFocus((f) => ({ kind, id, n: (f?.n ?? 0) + 1 })); setInShop(false); setTab("map");
  }, []);
  // The camel guide presses the app's own buttons; these are the few things he asks for that have no button.
  const onGuide = useCallback((c: GuideCommand) => {
    if (c.kind === "shop") { setMapFocus(null); setShopToOpen(c.id); setTab("explore"); }
    else if (c.kind === "event") { setMapFocus(null); setEventToOpen(c.id); setTab("whatson"); }
    else showOnMap(c.kind === "mapShop" ? "shop" : "event", c.id);
  }, [showOnMap]);
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const swipedAt = useRef(0);
  const [fresh, setFresh] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const lastFailed = useRef({ code: "", at: 0 });

  const load = useCallback(() => {
    setLoadError(null);
    // In the demo, a first visit starts with a week of stamps and a few purchases, so levels, discounts, tickets and
    // the stamp details show straight away. An existing passport is kept as it is.
    (demo && DEMO ? startDemoPassport().catch(getPassport) : getPassport())
      .then(setData).catch((e: ApiError) => setLoadError(e.message));
  }, [demo]);
  useEffect(load, [load]);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { if (!fresh) return; const t = setTimeout(() => setFresh(null), 2600); return () => clearTimeout(t); }, [fresh]);

  const onCode = useCallback(async (code: string) => {
    if (busy) return;
    // the camera keeps seeing the same code: don't send one that just failed again straight away
    if (code && code === lastFailed.current.code && Date.now() - lastFailed.current.at < 4000) return;
    const fail = (msg: string) => { setScanError(msg); lastFailed.current = { code, at: Date.now() }; };
    if (!code) return fail("Couldn't find a QR code in that photo. Try a closer, sharper one.");
    if (!code.includes("liwa:s:")) return fail("That isn't a Liwa stall code. Scan the QR code on the stall's screen.");
    setBusy(true); setScanError(null);
    try {
      const res = await stampPassport(code);
      setData(res.passport);
      const index = stampedProducers(res.passport).findIndex((p) => p.id === res.business_id);
      setScanning(false);
      setOpen(true);
      setTurn(null);
      setSpread(Math.max(0, spreadOf(index)));
      setFresh(res.new ? res.business_id : null);
      setToast(res.new ? `Stamped! ${res.business_name_en}` : `Already stamped: ${res.business_name_en}`);
    } catch (e) {
      fail(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }, [busy]);

  const stamps = data?.stamps ?? 0, spreads = spreadCount(stampedProducers(data).length);
  const go = useCallback((dir: 1 | -1) => {
    setSpread((s) => {
      const n = Math.min(spreads - 1, Math.max(0, s + dir));
      if (n !== s) setTurn(dir > 0 ? "next" : "prev");
      return n;
    });
  }, [spreads]);

  // The open passport turns its pages with a swipe (left for the next pages) or the arrow keys.
  useEffect(() => {
    if (!open || tab !== "passport" || picked || editing || scanning) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, tab, picked, editing, scanning, go]);
  const swipeHandlers = !open ? {} : {
    onPointerDown: (e: PointerEvent) => { swipe.current = { x: e.clientX, y: e.clientY, moved: false }; },
    onPointerMove: (e: PointerEvent) => {
      const s = swipe.current;
      if (s && !s.moved && Math.abs(e.clientX - s.x) > 12 && Math.abs(e.clientX - s.x) > Math.abs(e.clientY - s.y)) s.moved = true;
    },
    onPointerUp: (e: PointerEvent) => {
      const s = swipe.current;
      swipe.current = null;
      if (!s?.moved) return;
      swipedAt.current = Date.now();
      if (Math.abs(e.clientX - s.x) > 40) go(e.clientX < s.x ? 1 : -1);
    },
    onPointerCancel: () => { swipe.current = null; },
    // a swipe that ends on a stamp is not a tap on it
    onClickCapture: (e: MouseEvent) => { if (Date.now() - swipedAt.current < 350) { e.stopPropagation(); e.preventDefault(); } },
  };
  const pct = (t: { discount_percent: string }) => Math.round(parseFloat(t.discount_percent));
  const progress = !data ? null
    : data.next_tier ? `${data.next_tier.min_stamps - stamps} more ${data.next_tier.min_stamps - stamps === 1 ? "stamp" : "stamps"} to ${data.next_tier.name_en}${pct(data.next_tier) ? ` · ${pct(data.next_tier)}% off events` : ""}`
    : data.tier ? `${data.tier.name_en} · ${pct(data.tier)}% off events` : null;

  return (
    <div className="visitor">
      {!(tab === "explore" && inShop) && <header className="v-top">
        <button type="button" className="v-back" onClick={onBack} aria-label={demo ? "Leave the demo" : "Log out"}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="v-title">
          <h1>{tab === "passport" ? "Your passport" : tab === "explore" ? "Explore" : tab === "map" ? "Al Dhafra" : "What's on"}</h1>
          <p>{data ? `${stamps} ${stamps === 1 ? "stamp" : "stamps"}${data.tier ? ` · ${data.tier.name_en}` : ""}` : loadError ? "Offline" : "Opening…"}</p>
        </div>
        {tab === "passport" && data?.holder ? (
          <button type="button" className="v-me" onClick={() => setEditing(true)} aria-label="Your profile">
            {data.holder.photo ? <img src={data.holder.photo} alt="" /> : <span>{initials(data.holder.display_name)}</span>}
          </button>
        ) : <span />}
      </header>}

      {tab === "passport" && (
        <main className="v-main" {...swipeHandlers}>
          <Passport data={data} open={open} spread={spread} turn={turn} fresh={fresh} onOpen={() => setOpen(true)}
            onStamp={setPicked} onProfile={() => setEditing(true)} />

          <div className="v-below">
            {loadError ? (
              <p className="v-note v-note--error">{loadError} <button type="button" onClick={load}>Try again</button></p>
            ) : open ? (
              <>
                <div className="v-pager">
                  <button type="button" onClick={() => go(-1)} disabled={spread === 0} aria-label="Previous pages"><Chevron flip /></button>
                  <span className="v-dots" aria-label={`Pages ${spread * 2 + 1} and ${spread * 2 + 2} of ${spreads * 2}`}>
                    {Array.from({ length: spreads }, (_, i) => <i key={i} className={i === spread ? "on" : undefined} />)}
                  </span>
                  <button type="button" onClick={() => go(1)} disabled={spread >= spreads - 1} aria-label="Next pages"><Chevron /></button>
                </div>
                <button type="button" className="v-closebook" onClick={() => { setOpen(false); setSpread(0); setTurn(null); }}>Close passport</button>
              </>
            ) : (
              <p className="v-note">Tap your passport to open it.</p>
            )}
            {progress && !loadError && !open && <p className="v-progress">{progress}</p>}
          </div>
        </main>
      )}
      {tab === "explore" && <div className="v-scroll"><Explore key={shopToOpen ?? "list"} initialShop={shopToOpen} onSaved={load} onShop={setInShop}
        onMap={(id) => showOnMap("shop", id)} /></div>}
      {tab === "whatson" && <div className="v-scroll"><WhatsOn key={eventToOpen ?? "list"} initialEvent={eventToOpen} onBooked={load}
        onMap={(id) => showOnMap("event", id)} /></div>}
      {tab === "map" && <DhafraMap passport={data} focus={mapFocus}
        onOpenShop={(id) => { setShopToOpen(id); setTab("explore"); }}
        onOpenEvent={(id) => { setEventToOpen(id); setTab("whatson"); }} />}

      {tab === "passport" && (
        <button type="button" className="v-cam" onClick={() => { setScanError(null); setScanning(true); }} aria-label="Scan a stall's QR code">
          <CameraIcon />
        </button>
      )}

      <nav className="v-tabs" aria-label="Visitor">
        {TABS.map(([k, label]) => (
          <button key={k} type="button" className={`v-tab${tab === k ? " v-tab--on" : ""}`} aria-current={tab === k ? "page" : undefined}
            onClick={() => { setShopToOpen(null); setEventToOpen(null); setMapFocus(null); setTab(k); }}>
            {k === "passport" ? <PassportTabIcon /> : k === "explore" ? <ExploreIcon /> : k === "map" ? <MapIcon /> : <CalendarIcon />}<span>{label}</span>
          </button>
        ))}
      </nav>

      <CamelGuide tab={tab} blocked={scanning || !!picked || editing} onCommand={onGuide} />

      {scanning && <Scanner busy={busy} error={scanError} onCode={onCode} onClose={() => setScanning(false)} />}
      {picked && <StampDetails producer={picked} onClose={() => setPicked(null)}
        onVisit={(id) => { setPicked(null); setShopToOpen(id); setTab("explore"); }} />}
      {editing && <Profile data={data} onClose={() => setEditing(false)}
        onSaved={(p) => { setData(p); setEditing(false); setToast("Profile saved"); }} />}
      {toast && <div className="v-toast" role="status">{toast}</div>}
    </div>
  );
}

function Chevron({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

function ExploreIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M4 9.5 L5.5 5 H18.5 L20 9.5 M4 9.5 H20 M4 9.5 C4 11 5 12 6.7 12 S9.3 11 9.3 9.5 C9.3 11 10.3 12 12 12 S14.7 11 14.7 9.5 C14.7 11 15.7 12 17.3 12 S20 11 20 9.5 M5.5 12 V19 H18.5 V12 M10 19 V15 H14 V19"
        fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.9" />
      <path d="M4 10 H20 M8.5 3.5 V7 M15.5 3.5 V7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="9" cy="14.5" r="1.3" fill="currentColor" /><circle cx="15" cy="14.5" r="1.3" fill="currentColor" />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2Z M9 4.5v13 M15 6.5v13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
