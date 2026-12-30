// For the house: paint, tiles, concrete and the distance to the screen.
import { usesLakh } from "./coins.js";
import { circle, group, line, path, picture, poly, rect, text } from "./draw.js";
import { count, fixed, maybe, need, problem } from "./say.js";

const FOOT = 0.3048, feet = usesLakh();
const IN = { id: "in", label: "Measured in", type: "choice", options: [["m", "Metres"], ["ft", "Feet"]], default: feet ? "ft" : "m" };
const side = (id, label, m, ft) => ({ id, label, type: "number", default: feet ? ft : m, unit: (v) => (v.in === "ft" ? "ft" : "m") });
const len = (v, unit, what, most = 1000) => need(v, `Write the ${what}, for example ${unit === "ft" ? 12 : 4}.`, { above: 0, max: most }) * (unit === "ft" ? FOOT : 1);
const area = (m2, unit) => (unit === "ft" ? `${fixed(m2 / FOOT ** 2, 1)} sq ft` : `${fixed(m2, 2)} m²`), long = (m, unit) => (unit === "ft" ? `${fixed(m / FOOT, 2)} ft` : `${fixed(m, 2)} m`);
const pieces = (v, name, most = 1000) => { const n = maybe(v, `Write how many ${name}, or leave it empty.`, { min: 0, max: most }); if (!Number.isInteger(n)) problem(`Write a whole number of ${name}.`); return n; };

