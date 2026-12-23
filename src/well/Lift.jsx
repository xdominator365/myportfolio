import { useCallback, useEffect, useRef, useState } from "react";
import Echo from "./Echo";
import useAsk from "./useAsk";
import useDialog from "./useDialog";

// Lift for it. The question loads the bar: every few words is another plate, up to 180 kg,
// his first big lift. Hold to pull; let go and the bar sinks. At lockout the answer comes up.
const PLATES = [
  [25, "plate-25"],
  [20, "plate-20"],
  [15, "plate-15"],
  [10, "plate-10"],
  [5, "plate-5"],
];
export const weightOf = (q) => {
  const words = q.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(180, 40 + Math.max(0, words - 2) * 10);
};
const platesFor = (kg) => {
  let side = (kg - 20) / 2;
  const out = [];
  for (const [w, cls] of PLATES) while (side >= w) (side -= w), out.push([w, cls]);
  return out;
};

export default function Lift({ onVisit, onSection }) {
  const input = useRef(null);
  const d = useDialog(useCallback(() => input.current?.focus(), []));
  const [question, setQuestion] = useState("");
  const [loaded, setLoaded] = useState(null); // the question on the bar
  const [up, setUp] = useState(0); // 0 floor, 1 lockout
  const [done, setDone] = useState(false);
  const holding = useRef(false);
  const upRef = useRef(0);
  const a = useAsk({ onLight: (list) => window.dispatchEvent(new CustomEvent("well:light", { detail: list })) });
  const kg = loaded ? weightOf(loaded) : weightOf(question);

  // The pull: rises while held, sinks when let go. Heavier bars rise slower.
  useEffect(() => {
    if (!loaded || done) return;
    let raf = 0;
    let last = performance.now();
    const pace = 1 / (0.8 + kg / 90); // seconds to lockout grow with the weight
    const step = (t) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      const next = Math.max(0, Math.min(1, upRef.current + (holding.current ? pace : -pace * 1.6) * dt));
      upRef.current = next;
      setUp(next);
      if (next >= 1) return setDone(true);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [loaded, done, kg]);

  const load = (e, q = question) => {
    e?.preventDefault();
    if (!q.trim() || a.left <= 0) return;
    setLoaded(q.trim());
    setQuestion("");
    setUp(0);
    upRef.current = 0;
    setDone(false);
    a.ask(q); // the answer comes up from the well while you pull
  };
  const hold = (on) => (e) => {
    if (e.type === "keydown" && e.key !== " " && e.key !== "Enter") return;
    if (e.type === "keydown" || e.type === "keyup") e.preventDefault();
    if (e.repeat) return;
    holding.current = on;
  };
  const go = (fn) => (x) => {
    d.close();
    fn(x);
  };
  const plates = platesFor(kg);

  return (
    <dialog ref={d.ref} className={`lamp lift${done ? " is-up" : ""}`} aria-label="Ask the well" onClick={d.backdrop}>
      <div className="lamp-body">
        {!loaded || done ? (
          <form onSubmit={load}>
            <label htmlFor="lift-q">{done ? "Load another question" : "Ask the well, then lift it"}</label>
            <input ref={input} id="lift-q" value={question} maxLength={300} autoComplete="off" onChange={(e) => setQuestion(e.target.value)} disabled={a.left <= 0} />
            <div className="lamp-actions">
              <button type="submit" className="btn" disabled={!question.trim() || a.left <= 0}>
                Load the bar{question.trim() ? `, ${weightOf(question)} kg` : ""}
              </button>
              <button type="button" className="btn-quiet" onClick={d.close}>
                Leave the bar
              </button>
            </div>
            {a.left <= 0 && <p className="ask-note">The well has answered enough for one visit. Come back tomorrow.</p>}
          </form>
        ) : (
          <p className="lamp-asked">{loaded}</p>
        )}

        {loaded && (
          <div className="lift-stage" style={{ "--up": up }} aria-hidden="true">
            <div className="lift-bar">
              <span className="lift-plates lift-left">
                {plates.map(([w, cls], i) => (
                  <i key={i} className={cls} />
                ))}
              </span>
              <span className="lift-rod" />
              <span className="lift-plates">
                {plates.map(([w, cls], i) => (
                  <i key={i} className={cls} />
                ))}
              </span>
            </div>
            <span className="lift-kg">{kg} kg</span>
          </div>
        )}

        {loaded && !done && (
          <div className="lift-actions">
            <button
              type="button"
              className="btn lift-hold"
              onPointerDown={hold(true)}
              onPointerUp={hold(false)}
              onPointerLeave={hold(false)}
              onPointerCancel={hold(false)}
              onKeyDown={hold(true)}
              onKeyUp={hold(false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              Hold to lift
            </button>
            <button type="button" className="btn-quiet" onClick={() => setDone(true)}>
              Skip the lift
            </button>
            <p className="lift-meter" aria-live="polite">{up > 0.02 ? `${Math.round(up * 100)}% up` : "Press and hold. Let go and it drops."}</p>
          </div>
        )}

        {done && <Echo a={a} onVisit={go(onVisit)} onSection={go(onSection)} />}
      </div>
    </dialog>
  );
}
