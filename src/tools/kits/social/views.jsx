// What the answers of the social tools draw. Fetched when it is first shown.
import { useEffect, useMemo, useState } from "react";
import { Check, Download, ExternalLink, Gift, Mail, MessageCircle, Trophy, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, saveBlob } from "../../parts/actions";
import { many } from "../text/units";
import "./social.css";

const share = (a) => Math.min(100, (100 * a.n) / a.limit);
export const Gauges = ({ all }) => (
  <ul className="tx-gauges">{all.map((a) => (
    <li key={a.id} data-state={a.left < 0 ? "over" : share(a) > 90 ? "near" : undefined}>
      <span className="tx-ring" aria-hidden style={{ "--part": `${share(a)}%` }} />
      <span className="min-w-0"><b>{a.network} <span>{a.what}</span></b>{a.hint && <small>{a.hint}</small>}</span>
      <span className="tx-left"><b>{many(Math.abs(a.left))}</b><small>{a.left < 0 ? "too many" : "left"} of {many(a.limit)}</small></span>
    </li>
  ))}</ul>
);

/** The posts of a thread, joined by a line, each with its own copy button. */
export const Thread = ({ parts }) => (
  <ol className="tx-thread">{parts.slice(0, 200).map(([p, left], i) => (
    <li key={i}><i aria-hidden>{i + 1}</i><div><p>{p}</p><div><span className="tl-hint">{many(left)} left</span><CopyButton text={p} variant="ghost" aria-label={`Copy post ${i + 1}`} /></div></div></li>
  ))}</ol>
);

export const Tags = ({ list }) => <p className="tx-tags">{list.map((t) => <span key={t}>{t}</span>)}</p>;

/** The caption under a picture, closed first, as an app shows it. */
export function Caption({ text, cut }) {
  const [open, setOpen] = useState(false), first = text.replace(/[\n\u2800]+/g, " ");
  const more = first.length > cut || /\n/.test(text.trim());
  return (
    <div className="tx-post"><i aria-hidden /><div><p>{open || !more ? text : `${first.slice(0, cut).replace(/\s+\S*$/, "")}\u2026 `}{more && <Button variant="bare" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "less" : "more"}</Button>}</p></div></div>
  );
}

export const Bio = ({ name, body, net, mid }) => (
  <div className="tx-bio" aria-label={`A profile on ${net}`}><i aria-hidden>{Array.from(name)[0]?.toUpperCase()}</i><div><b>{name}</b><p data-mid={mid || undefined}>{body}</p><span aria-hidden><u /><u /></span></div></div>
);

