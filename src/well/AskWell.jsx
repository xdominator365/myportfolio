import { useState } from "react";
import Echo from "./Echo";
import useAsk from "./useAsk";

// Ask the well, at the water: the question sinks, the days that answer it blaze above,
// and the answer rises back up.
export default function AskWell({ onLight, onAnswer, onVisit, onSection }) {
  const [question, setQuestion] = useState("");
  const a = useAsk({ onLight, onAnswer });

  const submit = async (e) => {
    e.preventDefault();
    const q = question;
    setQuestion("");
    await a.ask(q);
  };

  return (
    <div className={`ask is-${a.state}`}>
      <form className="ask-form" onSubmit={submit}>
        <label htmlFor="ask-q">Ask the well anything on this page</label>
        <div className="ask-row">
          <input id="ask-q" value={question} maxLength={300} autoComplete="off" onChange={(e) => setQuestion(e.target.value)} disabled={a.left <= 0} />
          <button type="submit" className="btn" disabled={!question.trim() || a.state === "listening" || a.left <= 0}>
            Drop it in
          </button>
        </div>
        {a.left <= 0 && <p className="ask-note">The well has answered enough for one visit. Come back tomorrow.</p>}
      </form>
      {a.asked && a.state === "listening" && (
        <p className="ask-sink" key={a.asked + a.left} aria-hidden="true">
          {a.asked}
        </p>
      )}
      {a.state !== "idle" && <span className="ask-ripple" key={`r${a.left}`} aria-hidden="true" />}
      <Echo a={a} onVisit={onVisit} onSection={onSection} />
    </div>
  );
}
