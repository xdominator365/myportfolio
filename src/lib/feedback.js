/**
 * Feedback for both versions: notice when a visitor says hello, thanks, or offers a
 * suggestion instead of asking, and send what they choose to Harshit by email.
 *
 * Delivery is Web3Forms (free plan, sent from the browser, as their free plan requires).
 * The access key only lets people email Harshit, so it lives in the code below.
 * VITE_WEB3FORMS_KEY overrides it; set it to "" to switch sending off.
 * VITE_FEEDBACK_DRY=1 is for local testing: nothing is sent, the result is logged.
 */
// The site's Web3Forms access key. It is public by design: it can only send to Harshit's inbox.
const KEY = import.meta.env.VITE_WEB3FORMS_KEY ?? "9f1c306e-4a54-4cf4-871e-5859af411b8d";
const DRY = import.meta.env.VITE_FEEDBACK_DRY === "1";
export const canSend = Boolean(KEY || DRY);

const SEND_CAP = 3; // per visit
const GAP_MS = 30000; // between sends

export { kindOf } from "./kind.js";

/** A warm reply that needs no AI: used when the AI is resting. */
export function warmReply(kind, where = "site") {
  if (kind === "hello")
    return where === "well"
      ? "Hello, and welcome down here. Ask the well anything about the 365 days, his work, or the rest of this page."
      : "Hi, welcome! Ask me anything about Harshit's work, projects or skills.";
  if (kind === "thanks") return "Thank you, that means a lot. If you'd like Harshit to read it himself, send it to him below.";
  if (kind === "suggestion") return "Thank you for the idea. Send it to Harshit below and he will read it himself.";
  return "";
}

// Storage can be blocked (strict privacy settings). Then the per-visit cap is skipped,
// rather than the note never going, or going and still showing "didn't go through".
const read = (k) => {
  try {
    return Number(sessionStorage.getItem(k)) || 0;
  } catch {
    return 0;
  }
};
const write = (k, v) => {
  try {
    sessionStorage.setItem(k, String(v));
  } catch {
    /* blocked: nothing to remember */
  }
};
const sent = () => read("hy-fb-n");
const last = () => read("hy-fb-at");

/** Sends one note to Harshit. Throws an Error whose message is "off", "cap", "wait" or "failed". */
export async function sendFeedback({ message, name = "", email = "", kind = "suggestion", site, botcheck = "" }) {
  if (!canSend) throw new Error("off");
  if (botcheck) return; // a bot filled the hidden field: say thanks, send nothing
  if (sent() >= SEND_CAP) throw new Error("cap");
  if (Date.now() - last() < GAP_MS) throw new Error("wait");
  const note = {
    subject: `Portfolio ${kind === "suggestion" ? "suggestion" : "note"} (${site})`,
    from_name: name.trim() || "A visitor",
    name: name.trim() || "(not given)",
    email: email.trim() || undefined,
    message: message.trim(),
    site,
    page: location.href.split("#")[0],
  };
  if (DRY) {
    await new Promise((r) => setTimeout(r, 900));
    if (new URLSearchParams(location.search).get("feedback") === "fail") throw new Error("failed");
    console.info("[feedback, dry run: nothing was sent]", note);
  } else {
    let ok = false;
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: KEY, botcheck: false, ...note }),
        // No answer in 15 s counts as failed, so the card never sits on "Sending…".
        signal: AbortSignal.timeout?.(15000),
      });
      ok = res.ok && (await res.json()).success === true;
    } catch {
      ok = false;
    }
    if (!ok) throw new Error("failed");
  }
  write("hy-fb-n", sent() + 1);
  write("hy-fb-at", Date.now());
}