// ── Links ──────────────────────────────────────────────────────
/** An address in its parts: the site, the way, and each value. */
export const Address = ({ list, label }) => (
  <div className="tx-address-list">
    <p className="tl-label">{label}</p>
    {list.map((l, k) => {
      const m = /^(https?:\/\/)([^/?#]+)([^?#]*)(\?[^#]*)?(#.*)?$/.exec(l) ?? [l, "", l, "", "", ""];
      return (
        <div key={k} className="tx-address"><p><span>{m[1]}</span><b>{m[2]}</b><span>{m[3]}</span>{(m[4] ?? "").slice(1).split("&").filter(Boolean).map((p, i) => { const [a, ...b] = p.split("="); return <span key={i} className="tx-param" data-n={i % 5}><span>{i ? "&" : "?"}{a}{b.length > 0 && "="}</span><b>{b.join("=")}</b></span>; })}<span>{m[5]}</span></p><CopyButton text={l} label="Copy" variant={list.length === 1 ? "primary" : "secondary"} aria-label={list.length > 1 ? `Copy link ${k + 1}` : undefined} /></div>
      );
    })}
  </div>
);

/** A QR code as one path of an SVG. */
export function useQr(text) {
  const [qr, setQr] = useState(null);
  useEffect(() => {
    let here = true;
    import("qrcode-generator").then((m) => {
      const make = m.default ?? m;
      make.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));
      try { const q = make(0, text.length > 600 ? "L" : "M"); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; if (here) setQr({ d, n: n + 8 }); } catch { if (here) setQr(null); }
    });
    return () => { here = false; };
  }, [text]);
  return qr;
}
const NAMES = { wa: "WhatsApp", tg: "Telegram", sms: "Text message", mail: "Email" };
export function Chat({ link, to, text, app, subject }) {
  const qr = useQr(link), svg = useMemo(() => qr && `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${qr.n} ${qr.n}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${qr.n}v${qr.n}H0z"/><path d="${qr.d}"/></svg>`, [qr]);
  const Icon = app === "mail" ? Mail : MessageCircle;
  return (
    <div className="tx-stack">
      <div className="tx-chat"><p className="tx-chat-top"><Icon size={18} aria-hidden /><b>{to}</b><span>{NAMES[app]}</span></p>{subject && <p className="tl-hint">{subject}</p>}<p className="tx-bubble">{text || "Nothing written yet"}</p></div>
      <div className="tx-linkline"><p>{link}</p><div className="tl-actions"><CopyButton text={link} label="Copy link" variant="primary" /><Button variant="secondary" href={link} target="_blank" rel="noopener noreferrer" icon={<ExternalLink size={16} aria-hidden />}>Try it</Button></div></div>
      {qr && <div className="tx-qr"><svg viewBox={`0 0 ${qr.n} ${qr.n}`} shapeRendering="crispEdges" role="img" aria-label="The link as a QR code"><path fill="#fff" d={`M0 0h${qr.n}v${qr.n}H0z`} /><path d={qr.d} fill="#000" /></svg><div><p className="tl-hint">For paper and shop windows: a phone opens the chat with its camera.</p><Button variant="ghost" onClick={() => saveBlob(new Blob([svg], { type: "image/svg+xml" }), "chat-qr.svg")} icon={<Download size={16} aria-hidden />}>QR code as SVG</Button></div></div>}
    </div>
  );
}
export const Shares = ({ list }) => <div className="tx-stack"><p className="tl-label">Try them</p><div className="tl-actions">{list.map(([n, l]) => <Button key={n} variant="secondary" href={l} target="_blank" rel="noopener noreferrer">{n}</Button>)}</div></div>;

export const Rules = ({ names, nets, table }) => (
  <div className="tx-rules" tabIndex={0} role="region" aria-label="Every name on every network"><table><thead><tr><th scope="col">Network</th>{names.map((n) => <th key={n} scope="col">{n}</th>)}</tr></thead>
    <tbody>{nets.map((net, r) => <tr key={net}><th scope="row">{net}</th>{names.map((n, c) => { const why = table[c][r]; return <td key={n} data-ok={!why || undefined}>{why ? <X size={16} aria-hidden /> : <Check size={16} aria-hidden />}<span>{why ?? "fine"}</span></td>; })}</tr>)}</tbody></table></div>
);

export const Timeline = ({ list, end }) => (
  <div className="tx-stack">
    <div className="tx-line" aria-hidden>{list.map((c, i) => <i key={i} data-n={i % 5} style={{ flexGrow: Math.max(end * 0.004, (list[i + 1]?.at ?? end) - c.at) }} />)}</div>
    <ol className="tx-chapters">{list.map((c, i) => <li key={i} data-n={i % 5}><i aria-hidden /><b>{c.time}</b><span>{c.name || "No name"}</span><small>{c.said}</small></li>)}</ol>
  </div>
);

/** How many are left after each step. The steps get narrower to be read, not to measure them. */
export const Funnel = ({ steps }) => (
  <figure className="tx-stack">
    <ol className="tx-funnel">{steps.map(([n, what, cost, share], i) => (
      <li key={what} style={{ "--i": i }}>{share && <span className="tx-share">{share}</span>}<div><b>{n}</b><span>{what}</span></div><small>{cost}</small></li>
    ))}</ol>
    <figcaption className="tl-hint">The widths show the order, not the amounts.</figcaption>
  </figure>
);

export function Winners({ win, rest = [], waiting, turn }) {
  if (!win) return <div className="tx-winners" data-waiting><Gift size={34} strokeWidth={1.6} aria-hidden /><p>{many(waiting)} {waiting === 1 ? "entry is" : "entries are"} in the drum</p></div>;
  return (
    <div className="tx-winners" key={turn} role="status">
      <Trophy size={34} strokeWidth={1.6} aria-hidden /><ol>{win.map((w, i) => <li key={w} style={{ "--i": Math.min(i, 8) }}>{w}</li>)}</ol>
      {rest.length > 0 && <p><span>In reserve</span> {rest.join(", ")}</p>}
    </div>
  );
}
