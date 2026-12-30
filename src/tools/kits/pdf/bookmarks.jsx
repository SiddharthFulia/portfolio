// The bookmarks of a PDF as lines that can be written: "Title | page", pushed in
// by two spaces for each level.
import { useEffect, useRef, useState } from "react";
import { Heading, ListTree } from "lucide-react";
import { Button } from "../../../components/ui";
import { baseName } from "../../parts/files";
import Note, { saying } from "../../parts/Note";
import { openPdf, readPdf, savePdf } from "../../parts/pdf";
import { problem } from "../../problem";
import { readOutline, writeOutline } from "./assemble";
import { blocksOf, linesOf, readLines } from "./lines";
import { small } from "./marks";
import PagePicker from "./PagePicker";
import { nest } from "./typeset";

const keyOf = (f) => `${f.name}|${f.size}|${f.lastModified}`;
const clean = (s) => s.replace(/\s+/g, " ").trim();
export const asLines = (list, depth = 0) => list.flatMap((b) => [`${"  ".repeat(depth)}${clean(b.title)} | ${b.page + 1}`, ...asLines(b.kids, depth + 1)]);

/** The lines as [{ title, page, level }], page from 0. */
export function readBookmarks(text, pages) {
  const out = [];
  text.replace(/\t/g, "  ").split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const m = /^(\s*)(.*?)\s*\|\s*(\d+)\s*$/.exec(line);
    if (!m || !m[2]) problem(`Line ${i + 1} needs a title and a page. Write it like: Chapter 1 | 5`);
    const page = Number(m[3]) - 1;
    if (page < 0 || page >= pages) problem(`Line ${i + 1} leads to page ${m[3]}, but there ${pages === 1 ? "is only 1 page" : `are ${pages} pages`}.`);
    out.push({ title: m[2], page, level: Math.floor(m[1].length / 2) + 1 });
  });
  return out;
}

function Stage({ files, values, set }) {
  const [file] = files, key = keyOf(file), [error, setError] = useState(null), [said, say] = useState(null), pdf = useRef(null);
  useEffect(() => {
    let here = true;
    setError(null); say(null);
    if (values.of !== key) openPdf(file).then(readOutline).then((o) => { if (!here) return; const lines = asLines(o.filter((b) => b.page >= 0 || b.kids.length)).join("\n"); set({ lines, was: lines, of: key }); say(lines ? null : "There are no bookmarks yet. Tap a page to add one, or take the headings."); }).catch((e) => here && setError(e));
    return () => { here = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => { pdf.current?.then((p) => p.destroy()).catch(() => {}); pdf.current = null; }, [key]);
  const add = async (i) => {
    pdf.current ??= readPdf(file);
    const lines = await linesOf(await pdf.current, i), biggest = Math.max(0, ...lines.map((l) => l.size)), title = clean(lines.find((l) => l.size > biggest * 0.95)?.text ?? "").slice(0, 80) || `Page ${i + 1}`;
    const rows = (latest.current ?? "").split("\n").filter((l) => l.trim()), at = rows.findIndex((l) => Number(/\|\s*(\d+)\s*$/.exec(l)?.[1]) > i + 1), row = `${title.replaceAll("|", "/")} | ${i + 1}`;
    rows.splice(at < 0 ? rows.length : at, 0, row);
    set({ lines: rows.join("\n") }); say(`Added "${title}".`);
  };
  const latest = useRef(values.lines); latest.current = values.lines;
  const headings = async () => {
    say("Looking for headings...");
    try {
      const heads = blocksOf(await readLines(file, { fonts: true })).filter((b) => b.kind === "h");
      if (heads.length) set({ lines: heads.map((h) => `${"  ".repeat(h.level - 1)}${clean(h.text).replaceAll("|", "/")} | ${h.page}`).join("\n") });
      say(heads.length ? `Found ${heads.length} ${heads.length === 1 ? "heading" : "headings"} by the size of the letters. Look through them.` : "I found no headings: all letters have the same size, or the pages are pictures.");
    } catch (e) { say(null); setError(e); }
  };
  if (error) return <Note kind="error">{saying(error)}</Note>;
  return (
    <>
      <div className="pf-tools">
        <Button variant="secondary" onClick={headings} icon={<Heading size={17} aria-hidden />}>Take the headings</Button>
        <Button variant="subtle" disabled={values.lines === values.was} onClick={() => set({ lines: values.was })} icon={<ListTree size={17} aria-hidden />}>As in the file</Button>
      </div>
      {said && <Note className="mt-3">{said}</Note>}
      <PagePicker files={files} values={values} set={set} hint="Tap a page to add a bookmark for it." tap={{ on: (_, i) => { add(i); return {}; } }}
        look={(v, i) => { const n = (v.lines ?? "").split("\n").filter((l) => Number(/\|\s*(\d+)\s*$/.exec(l)?.[1]) === i + 1).length; return n ? { tone: "keep", tag: n === 1 ? "marked" : `${n} marks` } : {}; }} />
    </>
  );
}

export const pdfBookmarks = {
  kind: "files", saving: false, auto: small, accept: ".pdf,application/pdf", title: "Drop a PDF here", verb: "Save the bookmarks", Stage,
  nothing: "Change the lines, the new file appears here.",
  fields: [{ id: "lines", label: "Bookmarks", type: "area", rows: 12, placeholder: "Chapter 1 | 1\n  A part of it | 3\nChapter 2 | 9", hint: "Title, a line like this |, and the page. Two spaces in front put it below the one before." }],
  async run([file], { lines = "", was = "", of }) {
    if (of !== keyOf(file) || lines.trim() === was.trim()) return null;
    const doc = await openPdf(file), pages = doc.getPages(), list = readBookmarks(lines, pages.length), old = new Map();
    // one that stays keeps its exact place on the page, its colour and its style
    const walk = (l) => l.forEach((b) => { old.set(`${clean(b.title)}|${b.page}`, b); walk(b.kids); });
    walk(await readOutline(doc));
    await writeOutline(doc, nest(list.map(({ title, page, level }) => { const o = old.get(`${title}|${page}`); return { level, title, ref: pages[page].ref, rest: o?.rest, style: o?.style, color: o?.color }; })));
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-bookmarks.pdf`, note: list.length ? `${list.length} ${list.length === 1 ? "bookmark" : "bookmarks"}` : "All bookmarks are gone" };
  },
};
