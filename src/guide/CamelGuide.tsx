import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { getCalendar, getProducers } from "../api";
import { GUIDE_NAME, STARTERS, TAB_ORDER, answer, type Chip, type GuideCommand, type Knowledge, type Reply, type Route, type Tab, type Target } from "./brain";

// The camel guide. His face sits in a bubble at the bottom right of the visitor's screen. Tap it and he climbs out
// and asks what you're after. He stays down at the bottom of the screen: he takes a few steps towards each button that
// gets you there and sends a little cursor flying from his nose to press it (tabs, filters, the camera), so the visitor
// sees where things are. Afterwards he walks back into his bubble.
//
// He draws over the visitor screen (pointer events only on himself, his bubble and his chat), and sits under the
// app's sheets and the scanner, which cover him.

type Props = {
  tab: Tab;
  /** A sheet, the scanner or the profile is open: he goes home and keeps out of the way. */
  blocked: boolean;
  onCommand: (c: GuideCommand) => void;
};

type Msg = { id: number; from: "me" | "camel"; text: string; chips?: Chip[] };
type Mode = "home" | "chat" | "walking" | "arrived";
type Spot = { x: number; y: number };   // where his feet are, in the screen's own pixels

const W = 128, H = Math.round(128 * 1340 / 1010);          // the camel's size on screen
const NOSE = { x: .24, y: .21 };                            // where his nose is in the picture (facing left)
const LEGS = [[36.14, 61.57], [54.46, 62.69], [68.81, 62.54], [84.16, 63.06]];   // each leg's hip, % of the picture
const SPEED = 105;                                          // px per second when walking
const STROLL = 140;                                         // the furthest he walks from his bubble
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, calm() ? Math.min(ms, 60) : ms));

let nextId = 1;

