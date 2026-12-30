// A small reader of HTML: a tree of { tag, at, kids } and strings. Forgiving, as
// pages are; what it makes is only ever turned into text or Markdown.
import { decodeEntities } from "./entities.js";

const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const RAW = new Set(["script", "style", "noscript", "template", "iframe", "svg", "head", "title", "textarea"]);
const CLOSES = { li: ["li"], tr: ["tr", "td", "th"], td: ["td", "th"], th: ["td", "th"], dt: ["dt", "dd"], dd: ["dt", "dd"], option: ["option"], thead: ["tr", "td", "th"], tbody: ["thead", "tr", "td", "th"] };
export const BLOCK = new Set("address article aside blockquote body center dd details div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr html li main nav ol p pre section summary table tbody td tfoot th thead tr ul".split(" "));

export function readHtml(html) {
  const root = { tag: "", at: {}, kids: [] }, open = [root];
  const top = () => open.at(-1);
  const re = /<!--[\s\S]*?(?:-->|$)|<![^>]*>|<\?[^>]*>|<(\/?)([a-z][a-z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[^<]+|</gi;
  for (let m; (m = re.exec(html));) {
    const [all, close, name, rest] = m;
    if (name === undefined) { if (!/^<[!?]/.test(all) || all === "<") top().kids.push(decodeEntities(all)); continue; }
    const tag = name.toLowerCase();
    if (close) { const i = open.findLastIndex((e) => e.tag === tag); if (i > 0) open.length = i; continue; }
    if (BLOCK.has(tag) && top().tag === "p") open.pop();
    if (CLOSES[tag]) for (let i = open.length - 1; i > 0 && !["ul", "ol", "table", "dl", "select"].includes(open[i].tag); i--) if (CLOSES[tag].includes(open[i].tag)) { open.length = i; i = open.length; }
    const at = {};
    for (const a of rest.matchAll(/([^\s"'=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) at[a[1].toLowerCase()] ??= decodeEntities(a[2] ?? a[3] ?? a[4] ?? "");
    const el = { tag, at, kids: [] };
    top().kids.push(el);
    if (VOID.has(tag) || /\/\s*$/.test(rest)) continue;
    if (RAW.has(tag)) {
      const end = new RegExp(`</${tag}\\s*>`, "gi"); end.lastIndex = re.lastIndex;
      const e = end.exec(html);
      if (tag === "textarea" || tag === "title") el.kids.push(decodeEntities(html.slice(re.lastIndex, e ? e.index : html.length)));
      re.lastIndex = e ? e.index + e[0].length : html.length;
      continue;
    }
    if (open.length < 400) open.push(el);
  }
  return root;
}
export const HIDDEN = new Set(["script", "style", "noscript", "template", "iframe", "svg", "head", "title"]);
