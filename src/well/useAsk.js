import { useRef, useState } from "react";
import { kindOf, warmReply } from "../lib/feedback";
import { ENDPOINT, answerFromRecord, askWell, citedDays, feelingIn, findDays, findSection, loadRecord } from "./ask";

const SESSION_CAP = 8;
const STALL_MS = 15000; // no new words for this long: stop waiting and answer from the record
// Storage can be blocked (site data off); the well must still work, just without the cap.
const used = () => {
  try { return Number(sessionStorage.getItem("hy-well-n")) || 0; } catch { return 0; }
};
const save = (n) => {
  try { sessionStorage.setItem("hy-well-n", String(n)); } catch { /* storage blocked */ }
};

/**
 * One question to the well, shared by the water and the lamp. It finds the days and the
 * section that answer it, lights them (onLight), asks the AI, and falls back to the
 * record when the AI can't answer.
 */
export default function useAsk({ onLight, onAnswer } = {}) {
  const [state, setState] = useState("idle"); // idle, listening, answered
  const [asked, setAsked] = useState("");
  const [echo, setEcho] = useState([]); // pieces of the answer, each rises on its own
  const [lit, setLit] = useState([]);
  const [section, setSection] = useState(null);
  const [quiet, setQuiet] = useState(false);
  const [kind, setKind] = useState(null);
  const [left, setLeft] = useState(() => SESSION_CAP - used());
  const drop = useRef(0);

  const ask = async (question) => {
    const q = question.trim().slice(0, 300);
    if (!q || state === "listening" || left <= 0) return false;
    const n = used() + 1;
    save(n);
    setLeft(SESSION_CAP - n);
    const id = ++drop.current;
    setAsked(q);
    setEcho([]);
    setSection(null);
    setQuiet(false);
    setState("listening");

    // A hello, thanks or suggestion lights no days and leads nowhere: the year answers it as a whole.
    const kind = kindOf(q);
    setKind(kind);
    const rec = await loadRecord();
    if (drop.current !== id) return true;
    // The section the question itself points at (never the answer's words, which name too much).
    // Loose feeling words ("results", "slow", "focus") count only when no section matches, so
    // "What results did he get at work?" goes to Work, not to "It's too slow".
    const named = kind ? null : findSection(q, rec?.sections);
    const feeling = kind ? null : feelingIn(q, { loose: !named });
    const found = kind ? [] : findDays(q, feeling);
    setLit(found);
    onLight?.(found);
    const where = feeling ? rec?.sections?.find((s) => s.id === "lines") : null;
    const lead = where ? { id: where.id, title: where.title } : named;

    let text = "";
    let final = [];
    let unknown = false;
    // A stalled answer (slow network, a stuck model) is cut after STALL_MS without new words.
    const stop = new AbortController();
    let stall = setTimeout(() => stop.abort(), STALL_MS);
    try {
      if (!ENDPOINT) throw new Error("offline");
      await askWell(q, found, (t) => {
        if (drop.current !== id) return;
        clearTimeout(stall);
        stall = setTimeout(() => stop.abort(), STALL_MS);
        text += t;
        setEcho((parts) => [...parts, t]);
      }, stop.signal);
      // The days the AI's answer names stay lit; if it named none, the guesses go out.
      final = citedDays(text);
    } catch {
      if (drop.current !== id) return true;
      // Without the AI the record answers (or a warm reply), and the days it was given stay lit.
      const fallback = kind ? { text: warmReply(kind, "well"), days: [] } : answerFromRecord(found, lead);
      text = fallback.text;
      final = fallback.days;
      unknown = Boolean(fallback.unknown);
      setQuiet(Boolean(ENDPOINT) && !kind);
      setEcho(text.split(/(?<= )/));
    } finally {
      clearTimeout(stall);
    }
    if (drop.current !== id) return true;
    setLit(final);
    if (final.join() !== found.join()) onLight?.(final);
    setSection(kind ? null : lead);
    setState("answered");
    onAnswer?.({ text, days: final, section: kind ? null : lead, unknown, kind });
    return true;
  };

  return { state, asked, echo, lit, section, quiet, left, kind, ask, drop: drop.current };
}
