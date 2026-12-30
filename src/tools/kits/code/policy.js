// Content-Security-Policy read and written, and whether a browser lets another
// site read an answer (CORS), step by step as the Fetch standard has it.
import { problem } from "../../problem.js";
import { plural, quoted, show } from "./common.js";
import { readHeaders } from "./web.js";

const DIRECTIVES = {
  "default-src": "Everything that has no rule of its own", "script-src": "Scripts", "script-src-elem": "Script files and <script> blocks", "script-src-attr": "Scripts in attributes such as onclick", "style-src": "Styles", "style-src-elem": "Style files and <style> blocks", "style-src-attr": "Styles in style attributes", "img-src": "Pictures", "font-src": "Fonts", "connect-src": "What scripts may call: fetch, WebSocket, beacons", "media-src": "Sound and video", "object-src": "Plugins, <object> and <embed>", "frame-src": "Pages shown in frames", "child-src": "Frames and workers", "worker-src": "Workers", "manifest-src": "The app manifest", "prefetch-src": "Files loaded ahead",
  "base-uri": "What <base> may point to", "form-action": "Where forms may send", "frame-ancestors": "Who may show this page in a frame", "navigate-to": "Where links may lead", sandbox: "Treats the page like a sandboxed frame", "report-uri": "Where mistakes are reported, the old way", "report-to": "Where mistakes are reported", "upgrade-insecure-requests": "Turns http into https by itself", "block-all-mixed-content": "Dropped by browsers", "require-trusted-types-for": "Scripts must check texts before they become HTML", "trusted-types": "Which checks for texts exist", "require-sri-for": "Dropped by browsers",
};
const FETCH = new Set("script-src style-src img-src font-src connect-src media-src object-src frame-src child-src worker-src manifest-src".split(" "));
const source = (s) => {
  const l = s.toLowerCase();
  if (l === "'self'") return "this site"; if (l === "'none'") return "nothing"; if (l === "*") return "every site"; if (l === "'unsafe-inline'") return "code written in the page"; if (l === "'unsafe-eval'") return "code made from text (eval)"; if (l === "'wasm-unsafe-eval'") return "WebAssembly"; if (l === "'strict-dynamic'") return "whatever a trusted script loads"; if (l === "'unsafe-hashes'") return "attributes with a known hash"; if (l === "'report-sample'") return "with a sample in the report";
  if (l.startsWith("'nonce-")) return "blocks with the right nonce"; if (/^'sha(256|384|512)-/.test(l)) return "one block, known by its hash"; if (l === "data:") return "data: addresses"; if (l === "blob:") return "files made in the browser"; if (/^[a-z][a-z0-9+.-]*:$/.test(l)) return `everything over ${l.slice(0, -1)}`; if (l.startsWith("*.")) return `everything below ${l.slice(2)}`; return s;
};
export function readPolicy(text) {
  const NAME = /content-security-policy(-report-only)?/gi, names = text.match(NAME) ?? [], first = text.search(NAME), meta = /^\s*<meta\b/i.test(text), rules = new Map(), twice = [];
  // out of a header, a <meta>, a line of a server's settings or a JSON file
  const last = names.length > 1 ? text.indexOf(names[1], first + names[0].length) : text.length, one = first < 0 || meta ? text : text.slice(first + names[0].length, names.length > 1 ? last : undefined);
  const inside = meta ? /content\s*=\s*(["'])([\s\S]*?)\1/i.exec(text)?.[2] : first < 0 ? null : /^\s*["']?[\s:,]*(?:"value"\s*:\s*)?"([^"]*)"/.exec(one)?.[1];
  const body = (inside ?? one.replace(/^\s*:\s*/, "")).replace(/&#39;|&apos;/g, "'").replace(/\s+/g, " ").trim();
  for (const part of body.split(";")) { const [name, ...list] = part.trim().split(/\s+/); if (!name) continue; const k = name.toLowerCase(); if (rules.has(k)) twice.push(k); else rules.set(k, list); }
  return { rules, twice, meta, more: names.length > 1 && !meta, reportOnly: /report-only/i.test(names[0] ?? "") };
}
// Everybody can put files there, so naming the whole host allows an attacker's file too
const SHARED = /^(?:https?:\/\/)?(?:cdn\.jsdelivr\.net|(?:www\.)?unpkg\.com|cdnjs\.cloudflare\.com|ajax\.googleapis\.com|esm\.sh|cdn\.skypack\.dev|raw\.githubusercontent\.com|\*\.(?:github\.io|netlify\.app|vercel\.app|pages\.dev|cloudfront\.net|amazonaws\.com|herokuapp\.com|workers\.dev))(?::\d+|:\*)?\/?$/i;
export function judgePolicy({ rules, twice, meta }) {
  const out = [], of = (k) => rules.get(k) ?? rules.get(/^(script|style)-src-/.test(k) ? k.slice(0, k.lastIndexOf("-")) : k) ?? rules.get("default-src"), low = (l) => l?.map((s) => s.toLowerCase());
  // Blocks and files go by script-src-elem, onclick and its like by script-src-attr, eval by script-src
  const s = low(of("script-src")), blocks = low(of("script-src-elem")), attrs = low(of("script-src-attr")), locked = (l) => l.some((x) => /^'(nonce-|sha\d{3}-)/.test(x) || x === "'strict-dynamic'");
  if (!blocks) out.push(["bad", "Scripts may come from anywhere", "There is neither script-src nor default-src."]);
  else {
    const strict = blocks.includes("'strict-dynamic'"), free = [blocks, attrs].filter((l) => l?.includes("'unsafe-inline'"));
    if (!attrs) out.push(["bad", "Injected scripts run", "script-src-elem does not cover onclick and its like. Add script-src, which covers both."]);
    else if (free.some((l) => !locked(l))) out.push(["bad", "Injected scripts run", "'unsafe-inline' in script-src allows every script written into the page. Use a nonce or a hash instead."]);
    else if (free.length) out.push(["ok", "'unsafe-inline' is only for old browsers", "New ones ignore it, because there is a nonce, a hash or 'strict-dynamic'."]);
    if (!s || s.includes("'unsafe-eval'")) out.push(["warn", "Text can become code", s ? "'unsafe-eval' allows eval() and new Function()." : "Without script-src nothing stops eval() and new Function()."]);
    const wide = blocks.filter((x) => ["*", "https:", "http:", "data:", "blob:"].includes(x));
    if (wide.length && !strict) out.push(["bad", `Scripts from ${wide.map(source).join(" and ")}`, "That is as good as no rule for scripts. Name the hosts you need."]);
    const shared = blocks.filter((x) => SHARED.test(x));
    if (shared.length && !strict) out.push(["warn", `Everybody can put files on ${shared[0].replace(/^https?:\/\//, "")}`, "Whoever can write a script tag into the page can load an own file from there. Name the exact path of your file, or use a nonce."]);
    if (!out.some((x) => x[0] === "bad")) { const none = (l) => !l?.length || (l.length === 1 && l[0] === "'none'"); out.push(["ok", none(blocks) && none(attrs) ? "No scripts at all" : strict ? "Scripts only with a nonce or a hash, and what those load" : "Scripts only from places you named"]); }
  }
  const o = low(of("object-src")); if (!o || !(o.length === 0 || (o.length === 1 && ["'none'", "'self'"].includes(o[0])))) out.push(["warn", "Old plugins are open", "Add object-src 'none'."]);
  if (!rules.has("base-uri")) out.push(["warn", "<base> can be changed", "An injected <base> sends your relative scripts elsewhere. Add base-uri 'self' or 'none'. default-src does not cover it."]);
  const dead = meta ? ["frame-ancestors", "sandbox", "report-uri", "report-to"].filter((k) => rules.has(k)) : [];
  if (dead.length) out.push(["bad", `${dead.join(" and ")} ${dead.length > 1 ? "do" : "does"} nothing in HTML`, "Browsers only follow it in a header."]);
  if (!rules.has("frame-ancestors")) out.push(["warn", "Any site can show the page in a frame", "Add frame-ancestors 'self'. default-src does not cover it."]);
  if (!rules.has("form-action")) out.push(["info", "Forms may send anywhere", "form-action 'self' stops that. default-src does not cover it."]);
  if (low(of("style-src"))?.includes("'unsafe-inline'") && !low(of("style-src")).some((x) => /^'(nonce-|sha\d{3}-)/.test(x))) out.push(["info", "Styles in the page are allowed", "Common, and much less of a danger than scripts."]);
  for (const [k, list] of rules) {
    if (!DIRECTIVES[k]) out.push(["bad", `${quoted(k)} does not exist`, /^[a-z-]+src$/.test(k) || k.includes(".") || k.includes(":") ? "Is a ; missing, or one too many?" : "Browsers skip it."]);
    const loose = list.find((x) => /^(self|none|unsafe-inline|unsafe-eval|strict-dynamic|nonce-.*|sha(256|384|512)-.*)$/i.test(x)); if (loose) out.push(["bad", `${loose.slice(0, 40)} needs quotes`, `In ${k} write '${loose.slice(0, 40)}', otherwise it is taken for a host.`]);
    if (list.length > 1 && low(list).includes("'none'")) out.push(["bad", `'none' in ${k} is ignored`, "It only counts when it stands alone."]);
  }
  for (const k of new Set(twice)) out.push(["bad", `${k} is there twice`, "Browsers take the first and skip the rest."]);
  return out.sort((a, b) => ["bad", "warn", "info", "ok"].indexOf(a[0]) - ["bad", "warn", "info", "ok"].indexOf(b[0]));
}
export const cspReader = {
  kind: "text",
  input: { label: "Policy", demo: true, mono: true, sample: "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.example.com; style-src 'self' 'unsafe-inline'; img-src * data:; connect-src 'self' https://api.example.com; frame-ancestors 'none'" },
  run(text) {
    const p = readPolicy(text);
    if (![...p.rules.keys()].some((k) => DIRECTIVES[k])) problem("This is no Content-Security-Policy. It is a list like default-src 'self'; img-src *.");
    const rows = [...p.rules].slice(0, 60).map(([k, l]) => [k, k === "frame-ancestors" && l.join() === "'none'" ? "nobody" : l.length ? l.slice(0, 40).map(source).join(", ") : ["upgrade-insecure-requests", "block-all-mixed-content", "sandbox"].includes(k) ? "switched on" : "nothing", DIRECTIVES[k] ?? "Not known"]);
    const missing = p.rules.has("default-src") ? [...FETCH].filter((k) => !p.rules.has(k)) : [];
    return { lead: show("Checks", { list: judgePolicy(p) }), table: { head: ["Rule", "Allowed", "For"], rows, file: "policy.csv" }, note: [p.reportOnly ? "This one only reports. Nothing is blocked." : "", p.more ? "There are more policies in this text. A browser follows all of them, and only the first is read here." : "", missing.length ? `default-src also decides for: ${missing.join(", ")}.` : ""].filter(Boolean).join(" ") || undefined };
  },
};

const hosts = (text, name) => text.split(/[\s,;]+/).filter(Boolean).map((h) => { if (/^['"]/.test(h) || !/^(\*|(https?:\/\/|wss?:\/\/)?(\*\.)?[\w-]+(\.[\w-]+)*(:(\d+|\*))?(\/[^\s;,]*)?|[a-z]+:)$/i.test(h)) problem(`${quoted(h)} in ${name} is no host. Write https://cdn.example.com or *.example.com.`); return h; });
const EXTRA = [["script", "script-src", "Scripts also from", "https://cdn.example.com"], ["style", "style-src", "Styles also from", "https://fonts.googleapis.com"], ["img", "img-src", "Pictures also from", "https://images.example.com"], ["font", "font-src", "Fonts also from", "https://fonts.gstatic.com"], ["connect", "connect-src", "Scripts may call", "https://api.example.com"], ["frame", "frame-src", "Frames may show", "https://www.youtube-nocookie.com"]];
export const cspBuilder = {
  kind: "form",
  fields: [
    ...EXTRA.map(([id, , label, placeholder]) => ({ id, label, type: "text", placeholder, default: id === "connect" ? "https://api.example.com" : "" })),
    { id: "inline", label: "Scripts written in the page", type: "choice", options: [["no", "None"], ["nonce", "With a nonce"], ["yes", "All"]], hint: "A nonce is a new random value for every visit, put in by your server." },
    { id: "css", label: "Styles written in the page", type: "switch", default: true },
    { id: "data", label: "Pictures as data: and blob:", type: "switch", default: true },
    { id: "who", label: "Who may show the page in a frame", type: "choice", options: [["none", "Nobody"], ["self", "This site"], ["all", "Everybody"]] },
    { id: "forms", label: "Forms only send to this site", type: "switch", default: true },
    { id: "as", label: "Write it for", type: "choice", options: [["header", "A header"], ["nginx", "nginx"], ["apache", "Apache"], ["meta", "HTML"], ["vercel", "vercel.json"]] },
    { id: "test", label: "Only report, block nothing yet", type: "switch", when: (v) => v.as !== "meta" },
  ],
  about: "Start with reports only, open every page of your site, and look at the console of the browser. What it complains about is what the policy still needs.",
  compute(v) {
    const self = "'self'", got = Object.fromEntries(EXTRA.map(([id, dir, label]) => [dir, hosts(v[id], label)]));
    const rules = [["default-src", [self]]];
    const script = [self, ...(v.inline === "nonce" ? ["'nonce-RANDOM'"] : v.inline === "yes" ? ["'unsafe-inline'"] : []), ...got["script-src"]];
    if (script.length > 1) rules.push(["script-src", script]);
    const style = [self, ...(v.css ? ["'unsafe-inline'"] : []), ...got["style-src"]]; if (style.length > 1) rules.push(["style-src", style]);
    const img = [self, ...(v.data ? ["data:", "blob:"] : []), ...got["img-src"]]; if (img.length > 1) rules.push(["img-src", img]);
    for (const d of ["font-src", "connect-src", "frame-src"]) if (got[d].length) rules.push([d, [self, ...got[d]]]);
    rules.push(["object-src", ["'none'"]], ["base-uri", [self]]);
    if (v.forms) rules.push(["form-action", [self]]);
    const meta = v.as === "meta";
    if (v.who !== "all" && !meta) rules.push(["frame-ancestors", [v.who === "none" ? "'none'" : self]]);
    const line = rules.map(([k, l]) => [k, ...new Set(l)].join(" ")).join("; "), name = `Content-Security-Policy${v.test && !meta ? "-Report-Only" : ""}`;
    const text = { header: `${name}: ${line}`, nginx: `add_header ${name} "${line}" always;`, apache: `Header always set ${name} "${line}"`, meta: `<meta http-equiv="Content-Security-Policy" content="${line}">`, vercel: JSON.stringify({ headers: [{ source: "/(.*)", headers: [{ key: name, value: line }] }] }, null, 2) }[v.as];
    return { text: `${text}\n`, label: "Your policy", lang: { header: "http", nginx: "conf", apache: "conf", meta: "html", vercel: "json" }[v.as], file: { header: "policy.txt", nginx: "policy.conf", apache: "htaccess.txt", meta: "policy.html", vercel: "vercel.json" }[v.as], node: show("Checks", { list: judgePolicy(readPolicy(line)).filter((c) => !(meta && /frame/.test(c[1]))) }), note: [v.inline === "nonce" ? "Replace RANDOM by a new value for every answer, and write the same one into <script nonce=\"…\">." : "", meta ? "In HTML a policy can't say who may show the page in a frame, and it can't only report. A header can." : ""].filter(Boolean).join(" ") || undefined };
  },
};

// ── CORS ───────────────────────────────────────────────────────
const SIMPLE_TYPES = ["application/x-www-form-urlencoded", "multipart/form-data", "text/plain"];
const FORBIDDEN = /^(accept-charset|accept-encoding|access-control-request-|connection|content-length|cookie|cookie2|date|dnt|expect|host|keep-alive|origin|referer|set-cookie|te|trailer|transfer-encoding|upgrade|via|proxy-|sec-)/i;
export const corsChecker = {
  kind: "form",
  fields: [
    { id: "page", label: "The page that asks", type: "text", default: "https://shop.example.com" },
    { id: "api", label: "The address it asks", type: "text", default: "https://api.example.org/teas" },
    { id: "method", label: "Method", type: "choice", options: ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"].map((m) => [m, m]), default: "POST" },
    { id: "headers", label: "Headers the script sets", type: "area", mono: true, rows: 3, default: "Content-Type: application/json" },
    { id: "cookies", label: "With cookies (credentials: \"include\")", type: "switch" },
    { id: "answer", label: "Headers of the answer", type: "area", mono: true, rows: 6, default: "Access-Control-Allow-Origin: https://shop.example.com\nAccess-Control-Allow-Methods: GET, POST" },
  ],
  about: "In the developer tools the answer is under Network. When a question before is sent (OPTIONS), it needs these headers too.",
  compute(v) {
    const read = (s, what) => { try { const u = new URL(s.trim()); if (/^https?:$/.test(u.protocol)) return u; } catch { /* said below */ } return problem(`Write ${what} with https:// in front, for example https://shop.example.com.`); };
    const page = read(v.page, "the page"), api = read(v.api, "the address"), list = [];
    const own = readHeaders(v.headers.replace(/^([\w-]+)$/gm, "$1: x")).all.map(([k, x]) => [k.toLowerCase(), x]), a = readHeaders(v.answer);
    const same = page.origin === api.origin;
    if (same) return { lead: show("Checks", { list: [["ok", "Same site, nothing to allow", `${page.origin} asks itself. The rules only start when protocol, host or port differ.`]] }) };
    const blocked = own.filter(([k]) => FORBIDDEN.test(k)).map((h) => h[0]);
    const special = own.filter(([k, x]) => !FORBIDDEN.test(k) && !(["accept", "accept-language", "content-language"].includes(k) || (k === "content-type" && SIMPLE_TYPES.includes(x.split(";")[0].trim().toLowerCase())) || (k === "range" && /^bytes=\d+-\d*$/.test(x)))).map((h) => h[0]);
    const simple = ["GET", "HEAD", "POST"].includes(v.method), ask = !simple || special.length > 0;
    list.push(ask ? ["info", "The browser asks first", `It sends OPTIONS before, because of ${[!simple ? `the method ${v.method}` : "", special.length ? special.join(", ") : ""].filter(Boolean).join(" and ")}.`] : ["info", "Sent at once", "This request is of the simple kind, so there is no question before. It arrives at the server even when the answer is blocked."]);
    if (page.protocol === "https:" && api.protocol === "http:" && !/^(localhost|.*\.localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(api.hostname)) list.push(["bad", "A page on https can't ask an address on http", "Browsers call that mixed content and never send it, whatever the headers say. The address needs https too."]);
    if (blocked.length) list.push(["warn", `${blocked.join(", ")} can't be set by a script`, "The browser sets it or leaves it out."]);
    const origin = a.get("access-control-allow-origin"), cred = a.get("access-control-allow-credentials"), split = (s) => (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    const need = [["Access-Control-Allow-Origin", page.origin]];
    if (origin == null) list.push(["bad", "Access-Control-Allow-Origin is missing", "Without it the script never sees the answer."]);
    else if (origin === "*") list.push(v.cookies ? ["bad", "* does not work with cookies", `The answer has to name ${page.origin}.`] : ["ok", "Every site may read it"]);
    else if (origin === page.origin) list.push(["ok", `${page.origin} may read it`]);
    else list.push(["bad", `The answer allows ${quoted(origin, 60)}, not ${page.origin}`, origin.includes(",") ? "Only one site can stand there. Let the server look at Origin and name that one." : origin.replace(/\/$/, "") === page.origin ? "There is a slash too many at the end." : "Protocol, host and port have to be the same, letter for letter."]);
    if (v.cookies) { need.push(["Access-Control-Allow-Credentials", "true"]); list.push(cred === "true" ? ["ok", "Cookies are allowed", "To go along to another site, the cookie itself needs SameSite=None and Secure."] : ["bad", "Access-Control-Allow-Credentials: true is missing", "It is needed as soon as cookies go along."]); }
    if (ask) {
      const methods = split(a.get("access-control-allow-methods")), heads = split(a.get("access-control-allow-headers")).map((x) => x.toLowerCase()), any = (l) => l.includes("*") && !v.cookies;
      if (!simple) { need.push(["Access-Control-Allow-Methods", v.method]); list.push(methods.includes(v.method) || any(methods) ? ["ok", `${v.method} is allowed`] : ["bad", `${v.method} is not allowed`, `Access-Control-Allow-Methods has to name it${methods.includes("*") ? ". With cookies the * does not count" : methods.some((m) => m.toUpperCase() === v.method) ? ", in capital letters" : ""}.`]); }
      if (special.length) { need.push(["Access-Control-Allow-Headers", special.join(", ")]); for (const h of special) list.push(heads.includes(h) || (any(heads) && h !== "authorization") ? ["ok", `${h} is allowed`] : any(heads) ? ["warn", "authorization is let through, but not by the standard", "The * is not meant to cover it. The browsers of today still allow it, so name it before they stop."] : ["bad", `${h} is not allowed`, `Access-Control-Allow-Headers has to name it${heads.includes("*") ? ". The * does not cover it here" : ""}.`]); }
    }
    if (origin && origin !== "*" && !split(a.get("vary")).some((x) => x.toLowerCase() === "origin")) list.push(["info", "Vary: Origin is missing", "Needed when the server names different sites, or a cache gives one site the answer for another."]);
    const bad = list.filter((l) => l[0] === "bad").length, seen = split(a.get("access-control-expose-headers"));
    return {
      lead: show("Verdict", { good: !bad, title: bad ? "The browser blocks it" : "The browser lets it through", text: bad ? `${plural(bad, "thing")} to change on the server ${api.host}. A change on the page does not help.` : `The script on ${page.host} can read the answer.` }),
      node: show("Checks", { list }),
      text: bad ? `${need.map((n) => n.join(": ")).join("\n")}\nVary: Origin\n` : undefined, label: "What the server should answer", lang: "http", file: "cors.txt",
      note: !bad ? `Besides the simple ones the script can read these headers: ${seen.length ? seen.join(", ").slice(0, 200) : "none. Access-Control-Expose-Headers would name more"}.` : undefined,
    };
  },
};
