import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { ApiError, type CalEvent, type Passport, type ProducerCard } from "../api";
import { AGENT_NAME, STARTERS, orderCard, think, type Card, type Memory, type Reply } from "./agent";
import { CardView, type Act } from "./cards";

// Abood's tab. He stands in the middle of the page on a patch of sand and talks to the visitor: his latest words in a
// speech bubble above him, and when there is something to book or order, a card that slides up while he steps back
// to make room. He wanders about when he's idle, turns round in 3D, gets bigger as he comes forward, hops when he's
// tapped and walks to wherever the visitor taps on the sand. The whole conversation (and everything he booked or
// ordered) is kept behind the button in the top right corner. The tab stays mounted, so all of it survives switching
// to other tabs.

type Props = { active: boolean; passport: Passport | null; onChanged: () => void };
type Entry = { id: number; from: "me" | "abood" | "done"; text: string; at: number };
type Said = { id: number; text: string; card?: Card; chips?: string[] };

let nextId = 1;
const LEGS = [[36.14, 61.57], [54.46, 62.69], [68.81, 62.54], [84.16, 63.06]];
const H = 230, W = Math.round(H * 1010 / 1340);          // his size when he's right at the front
const QUIPS = ["Hehe, that tickles!", "Yalla! What shall we do?", "I know every stall in Liwa. Ask me anything!", "Careful, I'm a very important camel.",
  "Did you know camels can go a week without water? I prefer karak.", "Want me to book you something fun?"];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const time = (t: number) => new Date(t).toLocaleTimeString("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit" });

