import { days } from "./life";
import { canSend } from "../lib/feedback";

const leaveNote = (text, kind) => window.dispatchEvent(new CustomEvent("feedback:open", { detail: { text, kind } }));

const shortDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** The answer as it rises, and where the light leads: the days it names and the section it came from. */
export default function Echo({ a, onVisit, onSection }) {
  return (
    <>
      <div className="ask-echo" aria-live="polite">
        {a.state === "listening" && !a.echo.length && (
          <p className="ask-wait">{a.lit.length ? `${a.lit.length} ${a.lit.length === 1 ? "lamp" : "lamps"} lit in the well.` : "Listening."}</p>
        )}
        {a.echo.length > 0 && (
          <p className="ask-answer">
            {a.echo.map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </p>
        )}
        {a.quiet && a.state === "answered" && <p className="ask-note">The AI is resting, so the well quotes its record.</p>}
      </div>
      {a.state === "answered" && canSend && (a.kind === "suggestion" || a.kind === "thanks") && (
        <button type="button" className="btn ask-note-send" onClick={() => leaveNote(a.asked, a.kind)}>
          Send it to Harshit
        </button>
      )}
      {a.state === "answered" && (a.lit.length > 0 || a.section) && (
        <ul className="ask-days" aria-label="Follow the light">
          {a.lit.slice(0, 5).map((n) => (
            <li key={n}>
              <button type="button" onClick={() => onVisit(n)}>
                Go to day {n}
                <small>{shortDate(days[n - 1].date)}</small>
              </button>
            </li>
          ))}
          {a.section && (
            <li>
              <button type="button" onClick={() => onSection(a.section.id)}>
                Take me there
                <small>{a.section.title}</small>
              </button>
            </li>
          )}
        </ul>
      )}
    </>
  );
}
