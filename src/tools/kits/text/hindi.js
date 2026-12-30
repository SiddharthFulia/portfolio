// Hindi and Marathi in the letters a to z, the way names are spelled on signs and in
// addresses: नमस्ते is namaste, सरकार is sarkar. The short a that is written but not
// said is left out, as people do.
const table = (t) => Object.fromEntries(t.split(" ").map((p) => [p[0], p.slice(1)]));
const SOUNDS = table("कk खkh गg घgh ङn चch छchh जj झjh ञn टt ठth डd ढdh णn तt थth दd धdh नn पp फph बb भbh मm यy रr लl ळl वv शsh षsh सs हh");
const DOTTED = table("कq खkh गg जz डd ढdh फf यy नn रr ळl");
const VOWELS = table("अa आa इi ईi उu ऊu ऋri ऌl ऍe ऎe एe ऐai ऑo ऒo ओo औau");
const SIGNS = table("ाa िi ीi ुu ूu ृri ॅe ॆe ेe ैai ॉo ॊo ोo ौau");
const WHOLE = { में: "mein", यह: "yeh", वह: "woh" };

function word(w) {
  if (WHOLE[w]) return WHOLE[w];
  // [sound, vowel, joined]: vowel null for the short a that nobody writes
  const s = w.normalize("NFD").replace(/ज\u094dञ/g, "\ue000"), out = [];
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i], last = out.at(-1);
    if (c === "\ue000") out.push({ c: "gy", v: null });
    else if (SOUNDS[c]) { const dot = s[i + 1] === "\u093c"; if (dot) i += 1; out.push({ c: (dot && DOTTED[c]) || SOUNDS[c], v: null }); }
    else if (VOWELS[c] !== undefined) out.push({ c: "", v: VOWELS[c], own: true });
    else if (last && SIGNS[c] !== undefined) { last.v = SIGNS[c]; last.sign = c; }
    else if (last && c === "\u094d") last.v = "";
    else if (last && (c === "\u0902" || c === "\u0901")) last.nose = true;
    else if (last && c === "\u0903") last.end = "h";
    else if (c !== "\u093d" && c !== "\u093c") out.push({ c, v: "" });
  }
  const spoken = (q) => q && (q.v === null || q.v !== "");
  for (let i = out.length - 1; i > 0; i -= 1) {
    const q = out[i], before = out[i - 1], next = out[i + 1];
    if (q.v !== null || q.nose || q.end) continue;
    if (!next) { if ((before.v === "" && /^(r|y|v|gy|n)$/.test(q.c)) || (q.c === "y" && /[िीु]/.test(before.sign ?? ""))) q.v = "a"; else q.v = ""; }
    else if (spoken(before) && next.c && next.v !== "" && !(next.v === null && i + 1 === out.length)) q.v = "";
  }
  return out.map((q, i) => `${q.c}${q.v ?? "a"}${q.nose ? (/^[pbm]/.test(out[i + 1]?.c ?? "") ? "m" : "n") : ""}${q.end ?? ""}`).join("");
}
export const fromHindi = (t) => t.replace(/[\u200c\u200d]/g, "").replace(/[\u0900-\u0963\u0971-\u097f]+/g, word);
