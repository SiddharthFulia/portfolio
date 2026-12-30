// One page out of HTML, CSS and JavaScript: for the frame, and to save.
import { guardLoops } from "./loops.js";

export const START = {
  html: "<h1>Tea timer</h1>\n<button id=\"start\">Start</button>\n<p id=\"out\">Three minutes are best.</p>",
  css: "body {\n  display: grid;\n  place-content: center;\n  gap: 1rem;\n  min-height: 100vh;\n  margin: 0;\n  font: 18px system-ui;\n  text-align: center;\n  background: linear-gradient(160deg, #fff3d6, #ffd9c7);\n  color: #40211a;\n}\n\nbutton {\n  border: 0;\n  border-radius: 99px;\n  padding: 0.7em 1.6em;\n  font: inherit;\n  font-weight: 600;\n  color: #fff;\n  background: #c2410c;\n}",
  js: "const out = document.querySelector(\"#out\");\nlet left = 0;\n\ndocument.querySelector(\"#start\").addEventListener(\"click\", () => {\n  left = 180;\n  console.log(\"Started with\", left, \"seconds\");\n});\n\nsetInterval(() => {\n  if (left > 0) {\n    left -= 1;\n    out.textContent = `${left} seconds left`;\n  }\n}, 1000);",
};
// Tells the page outside what the console says. The frame has no other way out.
const TELL = `(() => {
  const say = (v, deep) => { try { if (typeof v === "string") return deep ? JSON.stringify(v) : v; if (v instanceof Error) return v.name + ": " + v.message; if (typeof v === "function") return "function " + (v.name || ""); if (v instanceof Element) return "<" + v.tagName.toLowerCase() + (v.id ? " id=" + v.id : "") + ">"; if (typeof v === "bigint") return v + "n"; if (typeof v !== "object" || v === null) return String(v); if (v instanceof Map || v instanceof Set) v = [...v]; const seen = new Set(); return JSON.stringify(v, (k, x) => { if (typeof x === "object" && x) { if (seen.has(x)) return "…"; seen.add(x); } return typeof x === "bigint" ? x + "n" : typeof x === "function" ? "function" : x === undefined ? "undefined" : x; }, 1).replace(/\\n\\s*/g, " "); } catch { return String(v); } };
  let n = 0; const out = (kind, text) => parent.postMessage({ playground: kind, text }, "*"), send = (kind, list) => { n += 1; if (n < 300) out(kind, list.map((v) => say(v)).join(" ").slice(0, 4000)); else if (n === 300) out("warn", "More than 300 lines. The rest is only in the console of your browser."); };
  for (const kind of ["log", "info", "warn", "error", "debug"]) { const own = console[kind]; console[kind] = (...list) => { send(kind === "warn" || kind === "error" ? kind : "log", list); own.apply(console, list); }; }
  const from = new Map(); let over = false;
  const where = (e) => { const at = from.get(e.filename); return at ? " (line " + (at[0] + e.lineno) + at[1] + ")" : e.lineno > AT_HTML ? " (line " + (e.lineno - AT_HTML) + " of the HTML)" : ""; };
  addEventListener("error", (e) => { if (!e.message || over) return; send("error", [e.message === "Script error." ? "A script stopped with an error. Which one is in the console of your browser." : e.message + where(e)]); }); addEventListener("unhandledrejection", (e) => send("error", ["Not caught:", e.reason]));
  // A frame without rights has no windows to ask with, and nowhere to keep things
  window.alert = (t = "") => send("log", ["alert:", t]); window.confirm = (t = "") => { send("log", ["confirm:", t, "(answered with OK)"]); return true; }; window.prompt = (t = "", d = "") => { send("log", ["prompt:", t, "(answered with", say(d, true) + ")"]); return d; }; window.print = () => send("log", ["print: not here. Save the page and print it from there."]);
  for (const name of ["localStorage", "sessionStorage"]) { const own = new Map(), all = { getItem: (k) => own.get(String(k)) ?? null, setItem: (k, v) => { own.set(String(k), String(v)); }, removeItem: (k) => { own.delete(String(k)); }, clear: () => own.clear(), key: (i) => [...own.keys()][i] ?? null }; try { Object.defineProperty(window, name, { value: new Proxy(all, { get: (o, k) => k === "length" ? own.size : k in o ? o[k] : own.get(k), set: (o, k, v) => { own.set(k, String(v)); return true; }, deleteProperty: (o, k) => { own.delete(k); return true; }, ownKeys: () => [...own.keys()], getOwnPropertyDescriptor: (o, k) => own.has(k) ? { value: own.get(k), enumerable: true, configurable: true } : undefined }) }); } catch { /* it stays shut */ } }
  addEventListener("click", (e) => { const a = !e.defaultPrevented && e.target.closest && e.target.closest("a[href]"), to = a && a.getAttribute("href"); if (!a || /^javascript:/i.test(to)) return; e.preventDefault(); if (to[0] === "#") { const t = document.getElementById(to.slice(1)); if (t) t.scrollIntoView(); else scrollTo(0, 0); } else send("warn", ["This link leads to", to + ". It works in the saved page, here it stays."]); });
  addEventListener("submit", (e) => { if (!e.defaultPrevented) { e.preventDefault(); send("warn", ["The form would be sent now. Here nothing is sent."]); } });
  addEventListener("pagehide", () => out("left", "FRAME_NO"));
  setInterval(() => out("beat"), 500);
  // Loops ask here whether they may go on. The clock starts anew with each task.
  let on = false, t0 = 0, k = 0;
  window.__round = (line) => { if (!on) { on = true; t0 = performance.now(); setTimeout(() => { on = false; }, 0); } if ((k = k + 1 & 15) === 0 && performance.now() - t0 > 3000) { over = true; out("loop", line); throw new Error("A loop without an end"); } return true; };
  // Each script gets an address of its own: Safari tells the errors only of those
  window.__run = (code, own, line, of) => { try { new Function(code); } catch (e) { if (e instanceof SyntaxError) code = own; } const at = URL.createObjectURL(new Blob([code], { type: "text/javascript" })); from.set(at, [line, of]); document.write('<script src="' + at + '"></' + "script>"); };
})();`;
const CLOSED = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src data: blob:; worker-src blob:; form-action 'none'";
const js = (s) => s.replace(/<\/(script)/gi, "<\\/$1"), css = (s) => s.replace(/<\/(style)/gi, "<\\/$1");
/** Whether the HTML has scripts of its own in it. */
export const hasScript = (html) => /<script\b|\son[a-z]+\s*=|javascript:/i.test(html);
const quoted = (s) => JSON.stringify(s).replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`);
const runs = (code, line = 0, of = "") => `__run(${quoted(guardLoops(code, line + 1, of))}, ${quoted(code)}, ${line}, ${quoted(of)})`;
const inside = (html) => html.replace(/(<script\b(?![^>]*\bsrc\s*=)[^>]*>)([\s\S]*?)(<\/script>)/gi, (all, a, code, z, i) => {
  if (/\btype\s*=\s*["']?(?!module|(?:text|application)\/javascript)/i.test(a)) return all;
  const line = (html.slice(0, i) + a).split("\n").length - 1, of = " of the HTML";
  return a + (/\btype\s*=\s*["']?module/i.test(a) ? guardLoops(code, line + 1, of) : runs(code, line, of) + "\n".repeat(code.split("\n").length - 1)) + z;
});
/** What the frame gets. Without `net` nothing in it is loaded from another server. */
export function frameOf({ html, css: style, js: code }, { run = true, net = false, no = 0 } = {}) {
  const top = `<!doctype html><html lang="en"><head><meta charset="utf-8">${net ? "" : `<meta http-equiv="Content-Security-Policy" content="${CLOSED}">`}<meta name="viewport" content="width=device-width">`;
  const middle = `<style>\n${css(style)}\n</style></head><body>\n`, body = html.replace(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh[^>]*>/gi, "");
  if (!run) return `${top}${middle}${body}\n</body></html>`;
  const tell = (line) => `<script>${TELL.replaceAll("AT_HTML", String(line)).replace("FRAME_NO", String(no))}</script>`, before = `${top}${tell(0)}${middle}`.split("\n").length - 1;
  return `${top}${tell(before)}${middle}${inside(body)}\n${code.trim() ? `<script>${runs(code)}</script>` : ""}</body></html>`;
}
/** The page as one file to keep. */
export function pageOf({ html, css: style, js: code }) {
  const pad = (s) => s.trim();
  if (/<html[\s>]/i.test(html)) return `${html.trim()}\n`;
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>My page</title>\n${style.trim() ? `<style>\n${css(pad(style))}\n</style>\n` : ""}</head>\n<body>\n${pad(html)}\n${code.trim() ? `<script>\n${js(pad(code))}\n</script>\n` : ""}</body>\n</html>\n`;
}
