import { useCallback, useRef, useState } from "react";
import Intro from "./intro/Intro";
import PhoneFrame from "./components/PhoneFrame";
import AuthScreen from "./screens/AuthScreen";
import RoleScreen from "./screens/RoleScreen";
import { ROLES, type Role } from "./roles";
import { logoutPassport } from "./api";

const VISITOR = ROLES.find((r) => r.key === "visitor")!;

type IntroPhase = "playing" | "opening" | "done";
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function App() {
  const [intro, setIntro] = useState<IntroPhase>("playing");
  const [role, setRole] = useState<Role | null>(null);
  const [leaving, setLeaving] = useState<Role | null>(null);
  const [demo, setDemo] = useState(true);
  const [visit, setVisit] = useState(0);   // a fresh, empty login form each time someone comes back out
  const coverRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  // Going in (web/index.js grow + web/enter.js): the visitor's colour grows from the button that was pressed to fill
  // the screen, the passport opens under it, and the colour lifts away upwards.
  const pick = useCallback(async (r: Role, tile: HTMLElement) => {
    if (busy.current) return;
    busy.current = true;
    setLeaving(r);
    const cover = coverRef.current!, screen = cover.parentElement!;
    const s = screen.getBoundingClientRect(), t = tile.getBoundingClientRect(), k = s.width / screen.offsetWidth;
    const W = screen.offsetWidth, H = screen.offsetHeight;
    const top = (t.top - s.top) / k, left = (t.left - s.left) / k, right = W - (t.right - s.left) / k, bottom = H - (t.bottom - s.top) / k;
    const radius = parseFloat(getComputedStyle(tile).borderTopLeftRadius) || 0;
    cover.style.background = r.colour;
    cover.hidden = false;
    await cover.animate([{ clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius}px)` }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }],
                        { duration: calm() ? 1 : 720, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" }).finished;
    setRole(r); setLeaving(null);
    await cover.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }],
                        { duration: calm() ? 1 : 850, delay: calm() ? 0 : 200, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" }).finished;
    cover.getAnimations().forEach((a) => a.cancel());
    cover.hidden = true;
    busy.current = false;
  }, []);

  return (
    <PhoneFrame>
      <AuthScreen key={visit} arrived={intro !== "playing"} leaving={!!leaving}
        onEnter={(mode, from) => { setDemo(mode === "demo"); pick(VISITOR, from); }} />
      {role && <RoleScreen role={role} demo={demo} onBack={() => { logoutPassport().catch(() => {}); setRole(null); setVisit((n) => n + 1); }} />}
      <div ref={coverRef} className="who-cover" hidden aria-hidden="true" />
      {intro !== "done" && <Intro onOpen={() => setIntro("opening")} onDone={() => setIntro("done")} />}
    </PhoneFrame>
  );
}
