// What the three recorders share: running, pausing, the list of recordings.
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AudioLines, Download, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { saveBlob } from "../../parts/actions";
import { baseName, extOf, sizeOf } from "../../parts/files.js";
import useUrl from "../../parts/useUrl";
import { putFiles, putWork, setCurrent } from "../../work/device";
import { handOver } from "../../handoff.js";
import { notice } from "../../../lib/notice";
import { saying } from "../../parts/Note";
import { openSound, saveSound } from "./sound.js";

// avc3 before avc1: when a window gets another size, or a phone is turned, an avc1 film stops playing at that point
export const FILM_TYPES = ["video/mp4;codecs=avc3.42E01E,mp4a.40.2", "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
export const SOUND_TYPES = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm", "audio/mp4"];
const fits = (list) => list.find((t) => MediaRecorder.isTypeSupported(t));

/** Some players know only avc1. A film that kept its size is one in all but its name, which stands twice at the start of the file. */
async function plainName(blob) {
  const head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer());
  head.forEach((b, i) => { if (b === 0x61 && head[i + 1] === 0x76 && head[i + 2] === 0x63 && head[i + 3] === 0x33) head[i + 3] = 0x31; });
  return new Blob([head, blob.slice(4096)], { type: blob.type });
}
/** Firefox leaves the length of a WebM film at nought, and then no player can jump in it. */
async function withLength(blob, seconds) {
  const head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer()), at = head.findIndex((b, i) => b === 0x44 && head[i + 1] === 0x89 && head[i + 2] === 0x88);
  if (at < 0 || at + 11 > head.length || new DataView(head.buffer).getFloat64(at + 3)) return blob;
  new DataView(head.buffer).setFloat64(at + 3, seconds * 1000);
  return new Blob([head, blob.slice(4096)], { type: blob.type });
}
/** state: idle, running, paused. seconds counts only what was recorded. done(blob, seconds, ending, left) gets the recording; left says that the tool was closed in the middle of it. */
export function useRecorder(done) {
  const [state, setState] = useState("idle"), [seconds, setSeconds] = useState(0), r = useRef(null), finish = useRef(done);
  finish.current = done;
  const time = () => { const s = r.current; return s ? s.before + (s.from ? (performance.now() - s.from) / 1000 : 0) : 0; };
  useEffect(() => { if (state !== "running") return undefined; const id = setInterval(() => setSeconds(time()), 200); return () => clearInterval(id); }, [state]);
  const start = useCallback((stream, types, bits) => {
    // without a sound track no sound may be asked for: Firefox would wait for one and record nothing
    const type = fits(stream.getAudioTracks().length ? types : types.map((t) => t.replace(/,(mp4a\.40\.2|opus)$/, ""))), rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), ...(bits ? { videoBitsPerSecond: bits } : {}) }), parts = [], s = { rec, before: 0, from: performance.now(), gone: false };
    const track = stream.getVideoTracks()[0], sizes = new Set(), look = () => { const { width, height } = track?.getSettings() ?? {}; if (width) sizes.add(`${width}x${height}`); }, watch = track && setInterval(look, 400);
    look();
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = async () => {
      look(); clearInterval(watch);
      const long = time(); r.current = null; if (!s.gone) { setState("idle"); setSeconds(0); } const kind = (rec.mimeType || type || "").split(";")[0]; if (!parts.length) return;
      const film = new Blob(parts, { type: kind });
      finish.current(kind.endsWith("webm") ? await withLength(film, long) : sizes.size === 1 && kind === "video/mp4" ? await plainName(film) : film, long, kind.includes("mp4") ? (kind.startsWith("audio") ? "m4a" : "mp4") : kind.includes("ogg") ? "ogg" : "webm", s.gone);
    };
    rec.onstart = () => { if (s.from && !s.before) s.from = performance.now(); }; // some browsers need a moment before the first picture
    rec.start(1000); r.current = s; setSeconds(0); setState("running");
  }, []);
  const stop = useCallback(() => { const s = r.current; if (s && s.rec.state !== "inactive") { if (s.from) { s.before += (performance.now() - s.from) / 1000; s.from = 0; } s.rec.stop(); } }, []);
  const pause = useCallback(() => { const s = r.current; if (!s) return; if (s.from) { s.rec.pause(); s.before += (performance.now() - s.from) / 1000; s.from = 0; setSeconds(s.before); setState("paused"); } else { s.rec.resume(); s.from = performance.now(); setState("running"); } }, []);
  useEffect(() => () => { const s = r.current; if (s) { s.gone = true; if (s.rec.state !== "inactive") s.rec.stop(); } }, []);
  useEffect(() => { // the page itself is about to close: the browser asks first
    if (state === "idle") return undefined;
    const ask = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [state]);
  return { state, seconds, start, stop, pause };
}
/** The tool was left while it recorded. What there is goes where the tool goes on next time. */
export async function keepAnyway(slug, name, work, file) {
  const files = [...work.files, file];
  if (!(await putFiles(work.id, files))) { saveBlob(file, file.name); notice.info(`You left while recording. It is too large to keep here, so ${file.name} was downloaded.`); return; }
  await putWork({ id: work.id, tool: slug, title: file.name, data: work.state, updatedAt: Date.now(), hasFiles: true });
  setCurrent(slug, work.id);
  notice.info(`You left while recording. What there was is kept in the ${name}.`);
}
/** "Voice 2026-01-31 14.05" */
export const stamp = (what, d = new Date()) => { const two = (n) => String(n).padStart(2, "0"); return `${what} ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}`; };

function Recording({ file, onRemove }) {
  const url = useUrl(file), go = useNavigate(), film = file.type.startsWith("video/"), [busy, setBusy] = useState("");
  const as = (kind) => async () => { setBusy(kind); try { const f = await saveSound(await openSound(file), kind, baseName(file.name)); saveBlob(f.blob, f.name); } catch (e) { notice.error(saying(e)); } setBusy(""); };
  const ending = extOf(file.name).toUpperCase();
  return (
    <li className="tl-result">
      {film && <video src={url} controls playsInline preload="metadata" className="tl-result-pic" />}
      <div className="tl-result-line">
        <span className="min-w-0 flex-1"><span className="tl-file-name">{file.name}</span><span className="tl-hint">{sizeOf(file.size)}</span></span>
        <Button variant="primary" onClick={() => saveBlob(file, file.name)} icon={<Download size={16} aria-hidden />}>{ending}</Button>
        {!film && <Button variant="secondary" loading={busy === "wav"} onClick={as("wav")}>WAV</Button>}
        {!film && <Button variant="secondary" onClick={() => { handOver([file]); go("/tools/sound-editor"); }} icon={<AudioLines size={16} aria-hidden />}>Edit</Button>}
        <Button variant="subtle" onClick={onRemove} icon={<X size={16} aria-hidden />} aria-label={`Remove ${file.name}`} />
      </div>
      {!film && <audio src={url} controls className="w-full" />}
    </li>
  );
}
export function Recordings({ work, empty }) {
  const { files, setFiles } = work;
  if (!files.length) return <div className="tl-panel" data-empty><p className="tl-nothing">{empty}</p></div>;
  return (
    <div className="tl-panel">
      <ul className="tl-results">{files.map((f, i) => <Recording key={`${f.name}${f.size}`} file={f} onRemove={() => setFiles(files.filter((_, k) => k !== i))} />)}</ul>
      {work.tooBig && <p className="tl-hint mt-4">Together these are too large to be kept in the browser. Save them before you close the page.</p>}
    </div>
  );
}
