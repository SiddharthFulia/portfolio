// Films and sounds, worked on by our server (services/toolbox in the backend).
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { partOf } from "./clock.js";
import { TURNS } from "./frames.js";
import { CropStage, SpeedStage, TurnStage, partStage } from "./stages";

const FILM = "video/*,.mkv,.mov,.avi,.wmv,.flv,.m4v,.mts,.ts,.3gp,.webm", SOUND = "audio/*,.mp3,.m4a,.wav,.flac,.ogg,.opus,.aac,.wma,.aiff,.amr,.m4b";
const film = (o) => ({ kind: "server", accept: FILM, title: "Drop a video here", types: "MP4, MOV, WebM, MKV, AVI and more", ...o });
const sound = (o) => ({ kind: "server", accept: SOUND, title: "Drop a sound here", types: "MP3, WAV, M4A, OGG, FLAC and more", ...o });
const whole = (v, say, least, most) => { const n = Math.round(num(v)); if (!(n >= least && n <= most)) problem(say); return n; };
const times = [{ id: "from", label: "Start", type: "text", default: "0:00", hint: "Like 1:30 or 90" }, { id: "to", label: "End", type: "text", default: "", placeholder: "Until the end" }];
const pitch = [["mp3", "MP3"], ["m4a", "M4A"], ["ogg", "OGG"], ["wav", "WAV"]];

export const convertVideo = film({ job: "video-convert", verb: "Convert", fields: [{ id: "to", label: "Into", type: "choice", options: [["mp4", "MP4"], ["webm", "WebM"], ["mov", "MOV"], ["mkv", "MKV"]] }] });

export const compressVideo = film({
  job: "video-compress", verb: "Compress",
  fields: [
    { id: "how", label: "Aim for", type: "choice", options: [["level", "A quality"], ["size", "A size"]], wide: true },
    { id: "level", label: "The file should be", type: "choice", options: [["small", "Small"], ["medium", "Balanced"], ["high", "Close to the original"]], default: "medium", wide: true, when: (v) => v.how === "level" },
    { id: "height", label: "Picture", type: "choice", options: [["", "As it is"], ["1080", "1080p"], ["720", "720p"], ["480", "480p"], ["360", "360p"]], wide: true, when: (v) => v.how === "level" },
    { id: "mb", label: "At most", type: "number", default: "20", unit: "MB", hint: "Many mail services take up to 20 or 25 MB.", when: (v) => v.how === "size" },
  ],
  options: (v, file) => {
    if (v.how === "level") return { level: v.level, ...(v.height ? { height: Number(v.height) } : {}) };
    const mb = num(v.mb);
    if (!(mb >= 1 && mb <= 190)) problem("Write a size from 1 to 190 MB.");
    if (file && file.size <= mb * 1e6) problem(`This file has only ${(file.size / 1e6).toFixed(1)} MB, so it is already small enough.`);
    return { targetMb: mb };
  },
});

export const trimVideo = film({ job: "video-trim", verb: "Trim", fields: times, Stage: partStage(), // a file has 20 minutes at most, and an end after the end means the end
  options: (v) => { const [from, to] = partOf(v); return { from, to: to ?? 1200 }; } });

export const cropVideo = film({
  job: "video-crop", verb: "Crop", Stage: CropStage,
  fields: [
    { id: "ratio", label: "Shape", type: "choice", options: [["free", "Free"], ["1:1", "1:1"], ["9:16", "9:16"], ["4:5", "4:5"], ["16:9", "16:9"]], wide: true },
    ...[["w", "Width"], ["h", "Height"], ["x", "From the left"], ["y", "From the top"]].map(([id, label]) => ({ id, label, type: "number", default: "", unit: "px" })),
  ],
  options: (v) => ({ x: whole(v.x || 0, "The distance from the left is a whole number of pixels.", 0, 20000), y: whole(v.y || 0, "The distance from the top is a whole number of pixels.", 0, 20000), w: whole(v.w, "Write a width of at least 16 pixels.", 16, 20000), h: whole(v.h, "Write a height of at least 16 pixels.", 16, 20000) }),
});

