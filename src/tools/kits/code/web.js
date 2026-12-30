// What travels between a browser and a server, read aloud: addresses, the name
// a browser gives itself, headers, cookies and how long a copy may be kept.
import { problem } from "../../problem.js";
import { count, lines, onlyFirst, plural, quoted, show, utf8 } from "./common.js";
import { HEADERS } from "./headers.js";
import { decodeLabel } from "./punycode.js";
import { lifeOf } from "./when.js";

const safe = (f, s) => { try { return f(s); } catch { return s; } };
const plus = (s) => safe(decodeURIComponent, s.replace(/\+/g, " "));
const PORTS = { "http:": "80", "https:": "443", "ws:": "80", "wss:": "443", "ftp:": "21" };

export const urlParser = {
  kind: "form",
  fields: [{ id: "url", label: "Address", type: "area", mono: true, rows: 3, default: "https://shop.example.com:8443/teas/green%20tea?page=2&sort=price&tag=new&tag=sale#reviews" }],
  compute({ url }) {
    const text = url.trim().replace(/\s*\n\s*/g, "").replace(/^(["'`])(.*)\1$/, "$2").replace(/^<(.*)>$/, "$1").trim();
    if (!text) problem("Paste an address, for example https://example.com/tea?page=2.");
    if (!/^[a-z][a-z0-9+.-]*:/i.test(text) || /^([\w.-]+\.\w+|localhost):\d/.test(text)) problem(`An address starts with its kind. Did you mean ${(/\bhttps?:\/\/[^\s"'<>]+/.exec(text)?.[0] ?? `${/^localhost/.test(text) ? "http" : "https"}://${text.replace(/^\/+/, "")}`).slice(0, 80)}?`);
    let u;
    try { u = new URL(text); } catch { problem(/^[a-z][a-z0-9+.-]*:\/*$/i.test(text) ? "After the kind comes the name of a site, for example https://example.com." : "A browser would not take this address. Look at the part between // and the next slash: the name of the site, and the port, which is a number up to 65535."); }
    const web = /^(https?|wss?|ftp):$/.test(u.protocol);
    const host = u.hostname.split(".").map((l) => (l.startsWith("xn--") ? safe((x) => decodeLabel(x.slice(4)), l) : l)).join(".");
    const query = u.search.length > 1 ? u.search.slice(1).split("&").map((p) => { const k = p.indexOf("="); return k < 0 ? [p, null] : [p.slice(0, k), p.slice(k + 1)]; }) : [];
    const parts = [[u.protocol, "Protocol", { "https:": "encrypted", "http:": "not encrypted, everybody in between can read along", "mailto:": "opens a new mail", "data:": "the content itself, not an address", "javascript:": "a script, not an address" }[u.protocol]]];
    if (u.href.startsWith(`${u.protocol}//`)) parts.push(["//", ""]);
    if (web || u.host) {
      if (u.username) parts.push([u.username, "User name", "sent with the request"]);
      if (u.password) parts.push([":", ""], [u.password, "Password", "readable for everybody who sees the address"]);
      if (u.username || u.password) parts.push(["@", ""]);
      parts.push([u.hostname, "Host", host !== u.hostname ? `written ${host}` : /^\d+(\.\d+){3}$/.test(u.hostname) ? "an IPv4 address" : u.hostname.startsWith("[") ? "an IPv6 address" : u.hostname === "localhost" ? "this computer" : undefined]);
      if (u.port) parts.push([":", ""], [u.port, "Port", PORTS[u.protocol] ? `the usual one would be ${PORTS[u.protocol]}` : undefined]);
    }
    const rest = { "mailto:": "To", "tel:": "Number", "data:": "Kind and content", "javascript:": "Script", "blob:": "The page that made it" }[u.protocol] ?? "Path";
    if (u.pathname) parts.push([u.pathname, rest, safe(decodeURIComponent, u.pathname) !== u.pathname ? `reads ${safe(decodeURIComponent, u.pathname)}`.slice(0, 300) : u.pathname === "/" ? "the start page" : undefined]);
    if (query.length) parts.push(["?", ""]);
    query.slice(0, 40).forEach(([k, v], i) => { if (i) parts.push(["&", ""]); if (k || v != null) parts.push([v == null ? k : `${k}=${v}`, `Parameter ${plus(k)}`.slice(0, 80), v == null ? "no value" : `${plus(v) || "empty"}`.slice(0, 300)]); });
    if (u.hash) parts.push([u.hash, "Fragment", "the place in the page, never sent to the server"]);
    const twice = [...new Set(query.map((q) => q[0]).filter((k, i, l) => k && l.indexOf(k) !== i))], broken = [u.pathname, ...query.flat()].some((x) => { try { decodeURIComponent(x ?? ""); return false; } catch { return true; } });
    const notes = [text !== u.href && web && text.length < 2000 ? "The browser tidies the address a little before it uses it, so it can differ from what you wrote." : "", twice.length ? `${quoted(plus(twice[0]))} is there more than once. Some servers read only the first or the last.` : "", broken ? "Some of the % signs are not text in UTF-8, so those parts stay as they are." : "", u.password ? "Do not put a password into an address. It stays in the history and in logs." : ""].filter(Boolean);
    return {
      lead: show("Pieces", { parts }),
      rows: [...(web ? [["Origin", u.origin]] : []), ["As the browser writes it", u.href], ["Length", plural(u.href.length, "character")]],
      table: query.some((q) => q[0] || q[1]) ? { head: ["Parameter", "Value"], rows: query.filter((q) => q[0] || q[1]).slice(0, 500).map(([k, v]) => [plus(k), v == null ? "" : plus(v)]), file: "parameters.csv" } : undefined,
      note: notes.join(" ") || undefined,
    };
  },
};

// ── User agent ─────────────────────────────────────────────────
const BOTS = [["Googlebot", "Google Search"], ["AdsBot-Google", "Google Ads"], ["bingbot", "Bing"], ["DuckDuckBot", "DuckDuckGo"], ["YandexBot", "Yandex"], ["Baiduspider", "Baidu"], ["Applebot", "Apple"], ["GPTBot", "OpenAI, for training"], ["ChatGPT-User", "ChatGPT, when somebody asks"], ["OAI-SearchBot", "OpenAI, for search"], ["ClaudeBot", "Anthropic"], ["PerplexityBot", "Perplexity"], ["CCBot", "Common Crawl"], ["Bytespider", "ByteDance"], ["facebookexternalhit", "Facebook, for a link preview"], ["Twitterbot", "X, for a link preview"], ["LinkedInBot", "LinkedIn, for a link preview"], ["Slackbot", "Slack, for a link preview"], ["Discordbot", "Discord, for a link preview"], ["WhatsApp", "WhatsApp, for a link preview"], ["TelegramBot", "Telegram, for a link preview"], ["AhrefsBot", "Ahrefs"], ["SemrushBot", "Semrush"], ["archive.org_bot", "the Internet Archive"]];
const TOOLS = [["curl", "curl"], ["Wget", "Wget"], ["python-requests", "Python requests"], ["python-httpx", "Python httpx"], ["Go-http-client", "a Go program"], ["okhttp", "an Android or Java program (OkHttp)"], ["axios", "axios"], ["node", "Node.js"], ["Node.js", "Node.js"], ["undici", "Node.js"], ["PostmanRuntime", "Postman"], ["insomnia", "Insomnia"], ["Java", "a Java program"], ["libwww-perl", "a Perl program"], ["Bun", "Bun"], ["Deno", "Deno"]];
const BROWSERS = [["Edg", "Microsoft Edge"], ["EdgA", "Microsoft Edge"], ["EdgiOS", "Microsoft Edge"], ["Edge", "Microsoft Edge, the old one"], ["OPR", "Opera"], ["OPT", "Opera"], ["SamsungBrowser", "Samsung Internet"], ["Vivaldi", "Vivaldi"], ["YaBrowser", "Yandex Browser"], ["DuckDuckGo", "DuckDuckGo"], ["Ddg", "DuckDuckGo"], ["UCBrowser", "UC Browser"], ["CriOS", "Chrome"], ["FxiOS", "Firefox"], ["Electron", "an Electron app"], ["HeadlessChrome", "Headless Chrome"], ["Firefox", "Firefox"], ["Chrome", "Chrome"]];
// Pages that are opened inside of an app
const APPS = [[/\bInstagram[ /]([\d.]+)?/, "Instagram"], [/\b(?:musical_ly|trill|BytedanceWebview)\b/i, "TikTok"], [/\bLinkedInApp\b/, "LinkedIn"], [/\bSnapchat\b/, "Snapchat"], [/\bPinterest\b/, "Pinterest"], [/\bLine\/([\d.]+)/, "LINE"], [/\bMicroMessenger\/([\d.]+)/, "WeChat"], [/\bGSA\/([\d.]+)/, "Google"], [/\bFB(?:AN|AV)\b/, "Facebook"]];
const WINDOWS = { "10.0": "Windows 10 or 11", "6.3": "Windows 8.1", "6.2": "Windows 8", "6.1": "Windows 7", "6.0": "Windows Vista", "5.1": "Windows XP" };
export function readAgent(ua) {
  const ver = (name) => new RegExp(`(?:^|[\\s(;])${name.replace(/[.]/g, "\\.")}[/ ]v?([\\d.]+)`, "i").exec(ua)?.[1];
  const bot = BOTS.find(([n]) => ua.toLowerCase().includes(n.toLowerCase())), tool = !/^Mozilla/.test(ua) && TOOLS.find(([n]) => new RegExp(`^${n.replace(/\./g, "\\.")}\\b`, "i").test(ua));
  const system = /Windows NT ([\d.]+)/.exec(ua), ios = /(iPhone|iPad|iPod).*? OS (\d+(?:_\d+)*)/.exec(ua), droid = /Android(?: ([\d.]+))?/.exec(ua), mac = /Mac OS X (\d+(?:[._]\d+)*)?/.exec(ua);
  // Some versions are frozen: every Mac says 10.15.7, Chrome says "Android 10; K", and Safari from 26 on says iOS 18
  const own = ver("Version"), hidden = /Android 10; K\)/.test(ua) ? "android" : /Mac OS X 10[._]15[._]7/.test(ua) ? "mac" : ios && own && parseInt(own) >= 26 && parseInt(ios[2]) < 26 ? "ios" : "";
  const box = (/PlayStation (?:Vita|\d)/.exec(ua) ?? /PlayStation|Nintendo \w+|Xbox(?: \w+)?/.exec(ua))?.[0], tv = /Tizen(?:[ /]([\d.]+))?/.exec(ua), lg = /Web0S/.test(ua);
  const os = hidden === "mac" ? "macOS" : hidden === "android" ? "Android" : box ? box : tv ? `Tizen${tv[1] ? ` ${tv[1]}` : ""}` : lg ? "webOS" : ios ? `${ios[1] === "iPad" ? "iPadOS" : "iOS"} ${hidden ? parseInt(own) : ios[2].replace(/_/g, ".")}` : system ? WINDOWS[system[1]] ?? `Windows NT ${system[1]}` : droid ? `Android${droid[1] ? ` ${droid[1]}` : ""}` : /CrOS/.test(ua) ? "ChromeOS" : mac ? `macOS${mac[1] ? ` ${mac[1].replace(/_/g, ".")}` : ""}` : /Ubuntu/.test(ua) ? "Ubuntu Linux" : /Linux|X11/.test(ua) ? "Linux" : null;
  let browser = null;
  const ie = /MSIE ([\d.]+)/.exec(ua)?.[1] ?? (/Trident\/.*rv:([\d.]+)/.exec(ua)?.[1]);
  if (ie) browser = ["Internet Explorer", ie]; else { const b = BROWSERS.find(([n]) => ver(n)); if (b) browser = [b[1], ver(b[0])]; else if (/Safari\//.test(ua) && ver("Version")) browser = [droid ? "the old Android browser" : "Safari", ver("Version")]; }
  const engine = ie ? "Trident" : ios ? "WebKit" : /Edge\//.test(ua) ? "EdgeHTML" : /Chrom(e|ium)\//.test(ua) ? "Blink" : /AppleWebKit/.test(ua) ? "WebKit" : /Gecko\/\d/.test(ua) ? "Gecko" : null;
  const app = APPS.find(([re]) => re.test(ua))?.[1] ?? null;
  const device = bot ? "A robot" : tool ? "A program, no person" : box ? "Game console" : /TV|Tizen|Web0S/.test(ua) ? "Television" : /iPad|Tablet|PlayBook/.test(ua) || (droid && !/Mobile/.test(ua)) ? "Tablet" : /Mobi|iPhone|iPod/.test(ua) ? "Phone" : os ? "Computer" : null;
  const inside = droid && /; ([^;()]+?)(?: Build\/[^;)]*)?(?:; wv)?\)/.exec(ua)?.[1];
  const model = inside && inside !== "K" && !/^(Android|Linux|U|wv|Mobile|Tablet|rv:|[a-z]{2}[-_][a-z]{2}$)/i.test(inside) ? inside : null;
  return { bot, tool, os, browser, engine, device, model, app, hidden, webview: /; wv\)/.test(ua) };
}
const TOKEN = (t, a) => {
  if (/^Mozilla\/5\.0$/.test(t)) return ["Greeting", "every browser says this, a leftover of the nineties"];
  if (/^AppleWebKit/.test(t)) return ["Engine", a.engine === "Blink" ? "Blink came from WebKit and still gives its old name" : "WebKit, the engine of Safari"];
  if (/^\(KHTML/.test(t)) return ["Engine of the engine", "so that old sites treat it like Firefox"];
  if (/^Gecko\//.test(t)) return ["Engine", "Gecko, the engine of Firefox. The date never changes"];
  if (/^Safari\//.test(t)) return a.browser?.[0] === "Safari" ? ["Safari", "the build of WebKit"] : ["Says Safari", "only so that sites for Safari work"];
  if (/^Chrome\//.test(t) && a.browser?.[0] !== "Chrome") return ["Says Chrome", "the version of Chrome it is built on"];
  if (/^Version\//.test(t)) return ["Version", a.webview ? "a window inside of an app" : "the version of the browser"];
  if (/^Mobile/.test(t)) return ["Small screen", "says it is a phone"];
  if (t.startsWith("(")) return ["System", "the computer or phone, as much as the browser tells"];
  const b = BROWSERS.find(([n]) => t.startsWith(`${n}/`));
  if (b) return ["Browser", b[1]];
  return [t.split("/")[0].slice(0, 30), ""];
};
export const userAgentReader = {
  kind: "form",
  fields: [{ id: "ua", label: "User agent", type: "area", mono: true, rows: 4, default: globalThis.document ? globalThis.navigator.userAgent : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", hint: "It starts with the one of your own browser." }],
  compute({ ua }) {
    const text = ua.trim().replace(/^user-agent:\s*/i, "").replace(/\s+/g, " ").slice(0, 2000);
    if (text.length < 3) problem("Paste a user agent. Yours is in the field when you open this page.");
    const a = readAgent(text);
    const name = a.bot ? a.bot[0] : a.tool ? a.tool[1] : a.app ? `Inside the ${a.app} app` : a.browser ? `${a.browser[0]} ${a.browser[1].split(".")[0]}` : null;
    if (!name && !a.os) problem("This does not look like the user agent of a known browser or program.");
    const tokens = text.match(/\([^()]*(?:\([^()]*\)[^()]*)*\)|[^\s]+/g) ?? [];
    const frozen = [a.browser && /^\d+\.0\.0\.0$/.test(a.browser[1]) ? "The zeros in the version are on purpose: browsers of the Chrome family only tell the first number." : "", a.hidden === "mac" ? `Every newer Mac says 10.15.7, whatever it runs.${/Version\/.*Safari/.test(text) ? " An iPad says it too, so this can be one." : ""}` : "", a.hidden === "ios" ? "Safari no longer tells the version of the system. It says 18 on every iPhone, so the number here is the one of Safari." : "", /Windows NT 10/.test(text) ? "Windows 11 also says NT 10.0." : "", a.hidden === "android" ? "Chrome says Android 10 and K on every phone, to tell less about you." : ""].filter(Boolean);
    return {
      big: { label: a.device ?? "Unknown device", value: name ?? a.os, note: a.bot ? `Visits for ${a.bot[1]}. Anybody can use this name, so look up the address when it matters.` : a.os && name ? `on ${a.os}` : undefined },
      rows: [["Version", a.browser?.[1]], ["System", a.os], ["Engine", a.engine], ["Model", a.model]].filter((r) => r[1]),
      node: show("Pieces", { parts: tokens.slice(0, 40).flatMap((t, i) => [...(i ? [[" ", ""]] : []), [t, ...TOKEN(t, a)]]) }),
      note: frozen.join(" ") || undefined,
    };
  },
};

// ── Headers ────────────────────────────────────────────────────
export function readHeaders(text) {
  const all = [], odd = [];
  let first = null;
  for (const raw of lines(text)) {
    const l = raw.replace(/^[<>*]\s/, "").trimEnd();
    if (!l.trim() || /^\*/.test(raw)) continue;
    if (/^HTTP\/[\d.]+ \d{3}/i.test(l) || /^[A-Z]+ \S+ HTTP\/[\d.]+$/.test(l)) { if (/^HTTP/i.test(l) && all.length) { all.length = 0; } first = l; continue; }
    if (/^\s/.test(l) && all.length) { all.at(-1)[1] += ` ${l.trim()}`; continue; }
    const m = /^(:?[!#$%&'*+.^_`|~\w-]+)\s*:\s?(.*)$/.exec(l.trim());
    if (m) all.push([m[1], m[2].trim()]); else odd.push(l.trim());
  }
  return { first, all, odd, get: (name) => { const v = all.filter(([k]) => k.toLowerCase() === name).map((h) => h[1]); return v.length ? v.join(", ") : null; } };
}
export const httpHeaders = {
  kind: "text",
  input: { label: "Headers", demo: true, mono: true, sample: 'HTTP/2 200\nserver: nginx/1.24.0\ndate: Wed, 30 Dec 2026 09:00:00 GMT\ncontent-type: text/html; charset=utf-8\ncontent-encoding: br\ncache-control: public, max-age=300\netag: "5f2-61a"\nstrict-transport-security: max-age=31536000; includeSubDomains\nx-frame-options: DENY\nset-cookie: theme=dark; Path=/; Max-Age=31536000; SameSite=Lax' },
  run(text) {
    const h = readHeaders(text);
    if (!h.all.length) problem("There are no headers here. Each one is a line like Content-Type: text/html. In the browser you find them in the developer tools under Network.");
    const code = Number(/^HTTP\/[\d.]+ (\d{3})/i.exec(h.first ?? "")?.[1]) || null, answer = code != null || ["server", "content-type", "set-cookie", "etag", "date"].some((k) => h.get(k) != null && h.get("host") == null && h.get("user-agent") == null);
    const checks = [];
    if (answer) {
      const hsts = h.get("strict-transport-security"), age = Number(/max-age\s*=\s*"?(\d+)/i.exec(hsts ?? "")?.[1]), csp = h.get("content-security-policy"), html = /html/i.test(h.get("content-type") ?? "") || h.get("content-type") == null;
      checks.push(hsts ? (age >= 15552000 ? ["ok", "Only https from now on", `Strict-Transport-Security holds for ${lifeOf(age)}.`] : ["warn", "https is remembered only for a short time", `Strict-Transport-Security holds for ${lifeOf(age || 0)}. Half a year or more is usual.`]) : ["warn", "https is not made a must", "Strict-Transport-Security is missing. Without it a first visit over http can be intercepted."]);
      if (html) { checks.push(csp ? ["ok", "There is a Content-Security-Policy", "The CSP reader on this shelf says how strict it is."] : ["warn", "No Content-Security-Policy", "It limits where scripts may come from, the best second line against injected code."]); checks.push(/DENY|SAMEORIGIN/i.test(h.get("x-frame-options") ?? "") || /frame-ancestors/i.test(csp ?? "") ? ["ok", "Other sites can't put the page in a frame"] : ["warn", "Any site can show this page in a frame", "Add frame-ancestors 'self' to the policy, or X-Frame-Options: SAMEORIGIN."]); }
      checks.push(/^nosniff$/i.test(h.get("x-content-type-options") ?? "") ? ["ok", "The browser does not guess file types"] : ["warn", "The browser may guess file types", "Add X-Content-Type-Options: nosniff."]);
      const tells = [h.get("server"), h.get("x-powered-by")].filter((v) => v && /\d/.test(v)); if (tells.length || h.get("x-powered-by")) checks.push(["info", "The server says what it runs on", `${(tells[0] ?? h.get("x-powered-by")).slice(0, 80)}. Attackers read this too, so leave the version out.`]);
      if (h.get("access-control-allow-origin") === "*" && /true/i.test(h.get("access-control-allow-credentials") ?? "")) checks.push(["bad", "* and credentials do not go together", "Browsers refuse this answer. Name the one site instead of *."]);
    }
    return { lead: checks.length ? show("Checks", { list: checks, title: h.first ?? undefined }) : undefined, table: { head: ["Header", "Value", "What it says"], rows: h.all.slice(0, 500).map(([k, v]) => [k, v, HEADERS[k.toLowerCase().replace(/^:/, "")] ?? (/^x-/i.test(k) ? "One of the site's own" : "")]), file: "headers.csv" }, note: onlyFirst(h.all.length, 500, "headers") ? `The table shows the first 500 of ${count(h.all.length)} headers.` : h.odd.length ? `Left out, since a header has a name, a colon and a value: ${quoted(h.odd[0])}.` : h.get("authorization") || h.get("cookie") ? "Authorization and Cookie can hold a login. Take them out before you show this to anybody." : undefined };
  },
};

// ── Cookies ────────────────────────────────────────────────────
export function readSetCookie(line, now = Date.now()) {
  const [pair, ...attrs] = line.split(";"), k = pair.indexOf("=");
  const c = { name: k < 0 ? "" : pair.slice(0, k).trim(), value: (k < 0 ? pair : pair.slice(k + 1)).trim(), path: null, raw: line, odd: [], given: new Set() };
  for (const a of attrs) { const i = a.indexOf("="), n = (i < 0 ? a : a.slice(0, i)).trim().toLowerCase(), v = i < 0 ? "" : a.slice(i + 1).trim(); if (!n) continue; c.given.add(n); if (n === "max-age") { if (/^-?\d+$/.test(v)) c.maxAge = Number(v); } else if (n === "expires") c.expires = Date.parse(v); else if (n === "domain") c.domain = v.replace(/^\./, ""); else if (n === "path") c.path = v.startsWith("/") ? v : null; else if (n === "samesite") c.sameSite = v; else if (["secure", "httponly", "partitioned", "priority"].includes(n)) c[n] = true; else c.odd.push(a.trim()); }
  c.seconds = c.maxAge ?? (c.expires != null && !Number.isNaN(c.expires) ? (c.expires - now) / 1000 : null);
  return c;
}
export const cookieReader = {
  kind: "text",
  input: { label: "Set-Cookie or Cookie", demo: true, mono: true, sample: "Set-Cookie: session=8f3c2a; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800\nSet-Cookie: theme=dark; Path=/; Max-Age=31536000\nSet-Cookie: __Host-cart=42; Secure; Path=/shop" },
  run(text) {
    const all = lines(text).map((l) => l.trim()).filter(Boolean);
    if (!all.length) problem("Paste a Set-Cookie line, or the Cookie line of a request.");
    if (all.every((l) => !/^set-cookie\s*:/i.test(l)) && (/^cookie\s*:/i.test(all[0]) || !/;\s*(path|secure|httponly|samesite|max-age|expires|domain)\b/i.test(text))) {
      const pairs = all.join("; ").replace(/^cookie\s*:\s*/i, "").split(/;\s*/).filter(Boolean).map((p) => { const k = p.indexOf("="); return k < 0 ? ["", p] : [p.slice(0, k).trim(), p.slice(k + 1).trim()]; });
      return { table: { head: ["Cookie", "Value", "Decoded", "Bytes"], rows: pairs.slice(0, 500).map(([k, v]) => [k, v, safe(decodeURIComponent, v) === v ? "" : safe(decodeURIComponent, v), utf8(`${k}=${v}`).length]), file: "cookies.csv" }, stats: [["Cookies", count(pairs.length)], ["Together", `${count(utf8(pairs.map((p) => p.join("=")).join("; ")).length)} bytes`]], note: "This is what a browser sends. How long each one lives and who may read it is only in the Set-Cookie lines of the server." };
    }
    const list = all.slice(0, 200).map((l) => readSetCookie(l.replace(/^set-cookie\s*:\s*/i, "")));
    const checks = [];
    for (const c of list) {
      const n = c.name || "A cookie without a name", say = (state, title, more) => checks.push([state, `${n}: ${title}`, more]), before = checks.length, site = (c.sameSite ?? "").toLowerCase(), secret = /sess|sid$|token|auth|login|jwt/i.test(c.name);
      const lead = /^__(host-http|host|http|secure)-/i.exec(c.name)?.[1].toLowerCase(); // browsers read these beginnings in any case
      if (!c.name) say("warn", "nothing stands in front of a =", "Browsers keep the text as a cookie without a name, and many servers can't read that.");
      else if (!/^[!#$%&'*+.^_`|~\w-]+$/.test(c.name)) say("bad", "its name has a sign that is not allowed", "Use letters, digits, _ and -.");
      if (site === "none" && !c.secure) say("bad", "browsers refuse it", "SameSite=None only works together with Secure.");
      if (lead === "secure" && !c.secure) say("bad", "browsers refuse it", "A name with __Secure- needs Secure.");
      if (lead?.startsWith("host") && (!c.secure || c.domain || c.path !== "/")) say("bad", "browsers refuse it", `A name with ${c.name.slice(0, 7)} needs Secure and Path=/, and no Domain.`);
      if (lead?.endsWith("http") && (!c.httponly || !c.secure)) say("bad", "new browsers refuse it", `A name with ${c.name.slice(0, lead.length + 3)} needs Secure and HttpOnly.`);
      if (c.partitioned && !c.secure) say("bad", "browsers refuse it", "Partitioned only works together with Secure.");
      if (c.given.has("path") && c.path == null) say("info", "its Path is skipped", "A path starts with a slash, for example Path=/shop.");
      if (c.sameSite != null && !["lax", "strict", "none"].includes(site)) say("bad", `SameSite=${c.sameSite} is not known`, "It is Strict, Lax or None.");
      if (utf8(c.name + c.value).length > 4096) say("bad", "it is larger than 4,096 bytes", "Browsers drop it.");
      if (secret && !c.httponly) say("warn", "scripts can read it", "It looks like a login. HttpOnly keeps scripts, also injected ones, away from it.");
      if (!c.secure && site !== "none" && !/^__/.test(c.name)) say(secret ? "warn" : "info", "it also travels without encryption", "Add Secure, so that it is only sent over https.");
      if (c.sameSite == null) say("info", "no SameSite", "Chrome then treats it as Lax, other browsers differ. Better say it.");
      if (c.seconds > 400 * 86400) say("info", "it lives shorter than it asks for", `It asks for ${lifeOf(c.seconds)}. Chrome and Firefox keep a cookie for at most 400 days, Safari some only for 7.`);
      if (c.odd.length) say("info", `“${c.odd[0].slice(0, 40)}” means nothing in a cookie`);
      if (checks.length === before) say("ok", "nothing to complain about");
    }
    return { note: [onlyFirst(all.length, 200, "cookies"), checks.length > 100 ? `Of ${count(checks.length)} findings the first 100 are shown.` : ""].filter(Boolean).join(" ") || undefined, lead: show("Checks", { list: checks.slice(0, 100) }), table: { head: ["Cookie", "Value", "Lives", "Sent to", "SameSite", "Secure", "HttpOnly"], rows: list.map((c) => [c.name, c.value, c.seconds == null ? "until the browser closes" : c.seconds <= 0 ? "deletes the cookie" : lifeOf(Math.min(c.seconds, 400 * 86400)), `${c.domain ? `${c.domain} and below` : "this host"}, ${c.path ?? "the folder that set it"}`, c.sameSite ?? "not said", c.secure ? "yes" : "no", c.httponly ? "yes" : "no"]), file: "cookies.csv" } };
  },
};

// ── Cache-Control ──────────────────────────────────────────────
export function readCache(text) {
  const out = {}, odd = [];
  const body = text.trim().replace(/^cache-control\s*:\s*/i, "");
  for (const p of body.match(/(?:[^,"]|"[^"]*")+/g) ?? []) { const m = /^\s*([\w-]+)\s*(?:=\s*"?([^"]*?)"?)?\s*$/.exec(p); if (!m) { if (p.trim()) odd.push(p.trim()); continue; } const k = m[1].toLowerCase(); if (["max-age", "s-maxage", "stale-while-revalidate", "stale-if-error"].includes(k)) { if (!/^\d+$/.test(m[2] ?? "")) problem(`${k} needs a number of seconds: ${k}=3600.`); out[k] = Math.min(Number(m[2]), 2147483648); } else if (["public", "private", "no-cache", "no-store", "must-revalidate", "proxy-revalidate", "immutable", "no-transform", "must-understand"].includes(k)) out[k] = true; else odd.push(p.trim()); }
  return { is: out, odd };
}
const HALF = 60 * 60 * 24;
export const cacheControl = {
  kind: "form",
  fields: [
    { id: "header", label: "Cache-Control", type: "area", mono: true, rows: 2, wide: true, default: "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
    { id: "age", label: "Age of the copy when it arrives", type: "number", default: "0", unit: "seconds", hint: "The Age header, when a cache in between had it for a while." },
  ],
  about: "Two copies can exist: one in the browser of the visitor, one in the caches in between, such as a CDN.",
  compute({ header, age }) {
    const { is, odd } = readCache(header);
    if (!Object.keys(is).length) problem(odd.length ? `${quoted(odd[0])} is not known in Cache-Control. Try max-age=3600 or no-cache.` : "Write what the header says, for example public, max-age=3600.");
    const old = Number(String(age).replace(/,/g, "")) || 0;
    const of = (shared) => {
      if (is["no-store"]) return { line: "Keeps nothing", why: "no-store: every visit loads it again.", spans: [] };
      if (shared && is.private) return { line: "Keeps nothing", why: "private: only the browser of the visitor may keep a copy.", spans: [] };
      const fresh = is["no-cache"] ? 0 : (shared ? is["s-maxage"] : null) ?? is["max-age"], strict = is["must-revalidate"] || (shared && is["proxy-revalidate"]);
      if (fresh == null) return { line: "Decides by itself", why: "Nothing says for how long. Many caches take a tenth of the time since the last change.", spans: [] };
      const left = Math.max(0, fresh - (shared ? 0 : old)), again = is["no-cache"] || strict ? 0 : is["stale-while-revalidate"] ?? 0;
      return { line: left ? `Fresh for ${lifeOf(left)}` : "Asks every time", why: `${left ? "Until then it is used without asking." : is["no-cache"] ? "no-cache: it keeps a copy, and asks the server whether it is still right before every use." : "The copy is old at once, so the server is asked whether it changed."}${again ? ` For ${lifeOf(again)} more the old copy is shown while a new one loads in the background.` : ""}${is.immutable && !shared && left ? " Not even a reload asks again." : ""}`, spans: [["fresh", left], ["stale", again]] };
    };
    const notes = [is["no-store"] && Object.keys(is).length > 1 ? "no-store wins over everything else in the line." : "", is["no-cache"] && !is["no-store"] ? "no-cache does not mean that nothing is kept. For that there is no-store." : "", is.public && is.private ? "public and private contradict each other. Caches go by private." : "", is["max-age"] > 31536000 ? "More than a year has no use." : "", is.immutable && !(is["max-age"] >= 86400) ? "immutable makes sense together with a long max-age, for files with a hash in the name." : "", odd.length ? `Not known here: ${odd.slice(0, 3).join(", ").slice(0, 100)}.` : ""].filter(Boolean);
    return { lead: show("Keeps", { list: [["The browser", of(false)], ["Caches in between", of(true)]], most: Math.max(HALF / 24, ...[false, true].flatMap((s) => { const x = of(s).spans; return x.length ? [x[0][1] + x[1][1]] : [0]; })) }), node: show("Table", { title: "What is usual", rows: [["public, max-age=31536000, immutable", "scripts, styles and pictures with a hash in the name"], ["no-cache", "pages that change, together with an ETag"], ["public, s-maxage=60, stale-while-revalidate=600", "pages that a CDN serves"], ["private, no-cache", "pages of somebody who is signed in"], ["no-store", "bank statements and tokens"]] }), note: notes.join(" ") || undefined };
  },
};
