import { useEffect, useRef, useState } from "react";
import { canSend, sendFeedback } from "../lib/feedback";

const SAY = {
  sending: "Sending…",
  sent: "Sent. Harshit will read it himself. Thank you.",
  failed: "That didn't go through. Your note is still here, so try again, or use the contact form.",
  wait: "You just sent one. Give it half a minute.",
  cap: "That's all the notes for one visit. The contact form still reaches him.",
  off: "Sending isn't switched on yet. The contact form reaches him.",
};

/**
 * Leave Harshit a suggestion: the visitor sees exactly what he will get, adds a name
 * and email only if they want, and sends. Thanks appear only once it really went.
 */
export default function Suggest({ initial = "", kind = "suggestion", site, onClose, className = "" }) {
  const [message, setMessage] = useState(initial);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bot, setBot] = useState("");
  const [state, setState] = useState(canSend ? "idle" : "off");
  const box = useRef(null);
  useEffect(() => box.current?.focus(), []);

  const send = async (e) => {
    e.preventDefault();
    if (!message.trim() || state === "sending") return;
    setState("sending");
    try {
      await sendFeedback({ message, name, email, kind, site, botcheck: bot });
      setState("sent");
    } catch (err) {
      setState(SAY[err.message] ? err.message : "failed");
    }
  };

  if (state === "sent")
    return (
      <div className={`suggest is-sent ${className}`} role="status">
        <p className="suggest-done">{SAY.sent}</p>
        {onClose && (
          <button type="button" className="suggest-quiet" onClick={onClose}>
            Close
          </button>
        )}
      </div>
    );

  return (
    <form className={`suggest is-${state} ${className}`} onSubmit={send}>
      <label htmlFor={`sg-msg-${site}`}>Your note to Harshit</label>
      <textarea ref={box} id={`sg-msg-${site}`} rows={3} maxLength={1500} value={message} onChange={(e) => setMessage(e.target.value)} disabled={state === "off"} />
      <div className="suggest-row">
        <div>
          <label htmlFor={`sg-name-${site}`}>Name (optional)</label>
          <input id={`sg-name-${site}`} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} disabled={state === "off"} />
        </div>
        <div>
          <label htmlFor={`sg-mail-${site}`}>Email, if you want a reply (optional)</label>
          <input id={`sg-mail-${site}`} type="email" maxLength={120} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={state === "off"} />
        </div>
      </div>
      <input className="suggest-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={bot} onChange={(e) => setBot(e.target.value)} />
      {message.trim() && state !== "off" && (
        <div className="suggest-preview">
          <span>Harshit will get this by email:</span>
          <p>{message.trim()}</p>
          <small>From {name.trim() || "a visitor"}{email.trim() ? `, reply to ${email.trim()}` : ", no reply address"}</small>
        </div>
      )}
      <div className="suggest-actions">
        <button type="submit" className="suggest-send" disabled={!message.trim() || state === "sending" || state === "off" || state === "cap"}>
          Send to Harshit
        </button>
        {onClose && (
          <button type="button" className="suggest-quiet" onClick={onClose}>
            Not now
          </button>
        )}
      </div>
      {SAY[state] && state !== "idle" && (
        <p className="suggest-say" role={state === "failed" ? "alert" : "status"}>
          {SAY[state]}
          {(state === "failed" || state === "off" || state === "cap") && (
            <>
              {" "}
              <a href="#contact" onClick={onClose}>Go to the contact form</a>
            </>
          )}
        </p>
      )}
    </form>
  );
}
