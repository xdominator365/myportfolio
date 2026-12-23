import { useCallback, useEffect, useRef, useState } from "react";
import Echo from "./Echo";
import useAsk from "./useAsk";
import useDialog from "./useDialog";

// Shout into the well. Hold and speak: your voice shakes the water, and the well
// answers aloud, the last words coming back fainter, like an echo off stone.
// The microphone is asked for only when you press; typing always works too.
const Recognition = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

function speak(text, muted, onVoice) {
  if (!canSpeak || muted || !text) return;
  const say = (t, volume, pitch, rate) => {
    const u = new SpeechSynthesisUtterance(t);
    Object.assign(u, { volume, pitch, rate, lang: "en-IN" });
    u.onstart = () => onVoice?.(volume > 0.3);
    u.onboundary = () => onVoice?.(volume > 0.3);
    u.onend = () => onVoice?.(false);
    speechSynthesis.speak(u);
  };
  speechSynthesis.cancel();
  say(text, 1, 0.75, 0.92);
  // The echo: the last few words, twice, fainter and lower.
  const tail = text.replace(/[.!?…]+$/, "").split(/\s+/).slice(-3).join(" ");
  say(tail, 0.45, 0.6, 0.85);
  say(tail, 0.18, 0.5, 0.8);
}

export default function Shout({ onVisit, onSection }) {
  const water = useRef(null);
  const level = useRef(0); // how hard the water is shaking, 0 to 1
  const speaking = useRef(0); // the well's own voice shakes it too
  const d = useDialog(useCallback(() => {}, []));
  const [question, setQuestion] = useState("");
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState("");
  const [muted, setMuted] = useState(false);
  const rec = useRef(null);
  const audio = useRef(null);
  const heard = useRef("");
  const a = useAsk({
    onLight: (list) => window.dispatchEvent(new CustomEvent("well:light", { detail: list })),
    onAnswer: ({ text }) => speak(text, mutedRef.current, (on) => (speaking.current = on ? 0.7 : 0)),
  });
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  // The water: rings that spread from the middle, bigger the louder you are.
  useEffect(() => {
    const c = water.current;
    if (!c) return;
    const g = c.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rings = [];
    let raf = 0;
    let last = 0;
    const draw = (t) => {
      const w = (c.width = c.clientWidth * devicePixelRatio);
      const h = (c.height = c.clientHeight * devicePixelRatio);
      const amp = audio.current ? audio.current.read() : 0;
      level.current += (Math.max(amp, speaking.current, a.state === "listening" ? 0.35 : 0.08) - level.current) * 0.15;
      if (t - last > (still ? 900 : 260 - level.current * 180)) {
        rings.push({ r: 0, a: 0.4 + level.current * 0.6 });
        last = t;
      }
      g.clearRect(0, 0, w, h);
      const accent = getComputedStyle(c).color;
      for (const ring of rings) {
        ring.r += (still ? 0.6 : 1.2 + level.current * 5) * devicePixelRatio;
        ring.a *= 0.985;
        g.strokeStyle = accent;
        g.globalAlpha = ring.a * Math.max(0, 1 - ring.r / (w * 0.5));
        g.lineWidth = (1.5 + level.current * 4) * devicePixelRatio;
        g.beginPath();
        g.ellipse(w / 2, h * 0.6, ring.r, ring.r * 0.32, 0, 0, Math.PI * 2);
        g.stroke();
      }
      while (rings.length && rings[0].r > w * 0.5) rings.shift();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [a.state]);

  const start = async () => {
    if (!Recognition || listening) return;
    setMicError("");
    heard.current = "";
    speechSynthesis?.cancel?.();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      audio.current = {
        read() {
          an.getByteTimeDomainData(buf);
          let peak = 0;
          for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
          return Math.min(1, peak / 64);
        },
        stop() {
          stream.getTracks().forEach((t) => t.stop());
          ctx.close();
        },
      };
    } catch {
      setMicError("The microphone is off for this site, so write your question instead.");
      return;
    }
    const r = new Recognition();
    r.lang = "en-IN";
    r.interimResults = true;
    r.onresult = (e) => {
      heard.current = [...e.results].map((x) => x[0].transcript).join(" ");
      setQuestion(heard.current);
    };
    r.onerror = () => setMicError("The well couldn't hear that. Try again, or write it.");
    r.onend = () => {
      setListening(false);
      audio.current?.stop();
      audio.current = null;
      if (heard.current.trim()) {
        setQuestion("");
        a.ask(heard.current);
      }
    };
    rec.current = r;
    r.start();
    setListening(true);
  };
  const stop = () => rec.current?.stop();

  const submit = (e) => {
    e.preventDefault();
    const q = question;
    setQuestion("");
    speechSynthesis?.cancel?.();
    a.ask(q);
  };
  const go = (fn) => (x) => {
    speechSynthesis?.cancel?.();
    d.close();
    fn(x);
  };

  return (
    <dialog ref={d.ref} className={`lamp shout is-${a.state}${listening ? " is-hearing" : ""}`} aria-label="Ask the well" onClick={d.backdrop} onClose={() => speechSynthesis?.cancel?.()}>
      <canvas ref={water} className="shout-water" aria-hidden="true" />
      <div className="lamp-body">
        {Recognition && (
          <div className="shout-mic">
            <button
              type="button"
              className="btn shout-hold"
              onPointerDown={start}
              onPointerUp={stop}
              onPointerLeave={() => listening && stop()}
              onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && (e.preventDefault(), start())}
              onKeyUp={(e) => (e.key === " " || e.key === "Enter") && stop()}
              onContextMenu={(e) => e.preventDefault()}
              disabled={a.left <= 0 || a.state === "listening"}
            >
              {listening ? "Listening. Let go when you're done" : "Hold and shout your question"}
            </button>
            <p className="ask-note">
              The microphone is asked for when you press. Your browser turns your voice into text, and Chrome does that on Google's servers.
            </p>
            {micError && <p className="ask-note">{micError}</p>}
          </div>
        )}
        <form onSubmit={submit}>
          <label htmlFor="shout-q">{Recognition ? "Or write it" : "Ask the well"}</label>
          <input id="shout-q" value={question} maxLength={300} autoComplete="off" onChange={(e) => setQuestion(e.target.value)} disabled={a.left <= 0 || listening} />
          <div className="lamp-actions">
            <button type="submit" className="btn" disabled={!question.trim() || a.state === "listening" || a.left <= 0 || listening}>
              Ask
            </button>
            {canSpeak && (
              <button type="button" className="btn-quiet" aria-pressed={muted} onClick={() => (setMuted(!muted), speechSynthesis.cancel())}>
                {muted ? "Let the well speak" : "Keep the well quiet"}
              </button>
            )}
            <button type="button" className="btn-quiet" onClick={d.close}>
              Step back
            </button>
          </div>
        </form>
        {a.asked && a.state !== "idle" && <p className="lamp-asked">{a.asked}</p>}
        <Echo a={a} onVisit={go(onVisit)} onSection={go(onSection)} />
        {canSpeak && a.state === "answered" && !muted && <p className="ask-note">Read aloud by your browser's voice, not Harshit's.</p>}
      </div>
    </dialog>
  );
}
