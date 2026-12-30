// The bytes of a file of any size. Only the part that can be seen is read.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "../../../components/ui";
import DropZone from "../../parts/DropZone";
import { sizeOf } from "../../parts/files.js";
import Note, { saying } from "../../parts/Note";
import { problem } from "../../problem.js";
import { hex } from "./hashes.js";
import { lookAtFile } from "./types.js";
import "./privacy.css";

const ROW = 28, TALLEST = 8_000_000, PAGE = 1 << 16; // browsers stop at about 16 million pixels
const SAMPLE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 8, 0, 0, 0, 8, 8, 2, 0, 0, 0, 0x4b, 0x6d, 0x29, 0xdc, ...new TextEncoder().encode("\0\0\0\u001ctEXtTitle\0Grüße, 世界. An example.")]);
const show = (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : "·");

/** Where a pattern begins, from `from` on, or before it when going back. Reads in slices. */
export async function findBytes(file, want, from, back = false, signal = {}) {
  const step = 4 << 20, m = want.length;
  const inside = (hay, lo, hi) => { if (back) { for (let i = Math.min(hi, hay.length - m); i >= lo; i--) { let k = 0; while (k < m && hay[i + k] === want[k]) k++; if (k === m) return i; } return -1; } for (let i = hay.indexOf(want[0], lo); i >= 0 && i <= hi && i + m <= hay.length; i = hay.indexOf(want[0], i + 1)) { let k = 1; while (k < m && hay[i + k] === want[k]) k++; if (k === m) return i; } return -1; };
  if (!back) for (let at = from; at < file.size && !signal.stop; at += step) { const b = new Uint8Array(await file.slice(at, at + step + m - 1).arrayBuffer()), i = inside(b, 0, step - 1); if (i >= 0) return at + i; }
  else for (let end = from; end > 0 && !signal.stop; end -= step) { const at = Math.max(0, end - step), b = new Uint8Array(await file.slice(at, end + m - 1).arrayBuffer()), i = inside(b, 0, end - at - 1); if (i >= 0) return at + i; }
  return -1;
}
/** "ff d8" or 0xffd8 are bytes, everything else is text. */
export function patternOf(text, as) {
  if (!text) return problem("Type what you look for.");
  if (as === "text") return new TextEncoder().encode(text);
  const t = text.replace(/0x|[\s,]/gi, "");
  if (!t || /[^0-9a-f]/i.test(t) || t.length % 2) problem("Bytes are written as pairs of 0 to 9 and a to f, such as ff d8 ff.");
  return Uint8Array.from(t.match(/../g), (x) => parseInt(x, 16));
}

function Values({ bytes, at }) {
  const d = new Uint8Array(8); d.set(bytes.subarray(0, 8)); const v = new DataView(d.buffer), n = bytes.length, num = (x) => x.toLocaleString("en-US");
  let sign = ""; for (let k = 1; k <= Math.min(4, n); k++) { try { sign = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes.subarray(0, k)); break; } catch { /* longer */ } }
  const time = v.getUint32(0, true), rows = [["Position", `${num(at)} (0x${at.toString(16)})`], ["Bits", d[0].toString(2).padStart(8, "0")], ["8 bits", d[0] > 127 ? `${d[0]} or ${v.getInt8(0)}` : String(d[0])], ["Letter", sign.trim() ? sign : "none"]];
  if (n >= 2) rows.push(["16 bits", `${num(v.getUint16(0, true))}, other way round ${num(v.getUint16(0))}`]);
  if (n >= 4) rows.push(["32 bits", `${num(v.getUint32(0, true))}, other way round ${num(v.getUint32(0))}`], ["Decimal, 32 bits", String(Number(v.getFloat32(0, true).toPrecision(7)))]);
  if (n >= 4 && time > 3e8 && time < 4e9) rows.push(["As a time", `${new Date(time * 1000).toISOString().replace("T", " ").slice(0, 19)} UTC`]);
  if (n >= 8) rows.push(["64 bits", num(v.getBigUint64(0, true))], ["Decimal, 64 bits", String(v.getFloat64(0, true))]);
  return <dl className="dt-values">{rows.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>;
}

