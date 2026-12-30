// Notes, chords and keys, spelled the way musicians write them, and how to
// hold them on a guitar or a ukulele.
const LETTERS = "CDEFGAB", BASE = [0, 2, 4, 5, 7, 9, 11];
export const ROOTS = ["C", "C#", "Db", "D", "Eb", "E", "F", "F#", "Gb", "G", "Ab", "A", "Bb", "B"];
export const pcOf = (name) => (((BASE[LETTERS.indexOf(name[0])] + [...name.slice(1)].reduce((n, c) => n + (c === "#" ? 1 : -1), 0)) % 12) + 12) % 12;
/** "Eb" -> "E♭" */
export const pretty = (name) => name.replaceAll("#", "♯").replaceAll("b", "♭");
/** The note `half` half tones over a root, written on the letter that is `step` further. */
export function above(root, half, step) {
  const letter = LETTERS[(LETTERS.indexOf(root[0]) + step) % 7], want = (pcOf(root) + half) % 12, off = ((want - BASE[LETTERS.indexOf(letter)] + 18) % 12) - 6;
  return letter + (off > 0 ? "#".repeat(off) : "b".repeat(-off));
}
// sign, name, [half tones, step on the letters]
const T = (sign, name, ...tones) => ({ sign, name, tones });
export const CHORDS = {
  maj: T("", "major", [0, 0], [4, 2], [7, 4]), m: T("m", "minor", [0, 0], [3, 2], [7, 4]), 7: T("7", "seventh", [0, 0], [4, 2], [7, 4], [10, 6]), maj7: T("maj7", "major seventh", [0, 0], [4, 2], [7, 4], [11, 6]), m7: T("m7", "minor seventh", [0, 0], [3, 2], [7, 4], [10, 6]),
  sus4: T("sus4", "suspended fourth", [0, 0], [5, 3], [7, 4]), sus2: T("sus2", "suspended second", [0, 0], [2, 1], [7, 4]), 6: T("6", "sixth", [0, 0], [4, 2], [7, 4], [9, 5]), m6: T("m6", "minor sixth", [0, 0], [3, 2], [7, 4], [9, 5]), add9: T("add9", "added ninth", [0, 0], [4, 2], [7, 4], [2, 1]), 9: T("9", "ninth", [0, 0], [4, 2], [7, 4], [10, 6], [2, 1]),
  dim: T("dim", "diminished", [0, 0], [3, 2], [6, 4]), dim7: T("dim7", "diminished seventh", [0, 0], [3, 2], [6, 4], [9, 6]), m7b5: T("m7b5", "half diminished", [0, 0], [3, 2], [6, 4], [10, 6]), aug: T("aug", "augmented", [0, 0], [4, 2], [8, 4]), 5: T("5", "power chord", [0, 0], [7, 4]),
};
/** In the order of a song book. The object above would put 5, 6, 7 and 9 first, as keys that are numbers always are. */
export const CHORD_LIST = ["maj", "m", "7", "maj7", "m7", "sus4", "sus2", "6", "m6", "add9", "9", "dim", "dim7", "m7b5", "aug", "5"];
export const chordName = (root, type) => pretty(root) + pretty(CHORDS[type].sign.replace("dim", "DIM")).replace("DIM", "dim").replace("a♭", "ab");
export const chordNotes = (root, type) => CHORDS[type].tones.map(([h, s]) => above(root, h, s));
/** Midi numbers of a chord from the middle of the keyboard on; inversion 1 puts the lowest note on top, and so on. */
export function chordKeys(root, type, inversion = 0, from = 60) {
  const base = from + ((pcOf(root) - from) % 12 + 12) % 12;
  let keys = CHORDS[type].tones.map(([h, s]) => base + h + (s === 1 && ["9", "add9"].includes(CHORDS[type].sign) ? 12 : 0));
  for (let i = 0; i < inversion % keys.length; i++) keys = [...keys.slice(1), keys[0] + 12 * Math.ceil((keys.at(-1) - keys[0] + 0.5) / 12)];
  return keys.sort((a, b) => a - b);
}

/** The seven chords of a key: [{ root, type, roman }]. */
export function keyChords(root, minor, sevenths) {
  const half = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], roman = ["I", "II", "III", "IV", "V", "VI", "VII"];
  return half.map((h, i) => {
    const at = (k) => half[(i + k) % 7] + 12 * Math.floor((i + k) / 7) - h, third = at(2), fifth = at(4), sev = at(6);
    const three = third === 4 ? "maj" : fifth === 6 ? "dim" : "m", type = !sevenths ? three : three === "maj" ? (sev === 11 ? "maj7" : "7") : three === "dim" ? "m7b5" : "m7";
    return { root: above(root, h, i), type, roman: (third === 4 ? roman[i] : roman[i].toLowerCase()) + (fifth === 6 ? "°" : "") };
  });
}
/** Every name that fits these keys, the simplest first: [{ root, type, bass }]. */
export function nameChord(midis) {
  const pcs = new Set(midis.map((m) => m % 12)), bass = Math.min(...midis) % 12, out = [];
  if (pcs.size < 2) return out;
  const spell = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  CHORD_LIST.forEach((type, rank) => { const { tones } = CHORDS[type]; if (tones.length === pcs.size) for (let r = 0; r < 12; r++) if (tones.every(([h]) => pcs.has((r + h) % 12))) { const step = tones.find(([h]) => (r + h) % 12 === bass); out.push({ root: spell[r], type, bass: r === bass ? null : above(spell[r], step[0], step[1]), rank: rank + (r === bass ? 0 : 100) }); } });
  return out.sort((a, b) => a.rank - b.rank).map(({ rank, ...c }) => c);
}

