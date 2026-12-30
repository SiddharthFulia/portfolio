// Addresses and networks, IPv4 and IPv6, as one big number each.
import { problem } from "../../problem.js";
import { count, lines, plural, quoted, raised, show } from "./common.js";

const two = (n) => 2n ** BigInt(n);
const v4 = (s) => { const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s); if (!m || m.slice(1).some((x) => Number(x) > 255 || (x.length > 1 && x[0] === "0"))) return null; return m.slice(1).reduce((n, x) => n * 256n + BigInt(x), 0n); };
const v6 = (s) => {
  let t = s; const tail = /(^|:)(\d+\.\d+\.\d+\.\d+)$/.exec(t);
  if (tail) { const n = v4(tail[2]); if (n == null) return null; t = `${t.slice(0, -tail[2].length)}${(n >> 16n).toString(16)}:${(n & 0xffffn).toString(16)}`; }
  if (!/^[0-9a-f:]+$/i.test(t) || /:::/.test(t)) return null;
  const halves = t.split("::"); if (halves.length > 2) return null;
  const [a, b] = halves.map((h) => (h ? h.split(":") : [])), all = b ? [...a, ...Array(8 - a.length - b.length < 1 ? 9 : 8 - a.length - b.length).fill("0"), ...b] : a;
  return all.length === 8 && all.every((g) => /^[0-9a-f]{1,4}$/i.test(g)) ? all.reduce((n, g) => n * 65536n + BigInt(`0x${g}`), 0n) : null;
};
const say4 = (n) => [24n, 16n, 8n, 0n].map((k) => (n >> k) & 255n).join(".");
const groups = (n) => Array.from({ length: 8 }, (_, i) => Number((n >> BigInt(112 - 16 * i)) & 0xffffn));
const full6 = (n) => groups(n).map((g) => g.toString(16).padStart(4, "0")).join(":");
/** The one short form RFC 5952 asks for: small letters, no leading zeros, the longest run of two or more zeros as ::. */
function say6(n) {
  const g = groups(n); let at = -1, most = 1;
  for (let i = 0; i < 8; i++) { let k = i; while (k < 8 && !g[k]) k += 1; if (k - i > most) { most = k - i; at = i; } if (k > i) i = k; }
  if (n >> 32n === 0xffffn) return `::ffff:${say4(n & 0xffffffffn)}`;
  const h = g.map((x) => x.toString(16));
  return at < 0 ? h.join(":") : `${h.slice(0, at).join(":")}::${h.slice(at + most).join(":")}`;
}
const say = (ip) => (ip.bits === 32 ? say4(ip.n) : say6(ip.n));
function readIp(s, example = "192.168.1.10") {
  const t = s.trim().replace(/^\[(.*)\]$/, "$1").replace(/%[\w.-]+$/, "");
  const a = v4(t); if (a != null) return { n: a, bits: 32 };
  const b = t.includes(":") ? v6(t) : null; if (b != null) return { n: b, bits: 128 };
  if (!t) problem(`Write an address, for example ${example}.`);
  if (/^0\d|\.0\d/.test(t) && /^[\d.]+$/.test(t)) problem(`${quoted(t)} has a number with a 0 in front. Some programs read that as octal, so write it without.`);
  return problem(`${quoted(t)} is no address. IPv4 has four numbers up to 255, IPv6 up to eight groups of hex digits.`);
}
const maskOf = (p, bits) => (two(p) - 1n) << BigInt(bits - p);
/** 192.168.1.10/24, or with a mask behind it. */
function readNet(s) {
  const m = /^(\S+?)(?:\s*\/\s*|\s+)(\S+)$/.exec(s.trim()), ip = readIp(m ? m[1] : s);
  if (!m) return { ...ip, prefix: ip.bits, bare: true };
  if (/^\d{1,3}$/.test(m[2])) { const p = Number(m[2]); if (p > ip.bits) problem(`The number after the / goes up to ${ip.bits} for this kind of address.`); return { ...ip, prefix: p }; }
  const mask = ip.bits === 32 ? v4(m[2]) : null; if (mask == null) problem(`${quoted(m[2])} is no mask. Write a number such as 24, or 255.255.255.0.`);
  for (const x of [mask, mask ^ 0xffffffffn]) for (let p = 0; p <= 32; p++) if (x === maskOf(p, 32)) return { ...ip, prefix: p };
  return problem(`${quoted(m[2])} is no mask: in bits it has to be ones first, then zeros.`);
}
const SPECIAL = [["0.0.0.0/8", "This network, not for a device"], ["10.0.0.0/8", "Private, for networks at home and at work"], ["100.64.0.0/10", "Shared, between a provider and its customers"], ["127.0.0.0/8", "This device itself"], ["169.254.0.0/16", "Link local, given when no DHCP server answers"], ["172.16.0.0/12", "Private, for networks at home and at work"], ["192.0.2.0/24", "For examples in texts"], ["192.168.0.0/16", "Private, for networks at home and at work"], ["198.18.0.0/15", "For speed tests of devices"], ["198.51.100.0/24", "For examples in texts"], ["203.0.113.0/24", "For examples in texts"], ["224.0.0.0/4", "Multicast, to many at once"], ["255.255.255.255/32", "To everybody in this network"], ["240.0.0.0/4", "Reserved"],
  ["192.0.0.0/24", "For protocols of the internet itself"], ["192.88.99.0/24", "6to4 relays, no longer used"], ["::/128", "No address yet"], ["::1/128", "This device itself"], ["::ffff:0:0/96", "An IPv4 address written as IPv6"], ["64:ff9b::/96", "An IPv4 address behind NAT64"], ["64:ff9b:1::/48", "NAT64 inside of one network"], ["100::/64", "Thrown away, for unwanted traffic"], ["2001:20::/28", "Names of devices, never sent anywhere"], ["5f00::/16", "Segment routing, inside of one provider"], ["fec0::/10", "Site local, no longer used"], ["2001:db8::/32", "For examples in texts"], ["3fff::/20", "For examples in texts"], ["2001::/32", "Teredo tunnel"], ["2002::/16", "6to4 tunnel, no longer used"], ["fc00::/7", "Private, unique local"], ["fe80::/10", "Link local, only valid on this cable or Wi-Fi"], ["ff00::/8", "Multicast, to many at once"], ["2000::/3", "Public"]].map(([c, name]) => { const [a, p] = c.split("/"); const ip = readIp(a); return { bits: ip.bits, from: ip.n, prefix: Number(p), name }; });
