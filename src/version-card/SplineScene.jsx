import { Suspense, lazy } from "react";

// Port of 21st.dev's SplineScene (splite.tsx) for this Vite + plain CSS site.
// The Spline runtime is about 2 MB, so it is split out and only fetched when asked for.
const Spline = lazy(() => import("@splinetool/react-spline"));

export function SplineScene({ scene, className }) {
  return (
    <Suspense fallback={<span className="vcard-loader" aria-hidden="true" />}>
      <Spline scene={scene} className={className} />
    </Suspense>
  );
}
