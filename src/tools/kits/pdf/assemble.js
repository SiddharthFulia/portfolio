// Putting pages together: from one file or several, in any order, turned, twice,
// with empty ones in between. Only what the chosen pages need goes into the new
// file, so a page that was left out is really gone. Forms, bookmarks, links and
// layers come along.
//
//   const out = await assemble([{ doc, at: 0 }, { doc, at: 2, turn: 90 }, { size: [595, 842] }], { whole: true })
//
// whole     one document stays that document: its attachments and settings come along
// chapters  [[doc, "Title"], …]: one bookmark for each file, its own ones below it

const SKIP = new Set(["Parent", "StructParents", "B", "Thumb", "Annots", "PieceInfo", "Resources", "MediaBox", "CropBox", "Rotate"]);
const INHERITED = ["Resources", "MediaBox", "CropBox", "Rotate"];
const words = (o) => { try { return o?.decodeText?.(); } catch { return undefined; } };

/** Named places of a document: name -> what it stands for. */
function namedPlaces(doc, { PDFName, PDFDict, PDFArray }) {
  const all = new Map(), seen = new Set();
  const old = doc.catalog.lookup(PDFName.of("Dests"));
  if (old instanceof PDFDict) for (const [k] of old.entries()) all.set(k.decodeText(), old.lookup(k));
  const walk = (node) => {
    if (!(node instanceof PDFDict) || seen.has(node)) return;
    seen.add(node);
    const names = node.lookup(PDFName.of("Names")), kids = node.lookup(PDFName.of("Kids"));
    if (names instanceof PDFArray) for (let i = 0; i + 1 < names.size(); i += 2) all.set(words(names.lookup(i)), names.lookup(i + 1));
    if (kids instanceof PDFArray) for (let i = 0; i < kids.size(); i++) walk(kids.lookup(i));
  };
  const names = doc.catalog.lookup(PDFName.of("Names"));
  if (names instanceof PDFDict) walk(names.lookup(PDFName.of("Dests")));
  return all;
}

/** Where links and bookmarks of a document lead: { ref of the page, the rest of the place }. */
function placeFinder(doc, lib) {
  const { PDFName, PDFDict, PDFArray, PDFRef, PDFNumber } = lib;
  let named;
  const find = (to, depth = 0) => {
    if (to instanceof PDFRef) to = doc.context.lookup(to);
    if (to instanceof PDFDict) to = to.lookup(PDFName.of("D"));
    if (to instanceof PDFArray) {
      if (!to.size()) return null;
      const page = to.get(0), rest = to.asArray().slice(1);
      if (page instanceof PDFRef) return { ref: page, rest };
      if (page instanceof PDFNumber) { const p = doc.getPages()[page.asNumber()]; return p ? { ref: p.ref, rest } : null; }
      return null;
    }
    const name = words(to);
    if (name == null || depth > 3) return null;
    named ??= namedPlaces(doc, lib);
    return named.has(name) ? find(named.get(name), depth + 1) : null;
  };
  /** Of a link or a bookmark: { inside: place | null }, or null when it leads out of the file. */
  return (dict) => {
    const dest = dict.get(PDFName.of("Dest"));
    if (dest) return { place: find(dest) };
    const act = dict.lookup(PDFName.of("A"));
    if (act instanceof PDFDict && act.get(PDFName.of("S")) === PDFName.of("GoTo")) return { place: find(act.get(PDFName.of("D"))) };
    return null;
  };
}