// ── Paint ──────────────────────────────────────────────────────
const DOOR = 0.9 * 2.1, WINDOW = 1.5 * 1.2;
export const paintCalculator = {
  kind: "form",
  fields: [
    IN, side("l", "Room length", "5", "14"), side("w", "Room width", "4", "12"), side("h", "Height", "2.6", "10"),
    { id: "doors", label: "Doors", type: "number", default: "1" }, { id: "windows", label: "Windows", type: "number", default: "2" }, { id: "top", label: "Paint the ceiling too", type: "switch" },
    { id: "coats", label: "Coats", type: "slider", min: 1, max: 4, default: 2 }, { id: "far", label: "One litre covers", type: "number", default: "10", unit: "m²", hint: "It is on the tin: 8 to 14 m² for one coat, less on rough walls", when: (v) => v.in !== "ft" },
    { id: "farft", label: "One litre covers", type: "number", default: "110", unit: "sq ft", hint: "It is on the tin: 90 to 150 sq ft for one coat, less on rough walls", when: (v) => v.in === "ft" },
  ],
  compute({ in: unit, l: tl, w: tw, h: th, doors: td, windows: ti, top, coats, far: tf, farft }) {
    const l = len(tl, unit, "length", 3000), w = len(tw, unit, "width", 3000), h = len(th, unit, "height", 300), doors = pieces(td, "doors"), windows = pieces(ti, "windows"), far = unit === "ft" ? need(farft, "Write how many square feet one litre covers, for example 110.", { above: 0, max: 1000 }) * FOOT ** 2 : need(tf, "Write how much one litre covers, for example 10.", { above: 0, max: 100 });
    const walls = 2 * (l + w) * h, holes = doors * DOOR + windows * WINDOW, all = walls - holes + (top ? l * w : 0);
    if (holes >= walls) problem("The doors and windows are larger than the walls. Check the numbers.");
    const litres = (all * coats) / far, cans = tins(litres);
    return {
      big: { label: "You need", value: `${fixed(Math.ceil(litres * 10 - 1e-9) / 10, 1)} litres`, note: `for ${area(all, unit)} in ${count(coats, "coat")}` },
      picture: picture("The four walls side by side", (W) => Math.min((W - 8) / (2 * (l + w)), 96 / h) * h + 48, (W) => {
        const k = Math.min((W - 8) / (2 * (l + w)), 96 / h), x0 = (W - 2 * (l + w) * k) / 2, y0 = 18, tall = h * k; let x = x0;
        const at = [l, w, l, w], big = [0, 1, 2, 3], put = (n, first) => big.map((i) => Math.floor(n / 4) + ((i - first + 4) % 4 < n % 4 ? 1 : 0)), D = put(Math.min(doors, 12), 0), F = put(Math.min(windows, 16), 1);
        return [at.map((s, i) => { const left = x; x += s * k; const n = D[i] + F[i], step = (s * k) / (n + 1); return group(i, rect(left + 1, y0, s * k - 2, tall, "fill", { rx: 3, style: { fill: `rgb(var(--accent-c) / ${i % 2 ? 0.42 : 0.6})` } }), Array.from({ length: n }, (_, j) => { const door = j < D[i], dw = Math.min((door ? 0.9 : 1.5) * k, step * 0.9), dh = Math.min((door ? 2.1 : 1.2) * k, tall * 0.9), c = left + step * (j + 1); return rect(c - dw / 2, door ? y0 + tall - dh : y0 + tall * 0.24, dw, dh, "hole", { key: j, rx: 2 }); }), text(left + (s * k) / 2, y0 + tall + 14, long(s, unit), { cls: "t2" })); })];
      }),
      rows: [["Walls", area(walls, unit)], holes > 0 && ["Doors and windows", `-${area(holes, unit)}`, "0.9 × 2.1 m and 1.5 × 1.2 m each"], top && ["Ceiling", area(l * w, unit)], ["For one coat", `${fixed(litres / coats, 1)} litres`], unit === "ft" && ["In US gallons", `${fixed(Math.ceil((litres / 3.785411784) * 10 - 1e-9) / 10, 1)} gal`], ["Tins that are enough", cans]].filter(Boolean),
      note: "Dark walls under a light colour often need one coat more. Buy all tins at once, colours differ a little from one batch to the next.",
    };
  },
};
const SIZES = feet ? [20, 10, 4, 1] : [10, 5, 2.5, 1];
/** The cheapest mix of tins that is enough: a large tin costs less for each litre. */
function tins(litres) {
  if (litres > 1000) return `${Math.ceil(litres / SIZES[0] - 1e-9)} × ${SIZES[0]} l`;
  let best = { cost: Infinity };
  const go = (left, i, got, cost) => {
    if (cost >= best.cost) return;
    if (left <= 1e-9) { best = { cost, got }; return; }
    if (i === SIZES.length) return;
    const s = SIZES[i], most = Math.ceil(left / s - 1e-9), least = i === SIZES.length - 1 ? most : Math.max(0, most - 2);
    for (let n = most; n >= least; n--) go(left - n * s, i + 1, n ? [...got, `${n} × ${s} l`] : got, cost + n * s ** 0.8);
  };
  go(litres, 0, [], 0);
  return best.got.join(" + ");
}

