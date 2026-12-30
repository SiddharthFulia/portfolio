// A curl command, read as curl reads it: what would really be sent. The words
// are cut in shell.js; nothing is run and nothing is asked for.
import { problem } from "../../problem.js";
import { quoted, toB64, utf8 } from "./common.js";
import { splitShell } from "./shell.js";

const LONG = { X: "request", H: "header", d: "data", F: "form", u: "user", A: "user-agent", e: "referer", b: "cookie", c: "cookie-jar", o: "output", m: "max-time", x: "proxy", U: "proxy-user", E: "cert", T: "upload-file", w: "write-out", r: "range", K: "config", D: "dump-header", C: "continue-at", z: "time-cond", y: "speed-time", Y: "speed-limit", Q: "quote", P: "ftp-port", t: "telnet-option", L: "location", k: "insecure", s: "silent", S: "show-error", v: "verbose", i: "include", I: "head", G: "get", f: "fail", O: "remote-name", J: "remote-header-name", N: "no-buffer", n: "netrc", g: "globoff", q: "disable", R: "remote-time", a: "append", j: "junk-session-cookies", l: "list-only", M: "manual", p: "proxytunnel", B: "use-ascii", Z: "parallel", "#": "progress-bar", 0: "http1.0", 1: "tlsv1", 2: "sslv2", 3: "sslv3", 4: "ipv4", 6: "ipv6", ":": "next" };
const VALUE = new Set(["request", "header", "data", "data-raw", "data-binary", "data-ascii", "data-urlencode", "json", "form", "form-string", "user", "user-agent", "referer", "cookie", "cookie-jar", "url", "url-query", "output", "output-dir", "max-time", "connect-timeout", "retry", "retry-delay", "retry-max-time", "proxy", "proxy-user", "preproxy", "noproxy", "socks4", "socks4a", "socks5", "socks5-hostname", "cert", "cert-type", "key", "key-type", "pass", "cacert", "capath", "ciphers", "tls13-ciphers", "tls-max", "pinnedpubkey", "upload-file", "write-out", "range", "resolve", "connect-to", "interface", "local-port", "limit-rate", "rate", "oauth2-bearer", "aws-sigv4", "config", "stderr", "trace", "trace-ascii", "unix-socket", "abstract-unix-socket", "max-redirs", "max-filesize", "dump-header", "time-cond", "continue-at", "speed-time", "speed-limit", "keepalive-time", "netrc-file", "doh-url", "dns-servers", "expect100-timeout", "proto", "proto-default", "proto-redir", "parallel-max", "create-file-mode", "quote", "ftp-port", "telnet-option", "variable", "curves", "engine", "random-file", "alt-svc", "hsts"]);
const QUIET = new Set(["silent", "show-error", "verbose", "include", "fail", "fail-with-body", "no-buffer", "progress-bar", "no-progress-meter", "globoff", "compressed", "http1.0", "http1.1", "http2", "http2-prior-knowledge", "http3", "http3-only", "tlsv1", "tlsv1.0", "tlsv1.1", "tlsv1.2", "tlsv1.3", "ipv4", "ipv6", "path-as-is", "create-dirs", "no-keepalive", "no-sessionid", "remote-time", "raw", "tcp-nodelay", "tcp-fastopen", "styled-output", "no-styled-output", "disable", "basic", "write-out", "output", "output-dir", "connect-timeout", "retry", "retry-delay", "retry-max-time", "stderr", "trace", "trace-ascii", "dump-header", "cookie-jar", "max-redirs", "parallel", "parallel-max", "keepalive-time", "remote-name", "remote-header-name", "remote-name-all", "ssl", "ssl-reqd", "post301", "post302", "post303", "location-trusted", "retry-all-errors", "retry-connrefused", "remove-on-error"]);
const DATA = ["data", "data-raw", "data-binary", "data-ascii", "data-urlencode", "json"];
/** As curl writes a value into a form: everything but A-Z a-z 0-9 - . _ ~ in %, spaces as +. */
const encode = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`).replace(/%20/g, "+");

/** What "Copy as cURL (cmd)" gives: ^ before every sign. */
const fromCmd = (t) => t.replace(/\^\r?\n\r?\n/g, "\n").replace(/\^\r?\n[ \t]*/g, " ").replace(/\^([^\r\n])/g, "$1");

export function readCurl(source) {
  const cmd = /\^"/.test(source), cut = splitShell((cmd ? fromCmd(source) : source).trim().replace(/^[$>#%]\s+(?=curl)/, ""));
  let words = cut.words; const end = words.findIndex((w) => typeof w !== "string"), notes = [];
  if (end >= 0) { if (words.slice(end).some((w) => typeof w === "string")) notes.push(words[end].end === "\n" ? "Only the first command was taken." : `What comes after ${words[end].end} was left out.`); words = words.slice(0, end); }
  if (!/^(?:.*[\\/])?curl(?:\.exe)?$/.test(words[0] ?? "")) problem("Paste a command that starts with curl. In the browser: developer tools, Network, right click on a request, Copy as cURL.");
  const got = {}, urls = [], data = [], form = [], heads = [], drop = new Set(), left = new Set(), query = [];
  const put = (name, value) => {
    if (name === "url") urls.push(value);
    else if (DATA.includes(name)) { const file = name !== "data-raw" && name !== "data-urlencode" && value.startsWith("@") ? value.slice(1) : null; if (name === "json") got.json = true; if (name === "data-urlencode" || file == null) data.push({ text: name === "data-urlencode" ? urlencode(value) : value, json: name === "json" }); else data.push({ file: file || "-", binary: name === "data-binary" || name === "json", json: name === "json" }); }
    else if (name === "url-query") query.push(value.startsWith("+") ? value.slice(1) : urlencode(value));
    else if (name === "form" || name === "form-string") form.push(part(value, name === "form-string"));
    else if (name === "header") head(value);
    else if (name in { location: 1, insecure: 1, head: 1, get: 1, digest: 1, ntlm: 1, negotiate: 1, anyauth: 1 }) got[name] = true;
    else if (["request", "user", "user-agent", "referer", "cookie", "max-time", "upload-file", "oauth2-bearer", "range"].includes(name)) got[name] = value;
    else if (!QUIET.has(name)) left.add(name);
  };
  const urlencode = (v) => { const eq = v.indexOf("="), at = v.indexOf("@"); if (at >= 0 && (eq < 0 || at < eq)) problem("--data-urlencode with a file can't be read here. Put the text itself into the command."); return eq < 0 ? encode(v) : `${eq ? `${v.slice(0, eq)}=` : ""}${encode(v.slice(eq + 1))}`; };
  const part = (v, plain) => {
    const eq = v.indexOf("="); if (eq < 1) problem(`A field of a form looks like name=value, not ${quoted(v)}.`);
    const name = v.slice(0, eq); let value = v.slice(eq + 1), type, filename; const sign = plain ? "" : value[0];
    if (!plain) value = value.replace(/;(type|filename|headers|encoder)=("[^"]*"|[^;]*)/g, (_, k, x) => { const t = x.replace(/^"|"$/g, ""); if (k === "type") type = t; if (k === "filename") filename = t; return ""; });
    if (sign === "@" || sign === "<") return { name, file: value.slice(1).replace(/^"|"$/g, ""), asText: sign === "<", type, filename };
    return { name, value: plain ? value : value.replace(/^"([\s\S]*)"$/, "$1"), type };
  };
  const head = (v) => { if (v.startsWith("@")) { left.add("header with a file"); return; } const m = /^([^:;]+)([:;])\s*([\s\S]*)$/.exec(v); if (!m) return; const [, k, sign, x] = m; if (sign === ":" && !x.trim()) drop.add(k.trim().toLowerCase()); else heads.push([k.trim(), sign === ";" ? "" : x.trim()]); };

  for (let i = 1, plain = false; i < words.length; i++) {
    const w = words[i], next = (name) => { i += 1; if (words[i] == null) problem(`After ${name} something is missing.`); return words[i]; };
    if (plain || !w.startsWith("-") || w === "-") { urls.push(w); continue; }
    if (w === "--") { plain = true; continue; }
    if (w === "--next" || w === "-:") { notes.push("Only the request before --next was taken."); break; }
    if (w.startsWith("--")) { const name = w.slice(2); if (VALUE.has(name)) put(name, next(w)); else if (name.startsWith("no-") || QUIET.has(name) || Object.values(LONG).includes(name) || ["digest", "ntlm", "negotiate", "anyauth"].includes(name)) put(name); else problem(`I don't know ${quoted(w)}. Take it out and try again.`); continue; }
    for (let k = 1; k < w.length; k++) { const name = LONG[w[k]]; if (!name) problem(`I don't know -${w[k]}. Take it out and try again.`); if (!VALUE.has(name)) { put(name); continue; } put(name, w.slice(k + 1) || next(`-${w[k]}`)); break; }
  }

  if (!urls.length) problem("There is no address in this command.");
  if (urls.length > 1) notes.push("There is more than one address in it. Only the first was taken.");
  let url = urls[0]; if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = `http://${url}`;
  if (!/^https?:/i.test(url)) problem("Only addresses with http and https can be turned into code.");
  if (data.length && form.length) problem("-d and -F can't be used together. curl does not take that either.");
  if (got.get && data.some((d) => d.file)) problem("-G with a file can't be read here. Put the text itself into the command.");
  const more = [...(got.get ? data.map((d) => d.text) : []), ...query].join("&");
  if (more) { const [, before, hash] = /^([^#]*)(#[\s\S]*)?$/.exec(url); url = `${/^[a-z]+:\/\/[^/?]+$/i.test(before) ? `${before}/` : before}${before.includes("?") ? (/[?&]$/.test(before) ? "" : "&") : "?"}${more}${hash ?? ""}`; }

  let body = null;
  if (form.length) body = { form };
  else if (data.length && !got.get) { if (data.length === 1 && data[0].file) body = data[0]; else if (data.some((d) => d.file)) problem("Text and a file in one body can't be turned into code here. Leave one of them out."); else body = { text: data.reduce((s, d, i) => s + (i && !d.json ? "&" : "") + d.text, "") }; }
  else if (got["upload-file"]) { body = { file: got["upload-file"], binary: true }; if (url.endsWith("/")) url += encodeURIComponent(body.file.split(/[\\/]/).at(-1)); }

  const headers = [], set = (k, v) => { const had = headers.find((h) => h[0].toLowerCase() === k.toLowerCase()); if (had) had[1] += `${/^cookie$/i.test(k) ? "; " : ", "}${v}`; else headers.push([k, v]); }, has = (k) => drop.has(k) || headers.some((h) => h[0].toLowerCase() === k);
  heads.forEach(([k, v]) => { if (!(body?.form && /^content-type$/i.test(k) && /^multipart\/form-data/i.test(v))) set(k, v); }); // the line between the parts is made on sending
  if (got["user-agent"] != null && !has("user-agent")) set("User-Agent", got["user-agent"]);
  if (got.referer != null && !has("referer")) set("Referer", got.referer.replace(/;auto$/, ""));
  if (got.range && !has("range")) set("Range", `bytes=${got.range}`);
  if (got.cookie != null) { if (got.cookie.includes("=")) { if (!has("cookie")) set("Cookie", got.cookie); } else notes.push(`The cookies in the file ${quoted(got.cookie)} are not in the code.`); }
  if (got["oauth2-bearer"] && !has("authorization")) set("Authorization", `Bearer ${got["oauth2-bearer"]}`);
  if (got.json) { if (!has("content-type")) set("Content-Type", "application/json"); if (!has("accept")) set("Accept", "application/json"); }
  else if (body && !body.form && data.length && !has("content-type")) set("Content-Type", "application/x-www-form-urlencoded");
  const user = got.user != null && !has("authorization") ? { name: got.user.split(":")[0], pass: got.user.split(":").slice(1).join(":") } : null;
  if (user && !got.user.includes(":")) notes.push("curl would ask for the password. Here it is empty.");
  if (user && (got.digest || got.ntlm || got.negotiate || got.anyauth)) notes.push("The code signs in with Basic. The other way to sign in is left out.");
  const vars = cmd ? [] : cut.vars;
  if (vars.length) notes.push(`${vars.slice(0, 3).map((v) => (v === "$( )" ? v : `$${v}`)).join(" and ")} is filled in by your shell. In the code it is still only the name.`);
  if (left.size) notes.push(`Left out: ${[...left].slice(0, 5).map((l) => `--${l}`).join(", ")}.`);
  return { url, method: got.request ?? (got.head ? "HEAD" : got["upload-file"] && !data.length ? "PUT" : body ? "POST" : "GET"), headers, body, user, insecure: !!got.insecure, follow: !!got.location, timeout: Number(got["max-time"]) || 0, notes };
}
export const basic = (u) => `Basic ${toB64(utf8(`${u.name}:${u.pass}`))}`;