/** The bookmarks: [{ title, ref, page, rest, open, style, color, kids }]. page counts from 0, -1 when it leads nowhere. */
export async function readOutline(doc) {
  const lib = await import("@cantoo/pdf-lib"), { PDFName, PDFDict, PDFNumber, PDFArray } = lib;
  const place = placeFinder(doc, lib), seen = new Set(), at = new Map(doc.getPages().map((p, i) => [p.ref, i]));
  const list = (node) => {
    const out = [];
    for (let n = node; n instanceof PDFDict && !seen.has(n) && seen.size < 50_000; n = n.lookup(PDFName.of("Next"))) {
      seen.add(n);
      const to = place(n)?.place, count = n.lookup(PDFName.of("Count")), style = n.lookup(PDFName.of("F")), color = n.lookup(PDFName.of("C"));
      out.push({ title: words(n.lookup(PDFName.of("Title"))) ?? "", ref: to?.ref, rest: to?.rest ?? [], page: at.get(to?.ref) ?? -1, open: count instanceof PDFNumber && count.asNumber() > 0, style: style instanceof PDFNumber ? style.asNumber() : 0, color: color instanceof PDFArray ? color.asArray().map((c) => c.asNumber?.() ?? 0) : null, kids: list(n.lookup(PDFName.of("First"))) });
    }
    return out;
  };
  const root = doc.catalog.lookup(PDFName.of("Outlines"));
  return root instanceof PDFDict ? list(root.lookup(PDFName.of("First"))) : [];
}

/** Writes bookmarks: [{ title, ref, rest, kids }]. An empty list takes them away. */
export async function writeOutline(doc, items) {
  const { PDFName, PDFHexString } = await import("@cantoo/pdf-lib"), c = doc.context;
  if (!items.length) { doc.catalog.delete(PDFName.of("Outlines")); doc.catalog.delete(PDFName.of("PageMode")); return; }
  const make = (list, parent) => {
    const refs = list.map(() => c.nextRef());
    let shown = list.length;
    list.forEach((it, i) => {
      const d = c.obj({ Title: PDFHexString.fromText(it.title), Parent: parent, Prev: refs[i - 1], Next: refs[i + 1], F: it.style || undefined, C: it.color ?? undefined });
      if (it.ref) d.set(PDFName.of("Dest"), c.obj([it.ref, ...(it.rest?.length ? it.rest : [PDFName.of("Fit")])]));
      if (it.kids?.length) {
        const kids = make(it.kids, refs[i]);
        d.set(PDFName.of("First"), kids.first); d.set(PDFName.of("Last"), kids.last); d.set(PDFName.of("Count"), c.obj(it.open ? kids.shown : -kids.shown));
        if (it.open) shown += kids.shown;
      }
      c.assign(refs[i], d);
    });
    return { first: refs[0], last: refs.at(-1), shown };
  };
  const root = c.nextRef(), all = make(items, root);
  c.assign(root, c.obj({ Type: "Outlines", First: all.first, Last: all.last, Count: all.shown }));
  doc.catalog.set(PDFName.of("Outlines"), root);
  doc.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
}

