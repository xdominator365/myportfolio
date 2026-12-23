import { useCallback, useEffect, useRef, useState } from "react";
import { chapters, days } from "./life";
import { delhiClock, hours, sunOverDelhi } from "./sun";
import { TOTAL } from "./geometry";
import AskWell from "./AskWell";
import { headline } from "./ask";

const PX_PER_DAY = 22;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Following the light to a section: bring it into view and let it glow for a moment.
const visitSection = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: reduced() ? "instant" : "smooth", block: "start" });
  el.classList.remove("lamp-lit");
  void el.offsetWidth;
  el.classList.add("lamp-lit");
  setTimeout(() => el.classList.remove("lamp-lit"), 4000);
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const longDate = (iso) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const frame = (id, size = "hqdefault") => `https://i.ytimg.com/vi/${id}/${size}.jpg`;

export default function Well({ onFilm, onVisible }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const well = useRef(null);
  const target = useRef({ dive: 0, day: 0, lift: 0 });
  const still = useRef(false);
  const glowUntil = useRef(0); // keep drawing while lamps are lighting up
  const [day, setDay] = useState(1);
  const [stage, setStage] = useState("rim"); // rim, steps, water
  const [hour, setHour] = useState("now");
  const [clock, setClock] = useState(delhiClock);
  const [paused, setPaused] = useState(reduced);
  const [flat, setFlat] = useState(false);

  // Where a day sits on the page, and back again.
  const measure = useCallback(() => {
    const vh = window.innerHeight;
    const top = wrap.current.getBoundingClientRect().top + window.scrollY;
    return { vh, top, start: top + vh, end: top + vh + TOTAL * PX_PER_DAY };
  }, []);
  const goTo = useCallback(
    (n, smooth) => {
      const { start } = measure();
      window.scrollTo({ top: start + n * PX_PER_DAY - PX_PER_DAY / 2, behavior: smooth && !reduced() ? "smooth" : "instant" });
    },
    [measure]
  );

  useEffect(() => {
    let raf = 0;
    let visible = true;
    let gone = false;
    let loop = () => {};
    const now = { dive: 0, day: 0, lift: 0 };

    const read = () => {
      const { vh, top, start, end } = measure();
      const y = window.scrollY;
      const t = target.current;
      t.dive = clamp((y - top) / vh, 0, 1);
      t.day = clamp((y - start) / PX_PER_DAY, 0, TOTAL);
      t.lift = clamp((y - end - vh * 0.15) / (vh * 1.1), 0, 1);
      setDay(clamp(Math.ceil(t.day), 1, TOTAL));
      setStage(t.dive < 0.85 ? "rim" : t.lift > 0.25 ? "water" : "steps");
      if (t.lift < 0.2) well.current?.swarm?.(null);
      loop();
    };

    import("./scene")
      .then(({ createWell }) => {
        if (gone) return;
        const w = (well.current = createWell(canvas.current, { onPick: (n) => goTo(n, true) }));
        w.setSun(sunOverDelhi());
        Object.assign(now, target.current);
        let last = performance.now();
        let time = 0;
        let drawn = 0;
        const tick = (t) => {
          raf = 0;
          const dt = Math.min((t - last) / 1000, 0.1);
          last = t;
          const k = reduced() ? 1 : 1 - Math.exp(-dt * 7);
          let moving = false;
          for (const key of ["dive", "day", "lift"]) {
            const gap = target.current[key] - now[key];
            if (Math.abs(gap) > 0.0004) moving = true;
            now[key] = Math.abs(gap) < 0.0004 ? target.current[key] : now[key] + gap * k;
          }
          if (!still.current) time += dt;
          // Full rate while travelling, 30 frames a second while only the lamps move.
          if (moving || t - drawn > 32) {
            w.render(now, time);
            drawn = t;
          }
          const glowing = t < glowUntil.current || w.busy();
          if (glowing && !moving) {
            w.render(now, time);
            drawn = t;
          }
          if (visible && !document.hidden && (moving || glowing || !still.current)) raf = requestAnimationFrame(tick);
        };
        loop = () => {
          if (!raf && visible) {
            last = performance.now();
            raf = requestAnimationFrame(tick);
          }
        };
        w.wake = () => {
          drawn = 0;
          loop();
        };
        loop();
      })
      .catch((err) => {
        console.warn("The 3D well needs WebGL. Showing the days without it.", err);
        setFlat(true);
      });

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      onVisible(visible);
      if (visible) loop();
    }, { rootMargin: "-60px 0px 0px" });
    io.observe(wrap.current);
    const onResize = () => {
      well.current?.resize();
      read();
      well.current?.wake?.();
    };
    const onShow = () => loop();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onShow);
    read();
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onShow);
      well.current?.dispose();
      well.current = null;
    };
  }, [measure, goTo, onVisible]);

  useEffect(() => {
    const set = () => {
      setClock(delhiClock());
      well.current?.setSun(hour === "now" ? sunOverDelhi() : hours[hour]);
      well.current?.wake?.();
    };
    set();
    const id = setInterval(set, 30000);
    return () => clearInterval(id);
  }, [hour]);

  // The lamp, asked from anywhere on the page, lights days and walks the well to them.
  useEffect(() => {
    const light = (e) => {
      well.current?.pick?.(e.detail);
      glowUntil.current = performance.now() + e.detail.length * 450 + 2500;
      well.current?.wake?.();
    };
    const visit = (e) => {
      light({ detail: [e.detail] });
      goTo(e.detail, true);
    };
    const swarm = (e) => {
      well.current?.swarm?.(e.detail);
      well.current?.wake?.();
    };
    // Dive: from anywhere on the page, all the way down to the water, then the question.
    const dive = () => {
      const { vh, end } = measure();
      window.scrollTo({ top: end + vh * 1.3, behavior: reduced() ? "instant" : "smooth" });
      const ready = () => (Math.abs(window.scrollY - (end + vh * 1.3)) < 4 || reduced() ? document.getElementById("ask-q")?.focus({ preventScroll: true }) : setTimeout(ready, 150));
      setTimeout(ready, 300);
    };
    window.addEventListener("well:dive", dive);
    window.addEventListener("well:swarm", swarm);
    window.addEventListener("well:light", light);
    window.addEventListener("well:goto", visit);
    return () => {
      window.removeEventListener("well:light", light);
      window.removeEventListener("well:swarm", swarm);
      window.removeEventListener("well:dive", dive);
      window.removeEventListener("well:goto", visit);
    };
  }, [goTo, measure]);

  useEffect(() => {
    still.current = paused;
    well.current?.wake?.();
  }, [paused]);

  // Keep the next few frames ready so the year plays like a flipbook.
  useEffect(() => {
    if (stage !== "steps") return;
    for (let i = 1; i <= 5; i++) {
      const next = days[day - 1 + i];
      if (next) new Image().src = frame(next.video);
    }
  }, [day, stage]);

  const today = days[day - 1];
  const chapter = chapters.findLast((c) => c.from <= day);
  const film = chapter.film ?? { video: today.video, label: `Watch day ${day}` };

  return (
    <section ref={wrap} id="well" className={`well is-${stage}`} style={{ "--walk": `${TOTAL * PX_PER_DAY}px` }}>
      <div className="well-stage">
        <canvas ref={canvas} className="well-canvas" hidden={flat} aria-hidden="true" />

        <div className="rim" inert={stage !== "rim" ? "" : undefined}>
          <h1>Harshit Yadav</h1>
          <p className="rim-line">Every step in this well is one day I showed up. There are 365.</p>
          <div className="rim-actions">
            <button type="button" className="btn" onClick={() => goTo(1, true)}>
              Go down
            </button>
            <a className="btn-quiet" href="#day">
              Skip to my life
            </a>
          </div>
        </div>

        <fieldset className="hours" inert={stage === "steps" ? "" : undefined}>
          <legend>Light in the well</legend>
          {Object.entries(hours).map(([id, h]) => (
            <label key={id}>
              <input type="radio" name="hour" value={id} checked={hour === id} onChange={() => setHour(id)} />
              <span>{id === "now" ? `Delhi, ${clock}` : h.label}</span>
            </label>
          ))}
          <button type="button" className="hold" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            {paused ? "Let the lamps flicker" : "Hold the lamps still"}
          </button>
        </fieldset>

        <div className="walk" inert={stage !== "steps" ? "" : undefined}>
          <p className="walk-note" key={chapter.from}>
            {chapter.note}
          </p>
          <div className="walk-day">
            <p className="walk-n">
              <span className="visually-hidden">Day </span>
              {day}
            </p>
            <div>
              <p className="walk-date">{longDate(today.date)}</p>
              <p className={`walk-line ${today.line.length > 110 ? "is-long" : ""}`}>{today.line || "No words that day. Only the video."}</p>
            </div>
          </div>
          <button type="button" className="walk-film" onClick={() => onFilm(film)}>
            <img src={frame(film.video)} alt="" width="480" height="360" />
            <span>{film.label}</span>
          </button>
          <label className="walk-range">
            <span className="visually-hidden">Move to a day</span>
            <input
              type="range"
              min="1"
              max={TOTAL}
              value={day}
              aria-valuetext={`Day ${day}, ${longDate(today.date)}`}
              onChange={(e) => goTo(+e.target.value)}
            />
          </label>
        </div>

        <div className="water" inert={stage !== "water" ? "" : undefined}>
          <h2>Look up. That was 365 days.</h2>
          <p>The well goes on below the water. Those steps are not built yet.</p>
          <AskWell
            onLight={(list) => {
              well.current?.swarm?.(null);
              well.current?.pick?.(list);
              glowUntil.current = performance.now() + list.length * 450 + 2500;
              well.current?.wake?.();
            }}
            onAnswer={({ text, days, section, unknown, kind }) => {
              well.current?.swarm?.(headline(text, days, section, unknown, kind));
              well.current?.wake?.();
            }}
            onVisit={(n) => {
              well.current?.swarm?.(null);
              goTo(n, true);
            }}
            onSection={(id) => {
              well.current?.swarm?.(null);
              visitSection(id);
            }}
          />
        </div>
      </div>
    </section>
  );
}
