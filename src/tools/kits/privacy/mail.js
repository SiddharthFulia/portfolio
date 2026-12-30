// Reads the headers of an email: who sent it, over which computers it came, and what was checked.
import { problem } from "../../problem.js";
import { count } from "../data/slow.js";

const bytesOf = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
/** =?UTF-8?Q?Gr=C3=BC=C3=9Fe?= and its relatives (RFC 2047). */
export const decodeWords = (s) => s.replace(/\?=\s+=\?/g, "?==?").replace(/=\?([^?*]+)(?:\*[^?]*)?\?([QB])\?([^?]*)\?=/gi, (all, set, how, text) => {
  try { return new TextDecoder(set).decode(how.toUpperCase() === "B" ? bytesOf(atob(text)) : bytesOf(text.replace(/_/g, " ").replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))))); } catch { return all; }
});
const addressOf = (s = "") => (/<([^<>]*@[^<>]*)>\s*$/.exec(s)?.[1] ?? /[^\s<>"',;]+@[^\s<>"',;]+/.exec(s)?.[0] ?? "").toLowerCase();
const domainOf = (s) => addressOf(s).split("@")[1] ?? "";
// shop.example and mail.shop.example belong together. Good enough without the public list of endings.
const home = (d) => { const p = d.split("."); return p.slice(p.length > 2 && p[p.length - 2].length <= 3 && p[p.length - 1].length === 2 ? -3 : -2).join("."); };
export const spell = (ms) => { const s = Math.round(Math.abs(ms) / 1000), m = Math.round(s / 60); return s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min ${s % 60 ? `${s % 60} s` : ""}`.trim() : s < 172800 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${Math.round(s / 86400)} days`; };
const SAID = { pass: "passed", fail: "failed", softfail: "failed, but only a little", neutral: "says nothing", none: "not set up", temperror: "could not be checked", permerror: "is set up wrongly", bestguesspass: "passed as a guess" };

export function readHeaders(text) {
  const top = text.replace(/\r\n?/g, "\n").replace(/^\n+/, "").split(/\n\n/)[0].replace(/\n[ \t]+/g, " ");
  const list = top.split("\n").map((l) => /^([!-9;-~]+)\s*:\s?(.*)$/.exec(l)).filter(Boolean).map((m) => [m[1].toLowerCase(), m[2].trim()]);
  const all = (n) => list.filter(([k]) => k === n).map(([, v]) => v), one = (n) => (all(n)[0] === undefined ? "" : decodeWords(all(n)[0]));
  if (!list.some(([k]) => ["from", "received", "subject", "date", "message-id"].includes(k))) problem("These are not the headers of an email. They have lines such as From:, Subject: and Received:.");

  const hops = all("received").map((v) => {
    const at = Date.parse(v.slice(v.lastIndexOf(";") + 1).replace(/\([^)]*\)/g, "").trim()), from = /^from\s+(\S+)(?:\s+\(([^)]*(?:\([^)]*\)[^)]*)*)\))?/i.exec(v), by = /\bby\s+(\S+)/i.exec(v)?.[1] ?? "", how = /\bwith\s+(\S+)/i.exec(v)?.[1] ?? "";
    return { at: v.includes(";") && Number.isFinite(at) ? at : null, from: from?.[1] ?? "", ip: /\[(?:IPv6:)?([\da-f.:]+)\]/i.exec(from?.[2] ?? "")?.[1] ?? (/^[\d.]{7,15}$/.test(from?.[2] ?? "") ? from[2] : ""), by: by.replace(/;$/, ""), how, sealed: /^(?:utf8)?e?smtps|TLS/i.test(how) || /\bTLS|cipher=/i.test(v) };
  }).reverse();
  hops.forEach((h, i) => { const before = hops.slice(0, i).reverse().find((x) => x.at !== null); h.wait = h.at !== null && before ? h.at - before.at : null; });
  const timed = hops.filter((h) => h.at !== null), took = timed.length > 1 ? timed[timed.length - 1].at - timed[0].at : null;

  const auth = [...all("authentication-results"), ...all("arc-authentication-results")].join("; "), check = (n) => new RegExp(`\\b${n}\\s*=\\s*(\\w+)`, "i").exec(auth)?.[1].toLowerCase() ?? (n === "spf" ? /^\s*(\w+)/.exec(one("received-spf"))?.[1].toLowerCase() : undefined);
  const checks = [["spf", "SPF", "is this computer allowed to send for the address"], ["dkim", "DKIM", "is the signature right"], ["dmarc", "DMARC", "does it fit the address you see"]].map(([id, name, what]) => { const r = check(id); return [name, r ? SAID[r] ?? r : "nothing said", what, r]; });
  const passed = checks.filter((c) => c[3] === "pass").map((c) => c[0]), from = one("from"), odd = [], seen = domainOf(from);
  if (checks[2][3] === "fail") odd.push("DMARC failed: the sender you see is probably not the real one.");
  else if (checks[1][3] === "fail") odd.push("The DKIM signature is wrong: the email was changed on its way or is not from there.");
  else if (checks[0][3] === "fail") odd.push("SPF failed: the computer that sent it is not allowed to send for this address.");
  const reply = one("reply-to"), back = one("return-path"), shown = /^(.*?)<[^<>]*>\s*$/.exec(from)?.[1] ?? "", inName = domainOf(shown);
  if (reply && domainOf(reply) && home(domainOf(reply)) !== home(seen)) odd.push(`An answer would go to ${addressOf(reply)}, another place than the sender ${seen}.`);
  if (inName && home(inName) !== home(seen)) odd.push(`The name says ${addressOf(shown)}, but it was sent from ${addressOf(from)}.`);
  if (back && domainOf(back) && seen && home(domainOf(back)) !== home(seen)) odd.push(`It was sent over ${domainOf(back)}. That is usual for newsletters, and odd for a letter from a person.`);
  const date = Date.parse(one("date").replace(/\([^)]*\)/g, ""));
  return {
    big: { value: odd.some((o) => /failed|wrong|name says/.test(o)) ? "Be careful" : odd.length ? "Look twice" : checks.some((c) => c[3] === "pass") ? "Looks right" : "Nothing was checked", note: odd.join(" ") || (passed.length ? `${passed.length > 1 ? `${passed.slice(0, -1).join(", ")} and ${passed[passed.length - 1]}` : `Only ${passed[0]}`} passed. That says where it comes from, not that the sender is honest.` : "The headers have no result of SPF, DKIM or DMARC in them."), copy: false },
    rows: [["From", from || "missing"], ["To", one("to")], ["Subject", one("subject")], ["Written", Number.isFinite(date) ? `${new Date(date).toISOString().replace("T", " ").slice(0, 16)} UTC` : one("date")], ["Answer to", reply], ["Sent over", back], ["Mail program", one("x-mailer") || one("user-agent")], ["Number", one("message-id")], ...checks.map((c) => c.slice(0, 3))].filter((r) => r[1]),
    ...(hops.length && { stats: [["Stations", count(hops.length, "")], ...(took !== null ? [["On its way", took < 0 ? "not clear, the clocks differ" : spell(took)]] : [])] }),
    hops, note: hops.length ? "Only the stations near you can be trusted. Those before them can be made up by the sender." : undefined,
  };
}
