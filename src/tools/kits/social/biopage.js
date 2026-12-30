// A small web page with a picture, a few words and a list of links: one file
// that works on any web space.
import { problem } from "../../problem.js";
import { escapeHtml as e } from "../text/entities.js";
import { lines } from "../text/units.js";
import { lookOf } from "./paint.js";

/** "My shop https://…" as [label, address]; a line without an address is a heading between links. */
export function linksIn(text) {
  return lines(text).map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = /^(.*?)[\s|:,-]*((?:https?:\/\/|mailto:|tel:|www\.)\S+|[^\s@]+@[^\s@]+\.[^\s@]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?)$/i.exec(l);
    if (!m) return [l, null];
    const raw = m[2], to = /^(https?:|mailto:|tel:)/i.test(raw) ? raw : /^[^\s@/]+@/.test(raw) ? `mailto:${raw}` : `https://${raw}`;
    try { new URL(to); } catch { problem(`"${raw}" is not an address.`); }
    return [m[1].trim() || raw.replace(/^(https?:\/\/)?(www\.)?|\/$/gi, "").replace(/^(mailto|tel):/i, ""), to];
  });
}
const mix = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, "0")}`;
export function bioPage(v, picture = "") {
  const look = lookOf(v), list = linksIn(v.links), name = v.name.trim(), serif = look.font === "serif", r = { round: "99px", soft: "16px", square: "4px" }[v.shape] ?? "16px";
  if (!name) problem("Write your name first.");
  if (!list.some(([, to]) => to)) problem("Add a link: a few words, and the address behind them.");
  const items = list.map(([t, to]) => (to ? `      <a href="${e(to)}"${/^https?:/i.test(to) ? ' rel="noopener"' : ""}>${e(t)}</a>` : `      <h2>${e(t)}</h2>`)).join("\n");
  const last = look.back[look.back.length - 1];
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(name)}</title>
  <meta name="description" content="${e(v.bio.trim().replace(/\s+/g, " ").slice(0, 160))}">
  <meta name="theme-color" content="${look.back[0]}">
  <style>
    * { box-sizing: border-box; margin: 0 }
    body { min-height: 100vh; min-height: 100dvh; padding: 3.5rem 1.25rem; font: 1.0625rem/1.5 ${serif ? "Georgia, 'Times New Roman', serif" : "system-ui, -apple-system, 'Segoe UI', sans-serif"}; color: ${look.ink}; background: linear-gradient(165deg, ${look.back.join(", ")}) ${last} fixed }
    main { display: grid; justify-items: center; gap: 1rem; width: min(100%, 30rem); margin-inline: auto; text-align: center }
    img, .face { width: 104px; height: 104px; border-radius: 50%; object-fit: cover; border: 3px solid ${look.accent} }
    .face { display: grid; place-items: center; font-size: 2.6rem; font-weight: 700; background: ${mix(look.ink, 0.12)} }
    h1 { font-size: 1.75rem; line-height: 1.2; ${serif ? "font-weight: 500" : "letter-spacing: -0.02em"} }
    p { white-space: pre-line; opacity: 0.88 }
    nav { display: grid; gap: 0.75rem; width: 100%; margin-top: 0.75rem }
    h2 { margin-top: 0.75rem; font-size: 0.9375rem; font-weight: 600; opacity: 0.8 }
    a { display: grid; place-items: center; min-height: 56px; padding: 0.8rem 1.25rem; border: 1.5px solid ${mix(look.ink, 0.32)}; border-radius: ${r}; color: inherit; font-weight: 600; text-decoration: none; overflow-wrap: anywhere; background: ${mix(look.ink, 0.09)}; transition: background 0.2s, transform 0.2s }
    a:hover { background: ${mix(look.ink, 0.18)}; transform: translateY(-1px) }
    a:focus-visible { outline: 3px solid ${look.accent}; outline-offset: 3px }
    @media (prefers-reduced-motion: reduce) { a { transition: none } a:hover { transform: none } }
  </style>
</head>
<body>
  <main>
    ${picture ? `<img src="${e(picture)}" alt="${e(name)}">` : `<div class="face" aria-hidden="true">${e(Array.from(name)[0].toUpperCase())}</div>`}
    <h1>${e(name)}</h1>
${v.bio.trim() ? `    <p>${e(v.bio.trim())}</p>\n` : ""}    <nav aria-label="Links">
${items}
    </nav>
  </main>
</body>
</html>
`;
}
