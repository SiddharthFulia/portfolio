// Units and how they turn into each other. Factors are the legal definitions
// (inch 25.4 mm, pound 0.45359237 kg, gallon 231 cubic inches …), not rounded.
//
//   UNITS[kind] = { label, units: { id: [name, sign, factor to the base] } }
//   convert(kind, value, from, to)
import { circle, line, path, picture, rect, text, ticks } from "./draw.js";
import { fixed, inches, need, noted, problem, show } from "./say.js";
import { balance, bottles, closeRuler, floor, fuelCurve, machines, road, speedometer, thermometers } from "./unitpics.js";

const IN = 0.0254, FT = 0.3048, MI = 1609.344, LB = 0.45359237, G = 9.80665, GAL = 3.785411784, UKGAL = 4.54609, PSI = (LB * G) / (IN * IN);
export const UNITS = {
  length: { label: "Length", units: { mm: ["millimetres", "mm", 1e-3], cm: ["centimetres", "cm", 1e-2], m: ["metres", "m", 1], km: ["kilometres", "km", 1e3], in: ["inches", "in", IN], ft: ["feet", "ft", FT], yd: ["yards", "yd", 0.9144], mi: ["miles", "mi", MI], nmi: ["nautical miles", "nmi", 1852], um: ["micrometres", "µm", 1e-6], nm: ["nanometres", "nm", 1e-9], pt: ["points (print)", "pt", IN / 72], hand: ["hands (horses)", "hh", 0.1016], ftm: ["fathoms", "ftm", 1.8288], fur: ["furlongs", "fur", 201.168], au: ["astronomical units", "au", 149597870700], ly: ["light years", "ly", 9460730472580800], pc: ["parsecs", "pc", (149597870700 * 648000) / Math.PI] } },
  weight: { label: "Weight", units: { mg: ["milligrams", "mg", 1e-6], g: ["grams", "g", 1e-3], kg: ["kilograms", "kg", 1], t: ["tonnes", "t", 1e3], oz: ["ounces", "oz", LB / 16], lb: ["pounds", "lb", LB], st: ["stones", "st", 14 * LB], ustn: ["US tons", "ton (US)", 2000 * LB], uktn: ["UK tons", "ton (UK)", 2240 * LB], ug: ["micrograms", "µg", 1e-9], ct: ["carats", "ct", 2e-4], gr: ["grains", "gr", LB / 7000], ozt: ["troy ounces", "oz t", 0.0311034768], tola: ["tolas", "tola", 0.0116638038], q: ["quintals", "q", 100] } },
  temperature: { label: "Temperature", units: { c: ["degrees Celsius", "°C", 1, 273.15], f: ["degrees Fahrenheit", "°F", 5 / 9, 459.67], k: ["kelvins", "K", 1, 0], r: ["degrees Rankine", "°R", 5 / 9, 0] } },
  area: { label: "Area", units: { mm2: ["square millimetres", "mm²", 1e-6], cm2: ["square centimetres", "cm²", 1e-4], m2: ["square metres", "m²", 1], a: ["ares", "a", 100], ha: ["hectares", "ha", 1e4], km2: ["square kilometres", "km²", 1e6], in2: ["square inches", "in²", IN * IN], ft2: ["square feet", "ft²", FT * FT], yd2: ["square yards", "yd²", 0.83612736], ac: ["acres", "ac", 4046.8564224], mi2: ["square miles", "mi²", MI * MI], cent: ["cents (land)", "cent", 40.468564224], guntha: ["gunthas (land)", "guntha", 101.17141056] } },
  volume: { label: "Volume", units: { ml: ["millilitres", "ml", 1e-3], cl: ["centilitres", "cl", 1e-2], dl: ["decilitres", "dl", 0.1], l: ["litres", "l", 1], m3: ["cubic metres", "m³", 1e3], in3: ["cubic inches", "in³", 0.016387064], ft3: ["cubic feet", "ft³", 28.316846592], yd3: ["cubic yards", "yd³", 764.554857984], tsp: ["teaspoons (US)", "tsp", GAL / 768], tbsp: ["tablespoons (US)", "tbsp", GAL / 256], floz: ["fluid ounces (US)", "fl oz", GAL / 128], cup: ["cups (US)", "cup", GAL / 16], pt: ["pints (US)", "pt", GAL / 8], qt: ["quarts (US)", "qt", GAL / 4], gal: ["gallons (US)", "gal", GAL], ukfloz: ["fluid ounces (UK)", "fl oz (UK)", UKGAL / 160], ukpt: ["pints (UK)", "pt (UK)", UKGAL / 8], ukgal: ["gallons (UK)", "gal (UK)", UKGAL], bbl: ["barrels of oil", "bbl", 42 * GAL] } },
  speed: { label: "Speed", units: { ms: ["metres per second", "m/s", 1], kmh: ["kilometres per hour", "km/h", 1 / 3.6], mph: ["miles per hour", "mph", 0.44704], kn: ["knots", "kn", 1852 / 3600], fts: ["feet per second", "ft/s", FT], c: ["speed of light", "c", 299792458] } },
  time: { label: "Time", units: { ms: ["milliseconds", "ms", 1e-3], s: ["seconds", "s", 1], min: ["minutes", "min", 60], h: ["hours", "h", 3600], d: ["days", "d", 86400], wk: ["weeks", "wk", 604800], mo: ["months (average)", "mo", 2629746], y: ["years (average)", "y", 31556952], cen: ["centuries", "c.", 3155695200], us: ["microseconds", "µs", 1e-6], ns: ["nanoseconds", "ns", 1e-9] } },
  pressure: { label: "Pressure", units: { pa: ["pascals", "Pa", 1], hpa: ["hectopascals or millibars", "hPa", 100], kpa: ["kilopascals", "kPa", 1e3], mpa: ["megapascals", "MPa", 1e6], bar: ["bars", "bar", 1e5], psi: ["pounds per square inch", "psi", PSI], atm: ["atmospheres", "atm", 101325], mmhg: ["millimetres of mercury", "mmHg", 133.322387415], inhg: ["inches of mercury", "inHg", 3386.388640341], torr: ["torrs", "Torr", 101325 / 760], at: ["kilograms per square cm", "kgf/cm²", 98066.5], mh2o: ["metres of water", "mH₂O", 9806.65] } },
  energy: { label: "Energy", units: { j: ["joules", "J", 1], kj: ["kilojoules", "kJ", 1e3], mj: ["megajoules", "MJ", 1e6], wh: ["watt hours", "Wh", 3600], kwh: ["kilowatt hours", "kWh", 3.6e6], cal: ["calories (small)", "cal", 4.184], kcal: ["kilocalories (food)", "kcal", 4184], btu: ["British thermal units", "BTU", 1055.05585262], ftlb: ["foot pounds", "ft lbf", FT * LB * G], ev: ["electronvolts", "eV", 1.602176634e-19], tnt: ["tonnes of TNT", "t TNT", 4.184e9] } },
  power: { label: "Power", units: { w: ["watts", "W", 1], kw: ["kilowatts", "kW", 1e3], mw: ["megawatts", "MW", 1e6], hp: ["horsepower (mechanical)", "hp", 550 * FT * LB * G], ps: ["horsepower (metric)", "PS", 75 * G], btuh: ["BTU per hour", "BTU/h", 1055.05585262 / 3600], kcalh: ["kilocalories per hour", "kcal/h", 4184 / 3600], tr: ["tons of cooling", "TR", (12000 * 1055.05585262) / 3600] } },
  data: { label: "Data", units: { bit: ["bits", "bit", 1], b: ["bytes", "B", 8], kb: ["kilobytes", "kB", 8e3], mb: ["megabytes", "MB", 8e6], gb: ["gigabytes", "GB", 8e9], tb: ["terabytes", "TB", 8e12], pb: ["petabytes", "PB", 8e15], kib: ["kibibytes", "KiB", 8 * 2 ** 10], mib: ["mebibytes", "MiB", 8 * 2 ** 20], gib: ["gibibytes", "GiB", 8 * 2 ** 30], tib: ["tebibytes", "TiB", 8 * 2 ** 40], kbit: ["kilobits", "kbit", 1e3], mbit: ["megabits", "Mbit", 1e6], gbit: ["gigabits", "Gbit", 1e9] } },
  angle: { label: "Angle", units: { deg: ["degrees", "°", 1], rad: ["radians", "rad", 180 / Math.PI], gon: ["gradians", "gon", 0.9], turn: ["turns", "turn", 360], min: ["minutes of arc", "′", 1 / 60], sec: ["seconds of arc", "″", 1 / 3600], mil: ["mils (NATO)", "mil", 360 / 6400] } },
  fuel: { label: "Fuel use", units: { l100: ["litres per 100 km", "l/100 km", -100], kml: ["kilometres per litre", "km/l", 1], mpg: ["miles per gallon (US)", "mpg (US)", 1.609344 / GAL], ukmpg: ["miles per gallon (UK)", "mpg (UK)", 1.609344 / UKGAL], gal100: ["US gallons per 100 miles", "gal/100 mi", -160.9344 / GAL] } },
  force: { label: "Force", units: { n: ["newtons", "N", 1], kn: ["kilonewtons", "kN", 1e3], lbf: ["pounds of force", "lbf", LB * G], kgf: ["kilograms of force", "kgf", G], ozf: ["ounces of force", "ozf", (LB * G) / 16], dyn: ["dynes", "dyn", 1e-5] } },
  torque: { label: "Torque", units: { nm: ["newton metres", "Nm", 1], ncm: ["newton centimetres", "Ncm", 0.01], lbft: ["pound feet", "lbf ft", FT * LB * G], lbin: ["pound inches", "lbf in", IN * LB * G], kgm: ["kilogram metres", "kgf m", G], kgcm: ["kilogram centimetres", "kgf cm", G / 100], ozin: ["ounce inches", "ozf in", (IN * LB * G) / 16] } },
  frequency: { label: "Frequency", units: { hz: ["hertz", "Hz", 1], khz: ["kilohertz", "kHz", 1e3], mhz: ["megahertz", "MHz", 1e6], ghz: ["gigahertz", "GHz", 1e9], rpm: ["turns or beats per minute", "rpm", 1 / 60], rads: ["radians per second", "rad/s", 1 / (2 * Math.PI)] } },
  density: { label: "Density", units: { kgm3: ["kilograms per cubic metre", "kg/m³", 1], gcm3: ["grams per cubic centimetre", "g/cm³", 1e3], gl: ["grams per litre", "g/l", 1], lbft3: ["pounds per cubic foot", "lb/ft³", LB / FT ** 3], lbgal: ["pounds per US gallon", "lb/gal", (LB / GAL) * 1000], lbin3: ["pounds per cubic inch", "lb/in³", LB / IN ** 3] } },
  flow: { label: "Flow", units: { lmin: ["litres per minute", "l/min", 1], lh: ["litres per hour", "l/h", 1 / 60], ls: ["litres per second", "l/s", 60], m3h: ["cubic metres per hour", "m³/h", 1000 / 60], gpm: ["US gallons per minute", "gal/min", GAL], cfm: ["cubic feet per minute", "ft³/min", 28.316846592] } },
};