// ── Tiles and boards ───────────────────────────────────────────
export const tileCalculator = {
  kind: "form",
  fields: [
    IN, side("l", "Floor or wall, length", "4", "12"), side("w", "Width", "3", "10"),
    { id: "tin", label: "Tiles measured in", type: "choice", options: [["cm", "cm"], ["in", "Inches"]] }, { id: "a", label: "Tile length", type: "number", default: "60", unit: (v) => (v.tin === "in" ? "in" : "cm") }, { id: "b", label: "Tile width", type: "number", default: feet ? "60" : "30", unit: (v) => (v.tin === "in" ? "in" : "cm") },
    { id: "gap", label: "Joint", type: "slider", min: 0, max: 15, default: 3, unit: " mm", hint: "0 for boards and laminate" }, { id: "more", label: "Extra for cutting", type: "slider", min: 0, max: 25, default: 10, unit: "%", hint: "10% for straight rows, 15% when laid at an angle" }, { id: "box", label: "Pieces in a box", type: "number", default: "", placeholder: "not needed" },
  ],
  compute({ in: unit, l: tl, w: tw, tin, a: ta, b: tb, gap, more, box: tx }) {
    const l = len(tl, unit, "length"), w = len(tw, unit, "width"), k = tin === "in" ? 0.0254 : 0.01, a = need(ta, "Write the length of a tile, for example 60.", { above: 0, max: 1000 }) * k, b = need(tb, "Write the width of a tile, for example 30.", { above: 0, max: 1000 }) * k, g = gap / 1000, box = maybe(tx, "Write the pieces in a box, or leave it empty.", { min: 1, max: 10_000 });
    const n = (l * w) / ((a + g) * (b + g)), need1 = Math.ceil(n * (1 + more / 100) - 1e-9), across = Math.ceil((l + g) / (a + g) - 1e-9), down = Math.ceil((w + g) / (b + g) - 1e-9), boxes = box ? Math.ceil(need1 / box) : 0;
    if (need1 > 5_000_000) problem("That is more than five million tiles. Check metres and centimetres.");
    return {
      big: { label: "You need", value: count(need1, "tile"), note: boxes ? `${count(boxes, "box", "boxes")}, ${boxes * box - need1} to spare` : `${fixed(n, 1)} without anything extra` },
      picture: picture(`A floor of ${long(l, unit)} by ${long(w, unit)} with ${across} by ${down} tiles`, (W) => Math.min(300, (W - 60) * (w / l)) + 44, (W, H) => {
        const s = Math.min((W - 76) / l, (H - 40) / w), x0 = (W - l * s) / 2 + 14, y0 = 6, few = across * down <= 2500;
        return [rect(x0, y0, l * s, w * s, "soft", { rx: 2 }), few && Array.from({ length: across }, (_, i) => Array.from({ length: down }, (_, j) => { const x = i * (a + g), y = j * (b + g), cut = x + a > l + 1e-9 || y + b > w + 1e-9; return rect(x0 + x * s + 0.5, y0 + y * s + 0.5, Math.min(a, l - x) * s - 1, Math.min(b, w - y) * s - 1, "fill", { key: `${i}.${j}`, rx: 1, style: { opacity: cut ? 0.4 : 0.85 } }); })), text(x0 + (l * s) / 2, y0 + w * s + 16, long(l, unit)), text(x0 - 10, y0 + (w * s) / 2, long(w, unit), { anchor: "end", ...(W < 460 ? { transform: `rotate(-90 ${x0 - 12} ${y0 + (w * s) / 2})`, anchor: "middle", x: x0 - 12 } : {}) })];
      }),
      rows: [["Area", area(l * w, unit)], ["Tiles you see on the floor", `${across} × ${down} = ${across * down}`, "the pale ones have to be cut"], ["Area to buy", area(need1 * a * b, unit), "with the extra"], boxes > 0 && ["Boxes", String(boxes)]].filter(Boolean),
      note: need1 < across * down ? `When no cut piece is used twice, take ${across * down}. Keep a few for repairs later.` : "Keep a few for repairs later: the same colour is hard to find after some years.",
    };
  },
};

