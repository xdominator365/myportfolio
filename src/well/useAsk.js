import { useRef, useState } from "react";
import { kindOf, warmReply } from "../lib/feedback";
import { ENDPOINT, answerFromRecord, askWell, citedDays, feelingIn, findDays, findSection, loadRecord } from "./ask";

const SESSION_CAP = 8;
const used = () => Number(sessionStorage.getItem("hy-well-n") || 0);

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
    sessionStorage.setItem("hy-well-n", String(n));
    setLeft(SESSION_CAP - n);
    const id = ++drop.current;
    setAsked(q);
    setEcho([]);
    setSection(null);
    setQuiet(false);
    setState("listening");

    // A hello, thanks or suggestion lights no days: the year answers it as a whole.
    const kind = kindOf(q);
    setKind(kind);
    const found = kind ? [] : findDays(q);
    setLit(found);
    onLight?.(found);
    const rec = await loadRecord();
    // A feeling from the page's "Take one of my days" list leads there; otherwise the section
    // the question itself points at (never the answer's words, which name too much).
    const where = feelingIn(q) ? rec?.sections?.find((s) => s.id === "lines") : null;
    const lead = where ? { id: where.id, title: where.title } : findSection(q, rec?.sections);

    let text = "";
    let live = false;
    try {
      if (!ENDPOINT) throw new Error("offline");
      await askWell(q, found, (t) => {
        if (drop.current !== id) return;
        text += t;
        live = true;
        setEcho((parts) => [...parts, t]);
      });
    } catch {
      if (drop.current !== id) return true;
      const fallback = kind ? { text: warmReply(kind, "well") } : answerFromRecord(found, lead);
      text = fallback.text;
      setQuiet(Boolean(ENDPOINT) && !kind);
      setEcho(text.split(/(?<= )/));
    }
    if (drop.current !== id) return true;
    // The days the answer leans on stay lit. If the AI named none, the guesses go out;
    // without the AI, the days it quoted stay lit.
    const named = citedDays(text);
    const final = named.length || live ? named : found;
    setLit(final);
    if (final.join() !== found.join()) onLight?.(final);
    setSection(kind ? null : lead);
    setState("answered");
    onAnswer?.({ text, days: final, section: kind ? null : lead, kind });
    return true;
  };

  return { state, asked, echo, lit, section, quiet, left, kind, ask, drop: drop.current };
}
