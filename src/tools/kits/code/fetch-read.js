// A fetch(…) call, read without running it: texts, objects, JSON.stringify and
// names. A name whose value nobody knows becomes a variable of the shell.
import { problem } from "../../problem.js";
import { lineAt, quoted } from "./common.js";

const ESC = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", 0: "\0", "\n": "" };
const shellName = (s) => s.replace(/^process\.env\./, "").replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").replace(/^(?=\d)/, "V").toUpperCase() || "VALUE";

function reader(t, start) {
  let i = start;
  const stop = (what) => problem(`${what} That is in line ${lineAt(t, Math.min(i, t.length))}.`);
  const space = () => { for (;;) { const m = /^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/.exec(t.slice(i, i + 2000)); if (!m) return; i += m[0].length; } };
  const eat = (c) => { space(); if (t.startsWith(c, i)) { i += c.length; return true; } return false; };
  const need = (c) => { if (!eat(c)) stop(`Here a ${c} is missing.`); };
  const escape = () => { i += 1; const m = /^(?:x([0-9a-f]{2})|u([0-9a-f]{4})|u\{([0-9a-f]{1,6})\})/i.exec(t.slice(i, i + 10)); if (m) { i += m[0].length; return String.fromCodePoint(Math.min(0x10ffff, parseInt(m[1] ?? m[2] ?? m[3], 16))); } const c = t[i]; i += 1; return ESC[c] ?? c ?? ""; };
  /** A text as a list of pieces: strings, and names as { name }. */
  const text = () => {
    const q = t[i]; i += 1; let s = ""; const out = [];
    while (t[i] !== q) {
      if (i >= t.length || (q !== "`" && t[i] === "\n")) stop("A text is not closed.");
      if (t[i] === "\\") s += escape();
      else if (q === "`" && t.startsWith("${", i)) { const from = i + 2; let deep = 1; i = from; while (i < t.length && deep) { if (t[i] === "{") deep += 1; if (t[i] === "}") deep -= 1; i += 1; } const w = t.slice(from, i - 1).trim(); if (known.has(w)) s += known.get(w); else { out.push(s, { name: shellName(w) }); s = ""; } }
      else { s += t[i]; i += 1; }
    }
    i += 1; out.push(s); return { pieces: out.filter((p) => p !== "") };
  };
  // const id = 5 above the call is as good as 5 in it
  const known = new Map([...t.matchAll(/(?:^|[;{}\n])[ \t]*const\s+([\w$]+)\s*=\s*("[^"\\\n]*"|'[^'\\\n]*'|-?\d+(?:\.\d+)?|true|false)[ \t]*(?=;|\n|$)/g)].map((m) => [m[1], /^["']/.test(m[2]) ? m[2].slice(1, -1) : JSON.parse(m[2])]));
  const named = (w) => (!known.has(w) ? { pieces: [{ name: shellName(w) }] } : typeof known.get(w) === "string" ? { pieces: [known.get(w)] } : { value: known.get(w) });
  /** Any value. Texts are { pieces }, unknown things { pieces: [{ name }] }. */
  const value = () => {
    space(); const c = t[i];
    let v;
    if (c === undefined) stop("Something is missing at the end.");
    if (c === '"' || c === "'" || c === "`") v = text();
    else if (c === "{") {
      i += 1; const o = []; while (!eat("}")) { space(); let k; if (t.startsWith("...", i)) stop("I can't see what ... brings in. Write it out."); if (/["']/.test(t[i] ?? "")) k = plain(text()); else if (eat("[")) stop("A name in [ ] can't be read. Write it out."); else { const m = /^[\w$]+/.exec(t.slice(i, i + 200)); if (!m) stop("Here a name was expected."); k = m[0]; i += k.length; } o.push([k, eat(":") ? value() : named(k)]); if (!eat(",")) { need("}"); break; } } v = { object: o };
    } else if (c === "[") { i += 1; const list = []; while (!eat("]")) { list.push(value()); if (!eat(",")) { need("]"); break; } } v = { list }; }
    else {
      const num = /^-?(?:\d[\d_]*\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(t.slice(i, i + 60)), word = /^(?:new\s+)?[\w$]+(?:\??\.[\w$]+|\[[^\]\n]{0,40}\])*/.exec(t.slice(i, i + 300));
      if (num) { i += num[0].length; v = { value: Number(num[0].replace(/_/g, "")) }; }
      else if (!word) stop(`${quoted(c)} can't be read here.`);
      else {
        i += word[0].length; const w = word[0].replace(/\s+/g, " ");
        if (w === "true" || w === "false" || w === "null") v = { value: JSON.parse(w) };
        else if (w === "undefined") v = { none: true };
        else if (eat("(")) {
          const args = []; while (!eat(")")) { args.push(value()); if (!eat(",")) { need(")"); break; } }
          if (w === "JSON.stringify") v = { pieces: json(args[0]) };
          else if (w === "new URLSearchParams") v = { pieces: query(args[0]), search: true };
          else if (w === "new Headers" || w === "new URL" || w === "String") v = args[0] ?? { object: [] };
          else if (w === "encodeURIComponent" && args[0]?.pieces?.every((p) => typeof p === "string")) v = { pieces: [encodeURIComponent(args[0].pieces.join(""))] };
          else if (w === "new FormData") stop("What is in a FormData can't be seen from this call.");
          else v = { pieces: [{ name: shellName(w) }] };
        } else v = named(w);
      }
    }
    if (eat(".toString()")) { /* a text already */ }
    if (eat("+")) { const more = value(); v = { pieces: [...asPieces(v), ...asPieces(more)] }; }
    return v;
  };
  const plain = (v) => asPieces(v).map((p) => (typeof p === "string" ? p : `\${${p.name}}`)).join("");
  const asPieces = (v) => (v?.pieces ? v.pieces : v && "value" in v ? [String(v.value)] : stop("Here a text was expected."));
  const join = (list) => list.reduce((out, p) => { if (typeof p === "string" && typeof out.at(-1) === "string") out[out.length - 1] += p; else out.push(p); return out; }, []);
  const json = (v) => join(!v ? ["null"] : "value" in v ? [JSON.stringify(v.value)] : v.none ? ["null"] : v.pieces ? (v.pieces.length === 1 && typeof v.pieces[0] !== "string" ? [{ ...v.pieces[0], bare: true }] : ['"', ...v.pieces.map((p) => (typeof p === "string" ? JSON.stringify(p).slice(1, -1) : p)), '"']) : v.list ? ["[", ...v.list.flatMap((x, k) => [k ? "," : "", ...json(x)]), "]"] : ["{", ...v.object.filter(([, x]) => !x.none).flatMap(([k, x], n) => [n ? "," : "", `${JSON.stringify(k)}:`, ...json(x)]), "}"]);
  const query = (v) => join(!v ? [] : v.pieces ? v.pieces : (v.object ?? v.list?.map((x) => [plain(x.list?.[0]), x.list?.[1]]) ?? []).flatMap(([k, x], n) => [n ? "&" : "", new URLSearchParams([[k, ""]]).toString(), ...asPieces(x).map((p) => (typeof p === "string" ? new URLSearchParams([["", p]]).toString().slice(1) : p))]));
  return { value, eat, need, plain, asPieces, join };
}

export function readFetch(t) {
  const at = /\bfetch\s*\(/.exec(t);
  if (!at) problem("There is no fetch( in it. In the browser: developer tools, Network, right click on a request, Copy as fetch.");
  const r = reader(t, at.index + at[0].length), url = r.join(r.asPieces(r.value())), opts = r.eat(",") && !r.eat(")") ? r.value() : null, notes = [];
  if (opts && !opts.object) problem("The settings behind the address are a name here. Put the whole { … } into the call.");
  const o = Object.fromEntries(opts?.object ?? []), headers = [];
  const pairs = o.headers?.object ?? o.headers?.list?.map((x) => [r.plain(x.list?.[0]), x.list?.[1]]);
  if (o.headers && !pairs && !o.headers.none && o.headers.value !== null) problem("The headers are a name here. Write them out as { … }.");
  for (const [k, v] of pairs ?? []) if (!v?.none) headers.push([k, r.join(r.asPieces(v))]);
  const body = o.body && !o.body.none && o.body.value !== null ? r.join(r.asPieces(o.body)) : null, has = (k) => headers.some((h) => h[0].toLowerCase() === k);
  if (o.referrer && !has("referer") && r.plain(o.referrer)) headers.push(["Referer", r.asPieces(o.referrer)]);
  if (body && !has("content-type")) headers.push(["Content-Type", [o.body.search ? "application/x-www-form-urlencoded;charset=UTF-8" : "text/plain;charset=UTF-8"]]);
  if (o.credentials && r.plain(o.credentials) === "include" && !has("cookie")) notes.push("The browser sends its cookies along. curl has none: add them with -b 'name=value'.");
  const word = o.method ? r.plain(o.method) : "GET", method = /^(get|post|put|delete|head|options)$/i.test(word) ? word.toUpperCase() : word;
  if (body && /^(GET|HEAD)$/.test(method)) problem(`fetch does not take a body with ${method}. Write method: "POST", or leave the body out.`);
  const start = typeof url[0] === "string" ? url[0] : "";
  if (start.startsWith("/") || (start && !/^https?:/i.test(start))) notes.push("The address is a part only. Put the domain in front of it.");
  return { url, method, headers, body, follow: !o.redirect || r.plain(o.redirect) === "follow", notes };
}