// ── Concrete ───────────────────────────────────────────────────
const MIX = [["1.5,3", "1 : 1.5 : 3, M20, slabs and columns"], ["2,4", "1 : 2 : 4, M15, floors and paths"], ["3,6", "1 : 3 : 6, M10, under a foundation"], ["1,2", "1 : 1 : 2, M25, heavy loads"]];
export const concreteCalculator = {
  kind: "form",
  fields: [
    { id: "form", label: "Shape", type: "choice", wide: true, options: [["slab", "Slab or wall"], ["round", "Round column or hole"]] }, IN,
    { ...side("l", "Length", "4", "12"), when: (v) => v.form === "slab" }, { ...side("w", "Width", "3", "10"), when: (v) => v.form === "slab" }, { id: "t", label: "Thickness", type: "number", default: feet ? "4" : "10", unit: (v) => (v.in === "ft" ? "in" : "cm"), when: (v) => v.form === "slab" },
    { id: "d", label: "Diameter", type: "number", default: feet ? "12" : "30", unit: (v) => (v.in === "ft" ? "in" : "cm"), when: (v) => v.form === "round" }, { ...side("h", "Height", "1", "3"), when: (v) => v.form === "round" }, { id: "n", label: "How many of them", type: "number", default: "1" },
    { id: "mix", label: "Cement, sand and stones", type: "choice", list: true, wide: true, options: MIX }, { id: "bag", label: "Bag of cement", type: "choice", options: [["25", "25 kg"], ["40", "40 kg"], ["50", "50 kg"]], default: feet ? "50" : "25" }, { id: "more", label: "Extra", type: "slider", min: 0, max: 20, default: 10, unit: "%" },
  ],
  compute({ form, in: unit, l: tl, w: tw, t: tt, d: td, h: th, n: tn, mix, bag, more }) {
    const small = unit === "ft" ? 0.0254 : 0.01, n = need(tn, "Write how many, for example 1.", { above: 0, max: 100_000 }), slab = form === "slab", one = slab ? len(tl, unit, "length") * len(tw, unit, "width") * need(tt, "Write the thickness, for example 10.", { above: 0, max: 1000 }) * small : Math.PI * ((need(td, "Write the diameter, for example 30.", { above: 0, max: 3000 }) * small) / 2) ** 2 * len(th, unit, "height");
    const v = one * n * (1 + more / 100), [sand, stone] = mix.split(",").map(Number), part = (v * 1.54) / (1 + sand + stone), kg = part * 1440, bags = Math.ceil(kg / Number(bag) - 1e-9), cubic = (x) => (unit === "ft" ? `${fixed(x / FOOT ** 3, 1)} cu ft` : `${fixed(x, x < 0.1 ? 4 : 3)} m³`);
    return {
      big: { label: "Concrete", value: cubic(v), note: `${count(bags, "bag")} of ${bag} kg cement${more ? `, with ${more}% extra` : ""}` },
      picture: picture(slab ? "A slab" : "A round column", 150, (W) => { const c = W / 2 - (slab ? 14 : 0), z = Math.min(1, (W - 110) / 260), at = (x) => c + x * z; return slab ? [poly([[at(-130), 66], [at(-20), 20], [at(130), 52], [at(20), 102]], "shape"), poly([[at(-130), 66], [at(20), 102], [at(20), 132], [at(-130), 96]], "fill", { style: { opacity: 0.75 } }), poly([[at(20), 102], [at(130), 52], [at(130), 82], [at(20), 132]], "fill", { style: { opacity: 0.5 } }), text(at(-66), 128, `${tl} ${unit}`), text(at(92), 118, `${tw} ${unit}`), text(at(130) + 8, 68, `${tt} ${unit === "ft" ? "in" : "cm"}`, { anchor: "start" })] : [path(`M${c - 48} 32v82a48 15 0 0 0 96 0v-82z`, "fill", { style: { opacity: 0.6 } }), path(`M${c - 48} 32a48 15 0 0 1 96 0a48 15 0 0 1 -96 0z`, "shape"), text(c, 32, `${td} ${unit === "ft" ? "in" : "cm"}`), text(c + 58, 76, `${th} ${unit}`, { anchor: "start" })]; }),
      chart: { kind: "parts", data: [["Cement", part], ["Sand", part * sand], ["Stones", part * stone]], format: cubic },
      rows: [["Cement", `${fixed(kg, 0)} kg`, `${count(bags, "bag")} of ${bag} kg`], ["Sand", cubic(part * sand), `about ${fixed(part * sand * 1600, 0)} kg`], ["Stones or gravel", cubic(part * stone), `about ${fixed(part * stone * 1500, 0)} kg`], ["Water, about", `${fixed(kg * 0.5, 0)} litres`, "half the weight of the cement"], ["Weight of the concrete", `${fixed((v * 2400) / 1000, 2)} t`]],
      note: "Dry material counts 1.54 times, because it sinks together when it gets wet. For anything that carries a load, ask an engineer for the mix and the steel.",
    };
  },
};

