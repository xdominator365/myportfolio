import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const commit = (() => {
  try {
    return execSync("git rev-parse --short HEAD").toString().trim();
  } catch {
    return "dev";
  }
})();

// The words of each section of the Dominator's version, rendered from the real
// components, so the well knows exactly what the page says and nothing more.
// The AI is told never to write out his email or number, so it is never given them.
const noContact = (s) => s.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "").replace(/\+?\d[\d\s-]{8,}\d/g, "").replace(/\s+/g, " ").trim();

async function pageText(server) {
  const require = createRequire(import.meta.url);
  const { createElement } = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const S = await server.ssrLoadModule("/src/well/Sections.jsx");
  const plain = (html) =>
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#x27;|&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, " ")
      .trim();
  return ["OneDay", "Films", "Self", "Work", "Built", "Lines", "Record", "Letter", "Contact"]
    .map((name) => renderToStaticMarkup(createElement(S[name], { onFilm() {} })))
    .map((html) => ({ id: html.match(/id="([^"]+)"/)?.[1], title: plain(html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1] || ""), text: noContact(plain(html)) }))
    .filter((s) => s.id && s.text);
}

/**
 * Emits dist/chat-context.json — the portfolio facts the AI chat proxy
 * uses as its system prompt — generated from src/data/content.js via
 * src/lib/knowledge.js, so the AI can never contradict the site.
 */
const chatContext = () => ({
  name: "chat-context",
  apply: "build",
  async closeBundle() {
    const { createServer } = await import("vite");
    const server = await createServer({
      configFile: false,
      logLevel: "silent",
      server: { middlewareMode: true },
      appType: "custom",
      ssr: { external: ["react", "react-dom"] },
      esbuild: { jsx: "automatic" },
    });
    try {
      const { buildKnowledge } = await server.ssrLoadModule("/src/lib/knowledge.js");
      const facts = buildKnowledge();
      writeFileSync("dist/chat-context.json", JSON.stringify({ generatedAt: new Date().toISOString(), facts }));
      console.log(`✔ chat-context.json: ${facts.length} facts`);
      // The 365-day record, for "Ask the well" in the Dominator's version. The worker reads
      // days from here by number, so a visitor can't hand it made-up days.
      const { days, chapters } = await server.ssrLoadModule("/src/well/life.js");
      const sections = await pageText(server);
      writeFileSync(
        "dist/well-days.json",
        JSON.stringify({ days: days.map((d) => [d.n, d.date, d.line]), chapters: chapters.map(({ from, note }) => ({ from, note })), sections })
      );
      console.log(`✔ well-days.json: ${days.length} days, ${sections.length} sections`);
    } finally {
      await server.close();
    }
  },
});

export default defineConfig({
  plugins: [react(), chatContext()],
  base: "/myportfolio/",
  define: {
    __COMMIT__: JSON.stringify(commit),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
  // scripts/check-build.mjs reads this after each build, then deletes it.
  build: { manifest: true },
});
