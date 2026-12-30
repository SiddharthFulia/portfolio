// Identifiers: made here with the random numbers of the browser, and read again.
// UUID as in RFC 9562, ULID as in its specification, nanoid with its alphabet.
import { problem } from "../../problem.js";
import { count, hexOf, plural, raised, show, utf8 } from "./common.js";
import { dayOf, fromNow } from "./when.js";

const random = (n) => crypto.getRandomValues(new Uint8Array(n));
const dashed = (b) => { const h = hexOf(b); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };
const mark = (b, version) => { b[6] = (b[6] & 15) | (version << 4); b[8] = (b[8] & 63) | 128; return b; };
export const uuid4 = (bytes = random(16)) => dashed(mark(bytes, 4));
export function uuid7(ms = Date.now(), bytes = random(16)) { for (let i = 0; i < 6; i++) bytes[i] = Math.floor(ms / 2 ** (40 - 8 * i)) % 256; return dashed(mark(bytes, 7)); }
/** SHA-1, only for names in UUID version 5; the browser has it too, but not at once. */
function sha1(data) {
  const n = data.length, blocks = new Uint8Array(((n + 8) >> 6 << 6) + 64), view = new DataView(blocks.buffer);
  blocks.set(data); blocks[n] = 128; view.setUint32(blocks.length - 4, n * 8); view.setUint32(blocks.length - 8, Math.floor(n / 2 ** 29));
  const h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0], w = new Int32Array(80), turn = (x, k) => (x << k) | (x >>> (32 - k));
  for (let o = 0; o < blocks.length; o += 64) {
    for (let i = 0; i < 80; i++) w[i] = i < 16 ? view.getInt32(o + i * 4) : turn(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    let [a, b, c, d, e] = h;
    for (let i = 0; i < 80; i++) { const [f, k] = i < 20 ? [(b & c) | (~b & d), 0x5a827999] : i < 40 ? [b ^ c ^ d, 0x6ed9eba1] : i < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc] : [b ^ c ^ d, 0xca62c1d6]; const t = (turn(a, 5) + f + e + k + w[i]) | 0; e = d; d = c; c = turn(b, 30); b = a; a = t; }
    [a, b, c, d, e].forEach((x, i) => { h[i] = (h[i] + x) | 0; });
  }
  const out = new Uint8Array(20); h.forEach((x, i) => new DataView(out.buffer).setInt32(i * 4, x)); return out;
}
const SPACES = { dns: "6ba7b810-9dad-11d1-80b4-00c04fd430c8", url: "6ba7b811-9dad-11d1-80b4-00c04fd430c8" };
const bytesOf = (id) => Uint8Array.from(id.replace(/-/g, "").match(/../g), (h) => parseInt(h, 16));
const UUID = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
export const uuid5 = (space, name) => dashed(mark(sha1(new Uint8Array([...bytesOf(space), ...utf8(name)])).slice(0, 16), 5));

const many = (v, most = 1000) => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > most) problem(`Write how many, from 1 to ${count(most)}.`); return n; };
const LOOK = [["plain", "With dashes"], ["bare", "Without"], ["upper", "Capitals"], ["quoted", "In quotes"]];
const dress = (id, look) => (look === "bare" ? id.replace(/-/g, "") : look === "upper" ? id.toUpperCase() : look === "quoted" ? `"${id}",` : id);
export const uuidGenerator = {
  kind: "form",
  fields: [
    { id: "kind", label: "Kind", type: "choice", options: [["4", "Random (v4)"], ["7", "By time (v7)"], ["5", "From a name (v5)"]], hint: "v7 sorts by the time it was made, which suits keys in a database. v5 is always the same for the same name." },
    { id: "n", label: "How many", type: "number", default: "5", when: (v) => v.kind !== "5" },
    { id: "space", label: "Namespace", type: "choice", options: [["dns", "Domain"], ["url", "Address"], ["own", "My own"]], when: (v) => v.kind === "5" },
    { id: "own", label: "Your namespace, a UUID", type: "text", default: SPACES.dns, when: (v) => v.kind === "5" && v.space === "own" },
    { id: "name", label: "Name", type: "text", default: "www.example.com", when: (v) => v.kind === "5" },
    { id: "look", label: "Written", type: "choice", options: LOOK },
  ],
  again: "New ones",
  compute({ kind, n, space, own, name, look }) {
    if (kind === "5") {
      if (space === "own" && !UUID.test(own.trim())) problem("The namespace has to be a UUID itself, for example 6ba7b810-9dad-11d1-80b4-00c04fd430c8.");
      if (!name) problem("Write the name it is made from, for example www.example.com.");
      return { big: { label: "UUID version 5", value: dress(uuid5(space === "own" ? own.trim() : SPACES[space], name), look) }, note: "The same namespace and name always give this one." };
    }
    const now = Date.now(), list = Array.from({ length: many(n) }, () => dress(kind === "7" ? uuid7(now) : uuid4(), look));
    if (kind === "7") list.sort();
    return { text: list.join("\n"), label: plural(list.length, "UUID"), file: "uuids.txt", mono: true, nowrap: true, note: kind === "7" ? "Everybody who sees one can read from it when it was made." : "122 random bits: after a billion of them, the chance that two are equal is still about one to ten billion billion." };
  },
};