/** What an address is for. A wide network can hold several kinds. */
const kindOf = (ip) => {
  const size = ip.prefix ?? ip.bits, all = SPECIAL.filter((s) => s.bits === ip.bits), whole = all.find((s) => s.prefix <= size && (ip.n & maskOf(s.prefix, s.bits)) === s.from), start = ip.n & maskOf(size, ip.bits);
  const inside = all.find((s) => s.prefix > size && s.name !== "Public" && (s.from & maskOf(size, s.bits)) === start), base = whole?.name ?? (ip.bits === 32 ? "Public" : "Not given out");
  return inside && (!whole || whole.name === "Public") ? `Several kinds, ${say({ n: inside.from, bits: ip.bits })}/${inside.prefix} in it is ${/^(To|For|This|Thrown|Given)/.test(inside.name) ? "special" : inside.name.split(",")[0].toLowerCase()}` : base;
};
const big = (n) => { if (n < 10n ** 13n) return n.toLocaleString("en-US"); const e = n.toString().length - 1; return `about ${Number(n / 10n ** BigInt(e - 3)) / 1000} × 10${raised(e)}`; };

// ── One network ────────────────────────────────────────────────
export const subnetCalculator = {
  kind: "form",
  fields: [
    { id: "net", label: "Address and size", type: "text", wide: true, default: "192.168.10.77/26", hint: "Also 10.0.0.5 255.255.255.0, or IPv6 such as 2001:db8::/48." },
    { id: "split", label: "Cut into parts of", type: "text", default: "", placeholder: "/28", hint: "Leave it empty to keep it whole." },
  ],
  compute({ net, split }) {
    const got = readNet(net), { bits, prefix } = got, mask = maskOf(prefix, bits), size = two(bits - prefix), first = got.n & mask, last = first + size - 1n, w = (n) => say({ n, bits }), four = bits === 32;
    const ends = four && prefix < 31, hosts = ends ? size - 2n : size, a = ends ? first + 1n : first, z = ends ? last - 1n : last;
    let table;
    const cut = split.trim().replace(/^\//, "");
    if (cut) {
      const p = Number(cut); if (!/^\d+$/.test(cut) || p <= prefix || p > bits) problem(`The parts need a number from ${Math.min(prefix + 1, bits)} to ${bits}, since the network itself is a /${prefix}.`);
      const n = two(p - prefix), step = two(bits - p), shown = Number(n < 256n ? n : 256n);
      table = { head: ["Part", "First", "Last"], rows: Array.from({ length: shown }, (_, i) => { const f = first + step * BigInt(i), e = four && p < 31; return [`${w(f)}/${p}`, w(e ? f + 1n : f), w(e ? f + step - 2n : f + step - 1n)]; }), file: "subnets.csv", total: n };
    }
    return {
      big: { label: "The network", value: `${w(first)}/${prefix}`, note: `${big(hosts).replace(/^a/, "A")} ${hosts === 1n ? "address" : "addresses"} for devices` },
      node: show("Octets", { groups: four ? w(got.n).split(".").map((d) => [d, Number(d).toString(2).padStart(8, "0")]) : groups(got.n).map((g) => [g.toString(16), g.toString(2).padStart(16, "0")]), prefix, wide: !four }),
      rows: [["First device", w(a)], ["Last device", w(z)], ...(ends ? [["To everybody in it", w(last)]] : []), ...(four ? [["Mask", w(mask)], ["Mask turned round, for routers", w(mask ^ 0xffffffffn)]] : []), ["All addresses in it", big(size)], ["Kind", kindOf(got)]],
      table: table && { head: table.head, rows: table.rows, file: table.file },
      note: table && table.total > 256n ? `It has ${big(table.total)} parts. The first 256 are listed.` : got.bare ? "Without a size this is one address only. Write /24 after it, for example." : four && prefix === 31 ? "A /31 joins two routers. Both addresses are used and there is none for everybody." : undefined,
    };
  },
};

// ── Many addresses as few blocks ───────────────────────────────
function toBlocks(from, to, bits) {
  const out = []; let n = from;
  while (n <= to) { let p = bits; while (p > 0) { const size = two(bits - p + 1); if (n % size !== 0n || n + size - 1n > to) break; p -= 1; } out.push({ n, prefix: p, bits }); n += two(bits - p); if (out.length > 20_000) problem("That gives more than 20,000 blocks. Try fewer lines."); }
  return out;
}
export const cidrMerge = {
  kind: "text",
  input: { label: "Addresses, ranges and blocks", demo: true, mono: true, sample: "10.0.0.0 - 10.0.1.127\n192.168.4.0/24\n192.168.5.0/24\n203.0.113.7\n203.0.113.6\n2001:db8::/33\n2001:db8:8000::/33" },
  output: { label: "The same in as few blocks as possible", file: "blocks.txt", mono: true },
  run(text) {
    const ranges = lines(text).map((l) => l.replace(/[#;].*$/, "").trim()).flatMap((l) => (/^[^,]*$/.test(l) ? [l] : l.split(",").map((x) => x.trim()))).filter(Boolean).map((l) => {
      const m = /^(\S+)\s*(?:-|–|to|bis)\s*(\S+)$/i.exec(l);
      if (m) { const a = readIp(m[1]), b = /^\d{1,3}$/.test(m[2]) && a.bits === 32 ? { n: (a.n & 0xffffff00n) + BigInt(m[2]), bits: 32 } : readIp(m[2]); if (a.bits !== b.bits) problem(`${quoted(l)} mixes IPv4 and IPv6.`); if (b.n < a.n) problem(`In ${quoted(l)} the end is before the start.`); return { from: a.n, to: b.n, bits: a.bits }; }
      const net = readNet(l), first = net.n & maskOf(net.prefix, net.bits); return { from: first, to: first + two(net.bits - net.prefix) - 1n, bits: net.bits };
    });
    if (!ranges.length) problem("Write one address, range or block in each line, for example 10.0.0.1 - 10.0.0.9.");
    const out = [], stats = [["Lines", count(ranges.length)]];
    for (const bits of [32, 128]) {
      const list = ranges.filter((r) => r.bits === bits).sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0)), joined = [];
      for (const r of list) { const l = joined.at(-1); if (l && r.from <= l.to + 1n) { if (r.to > l.to) l.to = r.to; } else joined.push({ ...r }); }
      if (list.length) stats.push([bits === 32 ? "IPv4 addresses" : "IPv6 addresses", big(joined.reduce((s, r) => s + r.to - r.from + 1n, 0n))]);
      for (const r of joined) out.push(...toBlocks(r.from, r.to, bits));
    }
    stats.push(["Blocks", count(out.length)]);
    return { text: `${out.map((b) => `${say(b)}/${b.prefix}`).join("\n")}\n`, stats };
  },
};

