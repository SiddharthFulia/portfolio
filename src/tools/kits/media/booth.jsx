// A photo booth: four pictures after a countdown, on one strip.
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Download, Images, RotateCcw } from "lucide-react";
import { Button } from "../../../components/ui";
import { saveBlob } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { canvas, toBlob } from "../../parts/pictures.js";
import useUrl from "../../parts/useUrl";
import { useStream, whyNot } from "./devices.js";
import { LOOKS, looked } from "./looks.js";
import { stamp } from "./recording";
import { cameraOf, useCountdown } from "./recorders";
import "./md.css";

const fields = [
  { id: "look", label: "Look", type: "choice", options: Object.entries(LOOKS).map(([k, l]) => [k, l.name]), wide: true },
  { id: "shape", label: "Put them", type: "choice", options: [["strip", "In a strip"], ["square", "Two by two"], ["one", "Only one"]], wide: true },
  { id: "frame", label: "Frame", type: "color", default: "#ffffff" }, { id: "words", label: "Words below", type: "text", default: "", placeholder: "Anna and Ben, 12 June" },
  { id: "side", label: "Camera", type: "choice", options: [["user", "Front"], ["environment", "Back"]] },
];
const inkOn = (c) => { const n = parseInt(c.slice(1), 16); return /^#[0-9a-f]{6}$/i.test(c) && ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 140 ? "#ffffff" : "#16151c"; };

async function sheet(pics, v) {
  const W = 800, H = 600, gap = 36, cols = v.shape === "square" ? 2 : 1, rows = Math.ceil(pics.length / cols), low = v.words.trim() ? 130 : gap, c = canvas(cols * W + (cols + 1) * gap, rows * (H + gap) + low + (v.words.trim() ? 0 : 0)), x = c.getContext("2d"), back = /^#[0-9a-f]{6}$/i.test(v.frame) ? v.frame : "#ffffff";
  x.fillStyle = back; x.fillRect(0, 0, c.width, c.height);
  pics.forEach((p, i) => { const k = looked(p, v.look); x.drawImage(k, gap + (i % cols) * (W + gap), gap + Math.floor(i / cols) * (H + gap), W, H); });
  if (v.words.trim()) {
    let size = 52; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = inkOn(back);
    const font = () => { x.font = `600 ${size}px Georgia, "Times New Roman", serif`; }; font();
    while (size > 14 && x.measureText(v.words).width > c.width - gap * 2) { size -= 2; font(); }
    x.fillText(v.words, c.width / 2, c.height - 65);
  }
  return toBlob(c);
}

export const photoBooth = {
  kind: "page", fields, titleOf: () => "Photo booth",
  Page({ work }) {
    const { values } = work.state, [stream, open, close] = useStream(), [error, setError] = useState(null), [pics, setPics] = useState([]), [left, count, cancel] = useCountdown(), [shot, setShot] = useState(0), [flash, setFlash] = useState(false), [out, setOut] = useState(null), video = useRef(null), many = values.shape === "one" ? 1 : 4, url = useUrl(out);
    const show = async (v = values) => { setError(null); try { await open(() => cameraOf({ side: v.side, size: "720" }, false)); } catch (e) { setError(whyNot(e, "camera")); } };
    const change = (v) => { work.set({ values: v }); if (stream && v.side !== values.side) show(v); };
    useEffect(() => { let here = true; if (pics.length && !shot) sheet(pics.slice(0, many), values).then((b) => here && setOut(b)); return () => { here = false; }; }, [pics, values, many, shot]);
    const take = (i, got) => count(i ? 2 : 3, () => {
      const v = video.current, c = canvas(800, 600), x = c.getContext("2d");
      if (!v?.videoWidth) { setShot(0); return; }
      const k = Math.max(800 / v.videoWidth, 600 / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k;
      if (values.side === "user") { x.translate(800, 0); x.scale(-1, 1); } // the way it looked in the mirror
      x.drawImage(v, (800 - w) / 2, (600 - h) / 2, w, h);
      setFlash(true); setTimeout(() => setFlash(false), 220);
      const all = [...got, c]; setPics(all);
      if (i + 1 < many) { setShot(i + 2); take(i + 1, all); } else setShot(0);
    });
    return (
      <div className="tl-bench" data-form>
        <div className="tl-panel md-rec">
          <div className="md-camera md-booth" data-flash={flash || undefined}>
            {stream ? <video ref={(v) => { video.current = v; if (v && v.srcObject !== stream) v.srcObject = stream; }} muted autoPlay playsInline data-mirror={values.side === "user" || undefined} style={{ filter: LOOKS[values.look].css }} aria-label="Your camera" /> : <div className="md-screen-off" aria-hidden><Camera size={44} strokeWidth={1.4} /></div>}
            {left > 0 && <b className="md-count" role="status">{left}</b>}
          </div>
          {!stream ? <Button variant="primary" className="!min-h-[52px] !px-6" onClick={() => show()} icon={<Camera size={17} aria-hidden />}>Switch the camera on</Button> : (
            <div className="md-rec-buttons">
              {shot ? <Button variant="secondary" onClick={() => { cancel(); setShot(0); }}>Stop at picture {shot} of {many}</Button> : <Button variant="primary" className="!min-h-[52px] !px-6" onClick={() => { setPics([]); setOut(null); setShot(1); take(0, []); }} icon={<Images size={17} aria-hidden />}>{many > 1 ? "Take four pictures" : "Take a picture"}</Button>}
              <Button variant="ghost" onClick={() => { cancel(); setShot(0); close(); }} icon={<CameraOff size={17} aria-hidden />}>Switch it off</Button>
            </div>
          )}
          <Fields fields={fields} values={values} onChange={change} />
          {error && <Note kind="error">{error}</Note>}
        </div>
        <div className="tl-panel" data-empty={!url || undefined}>
          {url ? (
            <div className="tl-result">
              <img src={url} alt="Your pictures on one sheet" className="tl-result-pic" />
              <div className="tl-actions justify-center">
                <Button variant="primary" onClick={() => saveBlob(out, `${stamp("Photo booth")}.png`)} icon={<Download size={16} aria-hidden />}>Download</Button>
                <Button variant="subtle" onClick={() => { setPics([]); setOut(null); }} icon={<RotateCcw size={15} aria-hidden />}>Throw away</Button>
              </div>
            </div>
          ) : <p className="tl-nothing">The pictures appear here. They are not saved until you download them.</p>}
        </div>
      </div>
    );
  },
};
