// "Ask the well": find the days that answer a question, then ask the AI about them.
import { chapters, days, troubles } from "./life";

export const ENDPOINT = import.meta.env.VITE_CHAT_ENDPOINT || "";
const MAX_DAYS = 12;

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const STOP = new Set(
  "the and was what did how his him he you your are for with that this then than from have has had who when where why which does day days any about into over just like more most much some very will would there their them they its it's harshit dominator well".split(" ")
);
// Words a visitor might use that the record says differently.
const ALSO = { lift: "kg", lifted: "kg", weight: "kg", strongest: "kg", strong: "kg", heaviest: "kg", veg: "vegetarian", diet: "vegetarian", food: "vegetarian", meat: "vegetarian", sunday: "rest", quit: "motivation", motivate: "motivation", motivated: "motivation", habit: "habit", gita: "gita", bhagavad: "gita" };

const words = (s) => s.toLowerCase().normalize("NFKD").match(/[a-z0-9]+/g) || [];

// The page's own "Take one of my days" list: a feeling, and the days Harshit picked for it.
const FEELINGS = [
  [/(can.?t|cannot|hard to|struggle to) (start|begin|get started)|\b(lazy|procrastinat\w*)/, "I can’t start"],
  [/\b(quit|quitting|give up|giving up|stop|stopping)\b/, "I want to quit"],
  [/\b(afraid|fear|scared|nervous|anxious)\b/, "I’m afraid"],
  [/\b(fail|failed|failure|failing|mistake)\w*/, "I failed"],
  [/\b(bor(ed|ing)|dull|same thing)\b/, "It’s boring"],
  [/\b(too slow|so slow|no results|patience|impatient)\b/, "It’s too slow"],
  [/\b(distract\w*|social media)\b/, "I’m distracted"],
];
// Everyday words that also name a feeling: only a feeling when nothing else on the page matches.
const LOOSE = [
  [/\b(slow|results|progress|patient)\b/, "It’s too slow"],
  [/\bfocus\w*/, "I’m distracted"],
];
/** The page's "Take one of my days" feeling a question is about, if any. */
export const feelingIn = (q, { loose = false } = {}) => {
  const s = q.toLowerCase();
  // Loose words also need the visitor to be talking about themself ("I", "my", "feel").
  const own = loose && /\b(i|i'm|im|my|me|feel\w*)\b/.test(s);
  const hit = FEELINGS.find(([re]) => re.test(s)) || (own && LOOSE.find(([re]) => re.test(s)));
  return hit ? troubles.find((t) => t.ask === hit[1]) : null;
};

/** The days (numbers, best first) that hold something about the question. */
export function findDays(question, feeling = feelingIn(question)) {
  const q = question.toLowerCase();
  const score = new Map();
  const add = (n, s) => n >= 1 && n <= days.length && score.set(n, (score.get(n) || 0) + s);

  feeling?.days.forEach((n, i) => add(n, 20 - i));

  // "day 126", "day 1"
  for (const m of q.matchAll(/day\s*#?\s*(\d{1,3})/g)) add(+m[1], 100);
  if (/\b(first|start|began|begin)\b/.test(q)) add(1, 6);
  if (/\b(last|final|end|ended|finish|finished)\b/.test(q)) add(days.length, 6);

  // A month, with or without a year: every day posted then, thinned out below.
  // Whole words only ("maybe" is not May), and a bare "may" only as "in May" or beside a year.
  const year = q.match(/\b(2023|2024|2025)\b/)?.[1];
  const month = MONTHS.findIndex((m) =>
    m === "may" ? /\bin may\b/.test(q) || (year && /\bmay\b/.test(q)) : new RegExp(`\\b(${m}|${m.slice(0, 3)})\\b`).test(q)
  );
  if (month >= 0 || year) {
    for (const d of days) {
      const [y, mo] = d.date.split("-");
      if ((month < 0 || +mo === month + 1) && (!year || y === year)) add(d.n, 2 + (d.line ? 1 : 0));
    }
  }

  // Words, matched against each day's line and each chapter's note.
  const terms = [...new Set(words(q).filter((w) => w.length > 2 && !STOP.has(w) && !/^(2023|2024|2025)$/.test(w) && !MONTHS.some((m) => w === m || w === m.slice(0, 3))).flatMap((w) => [w, ALSO[w]].filter(Boolean)))];
  if (terms.length) {
    for (const d of days) {
      const have = new Set(words(d.line));
      const hits = terms.filter((t) => have.has(t) || (t.length > 4 && d.line.toLowerCase().includes(t))).length;
      if (hits) add(d.n, hits * 3);
    }
    for (const c of chapters) {
      const have = new Set(words(c.note));
      const hits = terms.filter((t) => have.has(t)).length;
      if (hits) add(c.from, hits * 5);
    }
  }

  const ranked = [...score.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([n]) => n);
  if (ranked.length <= MAX_DAYS) return ranked;
  // Too many (a whole month, a common word): keep the best, spread through the year.
  const top = score.get(ranked[0]);
  const best = ranked.filter((n) => score.get(n) === top);
  if (best.length <= MAX_DAYS) return [...best, ...ranked.slice(best.length, MAX_DAYS)];
  const step = best.length / MAX_DAYS;
  return Array.from({ length: MAX_DAYS }, (_, i) => best[Math.floor(i * step)]).sort((a, b) => a - b);
}

/** Day numbers the answer names ("Day 126", "days 3 and 4" counts only "Day N" forms). */
export const citedDays = (text) => [...new Set([...text.matchAll(/\bday\s+(\d{1,3})\b/gi)].map((m) => +m[1]).filter((n) => n >= 1 && n <= days.length))];

/** Streams the AI's answer. Throws when the AI can't answer, so the caller falls back. */
export async function askWell(question, picked, onText, signal) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "well", days: picked, messages: [{ role: "user", content: question }] }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`well ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let any = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const frames = buf.split("\n\n");
    buf = frames.pop();
    for (const frame of frames) {
      const data = frame.split("\n").find((l) => l.startsWith("data: "))?.slice(6);
      if (!data) continue;
      const msg = JSON.parse(data);
      if (msg.error) throw new Error(msg.error);
      if (msg.t) {
        any = true;
        onText(msg.t);
      }
    }
  }
  if (!any) throw new Error("silent");
}

/* ---------- the page's sections, for "follow the light" ---------- */

let record = null;
/** The record the build publishes (days, chapter notes, each section's words). */
export const loadRecord = () =>
  (record ??= fetch(`${import.meta.env.BASE_URL}well-days.json`)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null));

/** The section of the page that best matches a question, or null. */
export function findSection(text, sections = []) {
  const terms = [...new Set(words(text).filter((w) => w.length > 3 && !STOP.has(w)).flatMap((w) => [w, ALSO[w]].filter(Boolean)))];
  let best = null;
  for (const s of sections) {
    const title = new Set(words(s.title));
    const body = new Set(words(s.text));
    const score = terms.reduce((n, t) => n + (title.has(t) ? 3 : 0) + (body.has(t) ? 1 : 0), 0);
    if (score >= 2 && (!best || score > best.score)) best = { id: s.id, title: s.title, score };
  }
  return best && { id: best.id, title: best.title };
}

/** What the well says when the AI can't answer: the record itself. */
export function answerFromRecord(picked, section) {
  if (!picked.length && section) return { text: `The page holds that under “${section.title}”. Follow the light to read it.`, days: [] };
  if (!picked.length) return { text: "The well has nothing on that. It only holds what this page holds: the 365 days, the work, and the rest below.", days: [], unknown: true };
  const shown = picked.slice(0, 3).map((n) => days[n - 1]);
  const lines = shown.map((d) => `Day ${d.n}: ${d.line ? `“${d.line}”` : "a video, no words that day."}`);
  const more = picked.length > 3 ? ` ${picked.length - 3} more ${picked.length - 3 === 1 ? "day is" : "days are"} lit above you.` : "";
  return { text: `${lines.join(" ")}${more}`, days: picked };
}

// The few characters the year spells out for an answer: the number that matters, the day,
// or the place on the page. "?" when the well doesn't hold it.
const PLACES = { work: "BDO INDIA", built: "MYDHIRA", record: "B.TECH", films: "FILMS", lines: "KEEP GOING", day: "THE ROUTINE", dominator: "YOURSELF", contact: "SAY HI" };
export function headline(answer, cited, section, unknown, kind) {
  if (kind) return { hello: "HELLO", thanks: "THANK YOU", suggestion: "NOTED" }[kind];
  if (unknown || /doesn.?t hold|does not hold|has nothing|don.?t know|not in (the|this)|no information/i.test(answer)) return "?";
  // A weight or a count of days, but not "365 days", which every answer could say.
  const amount = [...answer.matchAll(/\b(\d{2,4})\s?(kg|days)\b/gi)].find((m) => !(m[1] === "365" && /days/i.test(m[2])));
  if (amount) return `${amount[1]} ${amount[2].toUpperCase()}`;
  if (cited.length === 1) return `DAY ${cited[0]}`;
  if (cited.length > 1) return `${cited.length} DAYS`;
  if (section && PLACES[section.id]) return PLACES[section.id];
  const year = answer.match(/\b(20(23|24|25))\b/);
  return year ? year[1] : "365";
}