const CROCK = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export function ulid(ms, bytes = random(16)) {
  let time = "", t = ms;
  for (let i = 0; i < 10; i++) { time = CROCK[t % 32] + time; t = Math.floor(t / 32); }
  return time + Array.from(bytes, (b) => CROCK[b % 32]).join("");
}
export const ulidGenerator = {
  kind: "form",
  fields: [
    { id: "n", label: "How many", type: "number", default: "5" },
    { id: "when", label: "Made at", type: "choice", options: [["now", "Now"], ["at", "Another time"]] },
    { id: "at", label: "Time", type: "datetime", default: "2027-01-01T00:00", when: (v) => v.when === "at" },
    { id: "low", label: "Small letters", type: "switch" },
  ],
  again: "New ones",
  about: "26 characters: 10 for the time in milliseconds, 16 at random. They sort by time as plain text, and leave out I, L, O and U.",
  compute({ n, when, at, low }) {
    const ms = when === "at" ? new Date(at).getTime() : Date.now();
    if (!(ms >= 0 && ms < 2 ** 48)) problem("Choose a time after 1970.");
    const list = Array.from({ length: many(n) }, () => ulid(ms)).sort().map((u) => (low ? u.toLowerCase() : u));
    return { text: list.join("\n"), label: plural(list.length, "ULID"), file: "ulids.txt", mono: true, node: show("Pieces", { parts: [[list[0].slice(0, 10), "Time", dayOf(ms / 1000)], [list[0].slice(10), "Random", "80 random bits"]] }) };
  },
};

