import React from "react";
import ReactDOM from "react-dom/client";

// Two versions of one site. The original is the default; ?v=dominator opens the stepwell.
// Each is its own chunk with its own styles, so neither one's CSS leaks into the other.
const dominator = new URLSearchParams(location.search).get("v") === "dominator";
(dominator ? import("./well/index.js") : import("./classic.js")).then(({ default: App }) => {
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
