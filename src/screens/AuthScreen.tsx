import { useMemo, useState, type FormEvent } from "react";
import RawiLogo from "../components/RawiLogo";
import { ApiError, loginPassport, registerPassport } from "../api";
import { countries } from "../visitor/Profile";

type Props = {
  /** The intro has handed over: the page fades and rises in. */
  arrived: boolean;
  /** Something was picked: the page steps back while the visitor's colour grows over it. */
  leaving: boolean;
  /** Into the visitor app, growing from `from`: as a demo, or signed in to the account just opened. */
  onEnter: (mode: "demo" | "account", from: HTMLElement) => void;
};

// The first screen after the intro: log in or make an account on the website's database (a visitor's passport),
// or skip all that and try the demo visitor.
export default function AuthScreen({ arrived, leaving, onEnter }: Props) {
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState("");
  const list = useMemo(countries, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const button = e.currentTarget.querySelector<HTMLElement>(".au-submit")!;
    setBusy(true); setError(null);
    try {
      if (tab === "login") await loginPassport(email.trim(), password);
      else await registerPassport({ display_name: name.trim(), email: email.trim(), password, home_country: country || null });
      onEnter("account", button);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const switchTo = (t: "login" | "signup") => { setTab(t); setError(null); };

  return (
    <div className={`demo-page au${arrived ? " arrived" : ""}${leaving ? " leaving" : ""}`}>
      <header className="bar">
        <span className="brand" role="img" aria-label="RAWI, from visitors to opportunity"><RawiLogo tagline /></span>
      </header>

      <main className="demo-sheet">
        <div className="demo-head">
          <p className="demo-eyebrow">Rawi · your passport</p>
          <h1 className="demo-title">Welcome to the festival</h1>
          <p className="demo-lede">Collect stamps at every stall, book events and shop the makers of Al Dhafra.</p>
        </div>

        <section className="au-card" aria-label={tab === "login" ? "Log in" : "Create an account"}>
          <div className="au-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "login"} onClick={() => switchTo("login")}>Log in</button>
            <button type="button" role="tab" aria-selected={tab === "signup"} onClick={() => switchTo("signup")}>Create account</button>
            <i className={`au-tab-ink${tab === "signup" ? " right" : ""}`} aria-hidden="true" />
          </div>

          <form className="au-form" onSubmit={submit}>
            {tab === "signup" && (
              <label className="au-field">
                <span>Your name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={100} autoComplete="name" placeholder="As it goes on your passport" />
              </label>
            )}
            <label className="au-field">
              <span>Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
            </label>
            <label className="au-field">
              <span>Password</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                minLength={tab === "signup" ? 8 : 1} maxLength={128} autoComplete={tab === "signup" ? "new-password" : "current-password"}
                placeholder={tab === "signup" ? "At least 8 characters" : "Your password"} />
            </label>
            {tab === "signup" && (
              <label className="au-field">
                <span>Home country <em>(optional)</em></span>
                <select value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country">
                  <option value="">Choose…</option>
                  {list.map(([code, n]) => <option key={code} value={code}>{n}</option>)}
                </select>
              </label>
            )}
            {error && <p className="au-error" role="alert">{error}</p>}
            <button type="submit" className="au-submit" disabled={busy}>
              {busy ? "One moment…" : tab === "login" ? "Log in" : "Create my passport"}
            </button>
          </form>
        </section>

        <p className="au-or"><span>or</span></p>

        <button type="button" className="au-demo" onClick={(e) => onEnter("demo", e.currentTarget)}>
          <span className="au-demo-text">
            <strong>Try a demo as a visitor</strong>
            <span>No account needed. A passport with stamps is ready for you.</span>
          </span>
          <span className="au-demo-art" aria-hidden="true">
            <img src="/img/demo/visitor.webp" alt="" draggable={false} />
            <img className="au-demo-hand" src="/img/demo/visitor-hand.webp" alt="" draggable={false} />
          </span>
        </button>
      </main>
    </div>
  );
}
