import React from "react";
import ReactDOM from "react-dom/client";

// Two versions of one site. The original is the default; ?v=dominator opens the stepwell.
// Each is its own chunk with its own styles, so neither one's CSS leaks into the other.
const dominator = new URLSearchParams(location.search).get("v") === "dominator";
(dominator ? import("./well/index.js") : import("./classic.js")).then(({ default: App, Switch }) => {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
      {Switch && <Switch />}
    </React.StrictMode>
  );
});
