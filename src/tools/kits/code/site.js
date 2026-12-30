// Small files a website needs: redirects, robots.txt, a sitemap and the tags of
// several languages.
import { problem } from "../../problem.js";
import { count, lines, plural, quoted, show } from "./common.js";
import { decodeEntities } from "./encode.js";

const re = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const path = (s) => (/^https?:\/\//i.test(s) ? s : `/${s.replace(/^\/+/, "")}`);

// ── Redirects ──────────────────────────────────────────────────
export function readRedirects(text) {
  const list = [];
  lines(text).forEach((raw, i) => {
    const l = raw.trim();
    if (!l || l.startsWith("#")) return;
    const [from, ...rest] = l.split(/\s*(?:->|=>|→|\t|,|\s)\s*/).filter(Boolean), code = /^30[1278]$/.test(rest.at(-1) ?? "") ? rest.pop() : null;
    if (rest.length !== 1) problem(`Line ${i + 1} needs two addresses, the old one and the new one: /old-page /new-page.`);
    const old = /^https?:\/\//i.test(from) ? (() => { try { const u = new URL(from); return `${u.pathname}${u.search}`; } catch { return problem(`${quoted(from)} in line ${i + 1} is no address.`); } })() : path(from), to = path(rest[0]), all = old.endsWith("*");
    if (old.includes("?")) problem(`Line ${i + 1}: the part after ? of an old address can't be matched here. Leave it out, it is passed on.`);
    if (old.slice(0, -1).includes("*") || (to.includes("*") && !(all && /^[^*]*\*$/.test(to)))) problem(`Line ${i + 1}: a * works at the end, for a whole folder: /blog/* /news/*.`);
    list.push({ line: i + 1, old: dec(all ? old.slice(0, -1) : old), to: all ? to.replace(/\*$/, "") : to, all, keep: all && to.endsWith("*"), code });
  });
  return list;
}
const REDIRECTS = {
  apache(l, c, v) {
    const target = (r) => { const t = `${r.to.replace(/\$/g, "\\$").replace(/%(?=\d)/g, "\\%")}${r.keep ? "$1" : ""}`; return /\s/.test(t) ? `"${t}"` : t; };
    const own = v.https ? "https" : "%{REQUEST_SCHEME}"; // the name first, so that nobody is sent on twice
    const pre = [...(v.host === "no" ? ["RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]", `RewriteRule ^ ${own}://%1%{REQUEST_URI} [R=301,L]`, ""] : v.host === "www" ? ["RewriteCond %{HTTP_HOST} !^www\\. [NC]", `RewriteRule ^ ${own}://www.%{HTTP_HOST}%{REQUEST_URI} [R=301,L]`, ""] : []), ...(v.https ? ["RewriteCond %{HTTPS} off", "RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]", ""] : [])];
    return `RewriteEngine On\n\n${pre.length ? `${pre.join("\n")}\n` : ""}${l.map((r) => { const p = `^${re(r.old.slice(1))}${r.all ? "(.*)" : ""}$`; return `RewriteRule ${/\s/.test(p) ? `"${p}"` : p} ${target(r)} [R=${r.code ?? c},L${/[%#]/.test(r.to) ? ",NE" : ""}]`; }).join("\n")}\n`;
  },
  nginx: (l, c) => `${l.map((r) => { if (/[$"\\]/.test(r.to + r.old)) problem(`Line ${r.line}: nginx has no way to write $, " or \\ in an address here.`); const q = (s) => (/[\s;{}]/.test(s) ? `"${s}"` : s), args = r.to.includes("?") ? "" : "$is_args$args", hash = r.to.indexOf("#"), to = hash < 0 ? `${r.to}${r.keep ? "$1" : ""}${args}` : `${r.to.slice(0, hash)}${args}${r.to.slice(hash)}`; if (r.keep && /^30[12]$/.test(r.code ?? c)) return `rewrite ${q(`^${re(r.old)}(.*)$`)} ${q(`${r.to}$1`)} ${(r.code ?? c) === "301" ? "permanent" : "redirect"};`; return `location ${r.all ? `~ ${q(`^${re(r.old)}${r.keep ? "(.*)" : ""}${r.keep ? "$" : ""}`)}` : `= ${q(r.old)}`} { return ${r.code ?? c} ${q(to)}; }`; }).join("\n")}\n`,
  netlify: (l, c) => `${l.map((r) => `${encodeURI(r.old)}${r.all ? "*" : ""}  ${r.to}${r.keep ? ":splat" : ""}  ${r.code ?? c}`).join("\n")}\n`,
  vercel: (l, c) => `${JSON.stringify({ redirects: l.map((r) => ({ source: `${word(r.old)}${r.all ? ":path*" : ""}`, destination: `${r.to}${r.keep ? ":path*" : ""}`, statusCode: Number(r.code ?? c) })) }, null, 2)}\n`,
  next: (l, c) => `// next.config.js\nmodule.exports = {\n  async redirects() {\n    return [\n${l.map((r) => `      { source: ${JSON.stringify(`${word(r.old)}${r.all ? ":path*" : ""}`)}, destination: ${JSON.stringify(`${r.to}${r.keep ? ":path*" : ""}`)}, statusCode: ${r.code ?? c} },`).join("\n")}\n    ];\n  },\n};\n`,
};
const word = (s) => s.replace(/[(){}:*+?]/g, "\\$&"); // signs with a meaning in the paths of Vercel and Next.js
export const redirectsMaker = {
  kind: "text",
  input: { label: "Old and new address, one pair in a line", demo: true, mono: true, sample: "/about-us.html /about\n/teas/black /shop/black-tea\n/blog/* /news/*\n/sale /offers 302" },
  fields: [
    { id: "to", label: "For", type: "choice", list: true, options: [["apache", "Apache (.htaccess)"], ["nginx", "nginx"], ["netlify", "Netlify, Cloudflare Pages"], ["vercel", "Vercel"], ["next", "Next.js"]] },
    { id: "code", label: "How", type: "choice", list: true, options: [["301", "301, for good"], ["302", "302, for now"], ["308", "308, for good, keeps POST"], ["307", "307, for now, keeps POST"]], hint: "Search engines move the page to its new address with 301 or 308." },
    { id: "https", label: "Also send http to https", type: "switch", when: (v) => v.to === "apache" },
    { id: "host", label: "www in front", type: "choice", options: [["as", "As it is"], ["www", "Always"], ["no", "Never"]], when: (v) => v.to === "apache" },
  ],
  output: { label: "Your redirects" },
  run(text, v) {
    const list = readRedirects(text);
    if (!list.length) problem("Write the old and the new address in one line, for example /old-page /new-page.");
    if (list.length > 5000) problem("More than 5,000 redirects are too many for this file. Do them in the program behind the site.");
    const seen = new Map(), notes = [];
    for (const r of list) { const k = `${r.old}${r.all ? "*" : ""}`; if (seen.has(k)) notes.push(["bad", `${k} is there twice`, `In the lines ${seen.get(k)} and ${r.line}. The first one counts.`]); else seen.set(k, r.line); if (!r.all && r.old === dec(r.to)) notes.push(["bad", `${r.old} leads to itself`, `Line ${r.line} goes round in circles.`]); else if (r.all && r.to.startsWith(r.old)) notes.push(["bad", `${r.to} is inside of ${r.old}*`, `Line ${r.line} catches its own target and goes round in circles.`]); }
    for (const r of list) { const next = list.find((x) => x !== r && !x.all && !r.all && x.old === dec(r.to)); if (next && next.to !== r.old) notes.push(["warn", `${r.old} takes two steps`, `It leads to ${r.to}, which leads on to ${next.to}. Point it there at once.`]); else if (next) notes.push(["bad", `${r.old} and ${r.to} lead to each other`, `Lines ${r.line} and ${next.line}.`]); }
    return { text: REDIRECTS[v.to](list, v.code, v), lang: { apache: "conf", nginx: "conf", vercel: "json", next: "js" }[v.to], mono: true, file: { apache: "htaccess.txt", nginx: "redirects.conf", netlify: "_redirects", vercel: "vercel.json", next: "next.config.js" }[v.to], node: notes.length ? show("Checks", { list: notes.slice(0, 30) }) : undefined, note: v.to === "apache" ? "The file is called .htaccess, with the dot, and lies in the top folder of the site. Browsers remember a 301, so try new ones in a private window." : v.to === "nginx" ? "These lines belong into the server { } block. Check them with nginx -t before you reload." : undefined };
  },
};

// ── robots.txt ─────────────────────────────────────────────────
const norm = (s) => { try { return encodeURI(decodeURI(s)).replace(/%25([0-9a-f]{2})/gi, "%$1").replace(/%[0-9a-f]{2}/gi, (x) => x.toUpperCase()); } catch { return s; } };
const robotName = (s) => (s.startsWith("*") ? "*" : /^[a-z_-]+/i.exec(s)?.[0] ?? s).toLowerCase(); // RFC 9309, 2.2.1: the version behind the name is no part of it
/** The names a robot listens to, the best one first. The special ones of Google don't read the rules for *. */
const listensTo = (name) => (/^(adsbot-google|mediapartners-google)/.test(name) ? [name, ...(name === "adsbot-google-mobile" ? ["adsbot-google"] : [])] : [name, ...(name.startsWith("googlebot-") ? ["googlebot"] : []), "*"]);
export function readRobots(text) {
  const groups = [], maps = [], odd = [];
  let now = null, open = false;
  lines(text.replace(/^\ufeff/, "")).forEach((raw, i) => {
    const l = raw.replace(/#.*$/, "").trim();
    if (!l) return;
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(l);
    if (!m) { odd.push([i + 1, l]); return; }
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") { if (!open) { now = { names: [], rules: [] }; groups.push(now); open = true; } now.names.push(robotName(v)); } else if (k === "allow" || k === "disallow") { open = false; if (!now) odd.push([i + 1, l]); else if (v) { now.rules.push({ allow: k === "allow", path: v, line: i + 1 }); if (!/^[/*$]/.test(v)) odd.push([i + 1, l, "slash"]); } } else if (k === "sitemap") maps.push(v); else if (k !== "crawl-delay" && k !== "host") odd.push([i + 1, l]);
  });
  return { groups, maps, odd };
}
const ruleFits = (rule, at) => { let r = norm(rule); const end = r.endsWith("$"); if (end) r = r.slice(0, -1); const parts = r.split("*"); let i = 0; if (!at.startsWith(parts[0])) return false; i = parts[0].length; for (let k = 1; k < parts.length; k++) { if (end && k === parts.length - 1) return at.length - i >= parts[k].length && at.endsWith(parts[k]); const f = at.indexOf(parts[k], i); if (f < 0) return false; i = f + parts[k].length; } return !end || i === at.length; };
export function mayVisit(robots, agent, address) {
  const as = listensTo(robotName(agent)).find((n) => robots.groups.some((g) => g.names.includes(n)));
  const list = robots.groups.filter((g) => g.names.includes(as));
  if (address === "/robots.txt") return { yes: true, rule: null, as };
  const at = norm(address);
  let best = null;
  for (const r of list.flatMap((g) => g.rules)) if (ruleFits(r.path, at)) { const n = norm(r.path).length; if (!best || n > best.n || (n === best.n && r.allow && !best.allow)) best = { ...r, n }; }
  return { yes: !best || best.allow, rule: best, as };
}
export const robotsTester = {
  kind: "text",
  input: { label: "robots.txt", demo: true, mono: true, sample: "User-agent: *\nDisallow: /admin/\nDisallow: /*?sort=\nAllow: /admin/help$\n\nUser-agent: GPTBot\nDisallow: /\n\nSitemap: https://example.com/sitemap.xml" },
  second: { label: "Addresses to try, one in a line", mono: true, sample: "/\n/admin/users\n/admin/help\n/teas?sort=price\nhttps://example.com/teas/green" },
  fields: [{ id: "agent", label: "Name of the robot", type: "text", default: "Googlebot", hint: "Googlebot, Bingbot, GPTBot, ClaudeBot or your own" }],
  run(text, { agent }, second) {
    if (!agent.trim()) problem("Write the name of a robot, for example Googlebot.");
    const r = readRobots(text), all = lines(second).map((l) => l.trim()).filter(Boolean).slice(0, 2000);
    if (!r.groups.length) problem("There is no User-agent line in this robots.txt, so it says nothing. Start with User-agent: *.");
    if (!all.length) problem("Write some addresses to try, one in a line, for example /admin/users.");
    const list = all.map((a) => { let at = a; if (/^https?:\/\//i.test(a)) { try { const u = new URL(a); at = u.pathname + u.search; } catch { return ["no", a, "no address"]; } } else at = path(a); const { yes, rule } = mayVisit(r, agent.trim(), at); return [yes ? "yes" : "no", a, rule ? `line ${rule.line}: ${rule.allow ? "Allow" : "Disallow"}: ${rule.path}` : "no rule fits, so it may"]; });
    const { as } = mayVisit(r, agent.trim(), "/"), own = as && as !== "*", odd = r.odd[0];
    return { lead: show("Fits", { list, title: `${agent.trim()} may visit ${count(list.filter((l) => l[0] === "yes").length)} of ${count(list.length)}`, words: ["May visit", "Stays out"] }), stats: [["It reads the rules for", as === "*" ? "every robot" : as ? r.groups.flatMap((g) => g.names).find((n) => n === as) : "nobody"], ["Sitemaps", String(r.maps.length)]], note: odd ? odd[2] ? `Line ${odd[0]} never fits, because every address starts with a slash: write /${odd[1].replace(/^\w+\s*:\s*/, "")}.` : `Line ${odd[0]} means nothing to robots: ${quoted(odd[1])}.` : !as && /^(adsbot|mediapartners)-google/i.test(agent.trim()) ? "The advertising robots of Google do not read the rules for *. They need a group with their own name." : own ? "A robot with rules of its own does not read those for *." : "The longest rule wins, and Allow wins a draw. Not every robot keeps to it." };
  },
};
// What the makers say their robots are for: collecting for models, or answering somebody who asks
const TRAIN = ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot", "Meta-ExternalAgent", "Amazonbot", "Bytespider"];
const ANSWER = ["OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "DuckAssistBot", "MistralAI-User"];
export const robotsMaker = {
  kind: "form",
  fields: [
    { id: "who", label: "Search engines", type: "choice", options: [["yes", "Welcome"], ["no", "Stay out"]] },
    { id: "not", label: "Folders and pages to leave out", type: "area", mono: true, rows: 5, default: "/admin/\n/cart\n/*?sort=", hint: "One in a line. * stands for anything, $ for the end.", when: (v) => v.who === "yes" },
    { id: "yes", label: "Still allowed inside of them", type: "area", mono: true, rows: 2, default: "", placeholder: "/admin/help", when: (v) => v.who === "yes" },
    { id: "ai", label: "Robots of AI companies", type: "choice", list: true, options: [["yes", "Welcome"], ["no", "Answers yes, training no"], ["all", "Stay out"]], hint: "Some collect text to train models. Others fetch a page when somebody asks about it, and link to it." },
    { id: "map", label: "Address of your sitemap", type: "text", default: "https://example.com/sitemap.xml" },
  ],
  about: "robots.txt is a request and no lock. What must stay private needs a password. To keep a page out of the results, let robots in and use noindex.",
  compute({ who, not, yes, ai, map }) {
    const list = (s, name) => lines(s).map((l) => l.trim()).filter(Boolean).map((l) => { if (/^https?:/i.test(l)) problem(`In ${name} write only the part after the host: ${quoted(l.replace(/^https?:\/\/[^/]*/i, "") || "/")}.`); return l.startsWith("*") ? l : path(l); });
    if (map.trim() && !/^https?:\/\/\S+$/i.test(map.trim())) problem("The sitemap needs its whole address, for example https://example.com/sitemap.xml.");
    const out = ["User-agent: *"], no = who === "no" ? ["/"] : list(not, "the folders"), ok = who === "no" ? [] : list(yes, "what is allowed");
    ok.forEach((p) => out.push(`Allow: ${p}`)); no.forEach((p) => out.push(`Disallow: ${p}`));
    if (!no.length) out.push("Disallow:");
    const group = (names, ...rules) => out.push("", ...names.map((a) => `User-agent: ${a}`), ...rules);
    if (who === "yes") { if (ai !== "yes") group(ai === "all" ? [...TRAIN, ...ANSWER] : TRAIN, "Disallow: /"); } else if (ai !== "all") group(ai === "yes" ? [...TRAIN, ...ANSWER] : ANSWER, "Allow: /");
    if (map.trim()) out.push("", `Sitemap: ${map.trim()}`);
    const wide = no.find((p) => who === "yes" && (p === "/" || p === "/*"));
    const file = readRobots(out.join("\n")), may = (from, small, name) => { const { yes: in_, as } = mayVisit(file, name, "/"), part = in_ && as === "*" && no.length > 0; return { from: [from, small], state: !in_ ? "shut" : part ? "local" : "in", word: !in_ ? "Stays out" : part ? "All but the folders" : "Welcome" }; };
    return { picture: show("Ways", { label: "Who may visit", list: [may("Search engines", "Googlebot, Bingbot, DuckDuckBot", "Googlebot"), may("AI that answers questions", "ChatGPT, Claude, Perplexity", "PerplexityBot"), may("AI that collects for training", "GPTBot, ClaudeBot, CCBot", "GPTBot")] }), text: `${out.join("\n")}\n`, label: "robots.txt", file: "robots.txt", mono: true, lang: "conf", note: wide ? "Careful: Disallow: / keeps robots away from the whole site." : "It has to lie in the top folder: https://your-site/robots.txt." };
  },
};

// ── Sitemap ────────────────────────────────────────────────────
const xml = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
export const sitemapMaker = {
  kind: "text",
  input: { label: "Addresses, one in a line, or a sitemap to read", demo: true, mono: true, sample: "https://example.com/\nhttps://example.com/teas\nhttps://example.com/teas/green?size=250&pack=tin 2026-11-02\n/about" },
  fields: [
    { id: "site", label: "Your site, for short addresses", type: "text", default: "https://example.com" },
    { id: "day", label: "Last change, when a line has none", type: "date", default: "" },
  ],
  run(text, { site, day }) {
    if (/<(urlset|sitemapindex)\b/i.test(text)) {
      const rows = [...text.matchAll(/<(url|sitemap)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => ["loc", "lastmod"].map((t) => decodeEntities((new RegExp(`<${t}>\\s*(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?\\s*</${t}>`, "i").exec(m[2])?.[1] ?? "").trim()))).filter((r) => r[0]);
      if (!rows.length) problem("There is no <loc> in this sitemap.");
      return { text: rows.map((r) => r[0]).join("\n"), label: /<sitemapindex/i.test(text) ? "The sitemaps in it" : "The addresses in it", file: "addresses.txt", mono: true, stats: [["Addresses", count(rows.length)], ["With a date", count(rows.filter((r) => r[1]).length)]] };
    }
    const seen = new Set(), out = [], hosts = new Set(), bare = [], own = site.trim().replace(/^https?:\/\//i, "").split("/")[0].toLowerCase();
    let twice = 0;
    lines(text).forEach((raw, i) => {
      const l = raw.trim();
      if (!l) return;
      const m = /^(\S+?)(?:[\s,;]+(\d{4}-\d{2}-\d{2})(?:T[\d:.]+(?:Z|[+-]\d\d:?\d\d)?)?)?$/.exec(l);
      if (!m) problem(`Line ${i + 1} is not one address, with a date like 2026-12-30 after it if you like. A space in an address is written %20.`);
      let u;
      try { u = new URL(m[1], /^https?:\/\//i.test(site.trim()) ? site.trim() : `https://${site.trim()}`); } catch { problem(`${quoted(m[1])} in line ${i + 1} is no address.`); }
      // www.example.com/teas without https is meant as an address, not as a page of that name
      const host = /^((?:www\.)[\w-]+(?:\.[\w-]+)+|[\w-]+(?:\.[\w-]+)+)(?::\d+)?(?=\/|$)/.exec(m[1])?.[1].toLowerCase();
      if (host && (host.startsWith("www.") || host === own || host.endsWith(`.${own.replace(/^www\./, "")}`) || host === own.replace(/^www\./, ""))) { u = new URL(`https://${m[1]}`); bare.push(i + 1); }
      if (!/^https?:$/.test(u.protocol)) problem(`Line ${i + 1}: a sitemap only takes http and https.`);
      u.hash = "";
      if (seen.has(u.href)) { twice += 1; return; }
      const when = m[2] ?? day;
      if (when && (Number.isNaN(Date.parse(when)) || new Date(when).toISOString().slice(0, 10) !== when)) problem(`${when} in line ${i + 1} is no day of the calendar.`);
      seen.add(u.href); hosts.add(u.host); out.push([u.href, when]);
    });
    if (!out.length) problem("Write the addresses of your pages, one in a line.");
    if (out.length > 50000) problem(`A sitemap takes at most 50,000 addresses. You have ${count(out.length)}, so make several and list them in an index.`);
    return { text: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${out.map(([u, d]) => `  <url>\n    <loc>${xml(u)}</loc>${d ? `\n    <lastmod>${d}</lastmod>` : ""}\n  </url>`).join("\n")}\n</urlset>\n`, label: "sitemap.xml", file: "sitemap.xml", type: "application/xml", lang: "xml", stats: [["Pages", count(out.length)], ...(twice ? [["Left out, there twice", count(twice)]] : [])], note: [hosts.size > 1 && `These are ${hosts.size} different hosts. A sitemap should only list pages of its own site.`, bare.length > 0 && `${bare.length === 1 ? `Line ${bare[0]} had no https:// in front, so it was added.` : `${count(bare.length)} lines had no https:// in front, so it was added.`}`].filter(Boolean).join(" ") || "Priority and change frequency are left out: Google does not read them. Only give a date when the page really changed." };
  },
};

// ── hreflang ───────────────────────────────────────────────────
const NAMES = typeof Intl !== "undefined" && Intl.DisplayNames ? { language: new Intl.DisplayNames(["en"], { type: "language", fallback: "none" }), region: new Intl.DisplayNames(["en"], { type: "region", fallback: "none" }), script: new Intl.DisplayNames(["en"], { type: "script", fallback: "none" }) } : null;
const FALSE_FRIENDS = { uk: ["gb", "In a country code the United Kingdom is GB. uk is the language Ukrainian"], eu: [null, "The European Union is no country. Leave it out"], la: [null, "la is Laos, not Latin America. Leave it out"] };
export function readLang(code) {
  if (/^x-default$/i.test(code)) return { name: "All others", code: "x-default" };
  const m = /^([a-z]{2})(?:[-_]([a-z]{4}))?(?:[-_]([a-z]{2}))?$/i.exec(code);
  const area = /^([a-z]{2})[-_](\d{3})$/i.exec(code);
  if (area) return { wrong: `${code}: Google does not read numbers for a part of the world. Write ${area[1].toLowerCase()} alone, or one line for each country.` };
  if (!m) return { wrong: `${quoted(code)} is no language code. It has two letters, and a country can follow: en or en-GB.` };
  const [, l, s, r] = m, lang = NAMES?.language.of(l.toLowerCase()), low = r?.toLowerCase();
  if (NAMES && !lang) return { wrong: `There is no language ${quoted(l)}.${NAMES.region.of(l.toUpperCase()) ? " It is a country. The language comes first." : ""}` };
  if (low && FALSE_FRIENDS[low] && !(low === "la" && l.toLowerCase() === "lo")) return { wrong: `${code}: ${FALSE_FRIENDS[low][1]}.${FALSE_FRIENDS[low][0] ? ` Write ${l.toLowerCase()}-${FALSE_FRIENDS[low][0].toUpperCase()}.` : ""}` };
  const land = r && NAMES?.region.of(r.toUpperCase());
  if (r && NAMES && !land) return { wrong: `There is no country ${quoted(r)}.` };
  return { name: `${lang}${s ? `, ${NAMES?.script.of(s[0].toUpperCase() + s.slice(1).toLowerCase()) ?? s} letters` : ""}${land ? `, ${land}` : ""}`, code: [l.toLowerCase(), s && s[0].toUpperCase() + s.slice(1).toLowerCase(), r?.toUpperCase()].filter(Boolean).join("-") };
}
export const hreflangTags = {
  kind: "text",
  input: { label: "Language and address, one in a line", demo: true, mono: true, sample: "en https://example.com/tea\nen-GB https://example.com/uk/tea\nde https://example.com/de/tee\nx-default https://example.com/tea" },
  fields: [{ id: "as", label: "Write it as", type: "choice", options: [["html", "HTML"], ["header", "A header"], ["sitemap", "In the sitemap"]] }],
  run(text, { as }) {
    const list = [], checks = [], seen = new Map();
    lines(text).forEach((raw, i) => {
      const l = raw.trim();
      if (!l) return;
      const m = /^(\S+?)[\s,;=]+(\S+)$/.exec(l);
      if (!m) problem(`Line ${i + 1} needs a language and an address: de https://example.com/de/.`);
      if (!/^https?:\/\/\S+/i.test(m[2])) problem(`Line ${i + 1}: write the whole address, with https:// in front.`);
      const lang = readLang(m[1]);
      if (lang.wrong) { checks.push(["bad", `Line ${i + 1} is left out`, lang.wrong]); return; }
      if (seen.has(lang.code)) checks.push(["bad", `${lang.code} is there twice`, `In the lines ${seen.get(lang.code)} and ${i + 1}. Only one page can be the one for it.`]);
      seen.set(lang.code, i + 1);
      list.push([lang.code, m[2], lang.name]);
    });
    if (!list.length) problem(checks[0]?.[2] ?? "Write a language and an address in each line, for example de https://example.com/de/.");
    if (!seen.has("x-default")) checks.push(["info", "No x-default", "It names the page for everybody whose language you don't have."]);
    const lone = list.find(([c]) => c.includes("-") && c !== "x-default" && !seen.has(c.split("-")[0]));
    if (lone) checks.push(["info", `Only ${lone[0]}, no ${lone[0].split("-")[0]}`, "Without the country it is found by everybody who speaks the language."]);
    if (!checks.length) checks.push(["ok", "The codes are right"]);
    const q = (s) => xml(s), out = as === "html" ? list.map(([c, u]) => `<link rel="alternate" hreflang="${c}" href="${q(u)}">`).join("\n") : as === "header" ? `Link: ${list.map(([c, u]) => `<${u}>; rel="alternate"; hreflang="${c}"`).join(", ")}` : `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...new Set(list.map((l) => l[1]))].map((own) => `  <url>\n    <loc>${q(own)}</loc>\n${list.map(([c, u]) => `    <xhtml:link rel="alternate" hreflang="${c}" href="${q(u)}"/>`).join("\n")}\n  </url>`).join("\n")}\n</urlset>`;
    return { text: `${out}\n`, label: as === "sitemap" ? "sitemap.xml" : "Tags", lang: { html: "html", header: "http", sitemap: "xml" }[as], file: { html: "hreflang.html", header: "header.txt", sitemap: "sitemap.xml" }[as], node: show("Checks", { list: checks }), rows: list.slice(0, 200).map(([c, u, n]) => [n, u, c]), note: as === "sitemap" ? "One sitemap can hold all languages." : `All ${plural(list.length, "page")} need the same lines, each of them also the one that points to itself.` };
  },
};
