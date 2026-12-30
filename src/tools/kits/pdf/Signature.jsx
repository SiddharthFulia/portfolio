// Making a signature: drawn with a finger, written with the keyboard, or from a
// photo of one on paper. The result is a picture that is see-through around it.
import { useEffect, useRef, useState } from "react";
import { Eraser, Image as Picture, Check } from "lucide-react";
import { Button } from "../../../components/ui";
import Note, { saying } from "../../parts/Note";
import { canvas, decode } from "../../parts/pictures";
import { problem } from "../../problem";

const INKS = [["#14213d", "Blue black"], ["#1d3fae", "Blue"], ["#111111", "Black"]];
const HANDS = [["italic 400", '"Segoe Script", "Snell Roundhand", "Bradley Hand", "Dancing Script", cursive'], ["400", '"Brush Script MT", "Lucida Handwriting", "Apple Chancery", "Dancing Script", cursive'], ["italic 400", '"Instrument Serif", "Times New Roman", serif']];

/** Without the empty space around it. */
function trim(c) {
  const { data, width: w, height: h } = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
  let l = w, t = h, r = -1, b = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 12) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  if (r < 0) return null;
  const pad = 6, out = canvas(r - l + 1 + 2 * pad, b - t + 1 + 2 * pad);
  out.getContext("2d").drawImage(c, pad - l, pad - t);
  return { src: out.toDataURL("image/png"), ratio: out.width / out.height };
}
function written(name, [style, family], ink) {
  const c = canvas(1500, 420), x = c.getContext("2d");
  let size = 200;
  x.font = `${style} ${size}px ${family}`;
  size *= Math.min(1, 1380 / Math.max(1, x.measureText(name).width));
  x.font = `${style} ${size}px ${family}`; x.fillStyle = ink; x.textBaseline = "middle"; x.fillText(name, 60, 210);
  return trim(c);
}
/** A photo of ink on paper: the paper goes away, the ink stays in one colour. */
async function fromPhoto(file, ink) {
  const pic = await decode(file), k = Math.min(1, 1400 / Math.max(pic.width, pic.height)), c = canvas(pic.width * k, pic.height * k), x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(pic, 0, 0, c.width, c.height);
  const image = x.getImageData(0, 0, c.width, c.height), d = image.data;
  let clear = 0;
  for (let p = 3; p < d.length; p += 4) if (d[p] < 40) clear += 1;
  if (clear < d.length / 4 * 0.1) { // not see-through yet
    const { cleanPaper } = await import("./photos"), rgb = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16));
    cleanPaper(c, 0.35);
    const e = x.getImageData(0, 0, c.width, c.height), q = e.data;
    let dark = 0;
    for (let p = 0; p < q.length; p += 4) { const l = (0.3 * q[p] + 0.59 * q[p + 1] + 0.11 * q[p + 2]) / 255, a = Math.min(1, Math.max(0, (0.86 - l) / 0.5)); dark += a; [q[p], q[p + 1], q[p + 2]] = rgb; q[p + 3] = a * 255; }
    if (dark > (q.length / 4) * 0.4) problem("I can't find a signature in this photo. Take it on white paper, in good light, close up.");
    x.putImageData(e, 0, 0);
  }
  return trim(c) ?? problem("There is no signature in this picture.");
}

