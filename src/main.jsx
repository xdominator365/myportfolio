import React from "react";
import ReactDOM from "react-dom/client";

// Two versions of one site. The original is the default; ?v=dominator opens the stepwell.
// Each is its own chunk with its own styles, so neither one's CSS leaks into the other.
const dominator = new URLSearchParams(location.search).get("v") === "dominator";

// Each version's import() must stay its own expression. When both sit in one
// `a ? import(x) : import(y)`, Vite's build gives them one shared stylesheet list, and the
// stepwell was served the original site's CSS instead of its own. The dev server hides
// this. An if/else is not enough either, because the minifier turns it back into `a ? b : c`.
const versions = {
  dominator: () => import("./well/index.js"),
  original: () => import("./classic.js"),
};

versions[dominator ? "dominator" : "original"]().then(({ default: App }) => {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}).catch((err) => {
  // Usually a tab left open across a new deploy, asking for a file that no longer exists.
  // Reload once to pick up the new files; if that also fails, say so instead of a blank page.
  console.error(err);
  if (!sessionStorage.getItem("reloaded")) {
    sessionStorage.setItem("reloaded", "1");
    location.reload();
  } else {
    sessionStorage.removeItem("reloaded");
    document.getElementById("root").textContent = "This page could not load. Please refresh it.";
  }
});