/** A negative factor means the other way round: 5 l/100 km are 100 / 5 km/l. */
export function convert(kind, v, from, to) {
  const u = UNITS[kind].units, [, , a, oa = 0] = u[from], [, , b, ob = 0] = u[to];
  if (from === to) return v;
  if (kind === "fuel") { const km = a < 0 ? -a / v : v * a; return b < 0 ? -b / km : km / b; }
  if (kind === "temperature") return tidy(((v + oa) * a) / b - ob);
  return a >= b || b === 0 ? v * (a / b) : v / (b / a);
}
const tidy = (v) => (Math.abs(v - Math.round(v * 1e9) / 1e9) < 5e-11 ? Math.round(v * 1e9) / 1e9 : v);

/** Two scales side by side, with the value on both. */
export function rulers(kind, v, from, to, spots = []) {
  const [, sa] = UNITS[kind].units[from], [, sb] = UNITS[kind].units[to], temp = kind === "temperature", go = (x) => convert(kind, x, from, to), back = (x) => convert(kind, x, to, from);
  if (kind === "fuel" || !Number.isFinite(v)) return undefined;
  const size = Math.abs(v) || 10, wide = temp ? [v - 34 * (go(1) - go(0) > 1 ? 1 : 1.8), v + 34 * (go(1) - go(0) > 1 ? 1 : 1.8)] : v < 0 ? [v * 1.35, 0] : [0, size * 1.35];
  const near = spots.filter(([x]) => x > wide[0] && x < wide[1]);
  return picture(`${show(v, 6)} ${sa} on one scale, ${show(go(v), 6)} ${sb} on the other`, near.length ? 168 : 138, (w) => {
    const L = 14, R = w - 14, X = (x) => L + ((x - wide[0]) / (wide[1] - wide[0])) * (R - L), at = X(v), n = Math.max(4, Math.round(w / 85)), few = (list) => list.filter((x) => X(x) > L + 14 && X(x) < R - 14), top = 52, low = 76;
    const big = few(ticks(...wide, n)), other = ticks(go(wide[0]), go(wide[1]), n).map((y) => [y, back(y)]).filter(([, x]) => X(x) > L + 14 && X(x) < R - 14), step = (l) => (l.length > 1 ? (l[1] - l[0]) / 5 : 0), f1 = step(big), f2 = other.length > 1 ? (other[1][1] - other[0][1]) / 5 : 0;
    const fine = (s, from0) => (s > 0 ? Array.from({ length: 60 }, (_, i) => from0 + (i - 20) * s).filter((x) => x >= wide[0] && x <= wide[1]) : []);
    return [
      rect(L, top, R - L, 24, "soft", { rx: 5 }), line(L, 64, R, 64, "grid"),
      fine(f1, big[0]).map((x) => line(X(x), top, X(x), top + 5, "thin")), big.map((x) => [line(X(x), top - 2, X(x), top + 9, "ink", { style: { stroke: "var(--text-2)" } }), Math.abs(X(x) - at) > 36 && text(X(x), top - 13, show(x, 6), { cls: "t2" })]),
      fine(f2, other[0]?.[1]).map((x) => line(X(x), low, X(x), low - 5, "thin")), other.map(([y, x]) => [line(X(x), low + 2, X(x), low - 9, "ink", { style: { stroke: "var(--text-2)" } }), Math.abs(X(x) - at) > 36 && text(X(x), low + 14, show(y, 6), { cls: "t2" })]),
      line(at, 34, at, 94, "ink", { strokeWidth: 3 }), circle(at, 64, 6, "dot"),
      text(Math.max(48, Math.min(w - 48, at)), 16, `${show(v, 6)} ${sa}`), text(Math.max(48, Math.min(w - 48, at)), 112, `${show(go(v), 6)} ${sb}`, { style: { fill: "var(--accent)" } }),
      near.map(([x, words]) => [path(`M${X(x)} 128l-5 9h10z`, "fill", { style: { fill: "var(--cat-eng)" } }), text(Math.max(50, Math.min(w - 50, X(x))), 150, words, { cls: "t2" })]),
    ];
  });
}

