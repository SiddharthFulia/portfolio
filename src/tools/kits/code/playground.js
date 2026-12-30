// One page out of HTML, CSS and JavaScript: for the frame, and to save.
export const START = {
  html: "<h1>Tea timer</h1>\n<button id=\"start\">Start</button>\n<p id=\"out\">Three minutes are best.</p>",
  css: "body {\n  display: grid;\n  place-content: center;\n  gap: 1rem;\n  min-height: 100vh;\n  margin: 0;\n  font: 18px system-ui;\n  text-align: center;\n  background: linear-gradient(160deg, #fff3d6, #ffd9c7);\n  color: #40211a;\n}\n\nbutton {\n  border: 0;\n  border-radius: 99px;\n  padding: 0.7em 1.6em;\n  font: inherit;\n  font-weight: 600;\n  color: #fff;\n  background: #c2410c;\n}",
  js: "const out = document.querySelector(\"#out\");\nlet left = 0;\n\ndocument.querySelector(\"#start\").addEventListener(\"click\", () => {\n  left = 180;\n  console.log(\"Started with\", left, \"seconds\");\n});\n\nsetInterval(() => {\n  if (left > 0) {\n    left -= 1;\n    out.textContent = `${left} seconds left`;\n  }\n}, 1000);",
};
// Tells the page outside what the console says. The frame has no other way out.
const TELL = `(() => {
  const say = (v, deep) => { try { if (typeof v === "string") return deep ? JSON.stringify(v) : v; if (v instanceof Error) return v.name + ": " + v.message; if (typeof v === "function") return "function " + (v.name || ""); if (v instanceof Element) return "<" + v.tagName.toLowerCase() + (v.id ? " id=" + v.id : "") + ">"; if (typeof v === "bigint") return v + "n"; if (typeof v !== "object" || v === null) return String(v); if (v instanceof Map || v instanceof Set) v = [...v]; const seen = new Set(); return JSON.stringify(v, (k, x) => { if (typeof x === "object" && x) { if (seen.has(x)) return "…"; seen.add(x); } return typeof x === "bigint" ? x + "n" : typeof x === "function" ? "function" : x === undefined ? "undefined" : x; }, 1).replace(/\\n\\s*/g, " "); } catch { return String(v); } };
  let n = 0; const send = (kind, list) => { if (n++ < 300) parent.postMessage({ playground: kind, text: list.map((v) => say(v)).join(" ").slice(0, 4000) }, "*"); };
  for (const kind of ["log", "info", "warn", "error", "debug"]) { const own = console[kind]; console[kind] = (...list) => { send(kind === "warn" || kind === "error" ? kind : "log", list); own.apply(console, list); }; }
  addEventListener("error", (e) => send("error", [e.message + (e.lineno ? " (line " + (e.lineno - LINE) + ")" : "")])); addEventListener("unhandledrejection", (e) => send("error", ["Not caught:", e.reason]));
})();`;
const CLOSED = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src data: blob:; worker-src blob:";
const js = (s) => s.replace(/<\/(script)/gi, "<\\/$1"), css = (s) => s.replace(/<\/(style)/gi, "<\\/$1");
/** What the frame gets. Without `net` nothing in it can ask another server. */
export function frameOf({ html, css: style, js: code }, { run = true, net = false } = {}) {
  const top = `<!doctype html><html lang="en"><head><meta charset="utf-8">${net ? "" : `<meta http-equiv="Content-Security-Policy" content="${CLOSED}">`}<meta name="viewport" content="width=device-width">`;
  const middle = `<style>\n${css(style)}\n</style></head><body>\n${html}\n`;
  if (!run || !code.trim()) return `${top}${middle}</body></html>`;
  const tell = (line) => `<script>${TELL.replace("LINE", String(line))}</script>`, before = `${top}${tell(0)}${middle}<script>\n`.split("\n").length - 1;
  return `${top}${tell(before)}${middle}<script>\n${js(code)}\n</script></body></html>`;
}
/** The page as one file to keep. */
export function pageOf({ html, css: style, js: code }) {
  const pad = (s) => s.trim();
  if (/<html[\s>]/i.test(html)) return `${html.trim()}\n`;
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>My page</title>\n${style.trim() ? `<style>\n${css(pad(style))}\n</style>\n` : ""}</head>\n<body>\n${pad(html)}\n${code.trim() ? `<script>\n${js(pad(code))}\n</script>\n` : ""}</body>\n</html>\n`;
}
