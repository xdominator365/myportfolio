import { useState } from "react";
import { certifications, education, experience, hobbies, profile, projects, skills, socials, testimonial } from "../data/content";
import { sendMessage, trackEvent } from "../lib/notify";
import { channels, days, films, letter, posts, routine, troubles } from "./life";
import { frame } from "./Well";
import mydhira from "./mydhira.webp";

const plain = (s) => s.replace(/ — /g, ", ").replace(/ · /g, ", ");
const span = (s) => s.replace(/ — /g, " to ");
const shortDate = (iso) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function OneDay() {
  return (
    <section id="day" className="ground-stone day">
      <div className="container">
        <div className="head-row">
          <h2>What each of those days held</h2>
          <p>I was not chasing views. I was following the process.</p>
        </div>
        <ol className="stairs">
          {routine.map((r, i) => (
            <li key={r} style={{ "--i": i }}>
              {r}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Films({ onFilm }) {
  return (
    <section id="films" className="ground-night films">
      <div className="container">
        <div className="head-row">
          <h2>Five films to start with</h2>
          <p>
            All 365 are on <a href={channels.youtube}>YouTube</a> and <a href={channels.instagram}>Instagram</a>, as @xdominator365.
          </p>
        </div>
        <ul className="film-row">
          {films.map((f, i) => {
            const d = f.day ? days[f.day - 1] : f;
            return (
              <li key={d.video}>
                <button type="button" onClick={() => onFilm({ video: d.video, label: f.title })}>
                  <img src={frame(d.video, i === 0 ? "oar2" : "hqdefault")} alt="" loading="lazy" width="270" height="480" />
                  <strong>{f.title}</strong>
                  <span>{shortDate(d.date)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {posts.length > 0 && (
          <div className="posts">
            <h3>Posted since</h3>
            <ul>
              {posts.map((p) => (
                <li key={p.href}>
                  <a href={p.href}>{p.title}</a> <span>{shortDate(p.date)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

export function Self() {
  const gym = hobbies.find((h) => h.id === "gym").photos;
  return (
    <section id="dominator" className="ground-water self">
      <div className="container self-grid">
        <img className="self-main" src={gym[0]} alt="Harshit seated on a gym bench, facing the mirror" width="960" height="1280" loading="lazy" />
        <div className="self-words">
          <h2>The Dominator does not dominate other people. He dominates himself.</h2>
          <p>
            We live among AI and endless distraction, and keeping hold of yourself is hard. I want to do it and still enjoy my life. Both
            belong.
          </p>
          <p className="hindi" lang="hi">
            मन की नहीं सुनी
          </p>
          <p>“I did not listen to my mind.” It is what I posted on day 365.</p>
        </div>
        <div className="self-next">
          <h3>Version 3.0</h3>
          <p>
            When I reach my thirties I want to meet a new Harshit: stronger, more refined, with the physique to match. The steps under the
            water are how I get to him.
          </p>
        </div>
        <img className="self-side" src={profile.photos[0]} alt="Harshit in a black suit, smiling" width="800" height="800" loading="lazy" />
      </div>
    </section>
  );
}

export function Work() {
  return (
    <section id="work" className="ground-lime work">
      <div className="container">
        <div className="head-row">
          <h2>What I did for a living</h2>
          <p>
            Backend systems, mostly in Python, mostly on AWS. <a href={profile.resumeUrl} target="_blank" rel="noreferrer" onClick={() => trackEvent("📄 Résumé opened")}>Open my résumé</a>
          </p>
        </div>
        {experience.map((job) => (
          <article key={job.id} className="job">
            <div>
              <h3>{job.company}</h3>
              <p>{plain(job.role)}</p>
              <p className="soft">{span(job.period)}, {job.place.split(" · ")[0]}</p>
            </div>
            <ul>
              {(job.highlights.length ? job.highlights.map((h) => h.text) : [job.summary]).map((t) => (
                <li key={t}>{plain(t)}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Built() {
  const [dhira, claim] = projects;
  return (
    <section id="built" className="ground-stone built">
      <div className="container built-grid">
        <div className="built-words">
          <h2>MyDhira lets you trade without risking a rupee</h2>
          <p>An AI paper-trading platform I designed and built: FastAPI behind it, React in front, and trade records that can never be altered.</p>
          <a className="btn" href={dhira.link} target="_blank" rel="noreferrer" onClick={() => trackEvent("🚀 MyDhira opened")}>
            Try MyDhira
          </a>
        </div>
        <img className="built-shot" src={mydhira} alt="The MyDhira web app" width="1440" height="900" loading="lazy" />
        <div className="built-second">
          <h3>{claim.name}</h3>
          <p>
            A serverless service at Accenture that sorts and prioritises claims, and stays correct when many requests hit the same record at
            once.
          </p>
        </div>
      </div>
    </section>
  );
}

export function Lines({ onFilm }) {
  const [t, setT] = useState(0);
  const [i, setI] = useState(0);
  const set = troubles[t].days;
  const d = days[set[i % set.length] - 1];
  return (
    <section id="lines" className="ground-lime lines">
      <div className="container">
        <h2>Stuck on something? Take one of my days.</h2>
        <div className="asks" role="group" aria-label="What are you stuck on?">
          {troubles.map((x, n) => (
            <button
              key={x.ask}
              type="button"
              aria-pressed={n === t}
              onClick={() => {
                setT(n);
                setI(0);
              }}
            >
              {x.ask}
            </button>
          ))}
        </div>
        <figure aria-live="polite">
          <blockquote>{d.line}</blockquote>
          <figcaption>
            Day {d.n}, {shortDate(d.date)}
          </figcaption>
        </figure>
        <div className="lines-actions">
          <button type="button" className="btn" onClick={() => setI(i + 1)}>
            Another day
          </button>
          <button type="button" className="btn-quiet" onClick={() => onFilm({ video: d.video, label: `Day ${d.n}` })}>
            Watch day {d.n}
          </button>
        </div>
        <p className="soft">Some of these lines are mine and some are borrowed. I posted each one on the day shown.</p>
      </div>
    </section>
  );
}

export function Record() {
  const cert = certifications.featured;
  const rows = [
    [education.school, `${education.degree}, CGPA ${education.cgpa}`, span(education.period)],
    [cert.name.replace(" — ", ", "), <a href={cert.href} target="_blank" rel="noreferrer">See the certificate</a>, span(cert.validity)],
    ...certifications.others.map((c) => [c.name, c.detail, ""]),
  ];
  return (
    <section id="record" className="ground-night record">
      <div className="container record-grid">
        <div>
          <h2>What I studied and earned</h2>
          <table>
            <tbody>
              {rows.map(([a, b, c]) => (
                <tr key={a}>
                  <th scope="row">{a}</th>
                  <td>{b}</td>
                  <td className="num">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="record-side">
          <figure>
            <blockquote>“{testimonial.quote}”</blockquote>
            <figcaption>
              <a href={testimonial.href} target="_blank" rel="noreferrer">
                {testimonial.author}
              </a>
            </figcaption>
          </figure>
          <h3>Tools I know well</h3>
          <p>{skills.flatMap((s) => s.items).join(", ")}.</p>
          <h3>Away from the desk</h3>
          <p>Mountains, cities and coastlines whenever I can. Mind-bending science fiction and slow-burn thrillers when I can’t.</p>
        </div>
      </div>
    </section>
  );
}

export function Letter() {
  if (!letter.length) return null;
  return (
    <section id="letter" className="ground-lime letter">
      <div className="container">
        <h2>To whoever finds this</h2>
        {letter.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <p className="letter-sign">Harshit</p>
      </div>
    </section>
  );
}

// Everything on this page as plain text. It opens on any machine, with no website needed.
function lifeAsText() {
  const rule = "\n\n----------------------------------------\n\n";
  return [
    `HARSHIT YADAV\nThe Dominator, @xdominator365\nSaved on ${new Date().toISOString().slice(0, 10)}`,
    letter.length && `A LETTER\n\n${letter.join("\n\n")}`,
    `WORK\n\n${experience.map((j) => `${j.company}\n${plain(j.role)}, ${span(j.period)}\n${(j.highlights.length ? j.highlights.map((h) => h.text) : [j.summary]).map((t) => `- ${plain(t)}`).join("\n")}`).join("\n\n")}`,
    `BUILT\n\n${projects.map((p) => `${p.name}: ${plain(p.description)}`).join("\n\n")}`,
    `STUDIED AND EARNED\n\n${education.degree}, ${education.school}, ${span(education.period)}\n${certifications.featured.name.replace(" — ", ", ")}, ${span(certifications.featured.validity)}\n${certifications.others.map((c) => `${c.name}, ${c.detail}`).join("\n")}`,
    `365 DAYS\n\n${days.map((d) => `Day ${d.n}, ${d.date}${d.line ? `\n${d.line}` : ""}\nhttps://www.youtube.com/shorts/${d.video}`).join("\n\n")}`,
  ]
    .filter(Boolean)
    .join(rule);
}

export function Contact() {
  const [state, setState] = useState("idle"); // idle, sending, sent, failed, wait
  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    if (f.website) return;
    if (Date.now() - Number(sessionStorage.getItem("hy-msg") || 0) < 30000) return setState("wait");
    setState("sending");
    try {
      await sendMessage({ name: f.name.trim(), email: f.email.trim(), message: f.message.trim() });
      sessionStorage.setItem("hy-msg", Date.now());
      form.reset();
      setState("sent");
    } catch {
      setState("failed");
    }
  };
  const save = () => {
    const url = URL.createObjectURL(new Blob([lifeAsText()], { type: "text/plain;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: "harshit-yadav.txt" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const say = {
    idle: "",
    sending: "Sending…",
    sent: "Sent. It is on my phone now.",
    failed: `That did not go through. Write to ${profile.email} instead.`,
    wait: "You just sent one. Give it half a minute.",
  }[state];
  return (
    <footer id="contact" className="ground-water contact">
      <div className="container contact-grid">
        <div>
          <h2>Say something while I can still answer</h2>
          <ul className="reach">
            <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
            <li>
              <a href={`https://wa.me/${profile.whatsapp}?text=${encodeURIComponent("Hi Harshit, I found you at the bottom of the well.")}`} target="_blank" rel="noreferrer" onClick={() => trackEvent("💚 WhatsApp opened")}>
                WhatsApp
              </a>
            </li>
            {socials.map((s) => (
              <li key={s.label}><a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></li>
            ))}
            <li><a href={channels.youtube} target="_blank" rel="noreferrer">YouTube</a></li>
            <li><a href={channels.instagram} target="_blank" rel="noreferrer">Instagram</a></li>
          </ul>
        </div>
        <form onSubmit={submit}>
          <label>Your name<input name="name" required maxLength={80} autoComplete="name" /></label>
          <label>Your email, if you want a reply<input name="email" type="email" maxLength={120} autoComplete="email" /></label>
          <label>Your message<textarea name="message" required rows={5} maxLength={2000} /></label>
          <input className="visually-hidden" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <button className="btn" disabled={state === "sending"}>Send to Harshit</button>
          <p role="status" className="form-say">{say}</p>
        </form>
        <div className="keep">
          <p>I want this page to outlast me. Websites disappear, so it also fits in one plain text file, all 365 days included.</p>
          <button type="button" className="btn-quiet" onClick={save}>Save my life as text</button>
        </div>
        <p className="soft fine">Harshit Yadav, {profile.location}. Anonymous visit stats are collected.</p>
      </div>
    </footer>
  );
}
