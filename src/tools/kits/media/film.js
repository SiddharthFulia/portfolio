// A film opened in the browser: its pictures at any time.
import { problem } from "../../problem.js";
import { readMp4 } from "./box.js";
import { readWebm } from "./webm.js";

export const FILMS = "video/*,.mp4,.mov,.webm,.mkv,.m4v";
const soon = (el, name, ms = 20000) => new Promise((ok, no) => { const late = setTimeout(() => end(no), ms), good = () => end(ok), bad = () => end(no), end = (f) => { clearTimeout(late); el.removeEventListener(name, good); el.removeEventListener("error", bad); f(); }; el.addEventListener(name, good); el.addEventListener("error", bad); });

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** Goes to a time and waits until its picture is there. "seeked" alone comes too early: now and then a canvas still got the picture before it. */
export async function seekTo(v, t) {
  const there = soon(v, "seeked"); let live = true;
  const frame = v.requestVideoFrameCallback ? new Promise((ok) => { const look = (_, m) => { if (m.mediaTime <= t + 0.002 && t - m.mediaTime < 0.6) ok(); else if (live) v.requestVideoFrameCallback(look); }; v.requestVideoFrameCallback(look); }) : wait(120);
  v.currentTime = t;
  await there;
  await Promise.race([frame, wait(250)]); // the same picture again is not reported
  live = false;
}
/** { v, w, h, seconds, at(t), close() }: `at` waits until the picture of that time is there. */
export async function openFilm(file) {
  const url = URL.createObjectURL(file), v = Object.assign(document.createElement("video"), { muted: true, playsInline: true, preload: "auto" });
  const close = () => { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(url); };
  const ready = soon(v, "loadeddata");
  v.src = url;
  try {
    await ready;
    if (!v.videoWidth) throw new Error("no picture");
    if (!Number.isFinite(v.duration)) { const there = soon(v, "seeked"); v.currentTime = 1e7; await there; } // recordings that don't know their length
  } catch { close(); problem(`This browser can't show "${file.name}". MP4 with H.264 and WebM work everywhere. Turn it into MP4 with "Convert a video" first.`); }
  const seconds = Number.isFinite(v.duration) ? v.duration : v.currentTime;
  const at = async (t) => { await seekTo(v, Math.max(0, Math.min(seconds - 0.001, t))); return v; };
  return { v, w: v.videoWidth, h: v.videoHeight, seconds, at, close };
}
/** What the file itself says, or null when it is neither MP4 nor WebM. */
export async function readFilm(file) {
  const read = async (a, b) => new Uint8Array(await file.slice(a, b).arrayBuffer());
  try { return (await readMp4(read, file.size)) ?? (await readWebm(read, file.size)); } catch { return null; }
}
export const fpsOf = (info) => info?.tracks.find((t) => t.kind === "video" && t.fps)?.fps ?? null;
export const checkStop = (signal) => { if (signal?.aborted) throw new DOMException("", "AbortError"); };
