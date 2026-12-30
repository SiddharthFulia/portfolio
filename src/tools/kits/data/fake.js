// Made-up rows for testing. The words are our own lists; mail addresses and web
// pages end in example.com, .org or .net and phone numbers are 555 01xx, which
// are kept free so that nobody real is ever reached.
import { problem } from "../../problem.js";
import { writeCsv } from "./table.js";
import { slow } from "./slow.js";
import { writeXlsx } from "./xlsx.js";
import { csvToSql } from "./convert.js";

const w = (s) => s.split(/\s+/).filter(Boolean);
const FIRST = w("Aarav Abena Adaeze Aisha Alejandro Amara Amina Anders Anika Anneke Antonio Arjun Astrid Ayaan Beatriz Bilal Bruno Camila Carlos Chidi Chiara Chloe Clara Daiki Dalia Daniel David Deepa Diego Dimitri Elena Eli Elias Emeka Emma Erik Esther Fatima Felix Fiona Gabriel Grace Hana Hannah Haruto Hugo Ibrahim Ines Ingrid Isaac Isabel Ivan Jakub James Jasmine Jonas Josefine Julia Kabir Karim Kavya Kenji Kofi Lara Leila Leo Liam Lina Lucas Lucia Magnus Maja Malik Marco Maria Mateo Maya Mei Mia Milan Mina Mohamed Nadia Naomi Nia Nikolai Nina Noah Nora Oliver Olivia Omar Oscar Pablo Paula Pedro Petra Priya Rafael Rania Ravi Rosa Ruth Sakura Salma Samuel Sara Sofia Stefan Sven Tariq Tereza Thabo Theo Thomas Valentina Vera Viktor Wei Yara Yuki Yusuf Zainab Zara Zoe");
const LAST = w("Abara Adeyemi Ahmed Almeida Andersen Banerjee Bauer Becker Bennett Bianchi Bjork Boateng Bondarenko Brandt Carter Castro Chang Chaudhry Chen Costa Dahl Das Delgado Desai Dubois Duarte Eriksen Fernandez Fischer Flores Fofana Fontaine Fraser Fujita Garcia Gomez Greco Gupta Haddad Hansen Hashimoto Hassan Hoffmann Horvat Ibarra Ito Iyer Jansen Jensen Johansson Joshi Kaplan Kato Keita Khan Kim Kovacs Kowalski Kumar Larsen Laurent Lehmann Lindgren Lopez Marin Martins Mbeki Mehta Mendes Mensah Meyer Mishra Molina Moreau Moretti Morris Mwangi Nair Nakamura Navarro Nguyen Nielsen Novak Nowak Ochieng Okafor Okoye Olsen Owusu Park Patel Pereira Petrov Popescu Quinn Rahman Ramirez Rao Reyes Ricci Rossi Sato Schneider Sharma Silva Singh Skov Sokolov Sousa Suzuki Svensson Tanaka Torres Traore Urban Vargas Vogel Wagner Walker Weber Wilson Wolf Wong Yamada Yilmaz Zhang Zimmermann");
// city, country, latitude, longitude
const CITIES = `Amsterdam,Netherlands,52.37,4.9;Athens,Greece,37.98,23.73;Auckland,New Zealand,-36.85,174.76;Bangkok,Thailand,13.76,100.5;Barcelona,Spain,41.39,2.17;Bengaluru,India,12.97,77.59;Berlin,Germany,52.52,13.4;Bogota,Colombia,4.71,-74.07;Boston,United States,42.36,-71.06;Buenos Aires,Argentina,-34.6,-58.38;Cairo,Egypt,30.04,31.24;Cape Town,South Africa,-33.92,18.42;Casablanca,Morocco,33.57,-7.59;Chicago,United States,41.88,-87.63;Copenhagen,Denmark,55.68,12.57;Dakar,Senegal,14.72,-17.47;Delhi,India,28.61,77.21;Dhaka,Bangladesh,23.81,90.41;Dubai,United Arab Emirates,25.2,55.27;Dublin,Ireland,53.35,-6.26;Edinburgh,United Kingdom,55.95,-3.19;Hanoi,Vietnam,21.03,105.85;Helsinki,Finland,60.17,24.94;Istanbul,Turkey,41.01,28.98;Jaipur,India,26.91,75.79;Jakarta,Indonesia,-6.21,106.85;Kathmandu,Nepal,27.72,85.32;Lagos,Nigeria,6.52,3.38;Lima,Peru,-12.05,-77.04;Lisbon,Portugal,38.72,-9.14;London,United Kingdom,51.51,-0.13;Madrid,Spain,40.42,-3.7;Manila,Philippines,14.6,120.98;Melbourne,Australia,-37.81,144.96;Mexico City,Mexico,19.43,-99.13;Milan,Italy,45.46,9.19;Montreal,Canada,45.5,-73.57;Mumbai,India,19.08,72.88;Nairobi,Kenya,-1.29,36.82;New York,United States,40.71,-74.01;Oslo,Norway,59.91,10.75;Paris,France,48.86,2.35;Prague,Czechia,50.08,14.44;Pune,India,18.52,73.86;Reykjavik,Iceland,64.15,-21.94;Rio de Janeiro,Brazil,-22.91,-43.17;Rome,Italy,41.9,12.5;Seoul,South Korea,37.57,126.98;Singapore,Singapore,1.35,103.82;Stockholm,Sweden,59.33,18.07;Sydney,Australia,-33.87,151.21;Tallinn,Estonia,59.44,24.75;Tokyo,Japan,35.68,139.65;Toronto,Canada,43.65,-79.38;Tunis,Tunisia,36.81,10.18;Vienna,Austria,48.21,16.37;Warsaw,Poland,52.23,21.01;Zurich,Switzerland,47.38,8.54`.split(";").map((s) => s.split(","));
const STREETS = w("Acorn Birch Bridge Canal Cedar Chapel Cherry Garden Harbour Hazel Hill Juniper Lake Lantern Linden Maple Market Meadow Mill Oak Orchard Palm Park Pine Poplar River School Spring Station Willow"), WAYS = w("Street Street Street Road Road Avenue Lane Square");
const JOBS = ["Accountant", "Architect", "Baker", "Bus driver", "Carpenter", "Chemist", "Cook", "Data analyst", "Dentist", "Designer", "Doctor", "Editor", "Electrician", "Engineer", "Farmer", "Florist", "Gardener", "Journalist", "Lawyer", "Librarian", "Mechanic", "Musician", "Nurse", "Painter", "Pharmacist", "Photographer", "Pilot", "Plumber", "Project manager", "Sales manager", "Scientist", "Software developer", "Tailor", "Teacher", "Translator", "Vet"];
const FIRMS = w("Amber Anchor Beacon Bluebird Brightwater Cobalt Compass Copper Evergreen Falcon Firefly Granite Harbour Horizon Juniper Kite Lantern Larkspur Marble Meridian Northstar Orchid Pebble Pinecone Quartz Riverstone Saffron Sparrow Summit Tidewater Turtle Willow"), FIELDS = ["Foods", "Logistics", "Labs", "Studio", "Tools", "Books", "Energy", "Travel", "Textiles", "Systems", "Bikes", "Garden"], FORMS = w("Ltd Ltd Inc GmbH Pvt LLC");
const HOW = w("Classic Compact Foldable Handmade Large Light Natural Portable Recycled Small Soft Solid Striped Warm"), OF = w("bamboo ceramic cotton glass leather linen oak steel wool cork"), GOODS = w("backpack blanket bottle bowl chair clock cup desk jacket kettle lamp mirror notebook pillow scarf shelf stool table teapot umbrella vase wallet");
const WORDS = w("the a of and to in for with on by small quiet early late green open simple warm bright old new paper window garden river morning letter table road market kitchen story voice picture answer question summer winter bread music train corner bridge harbour lamp cloud stone field team plan order price note week month year hand door colour number light water carries finds keeps opens shows brings follows waits turns holds sends grows moves makes writes stays returns begins ends");
const COLOURS = w("red orange yellow green teal blue navy purple pink brown grey black white");

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; };
/** A row of numbers between 0 and 1 that is the same for the same seed (mulberry32). */
export const dice = (seed) => { let a = hash(seed); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pad = (n, l = 2) => String(n).padStart(l, "0");
const plainName = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ".");
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const hex = (r, n) => Array.from({ length: n }, () => Math.floor(r() * 16).toString(16)).join("");
const iso = (t) => new Date(t).toISOString();
const DAY = 86400000;
const between = (r, a, b, name) => { const x = Date.parse(a), y = Date.parse(b); if (Number.isNaN(x) || Number.isNaN(y)) problem(`${name}: write both days as 2024-01-31.`); if (y < x) problem(`${name}: the second day is before the first.`); return x + Math.floor(r() * (Math.round((y - x) / DAY) + 1)) * DAY; };
const limits = (o, name, a = 0, b = 100) => { const x = o.min === "" || o.min == null ? a : Number(o.min), y = o.max === "" || o.max == null ? b : Number(o.max); if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1e12 || Math.abs(y) > 1e12) problem(`${name}: write a smallest and a largest number.`); if (y < x) problem(`${name}: the largest number is below the smallest.`); return [x, y]; };

