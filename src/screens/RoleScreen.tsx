import type { CSSProperties } from "react";
import type { Role } from "../roles";
import VisitorApp from "../visitor/VisitorApp";

// What opens after picking a card. The visitor gets their passport; the other roles are empty for now:
// just the portal's bar in its colour and a way back.
export default function RoleScreen({ role, demo = true, onBack }: { role: Role; demo?: boolean; onBack: () => void }) {
  const style = { "--t-main": role.colour, "--t-on": role.ink, "--t-paper": role.paper } as CSSProperties;
  if (role.key === "visitor") {
    return <div className={`role role--${role.key}`} style={style}><VisitorApp demo={demo} onBack={onBack} /></div>;
  }
  return (
    <div className={`role role--${role.key}`} style={style}>
      <header className="role-bar">
        <button type="button" className="role-back" onClick={onBack} aria-label="Back to the demo">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <h1>{role.title}</h1>
        <span className="role-bar-end" />
      </header>
      <main className="role-body" />
    </div>
  );
}
