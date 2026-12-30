// A screenshot in a window, a face on a sheet for the passport, a picture that holds a place.
import { TextOut } from "../../parts/Answer";
import { SaveButton } from "../../parts/actions";
import { canvas, toBlob } from "../../parts/pictures";
import useUrl from "../../parts/useUrl";
import { problem } from "../../problem";
import { RATIOS } from "./CropBox";
import { asNumber, cover, drawn, fileOf, fontOf, kinds, ready } from "./lib";
import { Pan } from "./shape";
import { studio } from "./Studio";

// ── A screenshot in a window ──
const GROUND = [["Sunset", "#f6b23c", "#e0446f"], ["Violet", "#8b5cf6", "#ec4899"], ["Lagoon", "#0ea5b7", "#34d399"], ["Night", "#1b1b2b", "#3b2f63"], ["Sand", "#f3e9d8", "#d9c3a0"], ["Sky", "#7cc4ff", "#dfe9ff"], ["Forest", "#0b3d2e", "#88b04b"], ["Ink", "#0c0c12", "#0c0c12"]];
const slider = (id, label, min, max, value, unit = "%") => ({ id, label, type: "slider", min, max, default: value, unit });
export const screenshotFrame = studio({
  sample: "screen", tag: "framed", hold: false,
  presets: GROUND.map(([n, a, b]) => [n, { a, b, back: "two" }, [a, b]]),
  fields: [
    { id: "frame", label: "Put it in", type: "choice", options: [["light", "Browser, light"], ["dark", "Browser, dark"], ["window", "Plain window"], ["phone", "Phone"], ["tablet", "Tablet"], ["none", "Nothing, round corners"]] }, { id: "address", label: "Address in the bar", type: "text", default: "example.com", when: (v) => ["light", "dark"].includes(v.frame) },
    { id: "ratio", label: "Shape of the picture", type: "choice", options: [["fit", "As the content"], ["16:9", "16 : 9"], ["4:3", "4 : 3"], ["1:1", "1 : 1"], ["4:5", "4 : 5"], ["9:16", "9 : 16"], ["2:1", "2 : 1"]] }, slider("pad", "Space around", 0, 30, 9),
    { id: "back", label: "Background", type: "choice", options: [["two", "Two colours"], ["blur", "Blurred copy"], ["clear", "Nothing"]] }, { id: "a", label: "First colour", type: "color", default: "#f6b23c", when: (v) => v.back === "two" }, { id: "b", label: "Second colour", type: "color", default: "#e0446f", when: (v) => v.back === "two" },
    slider("shadow", "Shadow", 0, 100, 60), slider("round", "Round corners", 0, 100, 40), slider("tilt", "Turned", -15, 15, 0, "°"),
  ],
  async draw(pic, v, { px }) {
    const pw = pic.width, ph = pic.height, u = Math.min(pw, ph * 1.6) / 100, device = v.frame === "phone" || v.frame === "tablet", browser = v.frame === "light" || v.frame === "dark", bar = browser ? u * 5.4 : v.frame === "window" ? u * 3.6 : 0, rim = device ? (v.frame === "phone" ? Math.min(pw, ph) * 0.035 : Math.min(pw, ph) * 0.04) : 0, w = pw + 2 * rim, h = ph + bar + 2 * rim;
    const gap = (v.pad / 100) * Math.max(w, h), a = (v.tilt * Math.PI) / 180, tw = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), th = Math.abs(h * Math.cos(a)) + Math.abs(w * Math.sin(a)); let W = tw + 2 * gap, H = th + 2 * gap; const r = RATIOS.find((q) => q[0] === v.ratio)?.[2]; if (r) { if (W / H < r) W = H * r; else H = W / r; }
    const k = Math.min(1, 12000 / Math.max(W, H), Math.sqrt(60e6 / (W * H))), c = canvas(W * k, H * k), x = c.getContext("2d"); x.scale(k, k);
    if (v.back === "two") { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, v.a); g.addColorStop(1, v.b); x.fillStyle = g; x.fillRect(0, 0, W, H); const l = x.createRadialGradient(W * 0.2, 0, 0, W * 0.2, 0, W * 0.8); l.addColorStop(0, "rgba(255,255,255,.22)"); l.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = l; x.fillRect(0, 0, W, H); }
    if (v.back === "blur") { const s = drawn(pic, 480, (480 * ph) / pw), cutTo = canvas(480, (480 * H) / W); cover(cutTo.getContext("2d"), s, 0, 0, cutTo.width, cutTo.height); x.drawImage(await px(cutTo, [["blur", { size: 12 }], ["adjust", { saturation: 25, brightness: -6 }]]), 0, 0, W, H); }
    x.translate(W / 2, H / 2); x.rotate(a); x.translate(-w / 2, -h / 2);
    const round = device ? Math.min(w, h) * (v.frame === "phone" ? 0.13 : 0.06) : (v.round / 100) * u * 4.5, body = { light: "#eceaf0", dark: "#26252d", window: "#e9e7ed", phone: "#0b0b0f", tablet: "#0b0b0f", none: null }[v.frame];
    // the thing that throws the shadow stands far outside, so that only the shadow is painted here
    if (v.shadow) { const m = x.getTransform(), far = 40000; x.save(); x.setTransform(m.a, m.b, m.c, m.d, m.e - far, m.f); x.shadowOffsetX = far; x.shadowColor = `rgba(10,6,20,${0.55 * (v.shadow / 100) + 0.12})`; x.shadowBlur = (v.shadow / 100) * Math.max(w, h) * 0.075 * k; x.shadowOffsetY = (v.shadow / 100) * Math.max(w, h) * 0.022 * k; x.fillStyle = "#000"; x.beginPath(); x.roundRect(0, 0, w, h, round); x.fill(); x.restore(); }
    x.save(); x.beginPath(); x.roundRect(0, 0, w, h, round); x.clip(); if (body) { x.fillStyle = body; x.fillRect(0, 0, w, h); }
    if (bar) { ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(u * (2.6 + i * 2), bar / 2, u * 0.62, 0, 7); x.fill(); }); }
    if (browser) { const dark = v.frame === "dark", bw = Math.min(w * 0.5, u * 52), bx = (w - bw) / 2, px2 = u * 1.55; x.fillStyle = dark ? "#393843" : "#ffffff"; x.beginPath(); x.roundRect(bx, bar * 0.2, bw, bar * 0.6, bar * 0.3); x.fill(); await ready(`500 ${px2}px ${fontOf("sans")}`); x.font = `500 ${px2}px ${fontOf("sans")}`; x.fillStyle = dark ? "#c9c7d3" : "#57545f"; x.textAlign = "center"; x.textBaseline = "middle"; x.save(); x.beginPath(); x.rect(bx + bar * 0.2, 0, bw - bar * 0.4, bar); x.clip(); x.fillText(v.address, w / 2, bar * 0.52); x.restore(); }
    if (device) { x.beginPath(); x.roundRect(rim, rim, pw, ph, Math.max(0, round - rim)); x.clip(); }
    x.imageSmoothingQuality = "high"; x.drawImage(pic, rim, rim + bar, pw, ph); if (v.frame === "phone" && ph > pw) { x.fillStyle = "#0b0b0f"; x.beginPath(); x.roundRect(w / 2 - pw * 0.14, rim + pw * 0.03, pw * 0.28, pw * 0.075, pw * 0.04); x.fill(); } x.restore();
    return c;
  },
});

