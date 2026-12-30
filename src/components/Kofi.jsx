// The way to say thanks: ko-fi.com, the only place that takes money here.
//   <Kofi />          the panel of the contact page: a cup, two buttons, a code to scan
//   <Kofi small />    one line at the end of a page; children follow the sentence
import { useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { Check, Copy } from "lucide-react";
import { notice } from "../lib/notice";
import { Arrive } from "./redesign/motion";
import { Button } from "./ui";
import "./kofi.css";

export const KOFI_URL = "https://ko-fi.com/siddharthfulia";

// Dark on white in both themes: phone cameras need that.
function Code({ size = 148 }) {
  const [n, path] = useMemo(() => {
    const qr = qrcode(0, "H");
    qr.addData(KOFI_URL);
    qr.make();
    const count = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return [count, d];
  }, []);
  return (
    <svg viewBox={`-3 -3 ${n + 6} ${n + 6}`} width={size} height={size} role="img" aria-label="Code that opens Ko-fi on a phone" className="kofi-code">
      <rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#fff" /><path d={path} fill="#0a0a0e" />
    </svg>
  );
}

export const Cup = () => (
  <svg viewBox="0 0 120 120" aria-hidden className="kofi-cup">
    <g className="kofi-steam" fill="none" strokeLinecap="round" strokeWidth="4"><path d="M42 42c-7-8 7-13 0-22" /><path d="M58 40c-7-9 7-15 0-25" /><path d="M74 42c-7-8 7-13 0-22" /></g>
    <path d="M88 60h8a14 14 0 0 1 0 28h-9" fill="none" stroke="currentColor" strokeWidth="7" />
    <path d="M24 52h68v28a22 22 0 0 1-22 22H46a22 22 0 0 1-22-22z" fill="currentColor" />
    <path d="M58 91c-9-6-14-11-14-17a7.5 7.5 0 0 1 14-3.5A7.5 7.5 0 0 1 72 74c0 6-5 11-14 17z" className="kofi-heart" />
  </svg>
);

function CopyLink() {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(KOFI_URL); setDone(true); setTimeout(() => setDone(false), 1500); } catch { notice.error(`The browser did not allow copying. The address is ${KOFI_URL}`); }
  };
  return <Button variant="ghost" className="!min-h-[48px]" onClick={copy} icon={done ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}>{done ? "Copied" : "Copy link"}</Button>;
}

const Open = () => <Button variant="primary" href={KOFI_URL} target="_blank" rel="noreferrer" className="!min-h-[48px] !px-6">Buy me a coffee</Button>;

export default function Kofi({ small = false, className = "", children }) {
  if (small)
    return (
      <aside className={`kofi kofi-small ${className}`}>
        <Cup />
        <p>Everything here is free and without ads. If it saved you some time, a coffee keeps it running.{children}</p>
        <Open />
      </aside>
    );
  return (
    <Arrive>
      <section id="coffee" className={`kofi kofi-large ${className}`}>
        <Cup />
        <div className="min-w-0">
          <h2 className="text-h2">Buy me a <span className="serif-accent text-grad">coffee</span></h2>
          <p className="mt-3 max-w-[46ch] text-pretty text-body text-ink-2">The tools, the games and the AI studios are free. Some of it runs on the graphics card in my own PC. Once or every month, any amount helps.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Open /><CopyLink /></div>
        </div>
        <figure className="kofi-scan"><Code /><figcaption>Or scan it with your phone</figcaption></figure>
      </section>
    </Arrive>
  );
}
