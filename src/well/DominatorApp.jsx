import { useCallback, useEffect, useRef, useState } from "react";
import Well from "./Well";
import Lamp from "./Lamp";
import Lift from "./Lift";
import Shout from "./Shout";
import { ASK } from "./variant";
import { Built, Contact, Films, Letter, Lines, OneDay, Record, Self, Work } from "./Sections";
import { letter } from "./life";
import { trackVisit } from "../lib/notify";
import VersionCard from "../version-card/VersionCard";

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

// The swarm happens in the well itself, so asking from anywhere dives you down to the water.
const lamp = () => window.dispatchEvent(new Event(ASK === "swarm" ? "well:dive" : "well:lamp"));

// Following the light: walk the well to a day, or bring a section into view and light it.
const visitDay = (n) => window.dispatchEvent(new CustomEvent("well:goto", { detail: n }));
const visitSection = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: still ? "instant" : "smooth", block: "start" });
  el.classList.remove("lamp-lit");
  void el.offsetWidth;
  el.classList.add("lamp-lit");
  setTimeout(() => el.classList.remove("lamp-lit"), 4000);
};

function Nav({ over }) {
  const menu = useRef(null);
  return (
    <header className={`nav ${over ? "is-over" : ""}`}>
      <a className="wordmark" href="#well">Harshit Yadav</a>
      <nav aria-label="Sections">
        {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
        <button type="button" className="nav-lamp" onClick={lamp}>Ask the well</button>
        <a className="nav-switch" href={original}>Original site</a>
      </nav>
      <button type="button" className="nav-lamp nav-lamp-small" onClick={lamp}>Ask</button>
      <details ref={menu} onClick={(e) => e.target.closest("a") && (menu.current.open = false)}>
        <summary>Sections</summary>
        <div>
          {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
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
      {ASK === "lamp" && <Lamp onVisit={visitDay} onSection={visitSection} />}
      {ASK === "lift" && <Lift onVisit={visitDay} onSection={visitSection} />}
      {ASK === "shout" && <Shout onVisit={visitDay} onSection={visitSection} />}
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
