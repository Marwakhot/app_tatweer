import { useEffect, useRef } from "react";
import { DATA, DH, DW } from "./drawing";
import { startMusic, type Music } from "./music";

// Intro, ported from the website's web/intro.js: on a plain black screen, a man leading a camel appears pixel by pixel,
// at random, in tiny white dashes. Then the picture comes apart in a vortex: from the middle outwards the pixels spiral
// away on a dot grid, faster and wider as they go, and fly out past every edge and corner. A hole opens in the black
// screen behind them, so the app comes up as they leave.
//
// The timeline and the motion are the website's. What changed for the phone: everything is measured from the phone
// screen (not the browser window), the drawing sits much smaller in the middle, and the vortex's pixel distances
// (drift, spiral, dot grid, hole edge) are scaled to the screen's size so the swirl has the same shape as on the site.

// Timeline, in seconds.
const BUILD = 0.3, BUILD_LEN = 2.9, POP = 0.22;           // every pixel appears at a random moment in 0.3s..3.2s
const LEAVE = 3.8, LEAVE_LEN = 1.3;                       // pixels let go between 3.8s and 5.1s, the middle first...
const OUT = 1.7;                                          // ...and each is off the screen within 1.7s of letting go
const END = LEAVE + LEAVE_LEN + OUT + 0.1;
const SPIN = 2.2;
const SITE_DIAGONAL = Math.hypot(1440, 900);              // the desktop screen the website's numbers were tuned on

const c01 = (t: number) => Math.min(Math.max(t, 0), 1);
const smooth = (t: number) => t * t * (3 - 2 * t);

// ---------- the pixels ----------
// Each run is cut into short pieces of at most 3 units: those are the "pixels" that appear and swirl away.
const CX = DW / 2, CY = DH / 2;
const pixels = (() => {
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const px: number[] = [], py: number[] = [], pw: number[] = [];
  for (const row of DATA.split("|")) {
    const [ys, list] = row.split(":"), y = +ys;
    for (const r of list.split(" ")) {
      const [x, len] = r.split(",").map(Number), n = Math.ceil(len / 3), w = len / n;
      for (let i = 0; i < n; i++) { px.push(x + i * w); py.push(y); pw.push(w); }
    }
  }
  const N = px.length;
  const born = new Float32Array(N), leave = new Float32Array(N), kick = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    born[i] = BUILD + rand() * (BUILD_LEN - POP);
    // the vortex starts in the middle of the picture and eats outwards, with a ragged edge
    const d = Math.hypot((px[i] + pw[i] / 2 - CX) / CX, (py[i] - CY) / CX);
    leave[i] = LEAVE + LEAVE_LEN * c01(0.85 * Math.min(d, 1) + 0.15 * rand());
    kick[i] = 0.8 + 0.4 * rand();                         // a little variety in speed, so the arms are not too neat
  }
  return { N, px, py, pw, born, leave, kick };
})();

type Props = {
  /** The pixels have started to swirl away: the app should come up behind them. */
  onOpen: () => void;
  /** The intro is over and can be removed. */
  onDone: () => void;
};

