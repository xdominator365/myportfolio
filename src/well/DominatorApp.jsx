import { useCallback, useEffect, useRef, useState } from "react";
import Well from "./Well";
import { Built, Contact, Films, Letter, Lines, OneDay, Record, Self, Work } from "./Sections";
import { letter } from "./life";
import { trackVisit } from "../lib/notify";
import VersionCard from "../version-card/VersionCard";
import Suggest from "../components/Suggest";
import { canSend } from "../lib/feedback";

// The original site lives at the bare address; this version is ?v=dominator.
const original = import.meta.env.BASE_URL;

const links = [
  ["#day", "A day"],
  ["#films", "Films"],
  ["#dominator", "The Dominator"],
  ["#work", "Work"],
  ["#lines", "Lines"],
  ["#record", "Record"],
  ...(letter.length ? [["#letter", "Letter"]] : []),
  ["#contact", "Contact"],
];

// The year answers at the bottom of the well, so asking from anywhere dives you down to the water.
const lamp = () => window.dispatchEvent(new Event("well:dive"));
const suggest = () => window.dispatchEvent(new CustomEvent("feedback:open", { detail: {} }));

// Leave Harshit a suggestion, from the top bar or from the well's answer.
function Feedback() {
  const dialog = useRef(null);
  const [note, setNote] = useState(null);
  useEffect(() => {
    const open = (e) => setNote({ text: e.detail?.text || "", kind: e.detail?.kind || "suggestion", at: Date.now() });
    window.addEventListener("feedback:open", open);
    return () => window.removeEventListener("feedback:open", open);
  }, []);
  useEffect(() => {
    if (note) dialog.current.showModal();
  }, [note]);
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} className="feedback" aria-labelledby="feedback-h" onClose={() => setNote(null)} onClick={(e) => e.target === dialog.current && close()}>
      {note && (
        <div className="feedback-body">
          <h2 id="feedback-h">Leave Harshit a suggestion</h2>
          <Suggest key={note.at} initial={note.text} kind={note.kind} site="Dominator's version" onClose={close} className="suggest-well" />
        </div>
      )}
    </dialog>
  );
}

function Nav({ over }) {
  const menu = useRef(null);
  return (
    <header className={`nav ${over ? "is-over" : ""}`}>
      <a className="wordmark" href="#well">Harshit Yadav</a>
      <nav aria-label="Sections">
        {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
        <button type="button" className="nav-lamp" onClick={lamp}>Ask the well</button>
        {canSend && <button type="button" className="nav-suggest" onClick={suggest}>Suggest</button>}
        <a className="nav-switch" href={original}>Original site</a>
      </nav>
      <button type="button" className="nav-lamp nav-lamp-small" onClick={lamp}>Ask</button>
      <details ref={menu} onClick={(e) => e.target.closest("a") && (menu.current.open = false)}>
        <summary>Sections</summary>
        <div>
          {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          {canSend && <button type="button" className="nav-suggest" onClick={() => ((menu.current.open = false), suggest())}>Leave a suggestion</button>}
          <a className="nav-switch" href={original}>Original site</a>
        </div>
      </details>
    </header>
  );
}

export default function App() {
  const [film, setFilm] = useState(null);
  const [over, setOver] = useState(true);
  const dialog = useRef(null);
  const openFilm = useCallback((f) => setFilm(f), []);

  useEffect(() => {
    trackVisit();
  }, []);
  useEffect(() => {
    if (film) dialog.current.showModal();
  }, [film]);

  return (
    <>
      <Nav over={over} />
      <main>
        <Well onFilm={openFilm} onVisible={setOver} />
        <OneDay />
        <Films onFilm={openFilm} />
        <Self />
        <Work />
        <VersionCard to="original" />
        <Built />
        <Lines onFilm={openFilm} />
        <Record />
        <Letter />
      </main>
      <Contact />
      <Feedback />
      <dialog ref={dialog} className="film" aria-label={film?.label} onClose={() => setFilm(null)} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        {film && (
          <>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${film.video}?autoplay=1&rel=0&playsinline=1`}
              title={film.label}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <div>
              <a href={`https://www.youtube.com/shorts/${film.video}`} target="_blank" rel="noreferrer">Open on YouTube</a>
              <button type="button" className="btn-quiet" onClick={() => dialog.current.close()}>Close</button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
