import { Component, useEffect, useRef, useState } from "react";
import poster from "./robot-poster.webp";
import { SplineScene } from "./SplineScene";
import "./version-card.css";

// Port of 21st.dev's SplineSceneBasic card, used as the door between the two versions.
// The same card sits in both, each one pointing at the other.
// The robot scene by Serafim (21st.dev "Spline Scene", MIT), copied here so it cannot
// disappear or change if the original on Spline is removed.
const SCENE = `${import.meta.env.BASE_URL}version-card/robot.splinecode`;
const base = import.meta.env.BASE_URL;

// Every claim here is from the real record: 365 posted days, 13 Nov 2023 to 10 Jan 2025,
// six days a week with Sunday off, alongside a full-time job as a software engineer.
const sides = {
  dominator: {
    title: "365 training days. Not one skipped.",
    text: "From November 2023 to January 2025 I trained six days a week and posted every session, alongside a full-time job as a software engineer. That same habit is what I bring to your project. The Dominator's version is the full record, all 365 days.",
    action: "See the 365 days",
    host: "vcard-in-original",
    button: "btn btn-primary",
    href: `${base}?v=dominator`,
  },
  original: {
    title: "The same habit, at work",
    text: "I build software the way I trained: steady work, week after week. The original site shows that side of me: my jobs, projects, skills and certificates.",
    action: "See my work",
    host: "vcard-in-well",
    button: "btn",
    href: base,
  },
};

// If the 3D scene fails (no WebGL, a chunk or the scene file missing), show the still
// instead. Without this, one decorative card could take the whole page down.
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.warn("The 3D card could not load. Showing a still image.", err); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

// Save-data and reduced-motion visitors get the still and skip the ~2 MB download.
const still = () =>
  navigator.connection?.saveData === true || matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function VersionCard({ to }) {
  const side = sides[to];
  const ref = useRef(null);
  const [near, setNear] = useState(false);

  // Fetch the 3D scene only when the card comes close to the screen.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), { rootMargin: "300px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className={`vcard-wrap ${side.host}`} aria-labelledby={`vcard-${to}`}>
      <div className="vcard">
        <svg className="vcard-spotlight" viewBox="0 0 3787 2842" fill="none" aria-hidden="true">
          <g filter="url(#vcard-blur)">
            <ellipse cx="1924.71" cy="273.501" rx="1924.71" ry="273.501" transform="matrix(-0.822377 -0.568943 -0.568943 0.822377 3631.88 2291.09)" fill="var(--vcard-glow)" fillOpacity="0.21" />
          </g>
          <defs>
            <filter id="vcard-blur" x="0.86" y="0.84" width="3785.16" height="2840.26" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
              <feFlood floodOpacity="0" result="bg" />
              <feBlend in="SourceGraphic" in2="bg" result="shape" />
              <feGaussianBlur stdDeviation="151" />
            </filter>
          </defs>
        </svg>
        <div className="vcard-text">
          <h2 id={`vcard-${to}`}>{side.title}</h2>
          <p>{side.text}</p>
          <a className={`vcard-action ${side.button}`} href={side.href}>{side.action}</a>
        </div>
        <div className="vcard-scene">
          {near && (() => {
            const image = <img className="vcard-poster" src={poster} alt="" />;
            return still() ? image : (
              <SceneBoundary fallback={image}>
                <SplineScene scene={SCENE} className="vcard-canvas" />
              </SceneBoundary>
            );
          })()}
        </div>
      </div>
    </section>
  );
}