// ── One IPv6 address ───────────────────────────────────────────
export const ipv6Address = {
  kind: "form",
  fields: [{ id: "ip", label: "Address", type: "text", wide: true, default: "2001:0DB8:0000:0000:0008:0800:200C:417A", hint: "In any form, with a zone or in brackets. An IPv4 address works too." }],
  compute({ ip }) {
    const got = readIp(ip.replace(/\/\d+\s*$/, ""), "2001:db8::1"), zone = /%([\w.-]+)/.exec(ip)?.[1];
    if (got.bits === 32) { const n = 0xffff00000000n + got.n; return { big: { label: "As IPv6", value: say6(n), note: kindOf(got) }, rows: [["In hex", `::ffff:${(got.n >> 16n).toString(16)}:${(got.n & 0xffffn).toString(16)}`], ["Behind NAT64", say6((0x64ff9bn << 96n) + got.n)], ["Written out", full6(n)], ["As one number", got.n.toString()], ["For reverse DNS", `${say4(got.n).split(".").reverse().join(".")}.in-addr.arpa`]] }; }
    const { n } = got, id = n & (two(64) - 1n), eui = ((id >> 24n) & 0xffffn) === 0xfffen, mac = eui ? [56n, 48n, 40n, 16n, 8n, 0n].map((k, i) => (Number((id >> k) & 255n) ^ (i ? 0 : 2)).toString(16).padStart(2, "0")).join(":") : null, inside = n >> 32n === 0xffffn || n >> 32n === 0x64ff9bn << 64n ? say4(n & 0xffffffffn) : null;
    return {
      big: { label: "Short", value: say6(n), note: kindOf(got) },
      node: show("Octets", { groups: groups(n).map((g) => [g.toString(16).padStart(4, "0"), g.toString(2).padStart(16, "0")]), prefix: 64, wide: true, words: ["Network, the first 64 bits", "Device, the other 64"] }),
      rows: [["Written out", full6(n)], ["In a web address", `http://[${say6(n)}]/`], ["Its network", `${say6((n >> 64n) << 64n)}/64`], ...(inside ? [["IPv4 inside", inside]] : []), ...(mac ? [["Made from the MAC address", mac]] : []), ["For reverse DNS", `${full6(n).replace(/:/g, "").split("").reverse().join(".")}.ip6.arpa`]],
      note: zone ? `%${zone} names the network card of this one computer. It does not belong to the address.` : mac ? "The address tells which network card it is, everywhere it goes. Most systems use random ones by now." : undefined,
    };
  },
};