export const resizeVideo = film({
  job: "video-resize", verb: "Resize",
  fields: [
    { id: "size", label: "New size", type: "choice", options: [["1080", "1080p"], ["720", "720p"], ["480", "480p"], ["360", "360p"], ["own", "Own width"]], default: "720", wide: true, hint: "The number is the shorter side, so 720p works for upright films as well." },
    { id: "width", label: "Width", type: "number", default: "640", unit: "px", when: (v) => v.size === "own" },
  ],
  options: (v) => (v.size === "own" ? { width: whole(v.width, "Write a width from 16 to 7680 pixels.", 16, 7680) } : { height: Number(v.size) }),
});

export const rotateVideo = film({
  job: "video-rotate", verb: "Turn it", Stage: TurnStage,
  fields: [{ id: "how", label: "Turn or mirror", type: "choice", options: [["right", "Right"], ["left", "Left"], ["over", "180°"], ["h", "Mirror"], ["v", "Flip"]], wide: true, hint: "Mirror swaps left and right, Flip swaps up and down." }],
  options: (v) => TURNS[v.how],
});

export const videoSpeed = film({
  job: "video-speed", verb: "Change the speed", Stage: SpeedStage,
  fields: [{ id: "speed", label: "Speed", type: "slider", min: 0.25, max: 4, step: 0.05, default: 1.5, show: (v) => `${v}x`, wide: true }, { id: "keepPitch", label: "Keep voices at their height", hint: "Off, they get higher when it is faster, like on an old tape.", type: "switch", default: true }],
  options: (v) => { if (Number(v.speed) === 1) problem("1x is the speed it has already. Move the slider."); return { speed: Number(v.speed), keepPitch: !!v.keepPitch }; },
});

export const muteVideo = film({ job: "video-mute", verb: "Remove the sound", options: () => ({}) });

export const videoToGif = film({
  job: "video-gif", verb: "Make a GIF", Stage: partStage({ most: 30, first: 5 }),
  fields: [...times.map((f) => ({ ...f })), { id: "width", label: "Width", type: "slider", min: 160, max: 960, step: 20, default: 480, unit: " px" }, { id: "fps", label: "Pictures a second", type: "slider", min: 5, max: 30, default: 12, hint: "Fewer pictures and a smaller width make a smaller file." }],
  options: (v) => { const [from, to] = partOf(v), end = to ?? from + 30; if (end - from > 30.001) problem("A GIF can be 30 seconds long at most. A few seconds look best and stay small."); return { from, to: end, width: Number(v.width), fps: Number(v.fps) }; },
});

export const videoToMp3 = film({ job: "audio-extract", verb: "Take the sound out", fields: [{ id: "to", label: "Save as", type: "choice", options: pitch, wide: true }] });

export const convertAudio = sound({
  job: "audio-convert", verb: "Convert",
  fields: [
    { id: "to", label: "Into", type: "choice", options: [["mp3", "MP3"], ["m4a", "M4A"], ["ogg", "OGG"], ["wav", "WAV"], ["flac", "FLAC"]], wide: true },
    { id: "kbps", label: "Quality", type: "choice", options: [["96", "96"], ["128", "128"], ["192", "192"], ["256", "256"], ["320", "320"]], default: "192", wide: true, hint: "Kilobits a second. 192 is fine for music, 96 for speech.", when: (v) => !["wav", "flac"].includes(v.to) },
  ],
  options: (v) => ({ to: v.to, ...(["wav", "flac"].includes(v.to) ? {} : { kbps: Number(v.kbps) }) }),
});

export const evenLoudness = sound({
  job: "audio-normalize", verb: "Make it even",
  fields: [
    { id: "for", label: "Meant for", type: "choice", options: [["-16", "Podcast"], ["-14", "Music online"], ["-23", "TV"], ["own", "Own value"]], wide: true },
    { id: "lufs", label: "Loudness", type: "slider", min: -30, max: -8, default: -18, unit: " LUFS", when: (v) => v.for === "own" }, { id: "to", label: "Save as", type: "choice", options: pitch, wide: true },
  ],
  options: (v) => ({ lufs: Number(v.for === "own" ? v.lufs : v.for), to: v.to }),
});
