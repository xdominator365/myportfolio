// Everything the Dominator's version needs. Loaded only when ?v=dominator is in the address,
// so visitors to the original site never download the 3D scene or these fonts.
import "@fontsource-variable/eczar/wght.css";
import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/latin-600.css";
import "@fontsource/mukta/devanagari-400.css";
import "./well.css";

document.title = "Harshit Yadav, 365 steps down";
document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#0a1513");
document.querySelector('meta[name="description"]')?.setAttribute("content", "A stepwell cut from 365 real days, one step for each day Harshit Yadav showed up, and the life around it.");

export { default } from "./DominatorApp";