// ── Photos for passports ──
// width and height in mm; how much of the height the head takes, chin to crown; space above the head
const PASS = {
  eu: ["35 × 45 mm, Europe, Schengen visa, Australia", 35, 45, 0.71, 0.8, 0.09], uk: ["35 × 45 mm, United Kingdom", 35, 45, 0.645, 0.755, 0.11], us: ["2 × 2 inch, United States", 50.8, 50.8, 0.5, 0.69, 0.13],
  in: ["35 × 45 mm, India, passport", 35, 45, 0.8, 0.85, 0.06], oci: ["51 × 51 mm, India, OCI card", 51, 51, 0.5, 0.69, 0.13], pan: ["25 × 35 mm, India, PAN card", 25, 35, 0.68, 0.8, 0.09],
  ca: ["50 × 70 mm, Canada", 50, 70, 0.443, 0.514, 0.2], cn: ["33 × 48 mm, China", 33, 48, 0.584, 0.687, 0.08], jp: ["35 × 45 mm, Japan", 35, 45, 0.71, 0.8, 0.09],
};
const UPLOAD = { in: [630, 810] };          // sites that want exact pixels
const SHEET = { one: null, small: [127, 88.9], photo: [152.4, 101.6], big: [177.8, 127], a4: [210, 297], letter: [215.9, 279.4] };
const mm = (n, dpi) => Math.round((n / 25.4) * dpi);
/** How many fit, lying or standing: { cols, rows, W, H, gap } in mm. Without any space between them when that makes far more of a small print. */
export function fitSheet(sheet, w, h) {
  const best = (gap, edge) => [sheet, [sheet[1], sheet[0]]].map(([W, H]) => ({ cols: Math.floor((W - 2 * edge + gap) / (w + gap) + 1e-9), rows: Math.floor((H - 2 * edge + gap) / (h + gap) + 1e-9), W, H, gap })).sort((p, q) => q.cols * q.rows - p.cols * p.rows)[0];
  const airy = best(2, 2), tight = best(0, 0); return sheet[0] < 200 && tight.cols * tight.rows >= 2 * airy.cols * airy.rows ? tight : airy;
}
function Head({ v, work, small }) {
  const [, w, h, lo, hi, top] = PASS[v.size], W = 1000, H = (1000 * h) / w, size = (lo + hi) / 2, y0 = top * H, y1 = y0 + size * H, mid = (y0 + y1) / 2, ry = (y1 - y0) / 2, cl = (n, a = 0, b = 100) => Math.min(b, Math.max(a, n));
  const act = (fn) => work.set((s) => ({ ...s, values: { ...s.values, ...fn(s.values) } }));
  const pan = (dx, dy) => act((q) => { const [, , pw, ph] = place(small, q, 1, h / w), ox = pw - 1, oy = ph - h / w; return { x: ox > 1e-4 ? cl(q.x - (100 * dx) / ox) : 50, y: oy > 1e-4 ? cl(q.y - (100 * dy * (h / w)) / oy) : 50 }; });
  return (
    <>
      <svg className="im-head" viewBox={`0 0 ${W} ${H}`} aria-hidden><ellipse cx={W / 2} cy={mid} rx={ry * 0.74} ry={ry} /><path d={`M0 ${y0}H${W}M0 ${y1}H${W}`} /></svg>
      <span aria-hidden className="im-tag" style={{ bottom: `${100 - (100 * y0) / H}%` }}>Top of the head</span><span aria-hidden className="im-tag" style={{ top: `${(100 * y1) / H}%` }}>Chin</span>
      <Pan label="The face in its place. Drag it, or use the arrow keys, plus and minus." onPan={pan} onZoom={(f) => act((q) => ({ zoom: cl(q.zoom * f, 100, 400) }))} />
    </>
  );
}
/** Where the photo lies when the paper is `side` wide: [x, y, w, h]. */
function place(pic, v, side, r) { const k = Math.max(side / pic.width, (side * r) / pic.height) * (v.zoom / 100), w = pic.width * k, h = pic.height * k; return [((side - w) * v.x) / 100, ((side * r - h) * v.y) / 100, w, h]; }
function Sheet({ v, live }) { const url = useUrl(live.value?.sheet ?? null); return url && v.paper !== "one" ? <div className="tl-panel im-set"><h2 className="tl-label">The sheet you print</h2><img src={url} alt="The sheet with all photos and marks for cutting" className="im-shown" /></div> : null; }
export const passportPhoto = studio({
  sample: "portrait", tag: "passport", many: false, hold: false, Over: Head, Below: Sheet, saveAs: [["jpeg", "JPG"], ["png", "PNG"]],
  said: (v) => `${PASS[v.size][0].split(",")[0]}. Drag and zoom until the head lies between the lines.`,
  fields: [
    { id: "size", label: "For", type: "choice", options: Object.entries(PASS).map(([k, [n]]) => [k, n]) }, { id: "zoom", label: "Closer", type: "slider", min: 100, max: 400, default: 100, unit: "%", show: (n) => `${Math.round(n)}%` }, { id: "light", label: "Brighter", type: "slider", min: -30, max: 40, default: 0 },
    { id: "paper", label: "Save", type: "choice", options: [["photo", "10 × 15 cm photo paper"], ["big", "13 × 18 cm photo paper"], ["a4", "A4 sheet"], ["letter", "Letter sheet"], ["small", "9 × 13 cm photo paper"], ["one", "One photo, for uploads"]] }, { id: "copies", label: "Photos on the sheet", type: "slider", min: 1, max: 40, default: 40, show: (n) => (Number(n) === 40 ? "as many as fit" : n), when: (v) => v.paper !== "one" }, { id: "dpi", label: "Fineness", type: "choice", options: [["300", "300 dpi"], ["600", "600 dpi"]] }, { id: "x", label: "Across", type: "slider", min: 0, max: 100, step: 0.01, default: 50, hidden: true }, { id: "y", label: "Down", type: "slider", min: 0, max: 100, step: 0.01, default: 20, hidden: true },
  ],
  about: "The sizes follow the public rules, but every office checks for itself: light, background, glasses and how old the photo is. India’s passport site wants 630 × 810 pixels, a white background and a photo nobody has retouched: choose “One photo, for uploads” and leave “Brighter” at 0. Print it at 100%, without “fit to page”.",
  async draw(pic, v, { full, px }) {
    const [, w, h] = PASS[v.size], exact = v.paper === "one" && UPLOAD[v.size], dpi = exact ? Math.round((exact[0] / w) * 25.4) : full ? Number(v.dpi) : 300, [W, H] = exact || [mm(w, dpi), mm(h, dpi)], one = canvas(W, H), x = one.getContext("2d"), [a, b, pw, ph] = place(pic, v, W, H / W); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = "high"; x.drawImage(pw < pic.width * 0.6 ? drawn(pic, pw, ph) : pic, a, b, pw, ph);
    const face = v.light ? await px(one, [["adjust", { exposure: v.light }]]) : one; if (v.paper === "one") return Object.assign(face, { dpi });
    const s = fitSheet(SHEET[v.paper], w, h), c = canvas(mm(s.W, dpi), mm(s.H, dpi)), y = c.getContext("2d"), g = mm(s.gap, dpi), many = Math.min(s.cols * s.rows, Number(v.copies) === 40 ? Infinity : Number(v.copies)), x0 = Math.round((c.width - s.cols * W - (s.cols - 1) * g) / 2), y0 = Math.round((c.height - s.rows * H - (s.rows - 1) * g) / 2); y.fillStyle = "#fff"; y.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < many; i++) { const X = x0 + (i % s.cols) * (W + g), Y = y0 + Math.floor(i / s.cols) * (H + g); y.drawImage(face, X, Y); y.strokeStyle = "#b9b9b9"; y.lineWidth = Math.max(1, dpi / 300); y.strokeRect(X - 0.5, Y - 0.5, W + 1, H + 1); }
    if (full) return Object.assign(c, { dpi }); return Object.assign(face, { sheet: await toBlob(drawn(c, c.width / 2, c.height / 2)) });
  },
});