function Pad({ ink, onChange }) {
  const ref = useRef(null), lines = useRef([]), old = useRef(ink);
  const paint = (x, line, color) => {
    x.strokeStyle = color; x.fillStyle = color; x.lineCap = "round"; x.lineJoin = "round";
    if (line.length === 1) { x.beginPath(); x.arc(line[0][0], line[0][1], line[0][2] / 2, 0, 7); x.fill(); return; }
    for (let i = 1; i < line.length; i++) { const [a, b, c] = [line[i - 2] ?? line[i - 1], line[i - 1], line[i]]; x.lineWidth = (b[2] + c[2]) / 2; x.beginPath(); x.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); x.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2); x.stroke(); }
  };
  const all = () => { const c = ref.current, x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); lines.current.forEach((l) => paint(x, l, ink)); };
  useEffect(() => { if (old.current !== ink) { old.current = ink; all(); onChange(lines.current.length ? trim(ref.current) : null); } });
  const press = (e) => {
    if (!e.isPrimary) return;
    e.preventDefault();
    const c = ref.current, r = c.getBoundingClientRect(), k = c.width / r.width, x = c.getContext("2d"), line = [];
    c.setPointerCapture(e.pointerId); lines.current.push(line);
    const put = (ev) => { const p = [(ev.clientX - r.left) * k, (ev.clientY - r.top) * k], q = line.at(-1), way = q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 0; if (q && way < 2) return; const want = ev.pointerType === "pen" && ev.pressure ? 4 + ev.pressure * 14 : Math.max(5, 14 - way * 0.16); line.push([...p, q ? q[2] * 0.7 + want * 0.3 : 9]); };
    put(e); paint(x, line, ink);
    const move = (ev) => { for (const s of ev.getCoalescedEvents?.() ?? [ev]) put(s); all(); };
    const up = () => { c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up); onChange(trim(c)); };
    c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  };
  return (
    <>
      <div className="pf-pad"><canvas ref={ref} width={1500} height={500} role="img" aria-label="Draw your signature here. With the keyboard, use Type it." onPointerDown={press} /></div>
      <Button variant="subtle" className="self-start !min-h-[44px]" onClick={() => { lines.current = []; all(); onChange(null); }} icon={<Eraser size={16} aria-hidden />}>Clear</Button>
    </>
  );
}

export default function Signature({ onDone, onCancel }) {
  const [how, setHow] = useState("draw"), [ink, setInk] = useState(INKS[0][0]), [name, setName] = useState(""), [hand, setHand] = useState(0), [got, setGot] = useState(null), [error, setError] = useState(null), photo = useRef(null), file = useRef(null);
  const typed = how === "type" && name.trim() ? HANDS.map((h) => written(name.trim(), h, ink)) : [];
  const result = how === "type" ? typed[hand] : got;
  const read = async (f, color = ink) => { if (!f) return; photo.current = f; setError(null); try { setGot(await fromPhoto(f, color)); } catch (e) { setGot(null); setError(e); } };
  return (
    <div className="flex flex-col gap-4">
      <div className="pf-tools" role="group" aria-label="How to make the signature">
        {[["draw", "Draw it"], ["type", "Type it"], ["photo", "From a photo"]].map(([id, label]) => <Button key={id} variant="secondary" aria-pressed={how === id} data-on={how === id || undefined} onClick={() => { setHow(id); setGot(null); setError(null); }}>{label}</Button>)}
        <span className="pf-inks ml-auto" role="group" aria-label="Colour of the ink">{INKS.map(([c, label]) => <Button variant="bare" key={c} aria-label={label} aria-pressed={ink === c} style={{ "--c": c }} onClick={() => { setInk(c); if (how === "photo") read(photo.current, c); }} />)}</span>
      </div>
      {how === "draw" && <Pad ink={ink} onChange={setGot} />}
      {how === "type" && (
        <>
          <div className="tl-field"><label className="tl-label" htmlFor="pf-name">Your name</label><input id="pf-name" className="tl-input" value={name} autoComplete="name" onChange={(e) => setName(e.target.value.slice(0, 60))} /></div>
          {typed.length > 0 && <div className="pf-hands">{typed.map((t, i) => t && <Button variant="bare" key={i} aria-pressed={i === hand} aria-label={`Handwriting ${i + 1}`} onClick={() => setHand(i)}><img src={t.src} alt="" /></Button>)}</div>}
        </>
      )}
      {how === "photo" && (
        <>
          <Button variant="secondary" className="self-start !min-h-[44px]" onClick={() => file.current.click()} icon={<Picture size={17} aria-hidden />}>{got ? "Another photo" : "Choose a photo"}</Button>
          <input ref={file} type="file" accept="image/*" hidden aria-label="A photo of your signature" onChange={(e) => { read(e.target.files[0]); e.target.value = ""; }} />
          {got ? <div className="pf-pad p-4"><img src={got.src} alt="Your signature" className="mx-auto max-h-32" /></div> : <p className="tl-hint">Sign on white paper and take a photo from close up. The paper is taken away.</p>}
          {error && <Note kind="error">{saying(error)}</Note>}
        </>
      )}
      <div className="tl-actions">
        <Button variant="primary" className="!min-h-[48px]" disabled={!result} onClick={() => onDone(result)} icon={<Check size={17} aria-hidden />}>Put it on the page</Button>
        {onCancel && <Button variant="ghost" className="!min-h-[48px]" onClick={onCancel}>Back to the page</Button>}
      </div>
    </div>
  );
}