const ONE = { feet: "foot", inches: "inch", centuries: "century" };
/** "1 kilogram is", "2 kilograms are" */
export const counted = (v, name) => `${show(v)} ${v === 1 ? name.replace(/\b(?:feet|inches|centuries|[a-z]{3,}s)\b/, (w) => ONE[w] ?? w.slice(0, -1)) : name} ${v === 1 ? "is" : "are"}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
/** One pair people look for by name, both ways. `draw` gets the amount in the first and in the second unit. */
function pair(kind, a, b, start, list, formula, draw, { more, note } = {}) {
  const u = UNITS[kind].units;
  return {
    kind: "form",
    fields: [
      { id: "way", label: "Which way", type: "choice", wide: true, options: [["there", `${u[a][1]} to ${u[b][1]}`], ["back", `${u[b][1]} to ${u[a][1]}`]] },
      { id: "x", label: "Amount", type: "number", default: String(start), wide: true, min: kind === "temperature" ? -1 : 0, unit: (v) => (v.way === "back" ? u[b][1] : u[a][1]) },
    ],
    compute({ way, x }) {
      const back = way === "back", [from, to] = back ? [b, a] : [a, b], v = need(x, `Write the number of ${u[from][0]}, for example ${show(back ? Math.round(convert(kind, start, a, b)) : start)}.`, kind === "fuel" ? { above: 0 } : kind === "temperature" ? {} : { min: 0 }), r = convert(kind, v, from, to), one = back ? r : v, two = back ? v : r;
      if (kind === "temperature" && one < -273.15) problem("Nothing is colder than -273.15 °C, which is -459.67 °F.");
      const digits = Math.max(7, Math.min(15, Math.floor(Math.log10(Math.abs(r) || 1)) + 2)); // no zeros in place of digits that are known
      return {
        big: { label: counted(v, u[from][0]), value: `${show(r, digits)} ${u[to][1]}`, copy: show(r, 12).replaceAll(",", ""), note: noted(formula[back ? 1 : 0], r, digits) },
        picture: draw(one, two, way),
        rows: more?.(one, two, way), note,
        table: { head: ["temperature", "fuel"].includes(kind) ? [u[from][1], u[to][1]] : [cap(u[from][0]), cap(u[to][0])], rows: list.map((n) => [n, Number(convert(kind, n, from, to).toPrecision(5))]), file: `${a}-${b}.csv` },
      };
    },
  };
}
export const poundsAndOunces = (lb) => { const oz = Math.round(lb * 160) / 10; return `${Math.floor(oz / 16).toLocaleString("en-US")} lb ${fixed(oz % 16, 1)} oz`; };
const HUNDREDS = [1, 2, 3, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 500, 1000];

export const kgToLb = pair("weight", "kg", "lb", 70, HUNDREDS, ["kilograms / 0.45359237", "pounds × 0.45359237"], (kg, lb, way) => (way === "back" ? balance(lb, "lb", kg, "kg") : balance(kg, "kg", lb, "lb")), { more: (kg, lb) => [["Stones and pounds", `${Math.floor(Math.round(lb * 10) / 140)} st ${fixed((Math.round(lb * 10) % 140) / 10, 1)} lb`], ["Pounds and ounces", poundsAndOunces(lb)]] });
export const celsiusToFahrenheit = pair("temperature", "c", "f", 20, [-40, -20, -10, 0, 10, 15, 20, 25, 30, 35, 37, 40, 60, 100, 150, 180, 200, 220, 250], ["Celsius × 1.8 + 32", "(Fahrenheit - 32) / 1.8"], thermometers, {
  more: (c) => [["Kelvin", `${show(c + 273.15, 8)} K`]],
});
export const kmToMiles = pair("length", "km", "mi", 10, [1, 2, 3, 5, 8, 10, 15, 21.0975, 25, 42.195, 50, 80, 100, 200, 500, 1000], ["kilometres / 1.609344", "miles × 1.609344"], road, { more: (km) => [...[["On foot", 5], ["By bike", 18], ["By car", 80]].map(([how, kmh]) => [how, clockTime(km / kmh), `at ${kmh} km/h, ${fixed(kmh / 1.609344, 0)} mph`]), ["Nautical miles", `${show(km / 1.852, 7)} nmi`]] });
export const inchesToCm = pair("length", "in", "cm", 27, [0.25, 0.5, 1, 2, 3, 5, 6, 8, 10, 12, 15, 24, 27, 32, 43, 55, 65, 75], ["inches × 2.54", "centimetres / 2.54"], (inch) => (inch > 1e5 ? rulers("length", inch, "in", "cm") : closeRuler(inch, `${sixteenths(inch)} in`)), {
  more: (inch) => [["On a ruler, to a sixteenth", inch > 1e5 ? "too long for a ruler" : `${sixteenths(inch)} in`, inch <= 1e5 && Math.abs(inch * 16 - Math.round(inch * 16)) > 1e-6 ? "rounded" : undefined], ["Feet and inches", feetWords(inch * 2.54)], ["Millimetres", `${show(inch * 25.4, 8)} mm`]],
});
export const litresToGallons = pair("volume", "l", "gal", 50, [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 200], ["litres / 3.785411784", "gallons × 3.785411784"], (l, us) => (l > 0 && l < 1e9 ? bottles(l, us, l / UKGAL) : undefined), { more: (l) => [["UK gallons", `${show(l / UKGAL, 7)} gal`, "a UK gallon is a fifth larger"], ["US pints", `${show((l / GAL) * 8, 7)} pt`]] });
export const kmhToMph = pair("speed", "kmh", "mph", 100, [10, 20, 30, 50, 60, 70, 80, 90, 100, 110, 120, 130, 150, 200, 300], ["km/h / 1.609344", "mph × 1.609344"], speedometer, { more: (k) => [["Metres per second", `${show(k / 3.6, 7)} m/s`], ["Knots", `${show(k / 1.852, 7)} kn`], ["One kilometre takes", k > 0 ? `${show(3600 / k, 4)} s` : "for ever"]] });
export const squareMetresToSquareFeet = pair("area", "m2", "ft2", 75, [1, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 120, 150, 200, 500, 1000], ["square metres / 0.09290304", "square feet × 0.09290304"], floor, { more: (m) => [["Square yards", `${show(m / 0.83612736, 7)} yd²`], ["As a square room", `${show(Math.sqrt(m), 4)} m by ${show(Math.sqrt(m), 4)} m`]] });
export const kwToHp = pair("power", "kw", "hp", 100, [1, 5, 10, 25, 50, 55, 75, 85, 100, 110, 125, 150, 200, 250, 300, 500], ["kilowatts / 0.7457 (mechanical horsepower)", "horsepower × 0.7457"], machines, { more: (kw) => [["Metric horsepower (PS, CV)", `${show((kw * 1000) / (75 * G), 7)} PS`, "the one in European car papers"]] });
export const mpgToLitresPer100Km = pair("fuel", "mpg", "l100", 30, [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 80, 100], ["235.2146 / mpg", "235.2146 / litres per 100 km"], fuelCurve, { more: (mpg, l) => [["UK gallons", `${show(convert("fuel", mpg, "mpg", "ukmpg"), 6)} mpg`], ["Kilometres per litre", `${show(100 / l, 6)} km/l`]] });

/** 12.35 -> "12 3/8": what a ruler with sixteenths shows. */
export function sixteenths(inch) { const s = Math.round(inch * 16), w = Math.floor(s / 16); let a = s % 16, b = 16; while (a && a % 2 === 0) { a /= 2; b /= 2; } return `${w || !a ? w : ""}${a ? `${w ? " " : ""}${a}/${b}` : ""}`; }
const clockTime = (h) => { const m = Math.round(h * 60); return m < 1 ? "less than a minute" : m < 60 ? `${m} min` : m < 6000 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${fixed(h / 24, 1)} days without a stop`; };

