import { useRef, useState } from "react";
import { ENDPOINT, answerFromRecord, askWell, citedDays, findDays } from "./ask";
import { days } from "./life";

const SESSION_CAP = 6;
const used = () => Number(sessionStorage.getItem("hy-well-n") || 0);
const shortDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// Ask the well: a question dropped into the water lights the days that answer it,
// and the answer rises back up. Only the 365-day record is used.
export default function AskWell({ onLight, onVisit }) {
  const [question, setQuestion] = useState("");
  const [sinking, setSinking] = useState("");
  const [echo, setEcho] = useState([]); // pieces of the answer, each rises on its own
  const [lit, setLit] = useState([]);
  const [state, setState] = useState("idle"); // idle, listening, answered
  const [quiet, setQuiet] = useState(false);
  const [left, setLeft] = useState(() => SESSION_CAP - used());
  const drop = useRef(0);

  const ask = async (e) => {
    e.preventDefault();
    const q = question.trim().slice(0, 300);
    if (!q || state === "listening" || left <= 0) return;
    const n = used() + 1;
    sessionStorage.setItem("hy-well-n", String(n));
    setLeft(SESSION_CAP - n);
    const id = ++drop.current;
    setQuestion("");
    setSinking(q);
    setEcho([]);
    setQuiet(false);
    setState("listening");

    const found = findDays(q);
    setLit(found);
    onLight(found);

    let text = "";
    try {
      if (!ENDPOINT) throw new Error("offline");
      await askWell(q, found, (t) => {
        if (drop.current !== id) return;
        text += t;
        setEcho((parts) => [...parts, t]);
      });
    } catch {
      if (drop.current !== id) return;
      const fallback = answerFromRecord(found);
      text = fallback.text;
      setQuiet(Boolean(ENDPOINT));
      setEcho(text.split(/(?<= )/));
    }
    if (drop.current !== id) return;
    // The days the answer leans on are the ones that stay lit.
    const named = citedDays(text);
    const final = named.length ? named : found;
    setLit(final);
    if (named.length && named.join() !== found.join()) onLight(final);
    setState("answered");
  };

  return (
    <div className={`ask is-${state}`}>
      <form className="ask-form" onSubmit={ask}>
        <label htmlFor="ask-q">Ask the well about the 365 days</label>
        <div className="ask-row">
          <input
            id="ask-q"
            value={question}
            maxLength={300}
            autoComplete="off"
            onChange={(e) => setQuestion(e.target.value)}
            disabled={left <= 0}
          />
          <button type="submit" className="btn" disabled={!question.trim() || state === "listening" || left <= 0}>
            Drop it in
          </button>
        </div>
        {left <= 0 && <p className="ask-note">The well has answered enough for one visit. Come back tomorrow.</p>}
      </form>

      {sinking && (
        <p className="ask-sink" key={drop.current} aria-hidden="true">
          {sinking}
        </p>
      )}
      {state !== "idle" && <span className="ask-ripple" key={`r${drop.current}`} aria-hidden="true" />}

      <div className="ask-echo" aria-live="polite">
        {state === "listening" && !echo.length && <p className="ask-wait">{lit.length ? `${lit.length} ${lit.length === 1 ? "lamp" : "lamps"} lit above you.` : "Listening."}</p>}
        {echo.length > 0 && (
          <p className="ask-answer">
            {echo.map((t, i) => (
              <span key={i} style={{ "--i": i }}>
                {t}
              </span>
            ))}
          </p>
        )}
        {quiet && state === "answered" && <p className="ask-note">The AI is resting, so the well quotes its record.</p>}
      </div>

      {state === "answered" && lit.length > 0 && (
        <ul className="ask-days" aria-label="Days in this answer">
          {lit.slice(0, 6).map((n) => (
            <li key={n}>
              <button type="button" onClick={() => onVisit(n)}>
                Go to day {n}
                <small>{shortDate(days[n - 1].date)}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
