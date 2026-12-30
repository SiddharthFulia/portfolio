// Drawings beside the answers of the tools for files: prints to scale, the sizes in an icon, what was taken out.
import { useMemo } from "react";
import { ShieldCheck } from "lucide-react";
import useUrl from "../../parts/useUrl";
import "./image.css";

const cm = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });

// ── Papers inside each other, all to the same scale ──
const SHEETS = [["A0", 118.9, 84.1], ["A1", 84.1, 59.4], ["50 × 70 cm", 70, 50], ["A3", 42, 29.7], ["A4", 29.7, 21], ["10 × 15 cm", 15.24, 10.16]];
const SHARP = [[200, 3, "Sharp in the hand"], [140, 2, "Fine on a wall"], [90, 1, "Only from far away"], [0, 0, "Blurred"]];
const levelOf = (dpi) => SHARP.find(([n]) => dpi >= n)[1];
/** `print`: { w, h, name } in cm. `pixels`: [w, h] of a picture, then every paper is coloured by how it would look. */
export function Papers({ print, pixels }) {
  const lying = print.w >= print.h, list = SHEETS.map(([name, l, s]) => ({ name, w: lying ? l : s, h: lying ? s : l }));
  // papers much larger than the print would only make it tiny
  const near = list.filter((p, i) => pixels || i >= list.length - 2 || p.w * p.h < print.w * print.h * 9), W = Math.max(print.w, ...near.map((p) => p.w)), H = Math.max(print.h, ...near.map((p) => p.h));
  const dots = (p) => pixels && Math.min(Math.max(...pixels) / (Math.max(p.w, p.h) / 2.54), Math.min(...pixels) / (Math.min(p.w, p.h) / 2.54));
  const box = (p) => ({ width: `${(100 * p.w) / W}%`, height: `${(100 * p.h) / H}%` });
  return (
    <figure className="im-papers">
      <div style={{ aspectRatio: `${W} / ${H}`, maxWidth: `calc(24rem * ${(W / H).toFixed(4)})` }} role="img" aria-label={`Your print of ${cm(print.w)} × ${cm(print.h)} cm beside sheets of paper`}>
        {near.map((p) => <span key={p.name} style={box(p)} data-level={pixels ? levelOf(dots(p)) : undefined}><b>{p.name}</b></span>)}
        <i style={box(print)} />
      </div>
      <figcaption><span><i data-print />{print.name}</span>{pixels && SHARP.slice(0, 3).map(([, n, words]) => <span key={n}><i data-level={n} />{words}</span>)}</figcaption>
    </figure>
  );
}

// ── The same pixels as two prints ──
/** was: dots per inch in the file before, or nothing; now: after. */
export function TwoPrints({ file, w, h, was, now }) {
  const url = useUrl(file), size = (dpi) => ({ w: (w / dpi) * 2.54, h: (h / dpi) * 2.54 }), old = size(was || 72), fresh = size(now), A4 = w >= h ? { w: 29.7, h: 21 } : { w: 21, h: 29.7 };
  const all = [old, fresh, A4], across = all.reduce((n, p) => n + p.w, 0), high = Math.max(...all.map((p) => p.h)), share = (p) => ({ flexBasis: `${(100 * p.w) / across}%`, "--shape": p.w / p.h });
  return (
    <div className="im-prints">
      <div aria-hidden style={{ maxWidth: `calc(15rem * ${(across / high).toFixed(4)})` }}>
        <figure style={share(old)}><img src={url} alt="" /><figcaption>Before</figcaption></figure>
        <figure style={share(fresh)} data-now><img src={url} alt="" /><figcaption>Now</figcaption></figure>
        <figure style={share(A4)}><i /><figcaption>A4</figcaption></figure>
      </div>
      <dl className="tl-stats">
        <div><dt>{was ? `Before, ${Math.round(was)} dpi` : "Before, nothing written"}</dt><dd>{`${cm(old.w)} × ${cm(old.h)} cm`}</dd>{!was && <dd className="tl-hint">Many programs then take 72 dpi.</dd>}</div>
        <div><dt>{`Now, ${now} dpi`}</dt><dd>{`${cm(fresh.w)} × ${cm(fresh.h)} cm`}</dd></div>
      </dl>
    </div>
  );
}

// ── The pictures inside an icon file, at their real size ──
const PLACES = { 16: "Tab, title bar", 32: "Taskbar", 48: "Desktop", 256: "Large icons" };
function One({ size, png }) {
  const blob = useMemo(() => new Blob([png], { type: "image/png" }), [png]), url = useUrl(blob);
  return <figure><img src={url} width={size} height={size} alt={`The icon with ${size} pixels`} /><figcaption><b>{`${size} px`}</b>{PLACES[size]}</figcaption></figure>;
}
export const IconSizes = ({ list }) => <div className="im-icons">{[...list].sort((a, b) => b.size - a.size).map((p) => <One key={p.size} {...p} />)}</div>;

// ── What is gone ──
const MOST = 7;
export function Gone({ blob, rows }) {
  const url = useUrl(blob);
  return (
    <div className="im-gone">
      <img src={url} alt="Your picture, unchanged" />
      {rows.length > 0 ? (
        <div>
          <p><ShieldCheck size={18} aria-hidden />No longer in the file</p>
          <ul>{rows.slice(0, MOST).map(([k, v], i) => <li key={`${k}${i}`}><span>{k}</span><del>{v}</del></li>)}</ul>
          {rows.length > MOST && <p className="tl-hint">{`And ${rows.length - MOST} more.`}</p>}
        </div>
      ) : <p>There was nothing in this file that says anything about you.</p>}
    </div>
  );
}