// what a row knows is worked out once, so that name, mail address and city fit together
const person = (c) => (c.person ??= { first: c.pick(FIRST), last: c.pick(LAST) });
const city = (c) => (c.city ??= c.pick(CITIES));
/** id: [label, group, (row, options, name) => value, options]. */
export const KINDS = {
  id: ["Counter 1, 2, 3", "Basics", (c, o) => (Number(o.min || 1) || 0) + c.i, ["min"]],
  uuid: ["UUID", "Basics", ({ r }) => { const s = hex(r, 32).split(""); s[12] = "4"; s[16] = "89ab"[Math.floor(r() * 4)]; const h = s.join(""); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; }],
  int: ["Whole number", "Basics", ({ r }, o, n) => { const [a, b] = limits(o, n); return Math.floor(a + r() * (Math.floor(b) - Math.ceil(a) + 1)); }, ["min", "max"]],
  price: ["Price", "Basics", ({ r }, o, n) => { const [a, b] = limits(o, n, 1, 200); return Number((a + r() * (b - a)).toFixed(2)); }, ["min", "max"]],
  bell: ["Number, most near the middle", "Basics", ({ r }, o, n) => { const [a, b] = limits(o, n); let v; do v = 0.5 + Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()) / 6; while (v < 0 || v > 1); return Number((a + v * (b - a)).toFixed(2)); }, ["min", "max"]],
  yes: ["True or false", "Basics", ({ r }) => r() < 0.5],
  list: ["One of my own words", "Basics", ({ pick }, o, n) => { const l = String(o.words ?? "").split(",").map((x) => x.trim()).filter(Boolean); if (!l.length) problem(`${n}: write the words to choose from, with commas between them.`); return pick(l); }, ["words"]],
  first: ["First name", "People", (c) => person(c).first],
  last: ["Last name", "People", (c) => person(c).last],
  name: ["Full name", "People", (c) => `${person(c).first} ${person(c).last}`],
  mail: ["Email address", "People", (c) => `${plainName(person(c).first)}.${plainName(person(c).last)}${c.i + 1}@example.${c.pick(["com", "org", "net"])}`],
  user: ["User name", "People", (c) => `${plainName(person(c).first)}${c.pick(["", "_", "."])}${plainName(person(c).last).slice(0, 5)}${Math.floor(c.r() * 90 + 10)}`],
  phone: ["Phone number", "People", ({ r }) => `+1 ${Math.floor(r() * 7 + 2)}${pad(Math.floor(r() * 90 + 10))} 555 01${pad(Math.floor(r() * 100))}`],
  age: ["Age", "People", ({ r }, o, n) => { const [a, b] = limits(o, n, 18, 80); return Math.floor(a + r() * (b - a + 1)); }, ["min", "max"]],
  job: ["Job", "People", ({ pick }) => pick(JOBS)],
  firm: ["Company", "People", ({ pick }) => `${pick(FIRMS)} ${pick(FIELDS)} ${pick(FORMS)}`],
  city: ["City", "Places", (c) => city(c)[0]],
  country: ["Country", "Places", (c) => city(c)[1]],
  street: ["Street and number", "Places", ({ r, pick }) => `${Math.floor(r() * 180 + 1)} ${pick(STREETS)} ${pick(WAYS)}`],
  zip: ["Postcode", "Places", ({ r }) => pad(Math.floor(r() * 99999), 5)],
  lat: ["Latitude", "Places", (c) => Number((Number(city(c)[2]) + (c.r() - 0.5) * 0.1).toFixed(5))],
  lng: ["Longitude", "Places", (c) => Number((Number(city(c)[3]) + (c.r() - 0.5) * 0.1).toFixed(5))],
  day: ["Date", "Time", ({ r }, o, n) => iso(between(r, o.from || "2023-01-01", o.to || "2025-12-31", n)).slice(0, 10), ["from", "to"]],
  when: ["Date and time", "Time", ({ r }, o, n) => `${iso(between(r, o.from || "2023-01-01", o.to || "2025-12-31", n) + Math.floor(r() * 86400) * 1000).slice(0, 19)}Z`, ["from", "to"]],
  time: ["Time of day", "Time", ({ r }) => `${pad(Math.floor(r() * 24))}:${pad(Math.floor(r() * 60))}`],
  product: ["Product", "Things", ({ pick }) => `${pick(HOW)} ${pick(OF)} ${pick(GOODS)}`],
  colour: ["Colour", "Things", ({ pick }) => pick(COLOURS)],
  hexcolour: ["Colour as #rrggbb", "Things", ({ r }) => `#${hex(r, 6)}`],
  sentence: ["Sentence", "Things", ({ r, pick }) => `${cap(Array.from({ length: 6 + Math.floor(r() * 8) }, () => pick(WORDS)).join(" "))}.`],
  words: ["A few words", "Things", ({ r, pick }) => cap(Array.from({ length: 2 + Math.floor(r() * 3) }, () => pick(WORDS)).join(" "))],
  web: ["Web address", "Computers", ({ pick }) => `https://www.example.${pick(["com", "org", "net"])}/${pick(GOODS)}/${pick(WORDS)}`],
  ip: ["IP address", "Computers", ({ r, pick }) => `${pick(["192.0.2", "198.51.100", "203.0.113"])}.${Math.floor(r() * 254 + 1)}`],
  token: ["Random letters and digits", "Computers", ({ r }) => Array.from({ length: 12 }, () => "abcdefghijkmnpqrstuvwxyz23456789"[Math.floor(r() * 32)]).join("")],
};
export const SETS = {
  people: ["People", [["id", "id"], ["name", "name"], ["email", "mail"], ["city", "city"], ["country", "country"], ["born", "day", { from: "1950-01-01", to: "2006-12-31" }]]],
  orders: ["Orders", [["order", "id", { min: "1001" }], ["ordered_at", "when"], ["customer", "name"], ["product", "product"], ["amount", "int", { min: "1", max: "5" }], ["price", "price", { min: "5", max: "180" }], ["state", "list", { words: "new, paid, sent, returned" }]]],
  users: ["User accounts", [["id", "uuid"], ["username", "user"], ["email", "mail"], ["active", "yes"], ["last_seen", "when"], ["ip", "ip"]]],
  sensors: ["Sensor values", [["time", "when", { from: "2024-06-01", to: "2024-06-07" }], ["sensor", "list", { words: "kitchen, cellar, roof" }], ["temperature", "bell", { min: "12", max: "31" }], ["humidity", "int", { min: "30", max: "85" }], ["lat", "lat"], ["lng", "lng"]]],
};