// ── TV ─────────────────────────────────────────────────────────
const RATIOS = [["1.7777777777777777", "16:9, television"], ["2.3333333333333335", "21:9, wide screen"], ["1.6", "16:10, laptop"], ["1.3333333333333333", "4:3, old screens"]];
export const tvDistance = {
  kind: "form",
  fields: [
    { id: "ask", label: "You know", type: "choice", wide: true, options: [["size", "The screen"], ["far", "The distance"]] }, { id: "size", label: "Screen, corner to corner", type: "number", default: "55", unit: "in", when: (v) => v.ask !== "far" }, IN, { ...side("far", "From the sofa to the screen", "2.5", "8"), when: (v) => v.ask === "far" },
    { id: "ratio", label: "Shape of the screen", type: "choice", list: true, options: RATIOS }, { id: "res", label: "Picture", type: "choice", options: [["1080", "Full HD"], ["2160", "4K"], ["4320", "8K"]], default: "2160" },
  ],
  compute({ ask, size: ts, in: unit, far: tf, ratio, res }) {
    const r = Number(ratio), wide = r / Math.hypot(r, 1), away = (deg) => 1 / (2 * Math.tan((deg * Math.PI) / 360)), far = ask === "far" ? len(tf, unit, "distance", 300) : 0, size = ask === "far" ? far / away(34) / wide / 0.0254 : need(ts, "Write the size of the screen in inches, for example 55.", { above: 0, max: 2000 });
    const W = size * 0.0254 * wide, H = W / r, near = W * away(40), good = W * away(34), last = W * away(30), dots = H / Number(res) / Math.tan(Math.PI / 180 / 60), d = ask === "far" ? far : good;
    return {
      big: ask === "far" ? { label: "A good size is", value: `${fixed(size, 0)} inches`, note: `from ${fixed(far / away(30) / wide / 0.0254, 0)} for television to ${fixed(far / away(40) / wide / 0.0254, 0)} for films` } : { label: "Sit this far away", value: `${long(near, unit)} to ${long(last, unit)}`, note: "nearer for films, further for news and sports" },
      picture: picture("The room from above, with the screen and the sofa", 190, (w) => { const k = (w - 110) / Math.max(d, last), x = (m) => 24 + m * k, half = Math.min(72, (W * k) / 2), c = 88; return [path(`M${x(0)} ${c - half}L${x(d)} ${c}L${x(0)} ${c + half}z`, "shape"), rect(x(near), 14, (last - near) * k, 148, "soft", { rx: 8 }), rect(x(0) - 5, c - half, 7, half * 2, "fill", { rx: 3 }), rect(x(d) - 4, c - 34, 34, 68, "fill", { rx: 9, style: { opacity: 0.75 } }), line(x(0), 176, x(d), 176, "ink"), text((x(0) + x(d)) / 2, 164, long(d, unit)), circle(x(d), c, 5, "dot")]; }),
      rows: [["The screen is", `${fixed(W * 100, 1)} × ${fixed(H * 100, 1)} cm`, `${fixed(W / 0.0254, 1)} × ${fixed(H / 0.0254, 1)} in`], ["For films", long(near, unit), "the screen fills 40° of your view"], ["For everything else", long(last, unit), "30°"], [`${{ 1080: "Full HD", 2160: "4K", 4320: "8K" }[res]} shows all its detail up to`, long(dots, unit), "further away a good eye can't see single dots"]],
      note: "30° and 40° are what cinema makers aim for. If it feels too large, it is: go by your eyes.",
    };
  },
};
