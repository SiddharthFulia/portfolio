// The six digits of a second step, worked out here from the key behind the QR code.
import { useEffect, useMemo, useRef, useState } from "react";
import { QrCode } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { problem } from "../../problem.js";
import { readKey, totp } from "./totp.js";
import "./privacy.css";

const SAMPLE = "JBSW Y3DP EHPK 3PXP";
const FIELDS = [
  { id: "key", label: "Key, or address that begins with otpauth://", type: "text", wide: true, mono: true, default: SAMPLE, hint: "The shop or program shows it next to the QR code, often as \"can't scan the code\"." },
];
const HOW = [
  { id: "digits", label: "Digits", type: "choice", options: [["6", "6"], ["7", "7"], ["8", "8"]] },
  { id: "period", label: "A new one every", type: "choice", options: [["30", "30 s"], ["60", "60 s"]] },
  { id: "hash", label: "Checksum", type: "choice", options: [["SHA-1", "SHA-1"], ["SHA-256", "SHA-256"], ["SHA-512", "SHA-512"]] },
];
async function readQr(file) {
  let pic; try { pic = await createImageBitmap(file); } catch { problem("This picture can't be opened."); }
  const { default: jsQR } = await import("jsqr");
  for (const most of [1600, 800, 400]) {
    const k = Math.min(1, most / Math.max(pic.width, pic.height)), c = document.createElement("canvas"); c.width = Math.max(1, pic.width * k); c.height = Math.max(1, pic.height * k);
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(pic, 0, 0, c.width, c.height);
    const hit = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
    if (hit) return hit.data;
  }
  return problem("There is no QR code in this picture, or it is not sharp enough.");
}

function Page({ work }) {
  const { state } = work, input = useRef(null);
  const [now, setNow] = useState(() => Date.now() / 1000), [codes, setCodes] = useState(null), [wrong, setWrong] = useState(null);
  const read = useMemo(() => { try { return { k: readKey(state.key) }; } catch (error) { return { error }; } }, [state.key]);
  const said = /^\s*otpauth:/i.test(state.key), how = useMemo(() => (read.k ? (said ? { digits: read.k.digits, period: read.k.period, hash: read.k.hash } : { digits: Number(state.digits), period: Number(state.period), hash: state.hash }) : null), [read, said, state.digits, state.period, state.hash]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now() / 1000), 250); return () => clearInterval(id); }, []);
  const step = how ? Math.floor(now / how.period) : 0;
  useEffect(() => {
    if (!how) { setCodes(null); return undefined; }
    let here = true;
    Promise.all([0, 1].map((i) => totp(read.k.key, (step + i) * how.period, how))).then((c) => here && setCodes(c));
    return () => { here = false; };
  }, [read, how, step]);
  const left = how ? how.period - (now % how.period) : 0;
  const take = async (file) => { setWrong(null); try { const text = await readQr(file); readKey(text); work.set({ key: text }); } catch (e) { setWrong(e); } };
  const cut = (c) => c.replace(c.length === 6 ? /^(...)/ : /^(....)/, "$1 ");
  const error = wrong ?? read.error;
  return (
    <div className="tl-bench" data-form>
      <div className="tl-panel">
        <Fields fields={FIELDS} values={state} onChange={(v) => { setWrong(null); work.set(v); }} />
        <Button variant="ghost" className="mt-3 !min-h-[44px]" onClick={() => input.current.click()} icon={<QrCode size={16} aria-hidden />}>Read it from a picture of the QR code</Button>
        <input ref={input} type="file" accept="image/*" hidden aria-label="Picture of the QR code" onChange={(e) => { if (e.target.files[0]) take(e.target.files[0]); e.target.value = ""; }} />
        {!said && <Fields className="mt-5" fields={HOW} values={state} onChange={(v) => work.set(v)} />}
        {!said && <p className="tl-hint mt-3">Leave these three alone unless the shop says something else.</p>}
      </div>
      <div className="tl-panel">
        {error ? <Note kind="error">{saying(error)}</Note> : codes && (
          <>
            {(read.k.issuer || read.k.name) && <p className="tl-hint">{[read.k.issuer, read.k.name].filter(Boolean).join(", ")}</p>}
            <div className="dt-code">
              <b aria-live="polite" aria-label={`The code is ${[...codes[0]].join(" ")}`}>{cut(codes[0])}</b>
              <svg viewBox="0 0 44 44" width="56" height="56" role="img" aria-label={`${Math.ceil(left)} seconds left`} data-late={left < 6 || undefined}>
                <circle cx="22" cy="22" r="18" /><circle cx="22" cy="22" r="18" pathLength="1" strokeDasharray={`${left / how.period} 1`} transform="rotate(-90 22 22)" />
                <text x="22" y="22" dy="0.36em" textAnchor="middle">{Math.ceil(left)}</text>
              </svg>
            </div>
            <div className="tl-actions mt-3"><CopyButton variant="primary" text={codes[0]} label="Copy the code" /></div>
            <p className="tl-hint mt-4">The next one is <b className="dt-next">{cut(codes[1])}</b></p>
            {state.key === SAMPLE && <Note className="mt-4">This is an example key. Put in your own: it stays in this window and is gone when you close it.</Note>}
            <Note className="mt-4">The codes come from the key and the clock of your device, which says {new Date(now * 1000).toLocaleTimeString("en-GB")}. If a code is refused, the clock is probably wrong. Whoever has the key can make the codes too.</Note>
          </>
        )}
      </div>
    </div>
  );
}
export const authenticatorCode = { kind: "page", start: { key: SAMPLE, digits: "6", period: "30", hash: "SHA-1" }, Page };
