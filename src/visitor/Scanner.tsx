import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

// The camera view for scanning a stall's QR code. It reads frames from the camera and looks for a QR code in each
// (jsQR, so it works in every browser, including ones without a built-in barcode reader). If there is no camera, or
// the user says no to it, a photo of the code can be picked instead.

type Props = { busy: boolean; error: string | null; onCode: (code: string) => void; onClose: () => void };

export default function Scanner({ busy, error, onCode, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [camera, setCamera] = useState<"starting" | "on" | "none">("starting");
  const live = useRef({ busy, onCode });
  live.current = { busy, onCode };

  useEffect(() => {
    let stream: MediaStream | null = null, raf = 0, stopped = false, lastRead = 0;
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true })!;

    const look = (now: number) => {
      if (stopped) return;
      raf = requestAnimationFrame(look);
      const v = videoRef.current;
      if (!v || v.readyState < 2 || live.current.busy || now - lastRead < 120) return;
      lastRead = now;
      const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
      canvas.width = Math.round(v.videoWidth * k); canvas.height = Math.round(v.videoHeight * k);
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      const found = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
      if (found?.data) live.current.onCode(found.data);
    };

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play();
        setCamera("on");
        raf = requestAnimationFrame(look);
      } catch {
        if (!stopped) setCamera("none");
      }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  async function fromPhoto(file: File) {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0, c.width, c.height);
    const found = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
    if (found?.data) onCode(found.data);
    else onCode("");   // nothing readable: the caller says so
  }

  return (
    <div className="scan" role="dialog" aria-label="Scan a stall's QR code">
      <video ref={videoRef} className="scan-video" playsInline muted />
      <div className="scan-shade" aria-hidden="true" />
      <header className="scan-top">
        <button type="button" className="scan-close" onClick={onClose} aria-label="Close the camera">
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
        <span>Scan a stall</span>
        <span className="scan-top-end" />
      </header>

      <div className={`scan-frame${busy ? " scan-frame--busy" : ""}`} aria-hidden="true"><i /><i /><i /><i /><b /></div>

      <div className="scan-foot">
        <p className="scan-hint">
          {busy ? "Stamping your passport…"
            : error ? error
            : camera === "none" ? "No camera here. Choose a photo of the stall's QR code instead."
            : camera === "starting" ? "Starting the camera…"
            : "Point at the QR code on the stall's screen."}
        </p>
        <button type="button" className="scan-photo" onClick={() => fileRef.current?.click()} disabled={busy}>Choose a photo</button>
        <input ref={fileRef} type="file" accept="image/*" hidden
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void fromPhoto(f); }} />
      </div>
    </div>
  );
}
