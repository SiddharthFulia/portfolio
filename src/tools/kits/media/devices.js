// Microphone, camera and screen. Nothing is asked for before a button was
// pressed, and everything is switched off when the tool is left.
import { useCallback, useEffect, useRef, useState } from "react";
import { notice } from "../../../lib/notice";

const NAMES = { mic: "the microphone", camera: "the camera", screen: "the screen", both: "the camera or the microphone" };
/** Why it did not work, in words that say what to do. */
export function whyNot(e, what) {
  const name = NAMES[what];
  if (e?.name === "NotAllowedError" || e?.name === "SecurityError") return what === "screen" ? "Nothing was chosen to record. Press the button again and pick a window or a screen." : `The browser did not allow ${name}. Press the small symbol left of the address, allow it there, and try again.`;
  if (e?.name === "NotFoundError" || e?.name === "OverconstrainedError") return `No ${what === "mic" ? "microphone" : what === "screen" ? "screen" : "camera"} was found. Plug one in, or try it on your phone.`;
  if (e?.name === "NotReadableError" || e?.name === "AbortError") return `Another program is using ${name}. Close it and try again.`;
  return `This browser can't use ${name} here.`;
}

/** One stream at a time: const [stream, open, close] = useStream(). */
export function useStream() {
  const now = useRef(null), here = useRef(true), asking = useRef(false), [stream, setStream] = useState(null);
  const close = useCallback(() => { now.current?.getTracks().forEach((t) => t.stop()); now.current = null; if (here.current) setStream(null); }, []);
  const open = useCallback(async (get) => {
    if (asking.current) return new Promise(() => {}); // pressed again while it starts: a second stream would never be switched off
    close(); asking.current = true;
    let s;
    try { s = await get(); } finally { asking.current = false; }
    if (!here.current) { s.getTracks().forEach((t) => t.stop()); throw new DOMException("", "AbortError"); } // it was left while the browser asked
    now.current = s; setStream(s);
    return s;
  }, [close]);
  useEffect(() => { here.current = true; return () => { here.current = false; close(); }; }, [close]);
  return [stream, open, close];
}
export const listen = (clean) => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: clean, noiseSuppression: clean, autoGainControl: clean } });

/** Many sounds together never get too loud. The browser's own guard makes everything louder by about 3 dB, which is taken back after it. */
export function guarded(ctx, from) {
  const guard = ctx.createDynamicsCompressor(), after = ctx.createGain();
  guard.threshold.value = -9; guard.ratio.value = 12; guard.attack.value = 0.002; guard.release.value = 0.12; after.gain.value = 0.55;
  from.connect(guard).connect(after).connect(ctx.destination);
}

/** An AudioContext that starts with the first press and ends with the tool. */
export function useAudio() {
  const ref = useRef(null);
  useEffect(() => () => { ref.current?.ctx.close(); ref.current = null; }, []);
  return useCallback(async () => {
    if (!window.AudioContext) { notice.warning("This browser can't play sounds here. Chrome, Edge, Firefox and Safari can."); return new Promise(() => {}); }
    if (!ref.current) {
      const ctx = new AudioContext(), out = ctx.createGain();
      guarded(ctx, out);
      ref.current = { ctx, out };
    }
    if (ref.current.ctx.state !== "running") await ref.current.ctx.resume();
    return ref.current;
  }, []);
}

/** Keeps the screen of a phone on while something runs. */
export function useAwake(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return undefined;
    let lock = null, here = true;
    const ask = () => { if (!document.hidden) navigator.wakeLock.request("screen").then((l) => { if (here) lock = l; else l.release(); }, () => {}); };
    ask(); document.addEventListener("visibilitychange", ask);
    return () => { here = false; document.removeEventListener("visibilitychange", ask); lock?.release(); };
  }, [on]);
}
