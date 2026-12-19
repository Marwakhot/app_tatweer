// A quiet oud phrase in maqam Hijaz over a low drone, ported unchanged from the website's web/intro.js.
// Synthesised in the browser (Karplus-Strong plucked strings, a soft frame drum, a generated reverb), so there is no
// audio file. Browsers only allow sound after the user has interacted with the page, so if it cannot start right
// away it starts on the first click, tap or key press during the intro.

export type Music = { fade(sec: number): void; stop(): void };

function makeMusic() {
  const AC: typeof AudioContext | undefined =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  const ac = new AC(), out = ac.createGain(), wet = ac.createConvolver(), dry = ac.createGain(), wetGain = ac.createGain();
  out.gain.value = 0; out.connect(ac.destination);
  dry.gain.value = 0.75; wetGain.gain.value = 0.5; dry.connect(out); wet.connect(wetGain); wetGain.connect(out);
  { // reverb: two seconds of decaying noise
    const len = ac.sampleRate * 2.4, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    wet.buffer = ir;
  }
  const bus = ac.createGain(); bus.connect(dry); bus.connect(wet);
  const pluckCache: Record<number, AudioBuffer> = {};
  function pluck(freq: number) {                           // a plucked string, slightly dark and woody like an oud
    if (pluckCache[freq]) return pluckCache[freq];
    const sr = ac.sampleRate, len = Math.round(sr * 2.2), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const P = Math.round(sr / freq), ring = new Float32Array(P);
    for (let i = 0; i < P; i++) ring[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin((Math.PI * i) / P));
    let idx = 0, prev = 0;
    for (let i = 0; i < len; i++) {
      const cur = ring[idx], nxt = ring[(idx + 1) % P], v = 0.4985 * (cur + nxt);
      ring[idx] = v; idx = (idx + 1) % P;
      prev = prev + 0.55 * (cur - prev);                   // soften the attack
      d[i] = prev * (i < 60 ? i / 60 : 1);
    }
    return (pluckCache[freq] = buf);
  }
  function note(at: number, freq: number, vel: number) {
    const s = ac.createBufferSource(), g = ac.createGain(), lp = ac.createBiquadFilter();
    s.buffer = pluck(freq); lp.type = "lowpass"; lp.frequency.value = 2600; g.gain.value = 0.55 * vel;
    s.connect(lp); lp.connect(g); g.connect(bus); s.start(at);
  }
  function drum(at: number, low: boolean) {                // dum (low) / tak (high), very soft
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(low ? 110 : 320, at); o.frequency.exponentialRampToValueAtTime(low ? 48 : 180, at + 0.18);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(low ? 0.32 : 0.08, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + (low ? 0.45 : 0.12));
    o.connect(g); g.connect(bus); o.start(at); o.stop(at + 0.5);
  }
  function drone(at: number, dur: number) {                // D and A, low and breathing
    for (const [f, v] of [[73.42, 0.05], [110, 0.025], [146.83, 0.018]]) {
      const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
      o.type = "triangle"; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.value = 500;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 2.5); g.gain.setValueAtTime(v, at + dur - 2);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(lp); lp.connect(g); g.connect(bus); o.start(at); o.stop(at + dur + 0.1);
    }
  }
  // Hijaz on D: D Eb F# G A Bb C D
  const N: Record<string, number> = { D4: 293.66, Eb4: 311.13, Fs4: 369.99, G4: 392, A4: 440, Bb4: 466.16, C5: 523.25, D5: 587.33, D3: 146.83 };
  const beat = 0.62;
  const phrase: [string, number][] = [["D3", 1], ["A4", 1], ["Bb4", 0.5], ["A4", 0.5], ["G4", 1], ["Fs4", 0.5], ["G4", 0.5], ["A4", 2],
                  ["D5", 0.5], ["C5", 0.5], ["Bb4", 1], ["A4", 0.5], ["G4", 0.5], ["Fs4", 1], ["Eb4", 0.5], ["D4", 3]];
  return {
    ac,
    play() {
      const t0 = ac.currentTime + 0.05;
      out.gain.cancelScheduledValues(t0); out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(0.22, t0 + 2);
      let t = t0 + 0.4;
      drone(t0, 14);
      for (const [n, b] of phrase) {
        note(t, N[n], n === "D3" ? 0.8 : 1);
        if (b >= 1) note(t + beat * 0.5, N[n], 0.35);     // the soft repeated pluck of an oud on long notes
        t += b * beat;
      }
      for (let i = 0; i < 18; i++) drum(t0 + 0.4 + i * beat, i % 4 === 0 || i % 4 === 3);
    },
    fade(sec: number) { const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + sec); },
    stop() { try { ac.close(); } catch { /* already closed */ } },
  };
}

/** Starts the music now if the browser allows it, otherwise on the first tap or key press. */
export function startMusic(): Music | null {
  const m = makeMusic();
  if (!m) return null;
  let started = false, fading = false, stopped = false;
  const events = ["pointerdown", "keydown", "touchstart"] as const;
  const go = () => {
    if (stopped) return;
    m.ac.resume().then(() => { if (!started && !fading && !stopped) { started = true; m.play(); } }).catch(() => { /* not allowed yet */ });
  };
  const once = () => { events.forEach((e) => removeEventListener(e, once)); go(); };
  go();
  if (m.ac.state !== "running") events.forEach((e) => addEventListener(e, once));
  return {
    fade(sec) { if (fading) return; fading = true; m.fade(sec); },
    stop() { stopped = true; events.forEach((e) => removeEventListener(e, once)); m.stop(); },
  };
}