export default function Abood({ active, passport, onChanged }: Props) {
  const [said, setSaid] = useState<Said | null>(null);
  const [typed, setTyped] = useState(0);
  const [quip, setQuip] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [you, setYou] = useState<string | null>(null);
  const [history, setHistory] = useState<Entry[]>([]);
  const [histOpen, setHistOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [hop, setHop] = useState(0);
  const mem = useRef<Memory>({ producers: null, lastEvents: [], lastQty: null });
  const name = passport?.holder?.display_name ?? (() => { try { return localStorage.getItem("liwa-name") ?? ""; } catch { return ""; } })();

  const log = useCallback((from: Entry["from"], text: string) => setHistory((h) => [...h, { id: nextId++, from, text, at: Date.now() }]), []);

  /** He says something: it types out in his bubble, and goes in the history. */
  const speak = useCallback((r: Reply) => {
    setQuip(null);
    setSaid({ id: nextId++, text: r.say, card: r.card, chips: r.chips });
    setTyped(0);
    setCardOpen(!!r.card);
    setHop((h) => h + 1);
    log("abood", r.say);
  }, [log]);

  // the first time the tab opens he says hello
  useEffect(() => {
    if (!active || said) return;
    const first = name ? name.split(" ")[0] : "";
    speak({ say: `Marhaba${first ? ` ${first}` : ""}! I'm ${AGENT_NAME}, your camel agent. Tell me what you'd like and I'll do it for you: book an event, order from the makers, sort out your tickets.`, chips: STARTERS });
  }, [active, name, said, speak]);

  // typing out his words
  const words = quip ?? said?.text ?? "";
  useEffect(() => {
    if (calm()) { setTyped(words.length); return; }
    setTyped(0);
    const t = setInterval(() => setTyped((n) => { if (n >= words.length) { clearInterval(t); return n; } return n + 2; }), 22);
    return () => clearInterval(t);
  }, [words]);

  const ask = useCallback(async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setInput(""); setYou(q); log("me", q);
    setCardOpen(false); setQuip(null);
    setBusy("Let me see");
    try {
      const [r] = await Promise.all([think(q, passport, mem.current), new Promise((ok) => setTimeout(ok, calm() ? 0 : 650))]);
      speak(r);
    } catch (err) {
      speak({ say: err instanceof ApiError ? `Something went wrong on my side: ${err.message}` : "I can't reach the festival right now. Check your connection and try again.", chips: [q] });
    } finally { setBusy(null); }
  }, [busy, log, passport, speak]);

  const act: Act = {
    book: (e: CalEvent, qty: number) => {
      log("me", `Book ${e.title_en}`);
      speak({ say: `${e.title_en}. Check the details and I'll book it.`, card: { kind: "book", event: e, qty: Math.min(qty, e.seats_left ?? qty) || 1 } });
    },
    order: async (shop: ProducerCard, product: string, qty: number) => {
      log("me", `Order ${product}`);
      setCardOpen(false); setBusy("Opening the shop");
      try { speak({ say: `${product} from ${shop.name_en}. Check the order and I'll send it.`, card: await orderCard(shop, product, qty) }); }
      catch { speak({ say: "I couldn't open that shop just now. Try again in a moment." }); }
      finally { setBusy(null); }
    },
  };
  const done = useCallback((line: string) => {
    log("done", line); onChanged();
    setQuip(line.startsWith("Cancelled") ? "Done, I've cancelled it." : line.startsWith("Booked") ? "All booked! Your code is on the ticket." : "Order sent! The maker will be in touch.");
    setHop((h) => h + 1);
  }, [log, onChanged]);

  const submit = (e: FormEvent) => { e.preventDefault(); ask(input); };
  const shown = words.slice(0, typed);
  const chips = !busy && !cardOpen && !quip ? said?.chips : undefined;

  return (
    <section className="ab" hidden={!active} aria-label={`${AGENT_NAME}, your camel agent`}>
      <Stage active={active} busy={!!busy} back={cardOpen} hop={hop} onPoke={() => { setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]); setHop((h) => h + 1); }}>
        {(tail) => (
          <div className={`ab-bubble${busy ? " ab-bubble--busy" : ""}`} style={{ ["--tail" as string]: `${tail}px` }} role="status" aria-live="polite"
            onClick={() => setTyped(words.length)}>
            {busy ? <p className="ab-thinking">{busy}<i /><i /><i /></p> : <p aria-label={words}>{shown}<span className="ab-caret" hidden={typed >= words.length} /></p>}
          </div>
        )}
      </Stage>

      <button type="button" className="ab-hist-btn" onClick={() => setHistOpen(true)} aria-label={`Conversation history, ${history.length} messages`}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="M8 8h8M8 11.5h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        {history.length > 0 && <span>{history.length > 99 ? "99+" : history.length}</span>}
      </button>

      {said?.card && cardOpen && (
        <div className="ab-panel" key={said.id}>
          <button type="button" className="ab-panel-x" onClick={() => setCardOpen(false)} aria-label="Close">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
          </button>
          <CardView card={said.card} name={name} act={act} done={done} close={() => setCardOpen(false)} />
        </div>
      )}
      {said?.card && !cardOpen && !busy && <button type="button" className="ab-reopen" onClick={() => setCardOpen(true)}>Show {said.card.kind === "book" || said.card.kind === "order" ? "the details" : "the list"} again</button>}

      <div className="ab-foot">
        {you && !cardOpen && <p className="ab-you" key={you}>You: {you}</p>}
        {chips && <div className="ab-chips">{chips.map((c) => <button key={c} type="button" onClick={() => ask(c)}>{c}</button>)}</div>}
        <form className="ab-dock" onSubmit={submit}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Talk to ${AGENT_NAME}…`} aria-label={`Message ${AGENT_NAME}`} maxLength={240} enterKeyHint="send" />
          <button type="submit" disabled={!input.trim() || !!busy} aria-label="Send">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </form>
      </div>

      {histOpen && <History entries={history} onClose={() => setHistOpen(false)} />}
    </section>
  );
}

// ------------------------------------------------------------------ the stage he walks about on

type StageProps = { active: boolean; busy: boolean; back: boolean; hop: number; onPoke: () => void; children: (tail: number) => ReactNode };

function Stage({ active, busy, back, hop, onPoke, children }: StageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const actor = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [tail, setTail] = useState(0);
  const [facing, setFacing] = useState<"left" | "right">("left");
  const [walking, setWalking] = useState(false);
  // where he is: x across the sand (0..1) and depth (0 at the back, 1 at the front)
  const pos = useRef({ x: .5, d: .55 });
  const goal = useRef<{ x: number; d: number } | null>(null);
  const restUntil = useRef(0);
  const mode = useRef({ busy, back }); mode.current = { busy, back };

  // where he stands on screen for a spot on the sand
  const place = useCallback(() => {
    const el = stage.current, a = actor.current;
    if (!el || !a) return 0;
    const w = el.clientWidth, h = el.clientHeight;
    // the front edge of the sand is just above the text box and suggestions
    const foot = el.parentElement?.querySelector<HTMLElement>(".ab-foot");
    const near = Math.min(h * .88, (foot ? foot.offsetTop + (foot.querySelector<HTMLElement>(".ab-chips, .ab-you, .ab-dock")?.offsetTop ?? 0) : h) - 16);
    const far = Math.min(near - 60, h * (mode.current.back ? .4 : .5));
    const { x, d } = pos.current;
    const s = .6 + .4 * d;
    const m = (W * s) / 2 + 6;
    const px = m + x * (w - 2 * m), py = far + d * (near - far);
    a.style.transform = `translate(${px - W / 2}px, ${py - H}px) scale(${s})`;
    a.style.zIndex = String(10 + Math.round(d * 10));
    return px;
  }, []);

  // the loop: walk towards a goal, rest a while, pick another spot
  useEffect(() => {
    if (!active) return;
    let raf = 0, last = performance.now(), lastTail = -1;
    const tick = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const { busy: b, back: bk } = mode.current;
      if (bk) goal.current = { x: .2, d: 0 };
      else if (b) goal.current = goal.current ?? { x: .5, d: .6 };
      else if (!goal.current && now > restUntil.current && !calm()) goal.current = { x: .12 + Math.random() * .76, d: .2 + Math.random() * .8 };
      const g = goal.current;
      if (g) {
        const dx = g.x - pos.current.x, dd = g.d - pos.current.d, dist = Math.hypot(dx, dd * .7);
        const step = (calm() ? 10 : .19) * dt;
        if (dist <= step) {
          pos.current = { ...g }; goal.current = null; setWalking(false);
          restUntil.current = now + 2500 + Math.random() * 4000;
          if (!bk) setFacing((f) => (Math.abs(pos.current.x - .5) > .15 ? (pos.current.x > .5 ? "left" : "right") : f));
        } else {
          pos.current = { x: pos.current.x + (dx / dist) * step, d: pos.current.d + ((dd * .7) / dist) * step / .7 };
          if (Math.abs(dx) > .01) setFacing(dx < 0 ? "left" : "right");
          setWalking(true);
        }
      }
      const px = place();
      const bb = bubble.current?.getBoundingClientRect(), sr = stage.current?.getBoundingClientRect();
      if (bb && sr) {
        const k = sr.width / (stage.current!.clientWidth || 1);
        const t = Math.round(Math.max(28, Math.min(bb.width / k - 28, px - (bb.left - sr.left) / k)));
        if (t !== lastTail) { lastTail = t; setTail(t); }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, place]);

  // tap the sand and he walks there
  const onSand = (e: RPointerEvent<HTMLDivElement>) => {
    if (mode.current.back || mode.current.busy || (e.target as HTMLElement).closest(".ab-poke, .ab-bubble")) return;
    const el = stage.current!, r = el.getBoundingClientRect(), k = r.width / el.clientWidth;
    const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k, h = el.clientHeight, w = el.clientWidth;
    if (y < h * .45) return;
    goal.current = { x: Math.max(0, Math.min(1, (x - W * .4) / (w - W * .8))), d: Math.max(0, Math.min(1, (y - h * .5) / (h * .36))) };
  };

  return (
    <div ref={stage} className={`ab-stage${back ? " ab-stage--back" : ""}`} onPointerDown={onSand}>
      <span className="ab-sun" aria-hidden="true" />
      <span className="ab-dune ab-dune--far" aria-hidden="true" />
      <span className="ab-dune ab-dune--near" aria-hidden="true" />
      <span className="ab-ground" aria-hidden="true" />
      <div ref={bubble} className="ab-bubble-slot">{children(tail)}</div>
      <div ref={actor} className={`ab-actor${walking ? " ab-actor--walk" : ""}${busy ? " ab-actor--busy" : ""}`} style={{ width: W, height: H }}>
        <span className="ab-shadow" aria-hidden="true" />
        <button type="button" className="ab-poke" onClick={() => { setFacing((f) => (f === "left" ? "right" : "left")); onPoke(); }} aria-label={`Pat ${AGENT_NAME}`}>
          <span className={`ab-turn${facing === "right" ? " ab-turn--right" : ""}`}>
            <span className="ab-rig" key={hop}>
              {LEGS.map(([x, y], i) => <img key={i} className={`ab-leg ab-leg${i + 1}`} src={`/img/abood/camel-leg${i + 1}.webp`} alt="" draggable={false} style={{ transformOrigin: `${x}% ${y}%` }} />)}
              <img className="ab-body" src="/img/abood/camel-body.webp" alt="" draggable={false} />
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ the history, behind the corner button

function History({ entries, onClose }: { entries: Entry[]; onClose: () => void }) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="ab-hist" role="dialog" aria-label={`Your conversation with ${AGENT_NAME}`}>
      <button type="button" className="ab-hist-scrim" onClick={onClose} aria-label="Close" />
      <div className="ab-hist-sheet">
        <header>
          <img src="/img/abood/camel-face.webp" alt="" />
          <span><strong>Your chat with {AGENT_NAME}</strong><small>Everything you asked, and everything he did</small></span>
          <button type="button" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
        </header>
        <div ref={list} className="ab-hist-list">
          {entries.length === 0 && <p className="ab-hist-empty">Nothing yet. Say hello to {AGENT_NAME}!</p>}
          {entries.map((e) => (
            <div key={e.id} className={`ab-h ab-h--${e.from}`}>
              {e.from === "done" && <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              <p>{e.text}</p>
              <time>{time(e.at)}</time>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
