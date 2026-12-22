import { useEffect, useRef, useState } from "react";
import { SplineScene } from "./SplineScene";
import "./version-card.css";

// Port of 21st.dev's SplineSceneBasic card, used as the door between the two versions.
// The same card sits in both, each one pointing at the other.
const SCENE = "https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode";
const base = import.meta.env.BASE_URL;

const sides = {
  dominator: {
    title: "There is another version of me",
    text: "This is the engineer. The Dominator's version is the 365 days I trained and posted without missing one, built as a Delhi stepwell you walk down.",
    action: "Open the Dominator's version",
    host: "vcard-in-original",
    button: "btn btn-primary",
    href: `${base}?v=dominator`,
  },
  original: {
    title: "There is another version of me",
    text: "This is the Dominator. The original site is the engineer: my work, projects, skills and certificates.",
    action: "Open the original site",
    host: "vcard-in-well",
    button: "btn",
    href: base,
  },
};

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
        <div className="vcard-scene">{near && <SplineScene scene={SCENE} className="vcard-canvas" />}</div>
      </div>
    </section>
  );
}
