// The panel of the contact page: the cup, two buttons, a code to scan. The
// address /coffee leads here.
import { useEffect, useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { Check, Copy } from "lucide-react";
import { installCardPointer } from "../../lib/cardPointer";
import { notice } from "../../lib/notice";
import { Arrive } from "../redesign/motion";
import { Button } from "../ui";
import { KOFI_URL, toKofi } from "../Kofi";
import GlassCup from "./GlassCup";
import "./support.css";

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

function CopyLink() {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(KOFI_URL); setDone(true); setTimeout(() => setDone(false), 1500); } catch { notice.error(`The browser did not allow copying. The address is ${KOFI_URL}`); }
  };
  return <Button variant="ghost" className="!min-h-[48px]" onClick={copy} icon={done ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}>{done ? "Copied" : "Copy link"}</Button>;
}

export default function Coffee({ className = "" }) {
  useEffect(() => installCardPointer(), []);
  return (
    <Arrive>
      <section id="coffee" aria-labelledby="coffee-title" data-pointer-card className={`kofi kofi-large ${className}`}>
        <GlassCup />
        <div className="min-w-0">
          <h2 id="coffee-title" className="text-h2">Buy me a <span className="serif-accent text-grad">coffee</span></h2>
          <p className="kofi-text">Everything here is free and without ads, made by one person. A coffee helps me keep it that way, and gives me time for the next tool.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Button variant="primary" {...toKofi} className="kofi-open">Buy me a coffee</Button><CopyLink /></div>
        </div>
        <figure className="kofi-scan"><Code /><figcaption>Or scan it with your phone</figcaption></figure>
      </section>
    </Arrive>
  );
}
