import { useEffect, useState, type ReactNode } from "react";

// On a computer (the Vercel demo) the app runs inside a phone case in the middle of the screen. On a real phone, or
// inside the iOS / Android shell later, the frame is dropped and the app fills the screen.
//
// The app inside the case always lays out at a real phone size (SCREEN_W x SCREEN_H, an iPhone 15 / 16), and the whole
// case is scaled down to fit shorter windows, so the app looks the same at any window size.
const SCREEN_W = 393, SCREEN_H = 852, BEZEL = 12;
const CASE_W = SCREEN_W + BEZEL * 2, CASE_H = SCREEN_H + BEZEL * 2;

const useFramed = () => {
  const query = "(min-width: 600px) and (pointer: fine), (min-width: 900px)";
  const [framed, setFramed] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query), on = () => setFramed(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return framed;
};

export default function PhoneFrame({ children }: { children: ReactNode }) {
  const framed = useFramed();
  const [scale, setScale] = useState(1);
  const [clock, setClock] = useState(() => time());

  useEffect(() => {
    if (!framed) return;
    const fit = () => setScale(Math.min(1, (innerHeight - 48) / CASE_H, (innerWidth - 32) / CASE_W));
    fit();
    addEventListener("resize", fit);
    const tick = setInterval(() => setClock(time()), 10_000);
    return () => { removeEventListener("resize", fit); clearInterval(tick); };
  }, [framed]);

  if (!framed) return <div className="app-screen app-screen--full">{children}</div>;

  return (
    <div className="desk">
      <div className="phone-slot" style={{ width: CASE_W * scale, height: CASE_H * scale }}>
      <div className="phone" style={{ width: CASE_W, height: CASE_H, transform: `scale(${scale})` }}>
        <span className="phone-btn phone-btn--action" />
        <span className="phone-btn phone-btn--up" />
        <span className="phone-btn phone-btn--down" />
        <span className="phone-btn phone-btn--power" />
        <div className="app-screen app-screen--framed" style={{ width: SCREEN_W, height: SCREEN_H }}>
          {children}
          <div className="status-bar" aria-hidden="true">
            <span className="status-time">{clock}</span>
            <span className="island" />
            <span className="status-icons">
              <svg viewBox="0 0 18 12" width="18" height="12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
              <svg viewBox="0 0 16 12" width="16" height="12"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4C5.2.4 2.6 1.5.8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.6 6.6 0 0 0 8 4c-1.8 0-3.4.7-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3Zm0 3.5c-.6 0-1.1.2-1.5.6L8 11.6l1.5-1.7c-.4-.4-.9-.6-1.5-.6Z" /></svg>
              <span className="battery"><i /></span>
            </span>
          </div>
          <span className="home-bar" aria-hidden="true" />
        </div>
      </div>
      </div>
    </div>
  );
}

function time() {
  const d = new Date();
  return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
}
