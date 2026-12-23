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

const GREETING = /^\s*(hi+|hello+|hey+|hiya|namaste|namaskar|yo|hola|good (morning|afternoon|evening|night))\b[\s,!.]*(harshit|bro|there|everyone|all|sir|well|buddy)?[\s!.]*$/i;
const THANKS = /\b(thanks?|thank you|thx|great (site|website|work|job|portfolio)|(love|loved|like|liked) (it|this|the site|your site|the website|the portfolio)|awesome|amazing|inspir(ing|ed|ation)|well done|keep (it up|going)|nice (site|website|work|portfolio|one)|beautiful|so cool|respect)\b/i;
const SUGGESTION = /\b(you should|you could|you can (add|try|make)|i suggest|suggestion|my advice|some advice|advice:|feedback|it would be (nice|good|great|better|cool)|would be (nice|great|better|cool) (if|to)|consider|could (add|improve|use|make)|why not|maybe (add|try|make)|my idea|an idea|idea:|recommend|improve|please add|add a|fix (the|this|your))\b/i;

/** "hello", "thanks", "suggestion", or null for an ordinary question. */
export function kindOf(text) {
  const t = text.trim();
  if (!t) return null;
  if (GREETING.test(t)) return "hello";
  if (SUGGESTION.test(t)) return "suggestion";
  // A thank-you that is really a question ("thanks, but what is MyDhira?") stays a question.
  if (THANKS.test(t) && !/\?\s*$/.test(t)) return "thanks";
  return null;
}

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

const sent = () => Number(sessionStorage.getItem("hy-fb-n") || 0);
const last = () => Number(sessionStorage.getItem("hy-fb-at") || 0);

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
      });
      ok = res.ok && (await res.json()).success === true;
    } catch {
      ok = false;
    }
    if (!ok) throw new Error("failed");
  }
  sessionStorage.setItem("hy-fb-n", String(sent() + 1));
  sessionStorage.setItem("hy-fb-at", String(Date.now()));
}
