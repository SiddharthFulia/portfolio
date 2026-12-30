// Links that count, links that open a chat and links that share.
import { problem } from "../../problem.js";
import { escapeHtml } from "../text/entities.js";
import { plural } from "../text/units.js";
import { Address, Chat, Shares, h } from "./view.js";

/** What somebody wrote as an address. https:// may be left out. */
export function addressOf(text, what = "the address") {
  const t = text.trim();
  if (!t) problem(`Write ${what} first.`);
  let u = null;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[^/]+:\d+(\/|$)/.test(t) ? t : `https://${t}`); } catch { /* said below */ }
  if (!u || !/^https?:$/.test(u.protocol) || !/\.|^localhost$/.test(u.hostname) || /\s/.test(t)) problem(`"${t.slice(0, 60)}" is not an address. Write it like https://example.com/page.`);
  return u;
}
/** Puts values into the question part of an address and leaves the rest as it was written. */
export function withParams(u, list) {
  const [, before, query = "", hash = ""] = /^([^?#]*)(\?[^#]*)?(#.*)?$/s.exec(u.href), names = new Set(list.map(([k]) => k));
  const kept = query.slice(1).split("&").filter((p) => p && !names.has(decode(p.split("=")[0])));
  const q = [...kept, ...list.filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`)].join("&");
  return `${before}${q ? `?${q}` : ""}${hash}`;
}
const decode = (s) => { try { return decodeURIComponent(s.replace(/\+/g, " ")); } catch { return s; } };

const SOCIAL = /^(facebook|fb|instagram|ig|threads|twitter|x|t\.co|linkedin|tiktok|pinterest|reddit|bluesky|mastodon|snapchat|tumblr|discord|telegram|whatsapp|quora|vk|weibo)(\.com|\.net|\.app|\.social)?$/i, SEARCH = /^(google|bing|yahoo|duckduckgo|ecosia|baidu|yandex|brave)(\.com|\.org)?$/i, VIDEO = /^(youtube|vimeo|twitch|dailymotion|netflix|hulu|disneyplus)(\.com)?$/i;
/** Where Google Analytics 4 puts a visit by its usual rules. */
export function channelOf(source, medium, campaign = "") {
  const s = source.trim().toLowerCase(), m = medium.trim().toLowerCase(), paid = /^(.*cp.*|ppc|retargeting|paid.*)$/.test(m), mail = /^e[-_ ]?mail$/;
  if (/cross-network/i.test(campaign)) return "Cross-network";
  if (paid && SEARCH.test(s)) return "Paid Search";
  if (paid && SOCIAL.test(s)) return "Paid Social";
  if (paid && VIDEO.test(s)) return "Paid Video";
  if (["display", "banner", "expandable", "interstitial", "cpm"].includes(m)) return "Display";
  if (paid) return "Paid Other";
  if (SOCIAL.test(s) || ["social", "social-network", "social-media", "sm", "social network", "social media"].includes(m)) return "Organic Social";
  if (VIDEO.test(s) || /video/.test(m)) return "Organic Video";
  if (SEARCH.test(s) || m === "organic") return "Organic Search";
  if (mail.test(s) || mail.test(m)) return "Email";
  if (m === "affiliate") return "Affiliates";
  if (["referral", "app", "link"].includes(m)) return "Referral";
  if (m === "audio") return "Audio";
  if (s === "sms" || m === "sms") return "SMS";
  if (/push$|mobile|notification/.test(m) || s === "firebase") return "Mobile Push Notifications";
  return "Unassigned";
}
export const campaignLink = {
  kind: "form",
  fields: [
    { id: "url", label: "Address of your page", type: "text", default: "https://example.com/spring", wide: true },
    { id: "source", label: "Source", type: "text", default: "instagram, newsletter", hint: "Where the link stands. Several with commas give a link each." },
    { id: "medium", label: "Medium", type: "text", default: "social", hint: "What kind of place: social, email, cpc, referral." },
    { id: "campaign", label: "Campaign", type: "text", default: "Spring Sale 2027", hint: "The same for all links of one action." },
    { id: "content", label: "Content", type: "text", placeholder: "for example blue-button", hint: "To tell two links in one place apart." },
    { id: "term", label: "Search word", type: "text", placeholder: "only for search ads" },
    { id: "tidy", label: "Small letters, and hyphens for spaces", type: "switch", default: true, hint: "Email and email would count as two sources." },
  ],
  compute(v) {
    const u = addressOf(v.url, "the address of your page"), neat = (s) => (v.tidy ? s.trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/-{2,}/g, "-") : s.trim());
    const sources = [...new Set(v.source.split(/[,\n]/).map(neat).filter(Boolean))];
    if (!sources.length) problem("Write the source: the place where the link will stand, such as instagram.");
    if (!v.medium.trim()) problem("Write the medium: the kind of place, such as social or email.");
    if (!v.campaign.trim()) problem("Write a name for the campaign, so that you find it again.");
    const link = (s) => withParams(u, [["utm_source", s], ["utm_medium", neat(v.medium)], ["utm_campaign", neat(v.campaign)], ["utm_term", neat(v.term)], ["utm_content", neat(v.content)]]);
    const all = sources.map((s) => [s, link(s)]), here = channelOf(sources[0], v.medium, v.campaign), own = u.searchParams.has("utm_source");
    const out = { picture: h(Address, { list: all.map(([, l]) => l), label: all.length > 1 ? "Your links" : "Your link" }) };
    return { ...out, table: { head: ["Source", "Google Analytics counts it as", "Link"], rows: all.map(([s, l]) => [s, channelOf(s, v.medium, v.campaign), l]), file: "campaign-links.csv" }, note: [here === "Unassigned" && "Google Analytics does not know this medium and would file the visits under Unassigned. Its usual words are social, email, cpc, referral, affiliate and display.", own && "The address had campaign words already. They were replaced."].filter(Boolean).join(" ") || null };
  },
};

// ── Chats ──────────────────────────────────────────────────────
/** A phone number as a link needs it: with the code of the country, digits only. */
export function phoneOf(text) {
  const t = text.trim(), digits = t.replace(/\(0\)/, "").replace(/\D/g, "").replace(/^00/, "");
  if (!digits) problem("Write the phone number first.");
  if (/[a-z]/i.test(t)) problem("A phone number has no letters in it.");
  if (/^0/.test(digits)) problem("Write the number with the code of its country in place of the first 0, for example +44 20 7946 0958.");
  if (digits.length < 7 || digits.length > 15) problem(`This number has ${digits.length} digits. With the code of its country it has 7 to 15.`);
  return digits;
}
export const chatLink = {
  kind: "form",
  fields: [
    { id: "app", label: "Opens", type: "choice", options: [["wa", "WhatsApp"], ["tg", "Telegram"], ["sms", "Text message"], ["mail", "Email"]], wide: true },
    { id: "phone", label: "Phone number, with the code of the country", type: "text", keys: "tel", default: "+44 20 7946 0958", when: (v) => ["wa", "sms"].includes(v.app), wide: true, hint: "Leave it empty for WhatsApp, and people choose the chat themselves." },
    { id: "user", label: "Name on Telegram, or a phone number", type: "text", default: "@yourname", when: (v) => v.app === "tg", wide: true },
    { id: "mail", label: "Email address", type: "text", default: "hello@example.com", when: (v) => v.app === "mail", wide: true },
    { id: "subject", label: "Subject", type: "text", default: "A question about the boat trip", when: (v) => v.app === "mail", wide: true },
    { id: "text", label: "What is written in the message already", type: "area", rows: 4, default: "Hello, I would like to join the boat trip on Saturday." },
    { id: "word", label: "Words on the button", type: "text", default: "Write to me" },
  ],
  compute(v) {
    const t = v.text.trim(), said = t ? encodeURIComponent(t.replace(/\n/g, v.app === "mail" || v.app === "sms" ? "\r\n" : "\n")) : "";
    let link, to = "";
    if (v.app === "wa") { const n = v.phone.trim() ? phoneOf(v.phone) : ""; to = n ? `+${n}` : "a chat they choose"; if (!n && !said) problem("Write a phone number, a message, or both."); link = `https://wa.me/${n}${said ? `?text=${said}` : ""}`; }
    else if (v.app === "sms") { const n = phoneOf(v.phone); to = `+${n}`; link = `sms:+${n}${said ? `?&body=${said}` : ""}`; }
    else if (v.app === "tg") {
      const u = v.user.trim().replace(/^(https?:\/\/)?t\.me\//, "").replace(/^@/, "");
      if (/^[+\d][\d\s()./-]+$/.test(u)) { const n = phoneOf(u); to = `+${n}`; link = `https://t.me/+${n}`; }
      else { if (!/^[a-z][a-z0-9_]{3,31}$/i.test(u)) problem("A name on Telegram has 5 to 32 letters, digits or underscores and starts with a letter."); to = `@${u}`; link = `https://t.me/${u}`; }
      if (said) link += `?text=${said}`;
    } else {
      const m = v.mail.trim();
      if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(m)) problem("Write one email address, such as hello@example.com.");
      const q = [v.subject.trim() && `subject=${encodeURIComponent(v.subject.trim())}`, said && `body=${said}`].filter(Boolean).join("&");
      to = m; link = `mailto:${m.replace(/%/g, "%25").replace(/\?/g, "%3F").replace(/&/g, "%26")}${q ? `?${q}` : ""}`;
    }
    const long = link.length > 1800;
    return { picture: h(Chat, { link, to, text: t, app: v.app, subject: v.app === "mail" ? v.subject.trim() : "" }), text: `<a href="${escapeHtml(link)}">${escapeHtml(v.word.trim() || "Write to me")}</a>`, label: "For your own page", mono: true, file: "link.html", note: long ? "This link is very long, and some programs cut it. Shorten the message." : (v.app === "wa" || v.app === "sms") && to.startsWith("+") && !/^\s*(\+|00)/.test(v.phone) ? `Is the code of the country in it? The link is for ${to}.` : v.app === "sms" ? "Text message links work on phones." : null };
  },
};

// ── Sharing ────────────────────────────────────────────────────
const enc = encodeURIComponent;
export const SHARES = [
  ["X", (u, t) => `https://x.com/intent/post?text=${enc(t)}&url=${enc(u)}`], ["Facebook", (u) => `https://www.facebook.com/sharer/sharer.php?u=${enc(u)}`], ["LinkedIn", (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${enc(u)}`],
  ["WhatsApp", (u, t) => `https://wa.me/?text=${enc(`${t} ${u}`.trim())}`], ["Telegram", (u, t) => `https://t.me/share/url?url=${enc(u)}&text=${enc(t)}`], ["Bluesky", (u, t) => `https://bsky.app/intent/compose?text=${enc(`${t} ${u}`.trim())}`],
  ["Threads", (u, t) => `https://www.threads.com/intent/post?text=${enc(t)}&url=${enc(u)}`], ["Reddit", (u, t) => `https://www.reddit.com/submit?url=${enc(u)}&title=${enc(t)}`], ["Pinterest", (u, t) => `https://www.pinterest.com/pin/create/button/?url=${enc(u)}&description=${enc(t)}`],
  ["Email", (u, t) => `mailto:?subject=${enc(t)}&body=${enc(u)}`],
];
export const shareLinks = {
  kind: "form",
  fields: [
    { id: "url", label: "Address to share", type: "text", default: "https://example.com/ferry-guide", wide: true },
    { id: "text", label: "Words that go with it", type: "area", rows: 3, default: "Every ferry of the bay on one page" },
    { id: "nets", label: "Leave out", type: "text", placeholder: "for example Reddit, Pinterest", wide: true },
    { id: "look", label: "The code is", type: "choice", options: [["plain", "Plain links"], ["style", "Buttons with a style"]], wide: true },
  ],
  compute(v) {
    const u = addressOf(v.url, "the address to share").href, t = v.text.trim().replace(/\s*\n\s*/g, " "), out = v.nets.toLowerCase().split(/[,\s]+/).filter(Boolean), list = SHARES.filter(([n]) => !out.includes(n.toLowerCase())).map(([n, f]) => [n, f(u, t)]);
    if (!list.length) problem("Every network is left out. Keep at least one.");
    const css = v.look === "style" ? '<style>\n.share { display: flex; flex-wrap: wrap; gap: 8px; padding: 0; list-style: none }\n.share a { display: block; padding: 12px 18px; border-radius: 99px; background: #1f1d2b; color: #fff; font: 600 15px/1.2 system-ui, sans-serif; text-decoration: none }\n.share a:hover { background: #3a3650 }\n</style>\n' : "";
    return { picture: h(Shares, { list }), text: `${css}<ul class="share">\n${list.map(([n, l]) => `  <li><a href="${escapeHtml(l)}"${/^mailto/.test(l) ? "" : ' target="_blank" rel="noopener"'}>${escapeHtml(n)}</a></li>`).join("\n")}\n</ul>\n`, label: "For your page, without any script", mono: true, file: "share.html", note: `These links load nothing from the networks until somebody presses one. Facebook and LinkedIn take words and picture from the page itself. ${plural(list.length, "link")} in all.` };
  },
};
