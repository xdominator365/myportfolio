import { useEffect, useRef, useState } from "react";
import Echo from "./Echo";
import useAsk from "./useAsk";

const TRY = ["When did he first lift 180 kg?", "What does he do for a living?", "What did he write when he wanted to quit?"];

// The lamp you carry down the well. Lift it from the top bar anywhere on the page, ask one
// thing, and the answer is written in its light. The light then leads to where it came from.
export default function Lamp({ onVisit, onSection }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const [question, setQuestion] = useState("");
  const a = useAsk({ onLight: (list) => window.dispatchEvent(new CustomEvent("well:light", { detail: list })) });

  useEffect(() => {
    const open = () => {
      dialog.current.showModal();
      input.current?.focus();
    };
    window.addEventListener("well:lamp", open);
    return () => window.removeEventListener("well:lamp", open);
  }, []);

  const submit = async (e, q = question) => {
    e?.preventDefault();
    setQuestion("");
    await a.ask(q);
  };
  // Following the light closes the lamp first, so the page is in view when it arrives.
  const go = (fn) => (x) => {
    dialog.current.close();
    fn(x);
  };

  return (
    <dialog ref={dialog} className={`lamp is-${a.state}`} aria-label="Ask the well" onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <div className="lamp-light" aria-hidden="true" />
      <div className="lamp-body">
        <form onSubmit={submit}>
          <label htmlFor="lamp-q">Ask the well anything on this page</label>
          <input
            ref={input}
            id="lamp-q"
            value={question}
            maxLength={300}
            autoComplete="off"
            onChange={(e) => setQuestion(e.target.value)}
            disabled={a.left <= 0}
          />
          <div className="lamp-actions">
            <button type="submit" className="btn" disabled={!question.trim() || a.state === "listening" || a.left <= 0}>
              Ask
            </button>
            <button type="button" className="btn-quiet" onClick={() => dialog.current.close()}>
              Put the lamp down
            </button>
          </div>
          {a.left <= 0 && <p className="ask-note">The well has answered enough for one visit. Come back tomorrow.</p>}
        </form>

        {a.state === "idle" && (
          <ul className="lamp-try" aria-label="Questions to try">
            {TRY.map((q) => (
              <li key={q}>
                <button type="button" onClick={(e) => submit(e, q)}>
                  {q}
                </button>
              </li>
            ))}
          </ul>
        )}
        {a.asked && a.state !== "idle" && <p className="lamp-asked">{a.asked}</p>}
        <Echo a={a} onVisit={go(onVisit)} onSection={go(onSection)} />
      </div>
    </dialog>
  );
}