/** Feet and inches as people say them, to a tenth of an inch: 5 ft 10.9 in */
export function feetWords(cm) { const t = Math.round((cm / 2.54) * 10); return `${Math.floor(t / 120).toLocaleString("en-US")} ft ${fixed((t % 120) / 10, 1)} in`; }
export const cmToFeet = {
  kind: "form",
  fields: [
    { id: "way", label: "Which way", type: "choice", wide: true, options: [["there", "cm to ft and in"], ["back", "ft and in to cm"]] },
    { id: "cm", label: "Centimetres", type: "number", default: "175", unit: "cm", wide: true, when: (v) => v.way !== "back" },
    { id: "ft", label: "Feet", type: "number", default: "5", unit: "ft", hint: "Or all of it here: 5'9", when: (v) => v.way === "back" }, { id: "inch", label: "Inches", type: "number", default: "9", unit: "in", when: (v) => v.way === "back" },
  ],
  compute({ way, cm: tc, ft, inch }) {
    const back = way === "back", cm = back ? inches(ft, inch) * 2.54 : need(tc, "Write the centimetres, for example 175.", { min: 0 });
    return {
      big: back ? { label: `${feetWords(cm)} are`, value: `${show(cm, 8)} cm`, copy: show(cm, 10).replaceAll(",", ""), note: "feet × 30.48 + inches × 2.54" } : { label: counted(cm, "centimetres"), value: feetWords(cm), note: "centimetres / 2.54 are inches, and 12 inches are a foot" },
      picture: cm >= 30 && cm <= 260 ? person(cm) : rulers("length", cm, "cm", "in"),
      rows: [["Only feet", `${show(cm / 30.48, 7)} ft`], ["Only inches", `${show(cm / 2.54, 7)} in`], ["Metres", `${show(cm / 100, 8)} m`]],
      table: { head: ["Centimetres", "Feet and inches"], rows: Array.from({ length: 13 }, (_, i) => [140 + i * 5, feetWords(140 + i * 5)]), file: "height.csv" },
    };
  },
};
/** Somebody of that height between two rulers. */
function person(cm) {
  const top = Math.max(200, cm + 15);
  return picture(`A person ${show(cm, 5)} cm tall between two rulers, ${feetWords(cm)}`, 290, (w, tall) => {
    const Y = (c) => tall - 14 - (c / top) * (tall - 34), x = w / 2, k = (cm / top) * (tall - 34), y = Y(cm), s = k / 100, side = Math.min(105, w / 2 - 82), L = x - side, R = x + side;
    return [
      line(L - 20, Y(0), R + 20, Y(0), "axis"), Array.from({ length: Math.floor(top / 10) + 1 }, (_, i) => [line(L, Y(i * 10), L + (i % 5 ? 7 : 14), Y(i * 10), "thin"), i % 5 === 0 && i > 0 && Math.abs(i * 10 - cm) > 8 && text(L - 8, Y(i * 10), String(i * 10), { cls: "t2", anchor: "end" })]),
      Array.from({ length: Math.floor(top / 30.48) + 1 }, (_, i) => [line(R, Y(i * 30.48), R - 14, Y(i * 30.48), "thin"), i > 0 && Math.abs(i * 30.48 - cm) > 8 && text(R + 8, Y(i * 30.48), `${i} ft`, { cls: "t2", anchor: "start" })]), line(L, Y(0), L, Y(top), "thin"), line(R, Y(0), R, Y(top), "thin"),
      circle(x, y + 8 * s, 7.6 * s, "fill"), path(`M${x - 12 * s} ${y + 19 * s}q${12 * s} ${-4 * s} ${24 * s} 0q${3.5 * s} ${2 * s} ${4 * s} ${10 * s}l${1.5 * s} ${20 * s}q0 ${3 * s} ${-3 * s} ${3 * s}q${-2.6 * s} 0 ${-3 * s} ${-3 * s}l${-2 * s} ${-16 * s}l${0.5 * s} ${64 * s}q${-4.5 * s} ${3 * s} ${-8.5 * s} 0l${-1.5 * s} ${-42 * s}l${-1.5 * s} ${42 * s}q${-4 * s} ${3 * s} ${-8.5 * s} 0l${0.5 * s} ${-64 * s}l${-2 * s} ${16 * s}q${-0.4 * s} ${3 * s} ${-3 * s} ${3 * s}q${-3 * s} 0 ${-3 * s} ${-3 * s}l${1.5 * s} ${-20 * s}q${0.5 * s} ${-8 * s} ${4 * s} ${-10 * s}z`, "fill"),
      line(L, y, R, y, "dash", { style: { stroke: "var(--accent)" } }), text(L - 8, y, `${show(cm, 5)} cm`, { anchor: "end" }), text(R + 8, y, feetWords(cm), { anchor: "start" }),
    ];
  });
}