export default function CamelGuide({ tab, blocked, onCommand }: Props) {
  const [mode, setMode] = useState<Mode>("home");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [facing, setFacing] = useState<"left" | "right">("left");
  const [gait, setGait] = useState<"" | "walk" | "hop" | "poke" | "hello">("");
  const [bubble, setBubble] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [panelBottom, setPanelBottom] = useState(260);

  const layer = useRef<HTMLDivElement>(null);
  const camel = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const trail = useRef<SVGSVGElement>(null);
  const home = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const at = useRef<Spot>({ x: 0, y: 0 });
  const run = useRef(0);                       // bumped to cancel a walk in progress
  const know = useRef<Knowledge | null>(null);
  const tabRef = useRef(tab); tabRef.current = tab;

  // ---------------------------------------------------------------- measuring

  const frame = useCallback(() => {
    const el = layer.current!;
    const r = el.getBoundingClientRect();
    return { r, k: r.width / el.offsetWidth || 1, w: el.offsetWidth, h: el.offsetHeight };
  }, []);
  const local = useCallback((el: Element) => {
    const { r, k } = frame(), t = el.getBoundingClientRect();
    return { x: (t.left - r.left) / k, y: (t.top - r.top) / k, w: t.width / k, h: t.height / k };
  }, [frame]);
  /** Where he stands when he is out of his bubble: just above it, feet on the bubble's bottom line. */
  const stage = useCallback((): Spot => {
    const b = home.current ? local(home.current) : { x: frame().w - 70, y: frame().h - 140, w: 60, h: 60 };
    return { x: Math.min(frame().w - W / 2 - 4, b.x + b.w / 2 - 20), y: b.y + b.h };
  }, [frame, local]);

  const place = useCallback((s: Spot, scale = 1) => {
    at.current = s;
    camel.current!.style.transform = `translate(${s.x - W / 2}px, ${s.y - H}px) scale(${scale})`;
  }, []);

  // ---------------------------------------------------------------- moving

  const move = useCallback(async (to: Spot, how: "walk" | "hop" = "walk") => {
    const from = { ...at.current };
    const dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy);
    if (dist < 2) { place(to); return; }
    if (Math.abs(dx) > 4) setFacing(dx < 0 ? "left" : "right");
    const hop = how === "hop" || Math.abs(dy) > 40;
    setGait(hop ? "hop" : "walk");
    const t = (s: Spot, lift = 0) => `translate(${s.x - W / 2}px, ${s.y - H - lift}px)`;
    const duration = calm() ? 1 : Math.max(hop ? 620 : 520, (dist / SPEED) * 1000);
    const frames = hop
      ? [{ transform: t(from) }, { transform: t({ x: from.x + dx / 2, y: Math.min(from.y, to.y) }, 70 + Math.abs(dy) * .1), offset: .5 }, { transform: t(to) }]
      : [{ transform: t(from) }, { transform: t(to) }];
    const a = camel.current!.animate(frames, { duration, easing: hop ? "cubic-bezier(.45,0,.4,1)" : "cubic-bezier(.42,.05,.58,.95)", fill: "forwards" });
    await a.finished.catch(() => {});
    place(to); a.cancel();
    setGait("");
  }, [place]);

  /** A few steps along the bottom towards an element (never up the page), turning to face it. */
  const turnTo = useCallback(async (el: HTMLElement) => {
    const s = stage(), b = local(el), cx = b.x + b.w / 2;
    const left = cx < at.current.x;
    const reach = (left ? .5 - NOSE.x : NOSE.x - .5) * W;          // from his middle to his nose
    const x = Math.max(Math.max(W / 2 + 2, s.x - STROLL), Math.min(s.x, cx + reach));
    if (Math.abs(at.current.x - x) > 6) await move({ x, y: at.current.y });
    setFacing(cx < at.current.x ? "left" : "right");
    await wait(220);
  }, [local, move, stage]);

  /** Where his nose is now. */
  const nose = useCallback(() => {
    const { x, y } = at.current, f = facing === "left" ? NOSE.x : 1 - NOSE.x;
    return { x: x - W / 2 + f * W, y: y - H + NOSE.y * H };
  }, [facing]);

  /** The cursor flies from his nose along a dotted arc to the element and clicks it. */
  const point = useCallback(async (el: HTMLElement, from: { x: number; y: number }, ticket: number) => {
    const c = cursor.current, svg = trail.current;
    if (!c || !svg) return;
    const b = local(el), to = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const ctrl = { x: (from.x + to.x) / 2 + (to.y < from.y ? -40 : 0), y: Math.min(from.y, to.y) - Math.min(120, 40 + dist * .25) };
    const at_ = (t: number) => ({ x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * ctrl.x + t * t * to.x, y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * ctrl.y + t * t * to.y });
    const pos = (p: { x: number; y: number }, sc = 1) => `translate(${p.x}px, ${p.y}px) scale(${sc})`;
    const duration = calm() ? 1 : Math.min(1150, 520 + dist * 1.1);
    const frames: Keyframe[] = [{ transform: pos(from, .2), opacity: 0, offset: 0 }];
    for (let k = 1; k <= 16; k++) { const t = k / 16; frames.push({ transform: pos(at_(t), t < .1 ? .6 + t * 4 : 1), opacity: 1, offset: t }); }
    // a dotted trail that appears behind the cursor as it flies
    svg.replaceChildren();
    svg.getAnimations({ subtree: true }).forEach((x) => x.cancel());
    svg.style.opacity = "1";
    const dots = Math.max(4, Math.round(dist / 11));
    for (let k = 1; k < dots - 1; k++) {
      const t = k / dots, p = at_(t), dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", `${p.x}`); dot.setAttribute("cy", `${p.y}`); dot.setAttribute("r", "2.4");
      svg.appendChild(dot);
      dot.animate([{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1)" }],
        { duration: calm() ? 1 : 180, delay: calm() ? 0 : t * duration * .95, fill: "backwards", easing: "ease-out" });
    }
    const fly = c.animate(frames, { duration, easing: "cubic-bezier(.35,0,.25,1)", fill: "forwards" });
    await fly.finished.catch(() => {});
    if (run.current !== ticket) return;
    const press = c.animate([{ transform: pos(to) }, { transform: pos(to, .72), offset: .4 }, { transform: pos(to) }], { duration: calm() ? 1 : 300, fill: "forwards" });
    fly.cancel();
    await wait(110);
    ripple(el);
    await press.finished.catch(() => {});
    c.animate([{ transform: pos(to), opacity: 1 }, { transform: pos({ x: to.x + 6, y: to.y + 8 }, .5), opacity: 0 }], { duration: calm() ? 1 : 380, delay: 180, fill: "forwards" });
    svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm() ? 1 : 420, delay: 120, fill: "forwards" });
  }, [local]);

  const ripple = useCallback((el: HTMLElement) => {
    const b = local(el), ring = document.createElement("span");
    ring.className = "cg-ring";
    Object.assign(ring.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
    layer.current!.appendChild(ring);
    setTimeout(() => ring.remove(), 900);
  }, [local]);

  // ---------------------------------------------------------------- finding what to press

  const find = useCallback(async (to: Target, ticket: number): Promise<HTMLElement | null> => {
    const root = layer.current!.parentElement!;
    for (let i = 0; i < 24 && run.current === ticket; i++) {
      let el: HTMLElement | null = null;
      if ("tab" in to) el = root.querySelectorAll<HTMLElement>(".v-tabs .v-tab")[TAB_ORDER.indexOf(to.tab)] ?? null;
      else {
        const all = [...root.querySelectorAll<HTMLElement>(to.sel)];
        el = (to.text ? all.find((e) => e.textContent?.trim().toLowerCase() === to.text!.toLowerCase()) : all[0]) ?? null;
      }
      if (el && el.offsetParent !== null) return el;
      await wait(80);
    }
    return null;
  }, []);
  const isOn = (el: HTMLElement) => el.matches(".on, .v-chip--on, .v-tab--on, [aria-selected='true'], [aria-current='page'], :disabled");

  // ---------------------------------------------------------------- the conversation

  const say = useCallback((text: string, chips?: Chip[]) => setMsgs((m) => [...m, { id: nextId++, from: "camel", text, chips }]), []);

  const goHome = useCallback(async () => {
    const ticket = ++run.current;
    setBubble(null);
    setMode("walking");
    await move(stage());
    if (run.current !== ticket) return;
    const a = camel.current!.animate([{ transform: camel.current!.style.transform, opacity: 1 },
      { transform: `${camel.current!.style.transform} scale(.2)`, opacity: 0 }], { duration: calm() ? 1 : 320, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" });
    await a.finished.catch(() => {});
    a.cancel();
    if (run.current === ticket) setMode("home");
  }, [move, stage]);

  const follow = useCallback(async (route: Route, opening: string) => {
    const ticket = ++run.current;
    setMode("walking");
    setBubble(opening);
    await wait(700);
    for (const step of route.steps) {
      if (run.current !== ticket) return;
      const el = step.to ? await find(step.to, ticket) : null;
      if (run.current !== ticket) return;
      if (el && step.unlessOn && isOn(el)) continue;      // already chosen: nothing to press
      if (el) {
        setBubble(null);
        const view = el.closest(".v-scroll");
        if (view) {
          const v = view.getBoundingClientRect(), r = el.getBoundingClientRect();
          if (r.top < v.top + 40 || r.bottom > v.bottom - 120) { el.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }); await wait(450); }
        }
        await turnTo(el);
        if (run.current !== ticket) return;
        setGait("poke");                                  // a nod as he sends the cursor off
        const from = nose();
        await wait(180);
        await point(el, from, ticket);
        if (run.current !== ticket) return;
        if (step.then === "press") el.click();
        await wait(200);
        setGait("");
      }
      if (step.then !== "press") onCommand(step.then);
      await wait(380);
    }
    if (run.current !== ticket) return;
    // his bubble moves up over a card at the bottom (the map's, the shop's order bar): he hops up with it so he
    // doesn't stand in front of its buttons; then he tells them where they are
    await wait(250);
    const ledge = stage().y;
    if (Math.abs(at.current.y - ledge) > 6) await move({ x: at.current.x, y: ledge }, "hop");
    if (run.current !== ticket) return;
    setBubble(route.arrive);
    setMode("arrived");
    setGait("hello");
    setTimeout(() => setGait((g) => (g === "hello" ? "" : g)), 900);
  }, [find, move, nose, onCommand, point, stage, turnTo]);

  const respond = useCallback((reply: Reply, delay = 450) => {
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      say(reply.say, reply.chips);
      if (reply.home) setTimeout(goHome, 900);
      else if (reply.route) { const r = reply.route; setTimeout(() => follow(r, reply.say), 650); }
    }, calm() ? 0 : delay);
  }, [follow, goHome, say]);

  const ask = useCallback((text: string) => {
    const q = text.trim();
    if (!q) return;
    setMsgs((m) => [...m, { id: nextId++, from: "me", text: q }]);
    setInput("");
    respond(answer(q, know.current, tabRef.current));
  }, [respond]);

  const pick = useCallback((c: Chip) => {
    setMsgs((m) => [...m, { id: nextId++, from: "me", text: c.label }]);
    if (c.route) respond({ say: c.say ?? "Follow me!", route: c.route }, 250);
    else ask(c.ask ?? c.label);
  }, [ask, respond]);

  // ---------------------------------------------------------------- opening and closing

  const comeOut = useCallback(async () => {
    if (mode !== "home") return;
    ++run.current;
    setHint(false);
    try { sessionStorage.setItem("cg-met", "1"); } catch { /* private mode */ }
    if (!know.current) {
      Promise.allSettled([getProducers({}), getCalendar({})]).then(([p, c]) => {
        know.current = { producers: p.status === "fulfilled" ? p.value.items : [], events: c.status === "fulfilled" ? c.value.items : [] };
      });
    }
    const s = stage();
    setFacing("left");
    setMode("chat");
    requestAnimationFrame(() => {
      if (!camel.current) return;
      place(s);
      setPanelBottom(frame().h - (s.y - H * .96) + 10);
      camel.current.animate([{ transform: `translate(${s.x - W / 2}px, ${s.y - H}px) scale(.2)`, opacity: 0 },
        { transform: `translate(${s.x - W / 2}px, ${s.y - H - 26}px) scale(1.06)`, opacity: 1, offset: .6 },
        { transform: `translate(${s.x - W / 2}px, ${s.y - H}px) scale(1)`, opacity: 1 }], { duration: calm() ? 1 : 520, easing: "cubic-bezier(.3,1.4,.5,1)" });
      setGait("hello");
      setTimeout(() => setGait((g) => (g === "hello" ? "" : g)), 900);
    });
    if (!msgs.length) {
      setTyping(true);
      setTimeout(() => { setTyping(false); say(`Marhaba! I'm ${GUIDE_NAME}, your camel guide. Where would you like to go? Ask me, and I'll walk you there.`, STARTERS); }, calm() ? 0 : 600);
    }
  }, [frame, mode, msgs.length, place, say, stage]);

  // back to the chat after a walk: he strolls back to his spot under it
  const askMore = useCallback(async () => {
    const ticket = ++run.current;
    setBubble(null);
    setMode("walking");
    const s = stage();
    await move(s);
    if (run.current !== ticket) return;
    setFacing("left");
    setPanelBottom(frame().h - (s.y - H * .96) + 10);
    setMode("chat");
    say("What else can I help you find?", STARTERS);
  }, [frame, move, say, stage]);

  // a sheet or the scanner opened over everything: he goes straight home
  useEffect(() => {
    if (!blocked || mode === "home") return;
    ++run.current;
    setBubble(null); setGait(""); setMode("home");
  }, [blocked, mode]);

  // after showing the way he waits a while, then wanders home by himself
  useEffect(() => {
    if (mode !== "arrived") return;
    const t = setTimeout(goHome, 9000);
    return () => clearTimeout(t);
  }, [mode, goHome]);

  // first visit: he says hello from his bubble
  useEffect(() => {
    let met = false;
    try { met = !!sessionStorage.getItem("cg-met"); } catch { /* private mode */ }
    if (met) return;
    const a = setTimeout(() => setHint(true), 1800), b = setTimeout(() => setHint(false), 7500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: calm() ? "auto" : "smooth" }); }, [msgs, typing]);
  useEffect(() => {
    if (mode !== "chat") return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") goHome(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, goHome]);

  const submit = (e: FormEvent) => { e.preventDefault(); ask(input); };
  const out = mode !== "home";
  const right = at.current.x > (layer.current?.offsetWidth ?? 393) / 2;
  const last = msgs[msgs.length - 1];

  return (
    <div ref={layer} className={`cg${blocked ? " cg--blocked" : ""}`}>
      <button ref={home} type="button" className={`cg-home${out ? " cg-home--empty" : ""}`} onClick={comeOut}
        aria-label={`Ask ${GUIDE_NAME}, your camel guide`} aria-expanded={mode === "chat"} tabIndex={out ? -1 : 0}>
        <span className="cg-home-disc" aria-hidden="true" />
        <img className="cg-home-face" src="/img/guide/camel-face.webp" alt="" draggable={false} />
        <span className="cg-home-dots" aria-hidden="true"><i /><i /><i /></span>
      </button>
      {hint && !out && <button type="button" className="cg-hint" onClick={comeOut}>Need a hand? Ask me!</button>}

      {mode === "chat" && (
        <section className="cg-panel" role="dialog" aria-label={`Chat with ${GUIDE_NAME}`} style={{ bottom: panelBottom }}>
          <header className="cg-head">
            <span className="cg-head-face" aria-hidden="true"><img src="/img/guide/camel-face.webp" alt="" /></span>
            <span className="cg-head-name"><strong>{GUIDE_NAME}</strong><span>Your camel guide · I'll walk you there</span></span>
            <button type="button" className="cg-x" onClick={goHome} aria-label="Close">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
            </button>
          </header>
          <div ref={list} className="cg-msgs" aria-live="polite">
            {msgs.map((m) => (
              <div key={m.id} className={`cg-msg cg-msg--${m.from}`}>
                <p>{m.text}</p>
                {m.chips && m === last && !typing && (
                  <div className="cg-chips">{m.chips.map((c) => <button key={c.label} type="button" onClick={() => pick(c)}>{c.label}</button>)}</div>
                )}
              </div>
            ))}
            {typing && <div className="cg-msg cg-msg--camel cg-typing" aria-label={`${GUIDE_NAME} is typing`}><i /><i /><i /></div>}
          </div>
          <form className="cg-form" onSubmit={submit}>
            <input ref={field} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask me where to go…" aria-label={`Ask ${GUIDE_NAME}`} maxLength={200} enterKeyHint="send" />
            <button type="submit" disabled={!input.trim()} aria-label="Send">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </form>
        </section>
      )}

      {out && (
        <>
          <svg ref={trail} className="cg-trail" aria-hidden="true" />
          <div ref={cursor} className="cg-cursor" aria-hidden="true">
            <svg viewBox="0 0 28 32" width="28" height="32"><path d="M3 2.5 L3 25 L9 19.5 L13 28.5 L17.2 26.6 L13.3 17.8 L21.5 17.5 Z" fill="#fff3dc" stroke="#2a1a12" strokeWidth="2.2" strokeLinejoin="round" /></svg>
          </div>
        </>
      )}
      {out && (
        <div ref={camel} className={`cg-camel${gait ? ` cg--${gait}` : ""}`} style={{ width: W, height: H }}>
          <span className="cg-shadow" aria-hidden="true" />
          <div className={`cg-turn${facing === "right" ? " cg-turn--right" : ""}`}>
            <div className="cg-rig">
              {LEGS.map(([x, y], i) => (
                <img key={i} className={`cg-leg cg-leg${i + 1}`} src={`/img/guide/camel-leg${i + 1}.webp`} alt="" draggable={false}
                  style={{ transformOrigin: `${x}% ${y}%` }} />
              ))}
              <img className="cg-body" src="/img/guide/camel-body.webp" alt="" draggable={false} />
            </div>
          </div>
          {mode === "chat" && <button type="button" className="cg-pat" onClick={() => setGait("hello")} aria-label={`Pat ${GUIDE_NAME}`} />}
          {bubble && (
            <div className={`cg-bubble${right ? " cg-bubble--right" : ""}`} role="status">
              <p>{bubble}</p>
              {mode === "arrived" && (
                <span className="cg-bubble-acts">
                  <button type="button" onClick={askMore}>Ask something else</button>
                  <button type="button" onClick={goHome}>Thanks!</button>
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
