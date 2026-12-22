import { useEffect, useState } from "react";

// The way into the Dominator's version. On a phone it steps aside while you read
// down the page and comes back when you scroll up, so it never sits on the text.
export default function VersionSwitch() {
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY;
      if (Math.abs(y - last) > 8) setAway(y > last && y > 200);
      last = y;
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  return (
    <a className={`version-switch${away ? " is-away" : ""}`} href={`${import.meta.env.BASE_URL}?v=dominator`}>
      The Dominator's version
    </a>
  );
}