export default function Intro({ onOpen, onDone }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onOpen, onDone });
  cb.current = { onOpen, onDone };

  useEffect(() => {
    const root = rootRef.current!, cv = canvasRef.current!, ctx = cv.getContext("2d")!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { cb.current.onOpen(); cb.current.onDone(); return; }
    const { N, px, py, pw, born, leave, kick } = pixels;

    let W = 0, H = 0, DPR = 1, U = 1;
    function size() {
      W = root.clientWidth; H = root.clientHeight;
      const shown = root.getBoundingClientRect().width / (W || 1);   // the phone frame may be scaled down on screen
      DPR = Math.min((devicePixelRatio || 1) * shown, 2);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      U = Math.hypot(W, H) / SITE_DIAGONAL;                           // pixel distances shrink with the screen
    }
    // How big the drawing sits in the middle of the screen: much smaller than on the website.
    const restScale = () => Math.min((W * 0.6) / DW, (H * 0.32) / DH);

    // ---------- the vortex ----------
    // Each pixel spirals out from the centre of the screen: its distance grows, slowly at first and then fast, and it
    // turns by an angle that grows with the log of the distance travelled, so pixels near the middle wind round the most.
    // Pixels let go from the middle outwards, so together they draw spiral arms. Once moving they sit on a square dot
    // grid, which gives the swirl its dotted, pixel-screen look.
    let opened = false, last = 0;
    let music: Music | null = null;
    function draw(t: number) {
      const dt = Math.min(Math.max(t - last, 0), 0.1); last = t;
      const k = restScale(), x0 = W / 2, y0 = H / 2, reach = Math.hypot(W, H) * 0.62;
      const GRID = Math.max(4, Math.round(8 * U * 1.25)), drift = 40 * U, curl = 70 * U;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (t < LEAVE) ctx.clearRect(0, 0, cv.width, cv.height);
      else {                                                // fade the last frames instead of wiping them: dotted trails
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.6, dt * 60)})`;
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.fillStyle = "#fffaf0";
      const hy = 1.08;                                       // a hair taller than a unit so rows never show seams
      const dot = Math.max(2.5, Math.min(4, k * 2.2));

      for (let i = 0; i < N; i++) {
        const hx = x0 + (px[i] - CX) * k, hyy = y0 + (py[i] - CY) * k;
        const tau = t - leave[i];
        if (tau < 0) {                                      // still part of the picture
          const p = c01((t - born[i]) / POP);
          if (p <= 0) continue;
          const pop = 1 + 0.6 * (1 - p), w = pw[i] * k * pop, h = hy * k * pop;   // a new pixel flashes in slightly bigger
          ctx.globalAlpha = Math.min(1, p * 1.4);
          ctx.fillRect(hx - (w - pw[i] * k) / 2, hyy - (h - hy * k) / 2, w, h);
          continue;
        }
        const f = tau / OUT;
        if (f >= 1) continue;
        const dx = hx - x0, dy = hyy - y0, r0 = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx);
        const grow = reach * Math.pow(f * kick[i], 2.2) + drift * tau;
        const r = r0 + grow, a = a0 + SPIN * Math.log(1 + grow / curl);
        let x = x0 + r * Math.cos(a), y = y0 + r * Math.sin(a);
        if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
        const m = smooth(c01(tau / 0.18));                  // the dash shrinks into a square dot as it lets go
        if (tau > 0.1) { x = Math.round(x / GRID) * GRID; y = Math.round(y / GRID) * GRID; }
        const w = pw[i] * k + (dot - pw[i] * k) * m, h = hy * k + (dot - hy * k) * m;
        ctx.globalAlpha = 1 - 0.35 * f;
        ctx.fillRect(x - w / 2, y - h / 2, w, h);
      }
      ctx.globalAlpha = 1;

      if (t >= LEAVE) {
        // the hole in the black screen follows the swirl out, until it clears the corners
        const open = smooth(c01((t - LEAVE - 0.35) / (LEAVE_LEN + OUT - 0.6)));
        const feather = Math.max(60, 140 * U * 1.6);
        root.style.setProperty("--feather", `${feather.toFixed(1)}px`);
        root.style.setProperty("--hole", `${(open * (Math.hypot(W, H) / 2 + feather + 40)).toFixed(1)}px`);
        if (!opened) {                                      // the app comes up behind the swirl, logo and all
          opened = true; root.classList.add("opening"); cb.current.onOpen();
          music?.fade(3);
        }
      }
    }

    // ---------- clock ----------
    const QS = new URLSearchParams(location.search);       // testing only: ?introAt=4 starts mid-way, add &introFreeze to hold still
    const AT = Math.max(0, parseFloat(QS.get("introAt") || "") || 0), FREEZE = QS.has("introFreeze");
    let start: number | null = null, raf = 0, stopTimer = 0;
    function frame(now: number) {
      if (start === null) { start = now - AT * 1000; last = AT; }
      const t = FREEZE ? AT : (now - start) / 1000;
      draw(t);
      if (t < END || FREEZE) raf = requestAnimationFrame(frame);
      else { const m = music; music = null; if (m) stopTimer = window.setTimeout(() => m.stop(), 2500); cb.current.onDone(); }
    }
    const ro = new ResizeObserver(size);
    ro.observe(root);

    size();
    if (!FREEZE) music = startMusic();
    raf = requestAnimationFrame(frame);
    // After a normal finish the music's last notes are left to fade out (stopTimer); otherwise stop it now.
    return () => { cancelAnimationFrame(raf); ro.disconnect(); if (!stopTimer) music?.stop(); };
  }, []);

  return (
    <div ref={rootRef} className="intro" aria-hidden="true">
      <canvas ref={canvasRef} className="intro-lines" />
    </div>
  );
}