export async function assemble(parts, { whole = false, chapters } = {}) {
  const lib = await import("@cantoo/pdf-lib");
  const { PDFDocument, PDFName, PDFDict, PDFArray, PDFStream, PDFRef, PDFNull, PDFPageLeaf, PDFPageTree, PDFHexString, PDFNumber, PDFBool } = lib;
  const N = (s) => PDFName.of(s);
  const out = await PDFDocument.create({ updateMetadata: false }), c = out.context;
  const sources = new Map();

  // ── Copying, without ever walking into another page ──────────
  class Source {
    constructor(doc) {
      this.doc = doc; this.done = new Map(); this.wanted = new Map(); this.widgets = new Map();
      this.pages = new Set(doc.getPages().map((p) => p.ref)); this.place = placeFinder(doc, lib);
    }
    ref(r) {
      if (this.wanted.has(r)) return this.wanted.get(r);
      if (this.done.has(r)) return this.done.get(r);
      const o = this.pages.has(r) ? undefined : this.doc.context.lookup(r);
      if (o === undefined || o instanceof PDFPageLeaf || o instanceof PDFPageTree) return PDFNull;
      const to = c.nextRef();
      this.done.set(r, to);
      c.assign(to, this.copy(o));
      return to;
    }
    copy(o) {
      if (o instanceof PDFRef) return this.ref(o);
      if (o instanceof PDFPageLeaf || o instanceof PDFPageTree) return PDFNull;
      if (o instanceof PDFStream) { const s = o.clone(c); for (const [k, v] of o.dict.entries()) s.dict.set(k, this.copy(v)); return s; }
      if (o instanceof PDFDict) return this.dict(o);
      if (o instanceof PDFArray) { const a = PDFArray.withContext(c); for (const v of o.asArray()) a.push(this.copy(v)); return a; }
      return o;
    }
    dict(o, skip) {
      const d = PDFDict.withContext(c);
      for (const [k, v] of o.entries()) if (!skip?.has(k.decodeText())) d.set(k, this.copy(v));
      return d;
    }
    /** A place in this file as one in the new file; null when that page is not there. */
    goto(place) {
      const page = place && this.wanted.get(place.ref);
      return page ? c.obj([page, ...(place.rest.length ? place.rest.map((v) => this.copy(v)) : [N("Fit")])]) : null;
    }
    page(leaf, ref, turn) {
      const map = new Map(), d = PDFPageLeaf.fromMapWithContext(map, c);
      for (const [k, v] of leaf.entries()) if (!SKIP.has(k.decodeText())) map.set(k, this.copy(v));
      for (const key of INHERITED) { const v = leaf.getInheritableAttribute(N(key)); if (v) map.set(N(key), this.copy(v)); }
      if (!map.has(N("Resources"))) map.set(N("Resources"), c.obj({}));
      if (turn) { const was = leaf.Rotate()?.asNumber() ?? 0; map.set(N("Rotate"), c.obj((((was + turn) % 360) + 360) % 360)); }
      const notes = this.notes(leaf, ref);
      if (notes.length) map.set(N("Annots"), c.obj(notes));
      return d;
    }
    notes(leaf, page) {
      let list;
      try { list = leaf.Annots(); } catch { /* not a list */ }
      const here = new Map(), all = [];
      for (const r of list?.asArray() ?? []) {
        const o = this.doc.context.lookup(r);
        if (!(o instanceof PDFDict)) continue;
        const link = o.get(N("Subtype")) === N("Link") ? this.place(o) : null, dest = link && this.goto(link.place);
        if (link && !dest) continue; // it led to a page that is not here
        const to = c.nextRef();
        if (r instanceof PDFRef) here.set(r, to);
        all.push({ o, r, to, dest });
      }
      for (const { o, r, to, dest } of all) {
        const d = PDFDict.withContext(c);
        for (const [k, v] of o.entries()) {
          const key = k.decodeText();
          if (key === "P") d.set(k, page);
          else if (key === "Parent" || key === "Popup" || key === "IRT") { if (here.has(v)) d.set(k, here.get(v)); }
          else if (key === "StructParent" || (dest && (key === "Dest" || key === "A"))) continue;
          else d.set(k, this.copy(v));
        }
        if (dest) d.set(N("Dest"), dest);
        c.assign(to, d);
        if (o.get(N("Subtype")) === N("Widget") && r instanceof PDFRef) this.widgets.set(r, [...(this.widgets.get(r) ?? []), { ref: to, dict: d }]);
      }
      return all.map((a) => a.to);
    }
    /** A form field with those of its boxes that are on the pages here. */
    field(r, parent, again, seen = new Set()) {
      const o = this.doc.context.lookup(r);
      if (!(o instanceof PDFDict) || seen.has(o)) return [];
      seen.add(o);
      const own = this.widgets.get(r);
      if (own) return own.map(({ ref, dict }, i) => { if (parent) dict.set(N("Parent"), parent); if (i) again(dict); if (o.lookup(N("FT")) === N("Sig")) dict.delete(N("V")); return ref; });
      const kids = o.lookup(N("Kids"));
      if (!(kids instanceof PDFArray)) return [];
      const me = c.nextRef(), below = [];
      for (const k of kids.asArray()) {
        const kid = this.doc.context.lookup(k);
        if (!(kid instanceof PDFDict)) continue;
        if (this.widgets.has(k) && !kid.has(N("T"))) for (const w of this.widgets.get(k)) { w.dict.set(N("Parent"), me); below.push(w.ref); }
        else below.push(...this.field(k, me, again, seen));
      }
      if (!below.length) return [];
      const d = this.dict(o, new Set(["Kids", "Parent", "P", ...(o.lookup(N("FT")) === N("Sig") ? ["V"] : [])]));
      d.set(N("Kids"), c.obj(below));
      if (parent) d.set(N("Parent"), parent);
      c.assign(me, d);
      return [me];
    }
  }
  const from = (doc) => { if (!sources.has(doc)) sources.set(doc, new Source(doc)); return sources.get(doc); };

  // ── The pages ────────────────────────────────────────────────
  const refs = parts.map(() => c.nextRef()), tree = out.catalog.get(N("Pages")), root = c.lookup(tree);
  parts.forEach((p, i) => { if (!p.doc) return; const s = from(p.doc), ref = p.doc.getPage(p.at).ref; if (!s.wanted.has(ref)) s.wanted.set(ref, refs[i]); });
  parts.forEach((p, i) => {
    let leaf;
    if (p.doc) leaf = from(p.doc).page(p.doc.getPage(p.at).node, refs[i], p.turn ?? 0);
    else { leaf = PDFPageLeaf.withContextAndParent(c, tree); leaf.set(N("MediaBox"), c.obj([0, 0, ...p.size])); }
    c.assign(refs[i], leaf);
    root.pushLeafNode(refs[i]);
    leaf.setParent(tree);
  });

  // ── Forms ────────────────────────────────────────────────────
  const names = new Set(), fields = [];
  let form = null;
  const rename = (d) => { const t = words(d.lookup(N("T"))) ?? "field"; let n = 2; while (names.has(`${t}-${n}`)) n += 1; names.add(`${t}-${n}`); d.set(N("T"), PDFHexString.fromText(`${t}-${n}`)); };
  for (const s of sources.values()) {
    const f = s.doc.catalog.lookup(N("AcroForm")), list = f instanceof PDFDict && f.lookup(N("Fields"));
    if (!(list instanceof PDFArray)) continue;
    const mine = list.asArray().flatMap((r) => s.field(r, null, rename));
    if (!mine.length) continue;
    for (const r of mine) { const d = c.lookup(r), t = words(d.lookup(N("T"))); if (t == null) continue; if (names.has(t) && !fields.includes(r) && !/-\d+$/.test(t)) rename(d); else names.add(t); fields.push(r); }
    fields.push(...mine.filter((r) => !fields.includes(r)));
    if (!form) form = s.dict(f, new Set(["Fields", "XFA", "CO", "SigFlags"]));
    else {
      const need = f.lookup(N("NeedAppearances"));
      if (need instanceof PDFBool && need.asBoolean()) form.set(N("NeedAppearances"), need);
      const more = f.lookup(N("DR")), dr = form.lookup(N("DR"));
      if (more instanceof PDFDict && !(dr instanceof PDFDict)) form.set(N("DR"), s.copy(more));
      else if (more instanceof PDFDict) for (const [k] of more.entries()) {
        const kind = more.lookup(k), have = dr.lookup(k);
        if (!have) dr.set(k, s.copy(kind));
        else if (kind instanceof PDFDict && have instanceof PDFDict) for (const [name, v] of kind.entries()) if (!have.has(name)) have.set(name, s.copy(v));
      }
    }
  }
  if (form) { form.set(N("Fields"), c.obj(fields)); out.catalog.set(N("AcroForm"), c.register(form)); }

  // ── Layers: without this list a hidden one would show ────────
  let layers = null;
  for (const s of sources.values()) {
    const o = s.doc.catalog.lookup(N("OCProperties"));
    if (!(o instanceof PDFDict)) continue;
    const mine = s.dict(o);
    if (!layers) { layers = mine; continue; }
    const join = (a, b, key) => { const x = a.lookup(N(key)), y = b.lookup(N(key)); if (y instanceof PDFArray) { if (x instanceof PDFArray) y.asArray().forEach((v) => x.push(v)); else a.set(N(key), y); } };
    join(layers, mine, "OCGs");
    const a = layers.lookup(N("D")), b = mine.lookup(N("D"));
    if (a instanceof PDFDict && b instanceof PDFDict) for (const k of ["ON", "OFF", "Order", "Locked", "AS", "RBGroups"]) join(a, b, k);
  }
  if (layers) out.catalog.set(N("OCProperties"), layers);

  // ── Bookmarks ────────────────────────────────────────────────
  const kept = (s, list) => list.flatMap((it) => {
    const kids = kept(s, it.kids), dest = it.ref ? s.goto(it) : null;
    if (!dest && !kids.length) return [];
    const [ref, ...rest] = dest ? dest.asArray() : [kids[0].ref, ...kids[0].rest];
    return [{ ...it, ref, rest, kids }];
  });
  const marks = [];
  for (const s of sources.values()) {
    const own = kept(s, await readOutline(s.doc)), chapter = chapters?.find(([d]) => d === s.doc);
    if (chapter) marks.push({ title: chapter[1], ref: s.wanted.values().next().value, rest: [], kids: own, open: false }); else marks.push(...own);
  }
  if (marks.length) await writeOutline(out, marks);

  // ── The rest of the document ─────────────────────────────────
  if (sources.size === 1) {
    const [s] = sources.values(), info = s.doc.context.lookup(s.doc.context.trailerInfo.Info);
    if (info instanceof PDFDict) c.trailerInfo.Info = c.register(s.dict(info, new Set(["Producer", "ModDate"])));
    const cat = s.doc.catalog;
    for (const k of ["Lang", "PageLayout"]) if (cat.has(N(k))) out.catalog.set(N(k), s.copy(cat.lookup(N(k))));
    if (whole) {
      const files = cat.lookup(N("Names")), tree = files instanceof PDFDict && files.get(N("EmbeddedFiles"));
      if (tree) out.catalog.set(N("Names"), c.obj({ EmbeddedFiles: s.copy(tree) }));
      if (cat.has(N("AF"))) out.catalog.set(N("AF"), s.copy(cat.get(N("AF"))));
    }
  }
  if (root.Count().asNumber() !== parts.length) root.set(N("Count"), PDFNumber.of(parts.length));
  return out;
}