function Page({ work }) {
  const file = work.files[0], blob = useMemo(() => file ?? new Blob([SAMPLE]), [file]);
  const box = useRef(null), pages = useRef(new Map()), search = useRef({});
  const [wide, setWide] = useState(16), [view, setView] = useState({ top: 0, tall: 560 }), [, again] = useState(0), [picked, setPicked] = useState([0, 1]), [error, setError] = useState(null), [busy, setBusy] = useState(false), [kind, setKind] = useState("");
  const rows = Math.max(1, Math.ceil(blob.size / wide)), high = Math.min(rows * ROW, TALLEST), real = rows * ROW;
  useLayoutEffect(() => { const el = box.current, see = () => { setWide(el.clientWidth < 560 ? 8 : 16); setView({ top: el.scrollTop, tall: el.clientHeight }); }; see(); const o = new ResizeObserver(see); o.observe(el); return () => o.disconnect(); }, []);
  useEffect(() => { setPicked([0, 1]); setError(null); if (box.current) box.current.scrollTop = 0; again((n) => n + 1); let here = true; blob.slice(0, 33000).arrayBuffer().then((b) => here && setKind(lookAtFile(new Uint8Array(b), { size: blob.size }).what)); return () => { here = false; }; }, [blob]);
  // on a very long file the bar moves many rows at once
  const first = Math.max(0, Math.min(rows - 1, Math.floor((high === real ? view.top : (view.top / Math.max(1, high - view.tall)) * (real - view.tall)) / ROW))), seen = Math.min(rows - first, Math.ceil(view.tall / ROW) + 1);
  // what was read belongs to one file
  if (pages.current.of !== blob) pages.current = Object.assign(new Map(), { of: blob });
  const read = useCallback((at) => { const p = Math.floor(at / PAGE), have = pages.current.get(p); if (have === undefined) { pages.current.set(p, null); if (pages.current.size > 60) pages.current.delete(pages.current.keys().next().value); const mine = pages.current; blob.slice(p * PAGE, (p + 1) * PAGE).arrayBuffer().then((b) => { mine.set(p, new Uint8Array(b)); again((n) => n + 1); }, setError); } return have ?? null; }, [blob]);
  const byte = (i) => { const p = read(i); return p?.[i % PAGE] ?? -1; };
  const go = (at, long = 1) => { setPicked([at, long]); const row = Math.floor(at / wide), y = Math.max(0, row - 4) * ROW; box.current.scrollTop = high === real ? y : (y / (real - view.tall)) * (high - view.tall); };
  const { find = "", as = "text", jump = "" } = work.state;
  const seek = async (back) => {
    setError(null); search.current.stop = true; const me = (search.current = {}); setBusy(true);
    try {
      const want = patternOf(find, as); let at = await findBytes(blob, want, back ? picked[0] : picked[0] + (picked[1] > 1 || picked[0] ? 1 : 0), back, me);
      if (at < 0 && !me.stop) at = await findBytes(blob, want, back ? blob.size : 0, back, me);
      if (!me.stop) { if (at < 0) problem("This is nowhere in the file."); go(at, want.length); }
    } catch (e) { setError(e); }
    if (search.current === me) setBusy(false);
  };
  const jumpTo = () => { setError(null); try { const n = /^\s*0x[0-9a-f]+\s*$/i.test(jump) ? parseInt(jump, 16) : Number(jump.replace(/[\s,]/g, "")); if (!jump.trim() || !Number.isInteger(n) || n < 0 || n >= blob.size) problem(`Type a position from 0 to ${(blob.size - 1).toLocaleString("en-US")}, or one such as 0x1f.`); go(n); } catch (e) { setError(e); } };
  const keys = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: wide, ArrowUp: -wide }[e.key]; if (!d) return; e.preventDefault(); const to = picked[0] + d; if (to < 0 || to >= blob.size) return; const row = Math.floor(to / wide); if (row < first || row >= first + seen - 2) go(to); else setPicked([to, 1]); };
  const long = Math.max(4, (blob.size - 1).toString(16).length), at = picked[0], some = new Uint8Array(Array.from({ length: Math.min(8, blob.size - at) }, (_, i) => Math.max(0, byte(at + i))));
  const press = (e) => { const i = e.target.dataset?.i; if (i !== undefined) setPicked([Number(i), 1]); };
  return (
    <div className="grid gap-4">
      <div className="tl-panel">
        <div className="dt-hexbar">
          <DropZone small accept="" open={(l) => work.setFiles(l)} title={file ? "Another file" : "Open a file of any size"} note="" />
          <p className="tl-hint">{file ? <b className="dt-break text-ink-1">{file.name}: </b> : "An example, the beginning of a picture: "}{sizeOf(blob.size)}{kind ? `, ${kind}` : ""}</p>
        </div>
      </div>
      <div className="dt-hexside">
        <div className="tl-panel min-w-0">
          <form className="dt-find" onSubmit={(e) => { e.preventDefault(); seek(false); }}>
            <input className="tl-input" value={find} onChange={(e) => work.set({ find: e.target.value })} placeholder={as === "text" ? "Find a text" : "ff d8 ff"} aria-label="Find" autoComplete="off" spellCheck={false} autoCapitalize="off" />
            <select className="tl-input tl-select" aria-label="Look for" value={as} onChange={(e) => work.set({ as: e.target.value })}><option value="text">Text</option><option value="hex">Bytes</option></select>
            <Button variant="ghost" htmlType="submit" disabled={busy} aria-label="Next place" icon={<ArrowDown size={16} aria-hidden />} />
            <Button variant="ghost" disabled={busy} onClick={() => seek(true)} aria-label="Place before" icon={<ArrowUp size={16} aria-hidden />} />
          </form>
          {busy && <p className="tl-hint mt-2" role="status">Searching…</p>}
          {error && <Note className="mt-3" kind="error">{saying(error)}</Note>}
          <div ref={box} className="dt-hex mt-3" role="group" aria-label="Bytes. Move with the arrow keys." tabIndex={0} onScroll={(e) => setView({ top: e.currentTarget.scrollTop, tall: e.currentTarget.clientHeight })} onKeyDown={keys} onClick={press} style={{ "--n": wide }}>
            <div style={{ height: high }}>
              <div className="dt-hex-rows" style={{ transform: `translateY(${high === real ? first * ROW : view.top}px)` }}>
                {Array.from({ length: seen }, (_, r) => {
                  const from = (first + r) * wide, n = Math.min(wide, blob.size - from), on = (i) => i >= at && i < at + picked[1];
                  return (
                    <div key={from} className="dt-hex-row">
                      <span className="dt-hex-at">{from.toString(16).padStart(long, "0")}</span>
                      <span className="dt-hex-b">{Array.from({ length: n }, (_, k) => { const b = byte(from + k); return <i key={k} data-i={from + k} data-on={on(from + k) || undefined} data-k={b < 0 ? undefined : b === 0 ? "0" : b < 32 || b === 127 ? "c" : b < 127 ? "t" : "x"}>{b < 0 ? "  " : hex([b])}</i>; })}</span>
                      <span className="dt-hex-t">{Array.from({ length: n }, (_, k) => { const b = byte(from + k); return <i key={k} data-i={from + k} data-on={on(from + k) || undefined} data-k={b >= 32 && b < 127 ? "t" : "c"}>{b < 0 ? " " : show(b)}</i>; })}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="tl-panel">
          <h2 className="tl-label mb-2">From this byte on</h2>
          <Values bytes={some} at={at} />
          <form className="dt-find mt-4" onSubmit={(e) => { e.preventDefault(); jumpTo(); }}>
            <input className="tl-input" value={jump} onChange={(e) => work.set({ jump: e.target.value })} placeholder="Go to 0x1f" aria-label="Go to position" autoComplete="off" />
            <Button variant="ghost" htmlType="submit">Go</Button>
          </form>
        </div>
      </div>
    </div>
  );
}
export const hexViewer = { kind: "page", start: { find: "", as: "text", jump: "" }, Page };
