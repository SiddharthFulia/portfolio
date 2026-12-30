// What a page says about itself: the tags in its head and the structured data
// for search engines.
import { problem } from "../../problem.js";
import { count, lines, show } from "./common.js";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const full = (s, what) => { const t = s.trim(); if (!t) return ""; if (!/^https?:\/\/[^\s/]+\S*$/i.test(t)) problem(`${what} needs a whole address, for example https://example.com/tea.`); return t; };

export const metaTags = {
  kind: "form",
  fields: [
    { id: "title", label: "Title", type: "text", wide: true, default: "Green tea, picked by hand | Leaf and Cup" },
    { id: "text", label: "Description", type: "area", rows: 3, default: "Twelve green teas from small gardens in Japan and China. Fresh every spring, sent within two days, with brewing notes in every tin." },
    { id: "url", label: "Address of the page", type: "text", wide: true, default: "https://example.com/teas/green" },
    { id: "image", label: "Address of the picture", type: "text", wide: true, default: "https://example.com/green-tea.jpg", hint: "1200 x 630 pixels fits everywhere." },
    { id: "alt", label: "What the picture shows", type: "text", default: "A cup of green tea on a wooden table", when: (v) => v.image },
    { id: "site", label: "Name of the site", type: "text", default: "Leaf and Cup" },
    { id: "type", label: "Kind of page", type: "choice", options: [["website", "Page"], ["article", "Article"], ["product", "Product"]] },
    { id: "color", label: "Colour of the browser", type: "color", default: "#2f6f4f" },
    { id: "hide", label: "Keep it out of search engines", type: "switch" },
  ],
  about: "Search engines sometimes show other words than these when they fit the question better.",
  compute(v) {
    const title = v.title.trim().replace(/\s+/g, " "), text = v.text.trim().replace(/\s+/g, " ");
    if (!title) problem("Write a title. It is the line people click in a search result.");
    const url = full(v.url, "The page"), image = full(v.image, "The picture"), color = v.color.trim();
    if (color && !/^(#[0-9a-f]{3,8}|[a-z]+|(rgb|hsl|oklch)\([^"<>]*\))$/i.test(color)) problem("Write the colour like #2f6f4f.");
    const m = (k, c, as = "name") => (c ? `<meta ${as}="${k}" content="${esc(c)}">` : null);
    const out = [`<title>${esc(title)}</title>`, m("description", text), url ? `<link rel="canonical" href="${esc(url)}">` : null, v.hide ? m("robots", "noindex") : null, m("theme-color", color), "", m("og:type", v.type, "property"), m("og:title", title, "property"), m("og:description", text, "property"), m("og:url", url, "property"), m("og:site_name", v.site.trim(), "property"), m("og:image", image, "property"), !image ? null : m("og:image:alt", v.alt.trim(), "property"), "", m("twitter:card", image ? "summary_large_image" : "summary")].filter((l) => l === "" || l);
    const checks = [];
    if (title.length > 60) checks.push(["warn", "The title may be cut off", `It has ${title.length} characters. About 60 are shown.`]); else if (title.length < 20) checks.push(["info", "There is room in the title", `It has ${title.length} characters. Up to 60 are shown.`]);
    if (!text) checks.push(["warn", "No description", "The search engine then picks some words of the page."]); else if (text.length > 160) checks.push(["warn", "The description may be cut off", `It has ${text.length} characters. About 155 are shown.`]); else if (text.length < 70) checks.push(["info", "There is room in the description", `It has ${text.length} characters. Up to 155 are shown.`]);
    if (!url) checks.push(["info", "No address", "With it, copies of the page count as one."]);
    if (!image) checks.push(["info", "No picture", "A link with a picture is seen more often."]);
    if (v.hide) checks.push(["warn", "Search engines will leave this page out", "Take noindex away when the page is ready."]);
    if (!checks.length) checks.push(["ok", "Nothing is cut off and nothing is missing"]);
    return { lead: show("Snippets", { title, text, url: url || "https://example.com", site: v.site.trim(), image: !!image, alt: v.alt, color }), node: show("Checks", { list: checks }), text: `${out.join("\n").trim()}\n`, label: "Tags for the head", lang: "html", file: "head.html" };
  },
};

// ── Structured data ────────────────────────────────────────────
const only = (...k) => (v) => k.includes(v.kind);
const FAQ = "How warm should the water be?\nAbout 75 degrees for green tea.\n\nHow long does it keep?\nA year in a closed tin.";
const day = (s, what, time) => { const t = s.trim(); if (!t) return undefined; if (Number.isNaN(Date.parse(t)) || !/^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(t)) problem(`Choose ${what}.`); return time ? t : t.slice(0, 10); };
const need = (s, text) => s.trim() || problem(text);
export const structuredData = {
  kind: "form",
  fields: [
    { id: "kind", label: "What is on the page", type: "choice", options: [["article", "An article"], ["product", "A product"], ["faq", "Questions and answers"], ["crumbs", "A place in the menu"], ["shop", "A shop or an office"], ["event", "An event"], ["recipe", "A recipe"]] },
    { id: "name", label: "Name or headline", type: "text", wide: true, default: "How to brew green tea", when: (v) => !["faq", "crumbs"].includes(v.kind) },
    { id: "text", label: "In one or two sentences", type: "area", rows: 2, default: "Water at 75 degrees, two minutes, and a warm cup.", when: (v) => !["faq", "crumbs", "shop"].includes(v.kind) },
    { id: "image", label: "Address of a picture", type: "text", wide: true, default: "https://example.com/green-tea.jpg", when: (v) => !["faq", "crumbs"].includes(v.kind) },
    { id: "author", label: "Written by", type: "text", default: "Ada Example", when: only("article", "recipe") },
    { id: "date", label: "Published", type: "date", default: "2026-12-30", when: only("article", "recipe") },
    { id: "brand", label: "Brand", type: "text", default: "Leaf and Cup", when: only("product") },
    { id: "price", label: "Price", type: "text", default: "9.20", when: only("product") },
    { id: "money", label: "Currency", type: "text", default: "EUR", hint: "Three letters, such as EUR or USD.", when: only("product") },
    { id: "stock", label: "In stock", type: "switch", default: true, when: only("product") },
    { id: "faq", label: "Question, then its answer, an empty line between two", type: "area", rows: 7, default: FAQ, when: only("faq") },
    { id: "crumbs", label: "From the start page to this one: name and address", type: "area", rows: 4, default: "Home https://example.com/\nTeas https://example.com/teas\nGreen tea https://example.com/teas/green", when: only("crumbs") },
    { id: "street", label: "Street and number", type: "text", default: "12 Garden Lane", when: only("shop") },
    { id: "city", label: "City", type: "text", default: "Example Town", when: only("shop", "event") },
    { id: "zip", label: "Postcode", type: "text", default: "12345", when: only("shop") },
    { id: "land", label: "Country", type: "text", default: "DE", hint: "Two letters, such as DE or IN.", when: only("shop", "event") },
    { id: "phone", label: "Phone", type: "text", default: "+49 30 000000", when: only("shop") },
    { id: "open", label: "Open", type: "text", default: "Mo-Fr 09:00-18:00", hint: "Mo-Fr 09:00-18:00, Sa 10:00-14:00", when: only("shop") },
    { id: "start", label: "Starts", type: "datetime", default: "2027-03-20T18:00", when: only("event") },
    { id: "end", label: "Ends", type: "datetime", default: "2027-03-20T21:00", when: only("event") },
    { id: "place", label: "Place", type: "text", default: "The tea house", when: only("event") },
    { id: "minutes", label: "Minutes it takes", type: "number", default: "5", when: only("recipe") },
    { id: "parts", label: "Ingredients, one in a line", type: "area", rows: 3, default: "2 g green tea\n200 ml water", when: only("recipe") },
    { id: "steps", label: "Steps, one in a line", type: "area", rows: 3, default: "Heat the water to 75 degrees.\nPour it over the leaves.\nTake them out after two minutes.", when: only("recipe") },
  ],
  about: "Only write what visitors can also read on the page. Whether a search engine shows it is up to the search engine.",
  compute(v) {
    const list = (s) => lines(s).map((l) => l.trim()).filter(Boolean), image = ["faq", "crumbs"].includes(v.kind) ? "" : full(v.image, "The picture");
    const base = (type, more) => ({ "@context": "https://schema.org", "@type": type, ...more });
    const name = ["faq", "crumbs"].includes(v.kind) ? "" : need(v.name, "Write a name or a headline."), text = v.text.trim() || undefined, land = v.land.trim().toUpperCase();
    if (["shop", "event"].includes(v.kind) && land && !/^[A-Z]{2}$/.test(land)) problem("Write the country with two letters, for example DE or IN.");
    let data, missing = [];
    if (v.kind === "article") { data = base("Article", { headline: name, description: text, image: image || undefined, datePublished: day(v.date, "the day it was published"), author: v.author.trim() ? { "@type": "Person", name: v.author.trim() } : undefined }); missing = [!image && "a picture", !v.date && "a date", !v.author.trim() && "an author"]; }
    if (v.kind === "product") {
      const price = v.price.trim().replace(",", "."), money = v.money.trim().toUpperCase();
      if (price && !/^\d+(\.\d+)?$/.test(price)) problem("Write the price as a number, for example 9.20.");
      if (price && !/^[A-Z]{3}$/.test(money)) problem("Write the currency with three letters, for example EUR.");
      data = base("Product", { name, description: text, image: image || undefined, brand: v.brand.trim() ? { "@type": "Brand", name: v.brand.trim() } : undefined, offers: price ? { "@type": "Offer", price, priceCurrency: money, availability: `https://schema.org/${v.stock ? "InStock" : "OutOfStock"}` } : undefined }); missing = [!price && "a price", !image && "a picture"];
    }
    if (v.kind === "faq") { const blocks = v.faq.replace(/\r/g, "").split(/\n\s*\n/).map(list).filter((b) => b.length); if (!blocks.length) problem("Write a question, and its answer in the line below."); const bad = blocks.find((b) => b.length < 2); if (bad) problem(`The question “${bad[0].slice(0, 60)}” has no answer in the line below.`); data = base("FAQPage", { mainEntity: blocks.map(([q, ...a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.join(" ") } })) }); }
    if (v.kind === "crumbs") { const all = list(v.crumbs).map((l) => { const m = /^(.*?)[\s,]+(https?:\/\/\S+)$/.exec(l); if (!m?.[1]) problem(`“${l.slice(0, 60)}” needs a name and then an address: Teas https://example.com/teas.`); return m; }); if (!all.length) problem("Write the way from the start page to this one, one step in a line."); data = base("BreadcrumbList", { itemListElement: all.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m[1], item: m[2] })) }); }
    if (v.kind === "shop") { const open = v.open.split(",").map((s) => s.trim()).filter(Boolean); const bad = open.find((o) => !/^(Mo|Tu|We|Th|Fr|Sa|Su)(-(Mo|Tu|We|Th|Fr|Sa|Su))? ([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-4]):[0-5]\d$/.test(o)); if (bad) problem(`Write the hours like Mo-Fr 09:00-18:00. “${bad.slice(0, 40)}” is different.`); data = base("LocalBusiness", { name, image: image || undefined, telephone: v.phone.trim() || undefined, address: { "@type": "PostalAddress", streetAddress: v.street.trim() || undefined, postalCode: v.zip.trim() || undefined, addressLocality: v.city.trim() || undefined, addressCountry: land || undefined }, openingHours: open.length ? open : undefined }); missing = [!v.street.trim() && "a street", !v.city.trim() && "a city"]; }
    if (v.kind === "event") { const start = day(v.start, "when it starts", true), end = day(v.end, "when it ends", true); if (!start) problem("Choose when it starts."); if (end && end < start) problem("It ends before it starts. Change one of the two."); data = base("Event", { name, description: text, image: image || undefined, startDate: start, endDate: end, eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode", eventStatus: "https://schema.org/EventScheduled", location: { "@type": "Place", name: need(v.place, "Write where it takes place."), address: { "@type": "PostalAddress", addressLocality: v.city.trim() || undefined, addressCountry: land || undefined } } }); }
    if (v.kind === "recipe") { const min = Number(v.minutes); if (v.minutes !== "" && !(min > 0 && min < 100000)) problem("Write the minutes as a number, for example 5."); const steps = list(v.steps), parts = list(v.parts); if (!steps.length || !parts.length) problem("A recipe needs ingredients and steps, one in a line."); data = base("Recipe", { name, description: text, image: image || undefined, author: v.author.trim() ? { "@type": "Person", name: v.author.trim() } : undefined, datePublished: day(v.date, "the day it was published"), totalTime: min ? `PT${Math.round(min)}M` : undefined, recipeIngredient: parts, recipeInstructions: steps.map((t) => ({ "@type": "HowToStep", text: t })) }); missing = [!image && "a picture"]; }
    const out = JSON.stringify(data, null, 2).replace(/</g, "\\u003c");
    missing = missing.filter(Boolean);
    return { text: `<script type="application/ld+json">\n${out}\n</script>\n`, label: "Put this into the page", lang: "html", file: "structured-data.html", stats: [["Kind", data["@type"]], ["Size", `${count(out.length)} characters`]], note: missing.length ? `Search engines also want ${missing.join(" and ")}.` : v.kind === "faq" ? "Google shows questions and answers only for few sites today. Other search engines and assistants read them too." : v.kind === "event" ? "The times carry no time zone. Add it at the end when people from elsewhere come, for example 2027-03-20T18:00+01:00." : undefined };
  },
};