/** Some pages of one document, in the order given. */
export const pick = (doc, list, options) => assemble(list.map((at) => ({ doc, at })), options);

/** Takes the form out of a document, its fields have to be gone from the pages already. */
export async function dropForm(doc) {
  const { PDFName } = await import("@cantoo/pdf-lib");
  doc.catalog.delete(PDFName.of("AcroForm"));
  doc.formCache.invalidate(); // or saving would look after the fields that are gone
}

/** Takes everything out of a document that nothing points at any more, so that what was removed is really gone. */
export async function sweep(doc) {
  const { PDFRef, PDFDict, PDFArray, PDFStream, PDFPageLeaf, PDFNull } = await import("@cantoo/pdf-lib"), c = doc.context;
  const pages = new Set(doc.getPages().map((p) => p.ref)), used = new Set();
  const { Root, Info, Encrypt } = c.trailerInfo, todo = [Root, Info, Encrypt].filter(Boolean);
  const seen = new Set();
  while (todo.length) {
    const o = todo.pop();
    if (o instanceof PDFRef) { if (!used.has(o)) { used.add(o); const v = c.lookup(o); if (v) todo.push(v); } continue; }
    const box = o instanceof PDFStream ? o.dict : o;
    if (!(box instanceof PDFDict || box instanceof PDFArray) || seen.has(box)) continue;
    seen.add(box);
    const list = box instanceof PDFDict ? box.entries() : box.asArray().map((v, i) => [i, v]);
    for (const [k, v] of list) {
      if (v instanceof PDFRef && !pages.has(v) && c.lookup(v) instanceof PDFPageLeaf) { box.set(k, PDFNull); continue; }
      todo.push(v);
    }
  }
  for (const [ref] of c.enumerateIndirectObjects()) if (!used.has(ref)) c.delete(ref);
  return doc;
}
