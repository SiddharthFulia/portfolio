// What the networks allow, in one place: how long a text may be and how it is
// counted, how large a picture should be, what a name may look like.
// Checked on their own pages in December 2026: the posts of X and Threads, the words of Pinterest, the
// banner of YouTube, the logo, cover and link picture of LinkedIn. The rest is as it is widely reported. Where a network counts in a way of its own, `size` does it.
import { letters } from "../text/units.js";

export const isEmoji = (s) => /\p{Emoji_Presentation}|\p{Regional_Indicator}|\ufe0f|\u20e3/u.test(s);
const LINK = /https?:\/\/[^\s<>"']*[^\s<>"'.,:;!?)\]}]/giu;
/** Addresses in a text, also those without https:// that a network would turn into a link. */
const ENDS = "com|org|net|info|io|dev|app|co|ai|me|tv|shop|blog|news|edu|gov|eu|uk|de|fr|es|it|nl|in|us|ca|au|br|jp|ch|at|pl|pt|se|no|dk|fi|ie|be";
const ANY_LINK = new RegExp(`https?:\\/\\/[^\\s<>"']*[^\\s<>"'.,:;!?)\\]}]|(?<![\\p{L}\\p{N}@._/-])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\\.)+(?:${ENDS})(?![\\p{L}\\p{N}-]|\\.[a-z])(?:\\/[^\\s<>"']*[^\\s<>"'.,:;!?)\\]}])?`, "giu");
const linksAs = (text, n, re) => { let links = 0; const rest = text.replace(re, () => { links += 1; return " "; }); return [rest, links * n - links]; };

/** X: Latin and most alphabets count 1, Chinese, Japanese, Korean and every emoji 2, each address 23. */
export function sizeOnX(text) {
  const [rest, extra] = linksAs(text.normalize("NFC"), 23, ANY_LINK);
  let n = extra;
  for (const s of letters(rest)) {
    if (isEmoji(s)) { n += 2; continue; }
    for (const c of s) { const p = c.codePointAt(0); n += p <= 4351 || (p >= 8192 && p <= 8205) || (p >= 8208 && p <= 8223) || (p >= 8242 && p <= 8247) ? 1 : 2; }
  }
  return n;
}
/** Threads counts an emoji by its bytes: a plain one is 4, a family 25. */
const bytes = (s) => new TextEncoder().encode(s).length;
export const sizeOnThreads = (text) => letters(text).reduce((n, s) => n + (isEmoji(s) ? bytes(s) : [...s].length), 0);
/** Mastodon: what a reader sees; an address counts 23, a mention without its server. */
export function sizeOnMastodon(text) {
  const [rest, extra] = linksAs(text.replace(/(^|[^\p{L}\p{N}/])@([a-z0-9_]+(?:[a-z0-9_.-]*[a-z0-9_])?)@[a-z0-9.-]*[a-z0-9]/giu, "$1@$2"), 23, LINK);
  return letters(rest).length + extra;
}
const seen = (text) => letters(text).length, units = (text) => text.length, points = (text) => [...text].length;

// A text message holds 160 signs of its own small alphabet. One other sign, and it holds 70.
const PHONE = new Set("@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà"), TWICE = new Set("^{}\\[~]|€");
export function sms(text) {
  const plain = [...text].every((c) => PHONE.has(c) || TWICE.has(c)), one = plain ? 160 : 70, more = plain ? 153 : 67;
  const n = plain ? [...text].reduce((k, c) => k + (TWICE.has(c) ? 2 : 1), 0) : text.length;
  return { n, plain, room: one, more, parts: n <= one ? 1 : Math.ceil(n / more), odd: plain ? [] : [...new Set(letters(text).filter((s) => ![...s].every((c) => PHONE.has(c) || TWICE.has(c))))] };
}

/** What the visitor is told about where the numbers come from. */
export const SOURCE = {
  posts: "X and Threads publish how they count. The other limits are as widely reported in December 2026, so leave a little room.",
  titles: "Pinterest publishes its limits. The others are as widely reported in December 2026, so leave a little room.",
  messages: "How a text message is counted is a fixed standard. The other limits are as widely reported in December 2026.",
  profiles: "The limits as widely reported in December 2026. Leave a little room.",
};
/** [id, network, what, limit, how it is counted, a sentence] */
export const LIMITS = {
  posts: [
    ["x", "X", "post", 280, sizeOnX, "Without a subscription. An address counts 23, an emoji 2."],
    ["threads", "Threads", "post", 500, sizeOnThreads, "An emoji counts by its bytes, 4 or more."],
    ["bluesky", "Bluesky", "post", 300, seen, "Counted as a reader sees it."],
    ["mastodon", "Mastodon", "post", 500, sizeOnMastodon, "The usual limit. A server can set its own."],
    ["instagram", "Instagram", "caption", 2200, units, "About the first 125 show before more."],
    ["linkedin", "LinkedIn", "post", 3000, units, null],
    ["facebook", "Facebook", "post", 63206, units, null],
    ["tiktok", "TikTok", "caption", 2200, units, "Safe everywhere. The app itself takes more."],
  ],
  titles: [
    ["youtube-title", "YouTube", "title", 100, units, "The signs < and > are not allowed."],
    ["youtube", "YouTube", "description", 5000, units, null],
    ["pinterest-title", "Pinterest", "title", 100, units, null],
    ["pinterest", "Pinterest", "description", 800, units, null],
    ["reddit", "Reddit", "title", 300, points, null],
  ],
  messages: [
    ["sms", "Text message", "SMS", 160, null, null],
    ["telegram", "Telegram", "message", 4096, units, "1,024 under a picture."],
    ["discord", "Discord", "message", 2000, units, "Without a subscription."],
  ],
  profiles: [
    ["x-bio", "X", "bio", 160, sizeOnX, null],
    ["instagram-bio", "Instagram", "bio", 150, units, null],
    ["bluesky-bio", "Bluesky", "bio", 256, seen, null],
    ["mastodon-bio", "Mastodon", "bio", 500, sizeOnMastodon, "The usual limit. A server can set its own."],
    ["linkedin-headline", "LinkedIn", "headline", 220, units, null],
    ["linkedin-about", "LinkedIn", "About", 2600, units, null],
  ],
};
export const limitOf = (id) => { const l = Object.values(LIMITS).flat().find(([k]) => k === id); return l && { id: l[0], network: l[1], what: l[2], limit: l[3], size: l[4], hint: l[5] }; };

/** Pictures: [id, what, width, height, what it is good to know]. `round` ones are shown as a circle. */
export const SIZES = {
  Instagram: [
    ["ig-portrait", "Portrait post", 1080, 1350, "4:5. The grid of a profile shows 3:4 of it."],
    ["ig-tall", "Tall post", 1080, 1440, "3:4, the shape of the grid."],
    ["ig-square", "Square post", 1080, 1080, "1:1."],
    ["ig-wide", "Wide post", 1080, 566, "1.91:1, the widest that is allowed."],
    ["ig-story", "Story or reel", 1080, 1920, "9:16. Keep words away from the top and the bottom.", "story"],
    ["ig-profile", "Profile picture", 720, 720, "Shown as a circle.", "round"],
  ],
  Facebook: [
    ["fb-portrait", "Portrait post", 1080, 1350, "4:5."],
    ["fb-square", "Square post", 1080, 1080, "1:1."],
    ["fb-cover", "Page cover", 1702, 630, "Shown at 851 by 315 on a computer, and less of the sides on a phone."],
    ["fb-story", "Story", 1080, 1920, "9:16.", "story"],
    ["fb-profile", "Profile picture", 720, 720, "At least 320 wide, shown as a circle.", "round"],
  ],
  X: [
    ["x-wide", "Wide post", 1600, 900, "16:9."],
    ["x-square", "Square post", 1080, 1080, "1:1."],
    ["x-header", "Header", 1500, 500, "3:1. About 60 px at the top and the bottom can be cut off.", "header"],
    ["x-profile", "Profile picture", 400, 400, "Shown as a circle.", "round"],
  ],
  YouTube: [
    ["yt-thumb", "Thumbnail", 1920, 1080, "16:9. Up to 3840 by 2160, at least 640 wide.", "thumb"],
    ["yt-banner", "Channel banner", 2560, 1440, "A television shows all of it, a phone only the middle.", "banner"],
    ["yt-short", "Short", 1080, 1920, "9:16.", "story"],
    ["yt-profile", "Channel picture", 800, 800, "Shown as a circle.", "round"],
  ],
  LinkedIn: [
    ["li-portrait", "Portrait post", 1080, 1350, "4:5."],
    ["li-square", "Square post", 1080, 1080, "1:1."],
    ["li-link", "Picture of a link", 1200, 627, "1.91:1."],
    ["li-cover", "Background of a profile", 1584, 396, "4:1. Your picture covers the left."],
    ["li-page", "Cover of a page", 1512, 256, "Very wide. Keep it plain."],
    ["li-logo", "Logo of a page", 400, 400, "Shown as a square."],
  ],
  TikTok: [["tt-video", "Video or photo", 1080, 1920, "9:16.", "story"], ["tt-profile", "Profile picture", 720, 720, "Shown as a circle.", "round"]],
  Pinterest: [["pin", "Pin", 1000, 1500, "2:3. A taller one is cut off in the feed."], ["pin-square", "Square pin", 1000, 1000, "1:1."]],
  Bluesky: [["bs-banner", "Banner", 1500, 500, "3:1."], ["bs-profile", "Profile picture", 1000, 1000, "Shown as a circle.", "round"]],
  Mastodon: [["ma-header", "Header", 1500, 500, "3:1."], ["ma-profile", "Profile picture", 400, 400, "Shown as a square with round corners."]],
  Links: [["link", "Picture of a link", 1200, 630, "What most networks and messengers show when somebody shares your page."]],
};