// ── A picture that holds a place ──
const Holder = ({ blob, name, html }) => { const url = useUrl(blob); return <><div className="im-decoded"><img src={url} alt="The placeholder" className="im-shown" /><div className="tl-actions"><SaveButton blob={blob} name={name} /></div></div><div className="mt-5"><TextOut text={html} label="As HTML, without any file" file="placeholder.html" mono /></div></>; };
const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const placeholderImage = {
  kind: "form",
  fields: [
    { id: "w", label: "Width", type: "number", default: "1200", unit: "px" }, { id: "h", label: "Height", type: "number", default: "630", unit: "px" }, { id: "words", label: "Words on it", type: "text", placeholder: "The size", wide: true },
    { id: "look", label: "Look", type: "choice", options: [["plain", "One colour"], ["fade", "Two colours"], ["cross", "Crossed"], ["grid", "Grid"]], wide: true }, { id: "a", label: "Colour", type: "color", default: "#2b2937" }, { id: "b", label: "Second colour", type: "color", default: "#7c5cff", when: (v) => v.look === "fade" }, { id: "ink", label: "Words", type: "color", default: "#f3f1f8" }, { id: "to", label: "Save as", type: "choice", options: kinds(["svg", "SVG"], ["png", "PNG"], ["jpeg", "JPG"], ["webp", "WebP"]), wide: true },
  ],
  async compute({ w, h, words, look, a, b, ink, to }) {
    const W = Math.round(asNumber(w)), H = Math.round(asNumber(h)); if (!(W >= 1 && W <= 8000 && H >= 1 && H <= 8000)) problem("Write a width and a height from 1 to 8000.");
    const text = words.trim() || `${W} × ${H}`, px = Math.max(6, Math.min(W / Math.max(text.length * 0.62, 4), H * 0.26, 220)), step = Math.max(16, Math.round(Math.min(W, H) / 8)), line = Math.max(1, Math.min(W, H) / 320);
    const art = { plain: "", fade: "", cross: `<path d="M0 0L${W} ${H}M${W} 0L0 ${H}" stroke="${ink}" stroke-opacity=".28" stroke-width="${line}"/>`, grid: `<path d="${Array.from({ length: Math.floor(W / step) }, (_, i) => `M${(i + 1) * step} 0V${H}`).join("")}${Array.from({ length: Math.floor(H / step) }, (_, i) => `M0 ${(i + 1) * step}H${W}`).join("")}" stroke="${ink}" stroke-opacity=".16" stroke-width="${line}"/>` }[look], ground = look === "fade" ? `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>` : `<rect width="${W}" height="${H}" fill="${a}"/>`;
    if (![a, b, ink].every((c) => /^#[0-9a-f]{6}$/i.test(c))) problem("Write colours like #2b2937.");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${ground}${art}<text x="50%" y="50%" fill="${ink}" font-family="system-ui, sans-serif" font-size="${px.toFixed(1)}" font-weight="600" text-anchor="middle" dominant-baseline="central">${xml(text)}</text></svg>`; let blob = new Blob([svg], { type: "image/svg+xml" });
    if (to !== "svg") { const { drawSvg } = await import("./convert"); blob = await fileOf(await drawSvg(svg, W, H), to); }
    const uri = `data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/%22/g, "'")}`;
    return { node: <Holder blob={blob} name={`placeholder-${W}x${H}.${to === "jpeg" ? "jpg" : to}`} html={`<img src="${uri}" width="${W}" height="${H}" alt="">`} /> };
  },
};