const NANO = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
const SETS = { nano: [...NANO].sort().join(""), letters: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", clear: "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz", low: "abcdefghijklmnopqrstuvwxyz0123456789", digits: "0123456789", hex: "0123456789abcdef" };
/** Every sign equally likely: numbers that would favour the first ones are thrown away. */
export function pickSigns(set, length, get = random) {
  const mask = 2 ** Math.ceil(Math.log2(Math.max(2, set.length))) - 1;
  let out = "";
  while (out.length < length) for (const b of get(length * 2)) { const k = b & mask; if (k < set.length && out.length < length) out += set[k]; }
  return out;
}
const SECONDS = 1000;
export const nanoidGenerator = {
  kind: "form",
  fields: [
    { id: "length", label: "Length", type: "slider", min: 4, max: 64, default: 21 },
    { id: "set", label: "Signs", type: "choice", options: [["nano", "Letters, digits, _ and -"], ["letters", "Letters and digits"], ["clear", "Without 0, O, 1, l, I"], ["low", "Small letters and digits"], ["hex", "Hex"], ["digits", "Digits"], ["own", "My own"]] },
    { id: "own", label: "Your signs", type: "text", default: "ABCDEF0123", when: (v) => v.set === "own" },
    { id: "n", label: "How many", type: "number", default: "5" },
  ],
  again: "New ones",
  compute({ length, set, own, n }) {
    const signs = set === "own" ? [...new Set(own)].join("") : SETS[set];
    if (signs.length < 2 || /[^\u0020-\u00ff]/.test(signs) || signs.length > 256) problem("Write at least two different signs, only letters, digits and signs of the keyboard.");
    const list = Array.from({ length: many(n) }, () => pickSigns(signs, Number(length))), bits = Number(length) * Math.log2(signs.length);
    // Birthday problem: how many until the chance of a double is one percent
    const until = Math.sqrt(2 * Math.log(1 / 0.99)) * 2 ** (bits / 2), years = until / SECONDS / 31557600;
    const say = (x) => (x >= 1e15 ? (([, a, b]) => (a === "1" ? `about 10${raised(Number(b))}` : `about ${a} × 10${raised(Number(b))}`))(/^(\d)e\+(\d+)$/.exec(x.toExponential(0))) : x >= 1e12 ? `${Math.round(x / 1e12)} trillion` : x >= 1e9 ? `${Math.round(x / 1e9)} billion` : x >= 1e6 ? `${Math.round(x / 1e6)} million` : count(Math.round(x)));
    return { text: list.join("\n"), label: plural(list.length, "id"), file: "ids.txt", mono: true, stats: [["Random bits", count(Math.floor(bits))], ["Before one percent chance of a double", say(until)]], note: years < 0.01 ? "Too short for ids that are made again and again. Make them longer, or check for doubles when you save one." : `At 1,000 a second that takes ${years >= 2 ? `${say(years)} years` : `${count(Math.max(1, Math.round(years * 365.25)))} days`}.` };
  },
};

// ── Read ───────────────────────────────────────────────────────
const VERSIONS = { 1: "Time and network card", 2: "DCE security", 3: "From a name, with MD5", 4: "Random", 5: "From a name, with SHA-1", 6: "Time, in an order that sorts", 7: "Unix time and random", 8: "Made by its own rules" };
/** The 128 bits behind 26 signs of Crockford's base 32. */
const uuidOf = (t) => { let n = 0n; for (const c of t.toUpperCase()) n = n * 32n + BigInt(CROCK.indexOf(c)); return n.toString(16).padStart(32, "0").replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-"); };
const when = (ms, now) => [["Made", dayOf(ms / 1000)], ["That is", fromNow(ms / 1000, now)]];
export const idReader = {
  kind: "form",
  fields: [
    { id: "id", label: "Id", type: "text", wide: true, default: "017f22e2-79b0-7cc3-98c4-dc0c0c07398f", hint: "UUID, ULID, KSUID, TypeID, a MongoDB ObjectId, or a snowflake of Discord, X or Instagram" },
    { id: "from", label: "A long number is from", type: "choice", options: [["discord", "Discord"], ["x", "X"], ["insta", "Instagram"]], when: (v) => /^\s*\d{15,20}\s*$/.test(v.id) },
  ],
  compute({ id, from }) {
    const t = id.trim().replace(/^urn:uuid:/i, "").replace(/^[{"']|[}"',]+$/g, "");
    if (!t) problem("Paste an id, for example 017f22e2-79b0-7cc3-98c4-dc0c0c07398f.");
    const hex = t.replace(/-/g, "").toLowerCase();
    if (UUID.test(t)) {
      if (/^0+$/.test(hex)) return { big: { label: "This is", value: "The nil UUID" }, note: "All bits are 0. It stands for no id at all." };
      if (/^f+$/.test(hex)) return { big: { label: "This is", value: "The max UUID" }, note: "All bits are 1. It stands for the end of a list." };
      const b = bytesOf(hex), version = b[6] >> 4, right = (b[8] & 0xc0) === 0x80, n = (a, z) => parseInt(hex.slice(a, z), 16);
      if (!right || !VERSIONS[version]) return { big: { label: "This is", value: "128 bits in the look of a UUID", copy: hex }, rows: [["Number", BigInt(`0x${hex}`).toString()]], note: "Its version and variant are none of the standard, so it was made in another way." };
      const greg = (hi, mid, low) => (hi * 2 ** 48 + mid * 2 ** 32 + low) / 10000 - 12219292800000;
      const ms = version === 7 ? n(0, 12) : version === 1 ? greg(n(13, 16), n(8, 12), n(0, 8)) : version === 6 ? (n(0, 12) * 4096 + n(13, 16)) / 10000 - 12219292800000 : null;
      const s = dashed(b), parts = version === 7 ? [[s.slice(0, 13), "Time", "milliseconds since 1970"], ["-", ""], ["7", "Version"], [s.slice(15), "Random", "and two bits for the variant"]]
        : version === 1 || version === 6 ? [[s.slice(0, 14), "Time", "and the version in it"], [s.slice(14, 18), "Rest of the time"], ["-", ""], [s.slice(19, 23), "Sequence", "against doubles"], ["-", ""], [s.slice(24), "Network card", b[10] & 1 ? "a random one" : "the address of the card it was made on"]]
        : [[s.slice(0, 13), version === 4 ? "Random" : "Hash"], ["-", ""], [String(version), "Version"], [s.slice(15), version === 4 ? "Random" : "Hash", "and two bits for the variant"]];
      return { big: { label: "This is", value: `UUID version ${version}`, copy: s }, rows: [["Kind", VERSIONS[version]], ...(ms == null ? [] : when(ms)), ["As a number", BigInt(`0x${hex}`).toString()]], node: show("Pieces", { parts }), note: version === 1 ? "Version 1 can give away which machine made it, and when." : undefined };
    }
    const typed = /^([a-z](?:[a-z_]{0,61}[a-z])?)_([0-7][0-9a-hjkmnp-tv-z]{25})$/.exec(t); // TypeID 0.3: a kind, and a UUID in 26 signs
    if (typed) { const s = uuidOf(typed[2]), ms = parseInt(s.replace(/-/g, "").slice(0, 12), 16), seven = s[14] === "7"; return { big: { label: "This is", value: "A TypeID", copy: t }, rows: [["As a UUID", s], ...(seven ? when(ms) : [])], node: show("Pieces", { parts: [[typed[1], "Kind", "what the id belongs to"], ["_", ""], ...(seven ? [[typed[2].slice(0, 10), "Time", "milliseconds since 1970"], [typed[2].slice(10), "Random", "with the version and the variant"]] : [[typed[2], "The UUID"]])] }) }; }
    if (/^[0-9A-Za-z]{27}$/.test(t)) { // KSUID: 4 bytes of time and 16 at random, in base 62
      let n = 0n; for (const c of t) n = n * 62n + BigInt("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz".indexOf(c));
      if (n < 2n ** 160n) { const h = n.toString(16).padStart(40, "0"), s = parseInt(h.slice(0, 8), 16); return { big: { label: "This is", value: "A KSUID", copy: t }, rows: [...when((s + 1400000000) * 1000), ["Time in it", `${count(s)} seconds after 13 May 2014`], ["The random part", h.slice(8)]], note: "KSUIDs sort by time as plain text, to the second." }; }
    }
    if (/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(t)) { let ms = 0; for (const c of t.slice(0, 10).toUpperCase()) ms = ms * 32 + CROCK.indexOf(c); return { big: { label: "This is", value: "A ULID", copy: t }, rows: [...when(ms), ["As a UUID", uuidOf(t)]], node: show("Pieces", { parts: [[t.slice(0, 10), "Time", "milliseconds since 1970"], [t.slice(10), "Random", "80 random bits"]] }) }; }
    if (/^[0-9a-f]{24}$/i.test(t)) return { big: { label: "This is", value: "A MongoDB ObjectId", copy: t }, rows: [...when(parseInt(t.slice(0, 8), 16) * 1000), ["Counter", count(parseInt(t.slice(18), 16))]], node: show("Pieces", { parts: [[t.slice(0, 8), "Time", "seconds since 1970"], [t.slice(8, 18), "Random", "one value for each process"], [t.slice(18), "Counter", "one more every time"]] }) };
    if (/^\d{15,20}$/.test(t) && BigInt(t) < 2n ** 64n) {
      const n = BigInt(t), kinds = { discord: ["Discord", 22n, 1420070400000n], x: ["X", 22n, 1288834974657n], insta: ["Instagram", 23n, 1314220021721n] }, [name, bits, epoch] = kinds[from], ms = Number((n >> bits) + epoch);
      return { big: { label: "This is", value: `A snowflake of ${name}`, copy: t }, rows: [...when(ms), ["Milliseconds since its start", (n >> bits).toString()], ["The rest", (n & ((1n << bits) - 1n)).toString()]], note: "Others count from a day of their own. When the date looks wrong, it is from another service." };
    }
    return problem(UUID.test(t.replace(/[^0-9a-f]/gi, "")) ? "The dashes are not where a UUID has them." : `This is no id I know. It has ${plural([...t].length, "character")}: a UUID has 36, a KSUID 27, a ULID 26, an ObjectId 24.`);
  },
};