// ── Fretted instruments ───────────────────────────────────────
export const INSTRUMENTS = { guitar: { name: "Guitar", strings: [40, 45, 50, 55, 59, 64], names: ["E", "A", "D", "G", "B", "E"] }, ukulele: { name: "Ukulele", strings: [67, 60, 64, 69], names: ["G", "C", "E", "A"] } };
/** How many fingers a shape needs, and where one finger lies over several strings. null when a hand can't do it. */
export function fingersOf(frets) {
  const down = frets.map((f, i) => [f, i]).filter(([f]) => f > 0);
  if (!down.length) return { count: 0, bar: null };
  const low = Math.min(...down.map(([f]) => f)), first = down.filter(([f]) => f === low), from = first[0][1], to = first.at(-1)[1];
  if (Math.max(...down.map(([f]) => f)) - low > 3) return null;
  const free = frets.slice(from, to + 1).every((f) => f >= low), bar = first.length > 1 && free && down.length > 3 ? { fret: low, from, to } : null, count = down.length - (bar ? first.length - 1 : 0);
  return count > 4 ? null : { count, bar };
}
// The forms players move along the neck, and a few shapes everybody learns first
const FORMS = { maj: ["022100", "x02220"], m: ["022000", "x02210"], 7: ["020100", "x02020"], maj7: ["x02120"], m7: ["020000", "x02010"], sus4: ["022200", "x02230"], sus2: ["x02200"] };
const LEARNED = { guitar: { G: "320003", C7: "x32310", Cadd9: "x32030", Fmaj7: "xx3210", Gadd9: "320203" }, ukulele: { Em: "0432" } };
const read = (line, up = 0) => [...line].map((c) => (c === "x" ? -1 : Number(c) + up)).join();
const shapes = new Map();
/** Good ways to hold a chord, the usual one first: arrays of frets, -1 for a string that is not played. */
export function shapesOf(root, type, instrument = "guitar", most = 4) {
  const key = `${root}${type}${instrument}`;
  if (shapes.has(key)) return shapes.get(key).slice(0, most);
  const { strings } = INSTRUMENTS[instrument], guitar = instrument === "guitar", tones = CHORDS[type].tones.map(([h]) => h), r = pcOf(root), want = new Set(tones.map((h) => (r + h) % 12)), known = LEARNED[instrument][chordName(root, type)], usual = new Set(guitar ? (FORMS[type] ?? []).map((l) => read(l, (r - strings[l.startsWith("x") ? 1 : 0] % 12 + 12) % 12)) : []), must = new Set(tones.filter((h) => tones.length < 4 || h !== 7).map((h) => (r + h) % 12)), found = new Map();
  for (let base = 1; base <= 10; base++) {
    const pick = strings.map((open) => [...(want.has(open % 12) ? [0] : []), ...[0, 1, 2, 3].map((d) => base + d).filter((f) => want.has((open + f) % 12)), ...(guitar ? [-1] : [])]);
    const walk = (i, frets) => {
      if (i < strings.length) { for (const f of pick[i]) { if (f === -1 && frets.some((x) => x >= 0)) continue; walk(i + 1, [...frets, f]); } return; }
      const on = frets.map((f, k) => [f, k]).filter(([f]) => f >= 0);
      if (on.length < 4) return;
      const pcs = new Set(on.map(([f, k]) => (strings[k] + f) % 12));
      if (![...must].every((p) => pcs.has(p))) return;
      if (guitar && (strings[on[0][1]] + on[0][0]) % 12 !== r) return;
      const hand = fingersOf(frets);
      if (!hand) return;
      const down = frets.filter((f) => f > 0), low = down.length ? Math.min(...down) : 0, high = down.length ? Math.max(...down) : 0, open = frets.filter((f) => f === 0).length;
      if (open && low > 4) return; // open strings far below the hand
      const lost = [...want].filter((p) => !pcs.has(p)).length;
      // an open string between two pressed ones is hard to keep ringing
      const caught = open && frets.some((f, i) => f === 0 && frets.slice(0, i).some((x) => x > 0) && frets.slice(i + 1).some((x) => x > 0));
      const cost = high * 1.1 + (hand.bar ? 2.2 : 0) + hand.count * 0.5 + (high - low) * 0.5 - open * 0.45 - (guitar ? on.length * 1.15 : 0) + lost * 2.5 + (low > 1 && !open && !hand.bar ? 0.8 : 0) + (guitar && on.filter(([f, k]) => (strings[k] + f - pcOf(root)) % 12 === tones[1] % 12).length > 1 ? 0.9 : 0) + (caught && low > 1 ? 1.8 : 0) + (open && high - low > 2 ? 1.6 : 0) - (usual.has(frets.join()) ? 2.6 : 0) - (known && read(known) === frets.join() ? 20 : 0);
      found.set(frets.join(), { frets, cost, low, ...hand });
    };
    walk(0, []);
  }
  if (guitar && type === "5") { // power chords leave the high strings out
    found.clear();
    for (const [k, line] of [[0, "022xxx"], [1, "x022xx"]]) { const low = (r - (strings[k] % 12) + 12) % 12, frets = read(line, low).split(",").map(Number); found.set(line, { frets, cost: low, low, ...fingersOf(frets) }); }
  }
  const all = [...found.values()].sort((a, b) => a.cost - b.cost), out = [];
  for (const s of all) if (!out.some((o) => Math.abs(o.low - s.low) < 2)) out.push(s); // one for each place on the neck
  shapes.set(key, out);
  return out.slice(0, most);
}
