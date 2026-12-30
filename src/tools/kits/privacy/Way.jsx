// The way of an email: one station under the other, with the time between them.
import { Lock, LockOpen } from "lucide-react";
import { spell } from "./mail.js";
import "./privacy.css";

const clock = (at) => (at === null ? "no time given" : `${new Date(at).toISOString().slice(11, 19)} UTC`);
export default function Way({ hops }) {
  if (!hops.length) return null;
  const most = Math.max(1, ...hops.map((h) => h.wait ?? 0));
  return (
    <section aria-label="The way it took">
      <h3 className="tl-label mb-3">The way it took</h3>
      <ol className="dt-way">
        {hops.map((h, i) => (
          <li key={i}>
            {h.wait !== null && <p className="dt-way-wait"><i aria-hidden style={{ width: `${Math.max(2, (100 * Math.max(0, h.wait)) / most)}%` }} /><span>{h.wait < 0 ? `clocks differ by ${spell(h.wait)}` : `after ${spell(h.wait)}`}</span></p>}
            <p className="dt-way-name"><b>{h.by || "a computer without a name"}</b><span>{clock(h.at)}</span></p>
            <p className="tl-hint">{h.from ? `got it from ${h.from}${h.ip ? ` (${h.ip})` : ""}` : "wrote it down first"}{h.from && (h.sealed ? <span className="dt-way-lock"><Lock size={13} aria-hidden /> encrypted</span> : <span className="dt-way-lock"><LockOpen size={13} aria-hidden /> not encrypted</span>)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
