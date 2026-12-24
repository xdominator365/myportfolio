/**
 * What kind of message a visitor typed: a greeting, thanks, a suggestion, or an ordinary
 * question (null). Pure, so it runs in Node for tests (npm test).
 */
const GREETING = /^\s*(hi+|hello+|hey+|hiya|namaste|namaskar|yo|hola|good (morning|afternoon|evening|night))\b[\s,!.]*(harshit|bro|there|everyone|all|sir|well|buddy)?[\s!.]*$/i;
const THANKS = /\b(thanks?|thank you|thx|great (site|website|work|job|portfolio)|(love|loved|like|liked) (it|this|the site|your site|the website|the portfolio)|awesome|amazing|inspir(ing|ed|ation)|well done|keep (it up|going)|nice (site|website|work|portfolio|one)|beautiful|so cool|respect)\b/i;
const SUGGESTION = /\b(you should|you could|you can (add|try|make)|i suggest|suggestion|my advice|some advice|advice:|feedback|it would be (nice|good|great|better|cool)|would be (nice|great|better|cool) (if|to)|consider|could (add|improve|use|make)|why not|maybe (add|try|make)|my idea|an idea|idea:|recommend|improve|please add|add a|fix (the|this|your))\b/i;

// A real question stays a question, even when it uses a suggestion word ("Would you recommend
// him?", "What did he improve at BDO?"), unless it plainly offers something ("Why not add…?").
const ASKS = /\?\s*$|^\s*(what|how|who|whom|whose|when|where|which|why|would|will|does|did|do|is|are|was|were|has|have|had|can|could|should|tell me|explain|show me|describe|list)\b/i;
const OFFERS = /\b(you should|you could|i suggest|i'd suggest|i would suggest|my (suggestion|advice|feedback|idea)|why not (add|try|make|put|show|use)|(can|could|would) you (please )?(add|make|fix|put|show|include)|(it )?would be (nice|good|great|better|cool) (if|to)|please add)\b/i;

/** "hello", "thanks", "suggestion", or null for an ordinary question. */
export function kindOf(text) {
  const t = text.trim();
  if (!t) return null;
  if (GREETING.test(t)) return "hello";
  if (OFFERS.test(t)) return "suggestion";
  if (ASKS.test(t)) return null;
  if (SUGGESTION.test(t)) return "suggestion";
  // A thank-you that is really a question ("thanks, but what is MyDhira?") stays a question.
  if (THANKS.test(t) && !/\?\s*$/.test(t)) return "thanks";
  return null;
}
