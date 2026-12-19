import { useMemo, useRef, useState } from "react";
import { ApiError, updateProfile, type Passport } from "../api";
import { HolderPhoto } from "./art";

// The visitor's profile: what is printed on the passport's data page. A visitor has no account, so this belongs to
// the passport in this browser. The photo is cropped and shrunk on the phone (a 5:6 passport photo, 300 x 360) before
// it is sent.

const PHOTO_W = 300, PHOTO_H = 360;

export function countries(): [string, string][] {
  let names: Intl.DisplayNames;
  try { names = new Intl.DisplayNames(["en"], { type: "region" }); } catch { return []; }
  const skip = new Set(["EU", "EZ", "UN", "ZZ", "XA", "XB", "XK", "QO", "AA", "QM", "QN", "QP", "QQ", "QR", "QS", "QT", "QU", "QV", "QW", "QX", "QY", "QZ"]);
  const out: [string, string][] = [];
  for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b);
    if (skip.has(code)) continue;
    const name = names.of(code);
    if (name && name !== code && !/unknown/i.test(name)) out.push([code, name]);
  }
  return out.sort((x, y) => x[1].localeCompare(y[1]));
}

/** Centre-crop the picked image to a passport photo and return it as a JPEG data URL. */
async function passportPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.max(PHOTO_W / img.naturalWidth, PHOTO_H / img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    const c = document.createElement("canvas");
    c.width = PHOTO_W; c.height = PHOTO_H;
    c.getContext("2d")!.drawImage(img, (PHOTO_W - w) / 2, (PHOTO_H - h) / 2, w, h);
    return c.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

type Props = { data: Passport | null; onClose: () => void; onSaved: (p: Passport) => void };

export default function Profile({ data, onClose, onSaved }: Props) {
  const h = data?.holder;
  const [name, setName] = useState(h?.display_name ?? "");
  const [country, setCountry] = useState(h?.home_country ?? "");
  const [photo, setPhoto] = useState<string | null>(h?.photo ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const list = useMemo(countries, []);

  async function pick(f: File | undefined) {
    if (!f) return;
    setError(null);
    try { setPhoto(await passportPhoto(f)); } catch { setError("Couldn't read that picture. Try another one."); }
  }

  async function save() {
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean) return setError("Add your name.");
    setBusy(true); setError(null);
    try {
      const patch: Parameters<typeof updateProfile>[0] = { display_name: clean };
      if (country !== (h?.home_country ?? "")) patch.home_country = country;
      if (photo !== (h?.photo ?? null)) patch.photo = photo ?? "";
      const p = await updateProfile(patch);
      if (!localStorage.getItem("liwa-name")) localStorage.setItem("liwa-name", clean);
      onSaved(p);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't save. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-labelledby="pf-title">
      <button type="button" className="sheet-scrim" onClick={onClose} aria-label="Close" />
      <div className="sheet">
        <span className="sheet-grip" />
        <h2 id="pf-title" className="sheet-title">Your profile</h2>
        <p className="pf-sub">This is what's printed on your passport's first page.</p>

        <div className="pf-photo-row">
          <button type="button" className="pf-photo" onClick={() => file.current?.click()} aria-label="Choose a photo">
            {photo ? <img src={photo} alt="Your passport photo" /> : <HolderPhoto />}
          </button>
          <div className="pf-photo-actions">
            <button type="button" className="pf-link" onClick={() => file.current?.click()}>{photo ? "Change photo" : "Add a photo"}</button>
            {photo && <button type="button" className="pf-link pf-link--quiet" onClick={() => setPhoto(null)}>Remove</button>}
          </div>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        </div>

        <label className="field">Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name" />
        </label>
        <label className="field">Home country
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">Not set</option>
            {list.map(([code, n]) => <option key={code} value={code}>{n}</option>)}
          </select>
        </label>
        {h && <p className="pf-no">Passport no. {h.number}</p>}

        {error && <p className="sheet-error">{error}</p>}
        <button type="button" className="btn" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </div>
    </div>
  );
}