// ── MAC addresses ──────────────────────────────────────────────
export const macAddress = {
  kind: "form", again: "A new random one",
  fields: [
    { id: "from", label: "Address", type: "choice", options: [["mine", "I have one"], ["new", "Make one up"]] },
    { id: "mac", label: "MAC address", type: "text", default: "3C-22-FB-4A-91-0E", when: (v) => v.from === "mine" },
  ],
  compute({ from, mac }) {
    let hex = mac.replace(/[\s:.-]/g, "").toLowerCase();
    if (from === "new") { const b = crypto.getRandomValues(new Uint8Array(6)); b[0] = (b[0] & 0xfc) | 2; hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""); }
    if (!/^[0-9a-f]{12}$/.test(hex)) problem(/^[0-9a-f]*$/.test(hex) ? `A MAC address has 12 hex digits, this one has ${hex.length}.` : "A MAC address has only the digits 0 to 9 and the letters a to f, for example 3c:22:fb:4a:91:0e.");
    const b = hex.match(/../g), first = parseInt(b[0], 16), id = BigInt(`0x${(first ^ 2).toString(16).padStart(2, "0")}${b[1]}${b[2]}fffe${b[3]}${b[4]}${b[5]}`), all = hex === "ffffffffffff", own = !!(first & 2);
    return {
      big: { label: "With colons", value: b.join(":"), note: all ? "To everybody in the network" : first & 1 ? "Multicast, to a group of devices" : own ? "Made up, by a person or a program" : "Given by the maker" },
      rows: [["With hyphens, Windows", b.join("-").toUpperCase()], ["With dots, Cisco", hex.match(/..../g).join(".")], ["Without signs", hex], ["Capitals and colons", b.join(":").toUpperCase()], ...(own || first & 1 ? [] : [["The maker's part", b.slice(0, 3).join(":").toUpperCase()]]), ["IPv6 link local from it", say6((0xfe80n << 112n) + id)]],
      note: from === "new" ? "Its second bit says that it is made up, so it never meets the address of a real card." : own && !(first & 1) ? "Phones and laptops show a made-up address to each Wi-Fi, so that nobody can follow them." : undefined,
    };
  },
};
export const forTests = { readIp, say, full6, readNet, plural };
