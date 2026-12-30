// Takes the parts out of links that only follow who clicked them.
const NAMES = {
  utm: "names the campaign for the statistics of the page", click: "a number that belongs to your click", mail: "a number that belongs to your address on a mailing list", share: "tells who shared it", shop: "tells how you found the product",
};
const PARTS = [
  [/^(utm_|_?mtm_|pk_|piwik_|matomo_|hsa_|stm_|itm_|at_(medium|campaign|custom)|ns_(campaign|mchannel|source)|cmpid$|campaign_?id$|trk_)/i, NAMES.utm],
  [/^(fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|twclid|ttclid|li_fat_id|yclid|ysclid|_openstat|igshid|igsh|mibextid|epik|irclickid|rdt_cid|sccid|scclid|vero_id|wickedid|oborigurl|guccounter|guce_referrer(_sig)?|_ga|_gl|_gac)$/i, NAMES.click],
  [/^(mc_(cid|eid)|_hsenc|_hsmi|__hssc|__hstc|__hsfp|hsctatracking|mkt_tok|oly_(anon|enc)_id|ck_subscriber_id|bsft_\w+|elqtrack(id)?|elq(at|ak)?|s_cid|_ke|_kx|ml_subscriber(_hash)?|nr_email_referer|spm_id_from)$/i, NAMES.mail],
];
// only on these pages, because the same letters can be needed somewhere else
const SITES = [
  [/(^|\.)(youtube\.com|youtu\.be|open\.spotify\.com|music\.youtube\.com)$/, /^(si|pp|feature|embeds_referring_\w+)$/, NAMES.share],
  [/(^|\.)(twitter\.com|x\.com)$/, /^(s|t|ref_src|ref_url|cxt)$/, NAMES.share],
  [/(^|\.)(instagram\.com|threads\.net|threads\.com)$/, /^(img_index_ref|xmt|igsh)$/, NAMES.share],
  [/(^|\.)tiktok\.com$/, /^(_r|_t|is_from_webapp|sender_device|sec_user_id|share_\w+|tt_from|u_code|is_copy_url|web_id|refer|referer_\w+)$/, NAMES.share],
  [/(^|\.)linkedin\.com$/, /^(trk|trackingId|lipi|refId|originalSubdomain|rcm)$/, NAMES.share],
  [/(^|\.)reddit\.com$/, /^(share_id|rdt|ref|ref_source|correlation_id)$/, NAMES.share],
  [/(^|\.)amazon\.[a-z.]+$/, /^(ref_?|tag|qid|sr|keywords|crid|sprefix|dib|dib_tag|pd_rd_\w+|pf_rd_\w+|content-id|linkCode|linkId|ascsubtag|camp|creative|creativeASIN|smid|spLa|cv_ct_\w+|social_share|_encoding)$/, NAMES.shop],
  [/(^|\.)(ebay)\.[a-z.]+$/, /^(_trkparms|_trksid|mkevt|mkcid|mkrid|campid|toolid|customid|hash|amdata|epid)$/, NAMES.shop],
  [/(^|\.)aliexpress\.[a-z.]+$/, /^(spm|algo_\w+|btsid|ws_ab_test|scm\w*|aff_\w+|pdp_npi|pdp_ext_f|gps-id|sk|terminal_id)$/, NAMES.shop],
  [/^www\.google\.[a-z.]+$/, /^(ved|ei|sca_esv|sxsrf|gs_lcp|gs_lp|sclient|sourceid|ie|oq|aqs|uact|usg|biw|bih|dpr|source|sa|iflsig|gs_lcrp)$/, NAMES.click],
];
// links that only pass you on, with the real address inside
const DOORS = [
  [/^(www\.)?google\.[a-z.]+$/, /^\/url$/, ["q", "url"]], [/^l\.(facebook|instagram|messenger)\.com$/, /^\/l?\/?/, ["u"]], [/^lm\.facebook\.com$/, /./, ["u"]], [/(^|\.)safelinks\.protection\.outlook\.com$/, /./, ["url"]],
  [/^(www\.)?youtube\.com$/, /^\/redirect$/, ["q"]], [/^out\.reddit\.com$/, /./, ["url"]], [/^(www\.)?linkedin\.com$/, /^\/(redir\/redirect|safety\/go)/, ["url"]], [/^duckduckgo\.com$/, /^\/l\/$/, ["uddg"]], [/^steamcommunity\.com$/, /^\/linkfilter/, ["url", "u"]], [/^vk\.com$/, /^\/away\.php/, ["to"]], [/^slack-redir\.net$/, /./, ["url"]], [/^(www\.)?t\.umblr\.com$/, /./, ["z"]],
];

/** { link, gone: [[name, what it was for], …] } */
export function cleanLink(link, deep = 0) {
  let url; try { url = new URL(link); } catch { return { link, gone: [] }; }
  const host = url.hostname.toLowerCase();
  if (deep < 5) for (const [site, path, names] of DOORS) if (site.test(host) && path.test(url.pathname)) for (const n of names) { const to = url.searchParams.get(n); if (to && /^https?:\/\//i.test(to)) { const r = cleanLink(to, deep + 1); return { link: r.link, gone: [[`${host}${url.pathname === "/" ? "" : url.pathname}`, "a page in between that counts the click"], ...r.gone] }; } }
  const gone = [], rules = SITES.filter(([s]) => s.test(host));
  // the rest of the address stays exactly as it was written, so it is cut and not built anew
  const [, start, query, hash] = /^([^?#]*)(?:\?([^#]*))?(#.*)?$/s.exec(link);
  const kept = (part) => part.split("&").filter((p) => {
    let name = p.split("=")[0]; try { name = decodeURIComponent(name.replace(/\+/g, " ")); } catch { /* as it is */ }
    const why = PARTS.find(([r]) => r.test(name))?.[1] ?? rules.find(([, r]) => r.test(name))?.[2];
    if (why) gone.push([name, why]);
    return !why;
  }).join("&");
  const q = query === undefined ? "" : kept(query);
  let h = hash ?? "";
  if (/^#(utm_|xtor=|at_medium)/i.test(h)) { gone.push([h.slice(1).split("=")[0], NAMES.utm]); h = ""; }
  let first = start;
  if (/(^|\.)amazon\.[a-z.]+$/.test(host)) { const m = /^(https?:\/\/[^/]+)\/(?:[^/]+\/)?(dp|gp\/product)\/([A-Z0-9]{10})(\/.*)?$/i.exec(first); if (m) { if (m[4]?.length > 1) gone.push([m[4].split("=")[0].slice(1), NAMES.shop]); first = `${m[1]}/dp/${m[3]}`; } }
  return { link: gone.length ? first + (q ? `?${q}` : "") + h : link, gone };
}
export function splitLinks(text) {
  const links = [];
  const out = text.replace(/\bhttps?:\/\/[^\s<>"]+/gi, (m) => {
    // a dot or a bracket behind a link belongs to the sentence
    let end = /[.,;:!?'*]+$/.exec(m)?.[0] ?? "";
    let link = m.slice(0, m.length - end.length);
    while (link.endsWith(")") && (link.match(/\)/g).length > (link.match(/\(/g)?.length ?? 0))) { link = link.slice(0, -1); end = `)${end}`; }
    const r = cleanLink(link); links.push(r); return r.link + end;
  });
  return { text: out, links };
}