/** Rows from … to … of the table that belongs to a seed. Each row has dice of its own, so a preview shows the real first rows. */
export function makeRows(cols, seed, from, to, empty = 0) {
  if (!cols.length) problem("Add at least one column.");
  const rows = [];
  for (let i = from; i < to; i++) {
    const r = dice(`${seed}\u0000${i}`), c = { i, r, pick: (l) => l[Math.floor(r() * l.length)] };
    rows.push(cols.map(({ kind, name, ...o }) => { const v = KINDS[kind][2](c, o, name || KINDS[kind][0]); return empty && kind !== "id" && kind !== "uuid" && r() * 100 < empty ? null : v; }));
  }
  return rows;
}
export const headOf = (cols) => { const seen = new Map(); return cols.map(({ kind, name }) => { const base = name.trim() || kind, n = (seen.get(base) ?? 0) + 1; seen.set(base, n); return n > 1 ? `${base}_${n}` : base; }); };
/** How many rows somebody typed: 1000, 1,000 and 1.000 are the same. */
export const rowsOf = (v) => { const s = String(v).trim(); return /^\d{1,3}([\s,.']\d{3})+$/.test(s) ? Number(s.replace(/\D/g, "")) : /^\d+$/.test(s) ? Number(s) : NaN; };
/** The whole table as text, or as a workbook. */
export function makeFile({ cols, seed, count, empty, to, table }) {
  const n = rowsOf(count);
  if (!Number.isInteger(n) || n < 1) problem("Write how many rows you want, for example 100.");
  if (n > 200000) problem("200,000 rows are the most this makes at once.");
  const head = headOf(cols), rows = makeRows(cols, seed, 0, n, empty);
  if (to === "json") return `[\n${rows.map((r) => `  ${JSON.stringify(Object.fromEntries(head.map((h, i) => [h, r[i]])))}`).join(",\n")}\n]\n`;
  if (to === "lines") return rows.map((r) => JSON.stringify(Object.fromEntries(head.map((h, i) => [h, r[i]])))).join("\n");
  const text = rows.map((r) => r.map((v) => (v === null ? "" : String(v))));
  if (to === "xlsx") return writeXlsx([{ name: table || "Data", rows: [head, ...text] }]);
  if (to.startsWith("sql-")) return csvToSql.run.work(writeCsv(head, text), { table: table || "data", db: to.slice(4), create: true, empty: true }).text;
  return writeCsv(head, text);
}
export const fakeFile = { run: slow("fakeFile", makeFile, undefined, { always: true, limit: 120000 }) };
