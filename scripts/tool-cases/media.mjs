import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clockOf, secondsIn } from "../../src/tools/kits/media/clock.js";
import { hann, hzOf, loudness, noteOf, pitchOf, spectrumAt } from "../../src/tools/kits/media/hear.js";
import { doStep } from "../../src/tools/kits/media/soundEdit.js";
import { beat, drum, hitsOf, noise, pianoNote } from "../../src/tools/kits/media/synth.js";
import { chordName, chordNotes, keyChords, nameChord, shapesOf } from "../../src/tools/kits/media/harmony.js";
import { noteTable, tempoOf } from "../../src/tools/kits/media/tempo.js";
import { through } from "../../src/tools/kits/media/looks.js";
import { resample, speedAndPitch } from "../../src/tools/kits/media/stretch.js";
import { frameIn, pulled } from "../../src/tools/kits/media/frames.js";
import { quietParts, wavOf } from "../../src/tools/kits/media/wave.js";

// ── A server that writes down what it is asked for ───────────────────
// The rules are the ones of the job list of the backend: unknown options are refused, numbers are numbers.
const n = (a, b, o = {}) => (v) => (v === undefined ? !!o.free : typeof v === "number" && v >= a && v <= b && (!o.whole || Number.isInteger(v))), of = (...l) => (v) => l.includes(v), may = (f) => (v) => v === undefined || f(v);
const RULES = {
  "video-convert": { to: of("mp4", "webm", "mov", "mkv") }, "video-compress": { level: may(of("small", "medium", "high")), height: may(of(1080, 720, 480, 360)), targetMb: n(1, 190, { free: true }) }, "video-trim": { from: n(0, 1200), to: n(0, 1200) },
  "video-crop": { x: n(0, 9999, { whole: true }), y: n(0, 9999, { whole: true }), w: n(16, 9999, { whole: true }), h: n(16, 9999, { whole: true }) }, "video-resize": { width: n(16, 9999, { free: true, whole: true }), height: n(16, 9999, { free: true, whole: true }) },
  "video-rotate": { turn: of(0, 90, 180, 270), flip: may(of("h", "v")) }, "video-speed": { speed: n(0.25, 4), keepPitch: (v) => typeof v === "boolean" }, "video-mute": {}, "video-gif": { from: n(0, 1200), to: n(0, 1200), width: n(160, 960), fps: n(5, 30) },
  "audio-extract": { to: of("mp3", "wav", "m4a", "ogg") }, "audio-convert": { to: of("mp3", "wav", "m4a", "ogg", "flac"), kbps: n(64, 320, { free: true }) }, "audio-normalize": { lufs: n(-30, -8), to: of("mp3", "wav", "m4a", "ogg") },
};
const clip = readFileSync(new URL("files/clip.mp4", import.meta.url)), tune = readFileSync(new URL("files/tone.mp3", import.meta.url));
async function fakeServer(page, out) {
  const asked = [];
  const job = (a, more) => ({ id: "j1", kind: a.kind, name: a.name, status: "running", position: 0, progress: 0.4, error: null, outName: null, outBytes: null, seconds: null, url: null, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 864e5).toISOString(), ...more });
  await page.route("**/api/toolbox/**", async (route) => {
    const r = route.request(), u = new URL(r.url()), headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, say = (data, status = 200) => route.fulfill({ status, headers, contentType: "application/json", body: JSON.stringify({ status: true, message: "", data }) });
    if (r.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (u.pathname.endsWith("/limits")) return say({ maxBytes: 2e8, maxSeconds: 1200, jobsPerDay: 30, jobsLeft: 29 });
    if (u.pathname.includes("/files/")) return route.fulfill({ status: 200, headers, contentType: out.endsWith(".mp3") ? "audio/mpeg" : "video/mp4", body: out.endsWith(".mp3") ? tune : clip });
    if (r.method() === "POST") { const a = { kind: u.searchParams.get("kind"), name: u.searchParams.get("name"), options: JSON.parse(u.searchParams.get("options")) }; asked.push(a); return say({ job: job(a) }, 202); }
    return say({ items: asked.map((a) => job(a, { status: "done", progress: 1, outName: out, outBytes: 12345, url: "/api/toolbox/files/x?sig=1" })) });
  });
  return asked;
}
/** Opens a file, sets what `set` does, presses the button and looks at what the server was asked. */
const server = (file, button, want, { set, out = "clip-1.mp4", ...rest } = {}) => ({ ...rest, do: async (page, help) => {
  const asked = await fakeServer(page, out);
  await page.locator("input[type=file]").first().setInputFiles(help.file(file));
  await page.waitForTimeout(400);
  await set?.(page);
  await page.getByRole("button", { name: button, exact: true }).click();
  await page.getByRole("link", { name: "Download" }).waitFor();
  assert.equal(asked.length, 1);
  assert.deepEqual(asked[0].options, want);
  const rules = RULES[asked[0].kind];
  assert.ok(rules, asked[0].kind);
  for (const k of new Set([...Object.keys(rules), ...Object.keys(want)])) assert.ok(rules[k]?.(want[k]), `${k}: ${want[k]}`);
} });
const refused = (file, button, words, set) => ({ do: async (page, help) => { const asked = await fakeServer(page, "x.mp4"); await page.locator("input[type=file]").first().setInputFiles(help.file(file)); await page.waitForTimeout(400); await set?.(page); await page.getByRole("button", { name: button, exact: true }).click(); await page.getByText(words).waitFor(); assert.equal(asked.length, 0); } });
const pick = (name) => (page) => page.getByRole("radio", { name, exact: true }).click();
const write = (label, v) => (page) => page.getByLabel(label, { exact: true }).fill(v);

// ── Sounds with known numbers ─────────────────────────────────────────
const sine = (hz, sec, rate = 44100, k = 0.5) => Float32Array.from({ length: Math.round(sec * rate) }, (_, i) => k * Math.sin((2 * Math.PI * hz * i) / rate));
const pitch = (x, rate) => pitchOf(x.subarray(Math.floor(x.length / 2) - 2048, Math.floor(x.length / 2) + 2048), rate).hz;
/** Counts the waves: exact for a clean tone. */
const waves = (x, rate) => { const a = Math.floor(x.length * 0.1), b = Math.floor(x.length * 0.9); let k = 0, first = 0, last = 0; for (let i = a + 1; i < b; i++) if (x[i - 1] < 0 && x[i] >= 0) { last = i - 1 + x[i - 1] / (x[i - 1] - x[i]); if (!k) first = last; k += 1; } return ((k - 1) * rate) / (last - first); };
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what ?? "value"}: ${a}, not ${b}`);
/** The samples of a 16 bit WAV file. */
const samples = (b) => { const v = new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length - ((b.length - 44) % 2))); return Float32Array.from(v, (x) => x / 32768); };
const heard = async (out, help, i = 0) => ({ ...(await help.sound(out[i].bytes)), x: out[i].name.endsWith("wav") ? samples(out[i].bytes) : null });

/** Leaves the lowest tone of a note, so that its waves can be counted. */
const lowpass = (x, hz, rate = 44100) => { let y = x.subarray(2000, 2000 + rate); for (let r = 0; r < 4; r++) { const k = 1 - Math.exp((-2 * Math.PI * hz * 0.6) / rate), out = new Float32Array(y.length); let v = 0; for (let i = 0; i < y.length; i++) { v += k * (y[i] - v); out[i] = v; } y = out; } return y; };
/** How much louder or softer each octave is than the one below, in dB. */
function octaves(x, rate) { const win = hann(8192), p = new Float64Array(4096), out = []; for (let a = 4096; a + 4096 < x.length; a += 4096) spectrumAt(x, a, win).forEach((v, i) => { p[i] += v * v; }); for (let f = 250; f <= 8000; f *= 2) { let e = 0; for (let i = Math.round(((f / Math.SQRT2) * 8192) / rate); i < (f * Math.SQRT2 * 8192) / rate; i++) e += p[i]; out.push(10 * Math.log10(e)); } return out.slice(1).map((v, i) => v - out[i]); }
/** Makes the microphone hear a tone of this frequency. */
const humming = (page, hz) => page.evaluate((hz) => { navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), to = c.createMediaStreamDestination(); [1, 2, 3].forEach((k) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz * k; g.gain.value = 0.25 / k; o.connect(g).connect(to); o.start(); }); return to.stream; }; }, hz);

// ── Microphone and camera ─────────────────────────────────────────────
/** Remembers every stream that is given out; the answer tells whether its tracks still run. */
async function watchDevices(page) {
  await page.evaluate(() => { const m = navigator.mediaDevices, get = m.getUserMedia.bind(m); window.given = []; m.getUserMedia = async (c) => { const s = await get(c); window.given.push(...s.getTracks()); return s; }; });
  assert.equal(await page.evaluate(() => window.given.length), 0, "nothing is asked for before the button");
  return () => page.evaluate(() => window.given.map((t) => t.readyState));
}
const leaving = (button) => ({ do: async (page) => { const devices = await watchDevices(page); await page.getByRole("button", { name: button, exact: true }).click(); await page.waitForTimeout(900); assert.ok((await devices()).every((s) => s === "live") && (await devices()).length); await page.evaluate(() => { history.pushState({}, "", "/tools"); dispatchEvent(new PopStateEvent("popstate")); }); await page.locator(".tl-page h1").filter({ hasText: /tool/i }).first().waitFor().catch(() => {}); await page.waitForTimeout(700); assert.ok((await devices()).every((s) => s === "ended"), "off when the tool is left"); } });
const denied = (button, words, name = "NotAllowedError") => ({ do: async (page) => { await page.evaluate((name) => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("", name); }; }, name); await page.getByRole("button", { name: button, exact: true }).click(); await page.getByText(words).waitFor(); } });

export default {
  "sound-editor": [
    { do: async (page, help) => {
      // the steps alone, with samples that can be counted: 1 2 3 4 5 6 7 8 9 10 at ten a second
      const s = { rate: 10, chs: [Float32Array.from({ length: 10 }, (_, i) => i + 1)] }, run = (step) => [...doStep(s, step).chs[0]].map((x) => Math.round(x * 100) / 100);
      assert.deepEqual(run({ do: "cut", a: 0.2, b: 0.5 }), [1, 2, 6, 7, 8, 9, 10]); assert.deepEqual(run({ do: "keep", a: 0.2, b: 0.5 }), [3, 4, 5]); assert.deepEqual(run({ do: "back", a: 0.2, b: 0.5 }), [1, 2, 5, 4, 3, 6, 7, 8, 9, 10]);
      assert.deepEqual(run({ do: "twice", a: 0.8, b: 1 }), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 10]); assert.deepEqual(run({ do: "quiet", a: 0.2, b: 0.5 }), [1, 2, 0, 0, 0, 6, 7, 8, 9, 10]); assert.deepEqual(run({ do: "gain", a: 0, b: 0.2, db: 20 }), [10, 20, 3, 4, 5, 6, 7, 8, 9, 10]);
      assert.deepEqual([secondsIn("1:02:03.5"), secondsIn("1m 30s"), clockOf(3723.5)], [3723.5, 90, "1:02:03.5"]);
      // and in the page: mark from 1.7 to 2.6 seconds with the fields, cut it out, take it back, save
      await page.getByRole("button", { name: "Try it with an example" }).click(); await page.getByLabel("Start", { exact: true }).fill("1.7"); await page.keyboard.press("Enter"); await page.getByLabel("End", { exact: true }).fill("2.7"); await page.keyboard.press("Enter");
      const part = await help.save(page.getByRole("button", { name: "Save only the part" })); near((await help.sound(part.bytes)).seconds, 1, 0.001, "the part");
      await page.getByRole("button", { name: "Cut out" }).click(); let f = await help.save(page.getByRole("button", { name: "Save the sound" })); assert.equal(f.name, "example-edited.wav"); near((await help.sound(f.bytes)).seconds, 6, 0.001, "after the cut");
      await page.getByRole("button", { name: /^Undo/ }).click(); await page.getByRole("button", { name: "As loud as it goes" }).click(); f = await help.save(page.getByRole("button", { name: "Save the sound" })); const h = await help.sound(f.bytes); near(h.seconds, 7, 0.001, "after undoing"); near(h.loudest, 0.966, 0.002, "-0.3 dB"); assert.equal(h.channels, 2);
      await page.getByRole("button", { name: "Play", exact: true }).click(); await page.waitForTimeout(300); assert.ok(await page.locator(".md-head").isVisible()); await page.getByRole("button", { name: "Stop", exact: true }).click(); assert.ok(!(await page.locator(".md-head").isVisible()));
    } },
    { do: async (page, help) => { // mark with the mouse, save a small file, find it again after a reload
      await page.locator("input[type=file]").first().setInputFiles(help.file("tone.mp3"));
      const box = await page.locator(".md-waves canvas").first().boundingBox();
      await page.mouse.move(box.x + box.width * 0.25, box.y + 60); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.6, box.y + 70, { steps: 5 }); await page.mouse.move(box.x + box.width * 0.75, box.y + 70, { steps: 4 }); await page.mouse.up();
      await page.getByRole("button", { name: "Keep only this" }).click(); await page.getByText("All of it is marked: 1").waitFor();
      await page.getByRole("radio", { name: /M4A/ }).click(); const f = await help.save(page.getByRole("button", { name: "Save the sound" })); assert.match(f.name, /tone-edited\.m4a/); near((await help.sound(f.bytes)).seconds, 1.02, 0.09, "half of two seconds");
      await page.waitForTimeout(900); await page.reload(); await page.getByText("All of it is marked: 1").waitFor();
    } },
    { do: async (page, help) => { await page.locator("input[type=file]").first().setInputFiles(help.file("broken.mp3")); await page.getByText("can't find a sound").waitFor(); } },
  ],
  "join-sounds": [
    { files: ["tone.wav", "tone.mp3"], with: { how: "gap", gap: 1 }, check: async (out, help) => { const h = await heard(out, help); near(h.seconds, 4, 0.1, "1 + 1 + 2 seconds"); assert.equal(h.rate, 44100); } },
    { files: ["tone.wav", "tone.wav", "tone.wav"], with: { how: "fade", gap: 0.5 }, check: async (out, help) => near((await heard(out, help)).seconds, 2, 0.001, "3 seconds less two half ones") },
    { files: ["tone.wav", "broken.wav"], error: /can't find a sound/ },
  ],
  "change-volume": [
    { files: ["tone.wav"], with: { how: "by", by: -6 }, check: async (out, help) => near((await heard(out, help)).loudest, (12000 / 32768) * 0.5012, 0.001) },
    { files: ["tone.wav"], with: { how: "by", by: 30 }, check: async (out, help) => { near((await heard(out, help)).loudest, 0.966, 0.002); assert.match(out[0].note, /not more/); } },
    { files: ["tone.wav"], with: { how: "keep", in: 0.5, out: 0.5 }, check: async (out, help) => { const { x } = await heard(out, help), top = (a, b) => Math.max(...x.slice(a, b).map(Math.abs)); assert.ok(top(0, 80) < 0.01 && top(7920, 8000) < 0.01); near(top(1950, 2050), 0.366 / 2, 0.02, "half way up"); near(top(3950, 4050), 0.366, 0.01); } },
  ],
  "speed-and-pitch": [
    { files: ["tone.wav"], with: { tempo: 0.5, semi: 12 }, check: async (out, help) => { const h = await heard(out, help); near(h.seconds, 2, 0.001); near(waves(h.x, 8000), 880, 1, "one octave up"); } },
    { files: ["tone.wav"], with: { tempo: 1, semi: 0 }, error: /would change nothing/ },
    { do: async () => { for (const [t, s] of [[2, 0], [0.5, 0], [1, 7], [1.5, -5], [1.1, 0.5]]) { const y = (await speedAndPitch([sine(440, 2)], 44100, t, s))[0]; near(y.length / 44100, 2 / t, 0.001, "length"); near(1200 * Math.log2(waves(y, 44100) / 440), s * 100, 3, "cents"); } const r = (await resample([sine(1000, 1)], 48000 / 44100))[0]; assert.equal(r.length, 48000); near(pitch(r, 48000), 1000, 0.5); } },
  ],
  "remove-silence": [
    { do: async (page, help) => { // one second of tone, two of silence, one of tone; 0.3 of the pause stays
      const x = new Float32Array(32000); x.set(sine(440, 1, 8000), 0); x.set(sine(440, 1, 8000), 24000); assert.deepEqual(quietParts([x], 8000, 0.01, 4000), [[8000, 24000]]);
      await page.locator("input[type=file]").first().setInputFiles({ name: "talk.wav", mimeType: "audio/wav", buffer: Buffer.from(wavOf([x], 8000)) }); await page.getByRole("button", { name: "Cut the pauses" }).click(); const f = await help.save(page.getByRole("button", { name: "Download" }).first()); near((await help.sound(f.bytes)).seconds, 2.3, 0.02); await page.getByText(/1 pause cut, 1\.7 seconds shorter/).waitFor();
    } },
    { files: ["tone.wav"], check: (out) => /no pause longer/.test(out.text) },
  ],
  "reverse-sound": [{ files: ["tone.wav"], check: async (out, help) => { const a = samples(help.file("tone.wav").buffer), { x } = await heard(out, help); assert.equal(x.length, a.length); for (const i of [0, 5, 4000, 7999]) near(x[i], a[7999 - i], 0.0001); } }],
  "loop-maker": [
    { files: ["tone.wav"], with: { over: 0.2, times: 3 }, check: async (out, help) => near((await heard(out, help)).seconds, 2.4, 0.001, "three times 0.8") },
    { files: ["tone.wav"], with: { over: 0.7 }, error: /Fade over less/ },
  ],
  "sound-to-wav": [
    { files: ["tone.mp3"], with: { bits: 24, rate: 8000, side: "stereo" }, check: async (out, help) => { const b = out[0].bytes, v = new DataView(b.buffer, b.byteOffset); assert.deepEqual([v.getUint16(22, true), v.getUint32(24, true), v.getUint16(34, true)], [2, 8000, 24]); near((await help.sound(b)).seconds, 2, 0.08); } },
    { files: ["clip.mp4"], check: async (out, help) => near((await heard(out, help)).seconds, 3, 0.1) },
  ],
  "waveform-picture": [{ files: ["tone.wav"], with: { w: 800, h: 200, style: "bars", bar: 40, color: "#ff0000", second: "#ff0000" }, check: async (out, help) => {
    const p = await help.image(out[0].bytes); assert.deepEqual([p.width, p.height], [800, 200]); assert.deepEqual(p.at(6, 100), [255, 0, 0, 255], "a bar"); assert.equal(p.at(18, 100)[3], 0, "the gap"); assert.match(out[1].bytes.toString("utf8"), /^<svg/); assert.equal(out[1].bytes.toString("utf8").match(/M/g).length, 40);
  } }],
  "sound-spectrum": [
    { files: ["tone.wav"], check: async (out, help) => { assert.match(out.text, /440 Hz/); assert.match(out.text, /A4/); assert.match(out.text, /-8\.7 dB/); const p = await help.image(out[0].bytes); assert.ok(p.width > 1200); } }, // 20 log(12000 / 32768) = -8.73
    { do: async () => { near(loudness([sine(997, 5, 48000, 1)], 48000), -3.01, 0.02, "ITU-R BS.1770: 0 dB at 997 Hz in one channel"); const x = sine(997, 5, 44100, 10 ** (-23 / 20)); near(loudness([x, x], 44100), -23, 0.03); const c4 = noteOf(261.6256); assert.equal(c4.name + c4.octave, "C4"); near(hzOf(33), 55, 1e-9); } },
  ],

  // The pretend microphone beeps, the pretend camera shows a green picture with a clock.
  "voice-recorder": [
    { do: async (page, help) => {
      const devices = await watchDevices(page);
      await page.getByRole("button", { name: "Record", exact: true }).click(); await page.getByText("Recording", { exact: true }).waitFor(); await page.waitForTimeout(2400);
      await page.getByRole("button", { name: "Pause" }).click(); await page.waitForTimeout(1500); await page.getByRole("button", { name: "Go on" }).click(); await page.waitForTimeout(1000); await page.getByRole("button", { name: "Stop" }).click();
      const f = await help.save(page.getByRole("button", { name: "M4A", exact: true })); assert.match(f.name, /^Voice \d{4}-\d\d-\d\d \d\d\.\d\d\.\d\d\.m4a$/);
      const h = await help.sound(f.bytes); near(h.seconds, 3.4, 0.9, "the pause is not in it"); assert.ok(h.loudest > 0.01, "something can be heard");
      assert.deepEqual(await devices(), ["ended"], "the microphone is off again");
      const w = await help.save(page.getByRole("button", { name: "WAV", exact: true })); near((await help.sound(w.bytes)).seconds, h.seconds, 0.1);
      await page.getByRole("button", { name: "Edit", exact: true }).click(); await page.waitForURL("**/tools/sound-editor"); await page.getByText("All of it is marked").waitFor();
    } },
    leaving("Record"),
    denied("Record", "did not allow the microphone"), denied("Record", "No microphone was found", "NotFoundError"),
  ],
  "screen-recorder": [
    { do: async (page, help) => { // a drawn picture takes the place of the screen, which a test can't choose
      await page.evaluate(() => { navigator.mediaDevices.getDisplayMedia = async () => { const c = document.createElement("canvas"); c.width = 640; c.height = 360; const x = c.getContext("2d"); let n = 0; const id = setInterval(() => { x.fillStyle = n++ % 2 ? "#c00" : "#0a0"; x.fillRect(0, 0, 640, 360); if (n > 200) clearInterval(id); }, 40); return (window.shown = c.captureStream(25)); }; });
      const devices = await watchDevices(page);
      await page.getByRole("switch", { name: "Record my voice as well" }).click(); await page.getByRole("button", { name: "Choose what to record" }).click(); await page.getByRole("button", { name: "Stop" }).waitFor(); await page.waitForTimeout(2500); await page.getByRole("button", { name: "Stop" }).click();
      const f = await help.save(page.getByRole("button", { name: /^(MP4|WEBM)$/ })); assert.match(f.name, /^Screen .*\.(mp4|webm)$/); assert.ok(f.bytes.length > 5000); near((await help.sound(f.bytes)).seconds, 2.5, 0.9, "with the voice");
      assert.deepEqual(await devices(), ["ended"]); assert.deepEqual(await page.evaluate(() => window.shown.getTracks().map((t) => t.readyState)), ["ended"]);
    } },
    { do: async (page) => { await page.evaluate(() => { navigator.mediaDevices.getDisplayMedia = async () => { throw new DOMException("", "NotAllowedError"); }; }); await page.getByRole("button", { name: "Choose what to record" }).click(); await page.getByText("Nothing was chosen to record").waitFor(); } },
  ],
  "camera-recorder": [
    { with: { wait: "false" }, do: async (page, help) => {
      const devices = await watchDevices(page);
      await page.getByRole("button", { name: "Switch the camera on" }).click(); await page.getByRole("button", { name: "Record", exact: true }).click(); await page.waitForTimeout(2300); await page.getByRole("button", { name: "Stop" }).click();
      const f = await help.save(page.getByRole("button", { name: /^(MP4|WEBM)$/ })); assert.ok(f.bytes.length > 5000); near((await help.sound(f.bytes)).seconds, 2.3, 0.9);
      await page.getByRole("button", { name: "Switch it off" }).click(); assert.deepEqual(await devices(), ["ended", "ended"]);
    } },
    leaving("Switch the camera on"), denied("Switch the camera on", "did not allow the camera or the microphone"),
  ],
  "photo-booth": [
    { with: { look: "bw", shape: "one", frame: "#ff0000", words: "Anna and Ben" }, do: async (page, help) => {
      const devices = await watchDevices(page);
      await page.getByRole("button", { name: "Switch the camera on" }).click(); await page.getByRole("button", { name: "Take a picture" }).click();
      const f = await help.save(page.getByRole("button", { name: "Download" })), p = await help.image(f.bytes); assert.deepEqual([p.width, p.height], [872, 766]); assert.deepEqual(p.at(5, 5), [255, 0, 0, 255], "the frame"); const [r, g, b] = p.at(400, 300); assert.ok(Math.abs(r - g) < 2 && Math.abs(g - b) < 2, `grey, not ${r} ${g} ${b}`);
      await page.getByRole("button", { name: "Switch it off" }).click(); assert.deepEqual(await devices(), ["ended"]);
      // the looks against the numbers of the filter standard: pure red in grey is 0.2126, sepia turns white to full, full, 0.937
      assert.deepEqual(through([255, 0, 0], "plain"), [255, 0, 0]); near(through([255, 0, 0], "bw")[0], (0.2126 * 255 - 127.5) * 1.2 + 127.5, 0.01); near(through([100, 100, 100], "bold")[1], (100 - 127.5) * 1.15 + 127.5, 0.01);
    } },
    { do: async (page, help) => { await page.getByRole("button", { name: "Switch the camera on" }).click(); await page.getByRole("button", { name: "Take four pictures" }).click(); await page.getByRole("button", { name: "Download" }).waitFor({ timeout: 25000 }); const p = await help.image((await help.save(page.getByRole("button", { name: "Download" }))).bytes); assert.deepEqual([p.width, p.height], [872, 4 * 636 + 36]); } },
    leaving("Switch the camera on"), denied("Switch the camera on", "did not allow the camera"),
  ],

  "instrument-tuner": [
    { do: async (page) => { await humming(page, 110 * 2 ** (20 / 1200)); await page.getByRole("button", { name: "Start listening" }).click(); await page.getByText("Too high, loosen it").waitFor(); await page.waitForTimeout(1500); const t = await page.locator(".md-tuner").innerText(); assert.match(t, /A\s*2/); assert.match(t, /111\.3 Hz, \+(19|20|21) cents/); } }, // the A string twenty cents too high
    { with: { set: "bass" }, do: async (page) => { await humming(page, 41.2034); await page.getByRole("button", { name: "Start listening" }).click(); await page.getByText("In tune").waitFor(); assert.match(await page.locator(".md-tuner").innerText(), /E\s*1/); } },
    { with: { set: "any", a4: "442" }, do: async (page) => { await humming(page, 442); await page.getByRole("button", { name: "Start listening" }).click(); await page.getByText("In tune").waitFor(); } },
    { with: { a4: "44" }, do: (page) => page.getByText("from 390 to 470").waitFor() }, denied("Start listening", "did not allow the microphone"), leaving("Start listening"),
  ],
  "chord-finder": [
    { do: async (page) => {
      const flat = (c) => shapesOf(...c)[0].frets.map((f) => (f < 0 ? "x" : f)).join("");
      // shapes every song book prints first
      for (const [root, type, want] of [["C", "maj", "x32010"], ["D", "maj", "xx0232"], ["E", "maj", "022100"], ["G", "maj", "320003"], ["A", "maj", "x02220"], ["F", "maj", "133211"], ["A", "m", "x02210"], ["E", "m", "022000"], ["D", "m", "xx0231"], ["B", "m", "x24432"], ["C", "7", "x32310"], ["G", "7", "320001"], ["A", "7", "x02020"], ["D", "7", "xx0212"], ["E", "7", "020100"], ["B", "7", "x21202"], ["F#", "m", "244222"], ["Bb", "maj", "x13331"]]) assert.equal(flat([root, type]), want, root + type);
      for (const [root, type, want] of [["C", "maj", "0003"], ["G", "maj", "0232"], ["F", "maj", "2010"], ["A", "m", "2000"], ["D", "m", "2210"], ["E", "m", "0432"], ["G", "7", "0212"]]) assert.equal(flat([root, type, "ukulele"]), want, `${root}${type} ukulele`);
      assert.deepEqual([chordNotes("Eb", "m"), chordNotes("C#", "maj"), chordNotes("C", "dim7"), chordNotes("F#", "7")], [["Eb", "Gb", "Bb"], ["C#", "E#", "G#"], ["C", "Eb", "Gb", "Bbb"], ["F#", "A#", "C#", "E"]]);
      const all = (l) => l.map((c) => chordName(c.root, c.type)).join(" "); assert.equal(all(keyChords("G")), "G Am Bm C D Em F♯dim"); assert.equal(all(keyChords("A", true, true)), "Am7 Bm7♭5 Cmaj7 Dm7 Em7 Fmaj7 G7"); assert.equal(all(nameChord([60, 64, 67, 69])), "C6 Am7"); assert.equal(nameChord([64, 67, 72])[0].bass, "E");
      await page.getByLabel("Note", { exact: true }).selectOption("Eb"); await page.getByLabel("Chord", { exact: true }).selectOption("m7"); await page.getByText("E♭ · G♭ · B♭ · D♭").waitFor(); await page.getByRole("button", { name: "Play", exact: true }).click(); await page.getByRole("button", { name: "Play shape 1" }).click();
    } },
    { with: { mode: "name" }, do: async (page) => { await page.locator(".md-chord-name").filter({ hasText: /^C$/ }).waitFor(); await page.getByRole("button", { name: "E4" }).click(); await page.getByRole("button", { name: "E♭4".replace("E♭", "D♯") }).click(); await page.locator(".md-chord-name").filter({ hasText: /^Cm$/ }).waitFor(); await page.getByRole("button", { name: "Clear" }).click(); await page.getByText("Press some keys").waitFor(); } },
  ],
  "online-piano": [
    { do: async (page, help) => {
      for (const m of [36, 57, 69, 81]) near(1200 * Math.log2(waves(lowpass(pianoNote(m), hzOf(m)), 44100) / hzOf(m)), 0, 12, `key ${m} in cents`);
      await page.getByRole("button", { name: "Record", exact: true }).click(); await page.keyboard.down("KeyA"); await page.waitForTimeout(400); await page.keyboard.up("KeyA"); await page.keyboard.down("KeyD"); await page.keyboard.down("KeyG"); await page.waitForTimeout(600); await page.keyboard.up("KeyD"); await page.keyboard.up("KeyG"); await page.getByRole("button", { name: /^Stop/ }).click();
      await page.getByText(/Recorded: 3 notes, 0:01/).waitFor(); const f = await help.save(page.getByRole("button", { name: "Save as WAV" })), h = await help.sound(f.bytes); near(h.seconds, 3, 0.5, "a second and two to ring out"); assert.ok(h.loudest > 0.05 && h.loudest <= 1, `as loud as ${h.loudest}`);
      await page.waitForTimeout(800); await page.reload(); await page.getByText(/Recorded: 3 notes/).waitFor();
    } },
    { phone: true, do: async (page) => { await page.getByRole("button", { name: "C3", exact: true }).tap(); await page.getByRole("button", { name: "One octave higher" }).tap(); await page.getByRole("button", { name: "C4", exact: true }).waitFor(); } },
    { do: async (page) => { await page.getByRole("button", { name: "Play an example" }).click(); await page.locator(".md-keys [data-on]").first().waitFor(); await page.getByRole("button", { name: /^Stop/ }).click(); await page.waitForTimeout(100); assert.equal(await page.locator(".md-keys [data-on]").count(), 0); } },
  ],
  "drum-machine": [
    { do: async (page, help) => {
      // at 120 BPM a sixteenth is an eighth of a second; half swing moves every second one by 0.0625
      const p = { bpm: 120, swing: 50, rows: { kick: "X...............", hat: ".x.............." } }; assert.deepEqual(hitsOf(p), [{ at: 0, drum: "kick", loud: 1 }, { at: 0.1875, drum: "hat", loud: 0.62 }]);
      const b = beat({ bpm: 120, swing: 0, rows: { clap: "....X..........." } }), d = drum("clap"); assert.equal(b.length, 88200); assert.equal(b[22049], 0); near(b[22050 + 300], d[300] * 0.8, 1e-6); assert.ok(beat({ bpm: 60, rows: Object.fromEntries(["kick", "snare", "clap", "tom", "bell"].map((k) => [k, "XXXXXXXXXXXXXXXX"])) }).every((v) => Math.abs(v) <= 0.98));
      await page.getByLabel("Start from a beat").selectOption("house"); const f = await help.save(page.getByRole("button", { name: "Save as WAV" })); assert.equal(f.name, "beat-124bpm.wav"); near((await help.sound(f.bytes)).seconds, (4 * 4 * 60) / 124, 0.001, "four bars");
      await page.getByRole("button", { name: "Clear" }).click(); const s = page.getByRole("button", { name: /^Kick, step 3/ }); await s.click(); await page.getByRole("button", { name: "Kick, step 3: loud" }).click(); await page.getByRole("button", { name: "Kick, step 3: soft" }).click(); await page.getByRole("button", { name: "Kick, step 3: off" }).waitFor();
      await page.getByRole("button", { name: "Play", exact: true }).click(); await page.locator(".md-step[data-now]").first().waitFor(); await page.getByRole("button", { name: "Stop", exact: true }).click(); assert.equal(await page.locator(".md-step[data-now]").count(), 0);
    } },
  ],
  "tap-tempo": [
    { do: async (page) => {
      const l = [0, 500, 1000, 1500, 2000]; near(tempoOf(l).bpm, 120, 1e-9); near(tempoOf([0, 510, 990, 1505, 2000]).bpm, 120, 1); assert.deepEqual(noteTable(120)[2], ["Quarter", 500, 750, 333.3]); assert.deepEqual(noteTable(100)[3], ["Eighth", 300, 450, 200]);
      await page.evaluate(async () => { const t0 = performance.now(); for (let i = 0; i < 8; i++) { while (performance.now() < t0 + i * 400) await new Promise((r) => setTimeout(r, 1)); document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "x", bubbles: true })); } });
      const m = (await page.locator(".tl-big-value").innerText()).match(/[\d.]+/)[0]; near(Number(m), 150, 3, "a tap every 400 thousandths");
    } },
    { phone: true, do: async (page) => { await page.locator(".md-tap").tap(); await page.getByText("Any key of the keyboard").waitFor(); await page.waitForTimeout(300); await page.locator(".md-tap").tap(); await page.getByText("a few more").waitFor(); } },
  ],
  "tone-generator": [
    { with: { seconds: 3 }, do: async (page, help) => { await page.getByLabel("Frequency in Hz").fill("1000"); await page.getByText("B5 +21 cents").waitFor(); const f = await help.save(page.getByRole("button", { name: "Save 3 seconds as WAV" })), h = await help.sound(f.bytes); assert.equal(f.name, "tone-1000hz.wav"); near(h.seconds, 3, 1e-6); near(waves(samples(f.bytes), 44100), 1000, 0.01, "Hz"); near(h.loudest, 0.36 * 0.5, 0.001, "at 60 percent"); await page.getByRole("button", { name: "Play", exact: true }).click(); await page.getByRole("button", { name: "Octave down" }).click(); assert.equal(await page.getByLabel("Frequency in Hz").inputValue(), "500"); await page.getByRole("button", { name: "Stop", exact: true }).click(); } },
    { with: { wave: "square", sweep: "true", to: "800", seconds: 2 }, do: async (page, help) => { await page.getByLabel("Frequency in Hz").fill("200"); const x = samples((await help.save(page.getByRole("button", { name: "Save 2 seconds as WAV" }))).bytes); near(waves(x.subarray(43000, 45200), 44100), 400, 6, "half way between 200 and 800 on a slide"); } },
    { do: async (page) => { await page.getByLabel("Frequency in Hz").fill("high"); await page.getByText("Write a frequency from 1 to 22,000 Hz").waitFor(); assert.ok(await page.getByRole("button", { name: "Play", exact: true }).isDisabled()); } },
  ],
  "noise-player": [
    { do: async (page, help) => {
      // each octave holds twice the frequencies: white gets 3 dB more, pink stays, brown gets 3 dB less
      for (const [k, want] of [["white", 3.01], ["pink", 0], ["brown", -3.01]]) octaves(noise(k, 44100, 11), 44100).forEach((v) => near(v, want, 0.5, `${k} noise`));
      for (const k of ["rain", "sea", "wind", "fire", "crickets"]) { const x = noise(k, 22050, 6); assert.equal(x.length, 132300); assert.ok(x.every((v) => Math.abs(v) < 1)); }
      await page.getByRole("button", { name: /^White noise/ }).click(); await page.getByRole("button", { name: "Play", exact: true }).click(); await page.getByRole("button", { name: "Stop", exact: true }).click(); const f = await help.save(page.getByRole("button", { name: "Save 30 seconds" })), h = await help.sound(f.bytes); assert.equal(f.name, "white-rain.wav"); near(h.seconds, 30, 1e-6); assert.ok(h.loudest > 0.05 && h.loudest < 0.96);
    } },
    { do: async (page) => { await page.getByRole("button", { name: /^Rain/ }).click(); await page.getByText("Press a sound to add it").waitFor(); assert.ok(await page.getByRole("button", { name: "Play", exact: true }).isDisabled()); } },
  ],
  "hearing-test": [{ do: async (page) => {
    await page.getByRole("button", { name: "Play", exact: true }).click(); await page.getByRole("button", { name: "It is quiet and clear, go on" }).click(); await page.getByRole("button", { name: "Play", exact: true }).click(); await page.waitForTimeout(3800); await page.getByRole("button", { name: "I can't hear it any more" }).click();
    await page.getByRole("button", { name: "Play", exact: true }).click(); await page.waitForTimeout(2800); await page.getByRole("button", { name: "I can't hear it any more" }).click();
    const t = await page.locator(".tl-big-value").innerText(), [low, high] = t.replaceAll(",", "").match(/\d+/g).map(Number); near(high, 8000 * 2.5 ** (3 / 26), 250, "3 seconds into the slide from 8,000 to 20,000"); near(low, 80 * (15 / 80) ** (2 / 26), 4, "2 seconds down from 80");
  } }],
  "sound-board": [
    { do: async (page, help) => { await page.locator("input[type=file]").first().setInputFiles(help.file("tone.mp3")); await page.locator(".md-pad").first().getByText("tone").waitFor(); await page.keyboard.press("1"); await page.locator(".md-pad[data-on]").waitFor(); await page.getByRole("button", { name: "Stop all" }).click(); await page.locator(".md-pad[data-on]").waitFor({ state: "detached" }); await page.getByRole("button", { name: /^Ding/ }).click(); assert.equal(await page.locator(".md-pad[data-on]").count(), 1); await page.locator(".md-pad[data-on]").waitFor({ state: "detached", timeout: 4000 }); await page.waitForTimeout(700); await page.reload(); await page.locator(".md-pad").first().getByText("tone").waitFor(); } },
    { do: async (page, help) => { await page.locator("input[type=file]").first().setInputFiles(help.file("broken.mp3")); await page.keyboard.press("1"); await page.getByText("can't find a sound").waitFor(); } },
  ],
  teleprompter: [
    { with: { wait: "false", speed: 120 }, do: async (page) => { await page.getByLabel("Your text").fill(Array.from({ length: 240 }, (_, i) => `word${i}`).join(" ")); await page.getByText("240 words, 2:00 at this speed").waitFor(); await page.getByRole("button", { name: "Start" }).click(); await page.waitForTimeout(5000); await page.getByRole("button", { name: "Pause" }).click(); assert.match(await page.locator(".md-prompt-left").innerText(), /1:5[3-6] left/); } }, // five of 120 seconds are gone
    { do: async (page) => { await page.getByLabel("Your text").fill(""); await page.getByText("Write your text below").waitFor(); assert.ok(await page.getByRole("button", { name: "Start" }).isDisabled()); } },
  ],

  "convert-video": [
    server("clip.mp4", "Convert", { to: "webm" }, { set: pick("WebM"), out: "clip.webm" }),
    { do: async (page, { file }) => { await page.locator("input[type=file]").first().setInputFiles(file("clip.mp4")); await page.getByRole("button", { name: "Convert", exact: true }).click(); await page.locator(".tl-note[data-kind=error]").first().waitFor(); assert.match(await page.locator(".tl-note[data-kind=error]").first().innerText(), /server|connection|answer/i); } },
  ],
  "mov-to-mp4": [server("clip.mp4", "Convert", { to: "mp4" })], "webm-to-mp4": [server("clip.mp4", "Convert", { to: "mp4" })],
  "compress-video": [server("clip.mp4", "Compress", { level: "small", height: 720 }, { set: async (p) => { await pick("Small")(p); await pick("720p")(p); } }), refused("clip.mp4", "Compress", "already small enough", pick("A size")), refused("clip.mp4", "Compress", "from 1 to 190", async (p) => { await pick("A size")(p); await write("At most", "500")(p); })],
  "trim-video": [
    server("clip.mp4", "Trim", { from: 0.5, to: 2 }, { set: async (p) => { await write("Start", "0:00.5")(p); await write("End", "2")(p); await p.getByText("1.5 seconds").waitFor(); } }),
    server("clip.mp4", "Trim", { from: 1, to: 1200 }, { set: async (p) => { await p.getByRole("slider", { name: "Start of the part" }).focus(); await p.keyboard.press("Shift+ArrowRight"); } }), // with the arrow keys; no end means the end
    refused("clip.mp4", "Trim", "end has to come after", async (p) => { await write("Start", "2")(p); await write("End", "1")(p); }), refused("clip.mp4", "Trim", "can't read the start", write("Start", "soon")),
  ],
  "crop-video": [
    server("clip.mp4", "Crop", { x: 70, y: 0, w: 180, h: 180 }, { set: async (p) => { await pick("1:1")(p); await p.getByText("180 x 180").waitFor(); } }), // a square around the middle of 320 x 180
    { do: async (page, help) => {
      const f = { x: 32, y: 18, w: 256, h: 144 }; assert.deepEqual(pulled(f, "se", 1000, 1000, 320, 180, 0), { x: 32, y: 18, w: 288, h: 162 }); assert.deepEqual(pulled(f, "nw", 56, 0, 320, 180, 0), { x: 88, y: 18, w: 200, h: 144 }); assert.deepEqual(pulled(f, "all", -100, 5, 320, 180, 0), { x: 0, y: 23, w: 256, h: 144 }); assert.deepEqual(frameIn({ x: 300, y: 170, w: 5, h: 5 }, 320, 180), { x: 300, y: 164, w: 16, h: 16 });
      await page.locator("input[type=file]").first().setInputFiles(help.file("clip.mp4")); await page.getByText("256 x 144").waitFor(); const c = await page.getByRole("button", { name: "Lower right corner" }).boundingBox(), k = (await page.locator(".md-crop").boundingBox()).width / 320;
      await page.mouse.move(c.x + 20, c.y + 20); await page.mouse.down(); await page.mouse.move(c.x + 20 - 56 * k, c.y + 20 - 44 * k, { steps: 6 }); await page.mouse.up(); assert.match(await page.locator(".md-stage-line").innerText(), /(198|200|202) x (98|100|102)/);
    } },
  ],
  "resize-video": [server("clip.mp4", "Resize", { height: 480 }, { set: pick("480p") }), server("clip.mp4", "Resize", { width: 200 }, { set: async (p) => { await pick("Own width")(p); await write("Width", "200")(p); } }), refused("clip.mp4", "Resize", "from 16 to 7680", async (p) => { await pick("Own width")(p); await write("Width", "wide")(p); })],
  "rotate-video": [server("clip.mp4", "Turn it", { turn: 270 }, { set: async (p) => { await pick("Left")(p); await p.getByText("180 x 320").waitFor(); } }), server("clip.mp4", "Turn it", { turn: 0, flip: "h" }, { set: pick("Mirror") })],
  "video-speed": [server("clip.mp4", "Change the speed", { speed: 2, keepPitch: true }, { with: { speed: 2 }, set: (p) => p.getByText("1.5 seconds").waitFor() }), { ...refused("clip.mp4", "Change the speed", "speed it has already"), with: { speed: 1 } }],
  "mute-video": [server("clip.mp4", "Remove the sound", {})],
  "video-to-gif": [server("clip.mp4", "Make a GIF", { from: 0, to: 2, width: 320, fps: 10 }, { with: { width: 320, fps: 10 }, set: write("End", "2"), out: "clip.gif" }), refused("clip.mp4", "Make a GIF", "30 seconds long at most", write("End", "45"))],
  "video-to-mp3": [server("clip.mp4", "Take the sound out", { to: "mp3" }, { out: "clip.mp3" })],
  "convert-audio": [server("tone.wav", "Convert", { to: "mp3", kbps: 192 }, { out: "tone.mp3" }), server("tone.wav", "Convert", { to: "flac" }, { set: pick("FLAC"), out: "tone.flac.mp3" })],
  "m4a-to-mp3": [server("tone.wav", "Convert", { to: "mp3", kbps: 192 }, { out: "tone.mp3" })], "wav-to-mp3": [server("tone.wav", "Convert", { to: "mp3", kbps: 320 }, { set: pick("320"), out: "tone.mp3" })],
  "even-loudness": [server("tone.wav", "Make it even", { lufs: -16, to: "mp3" }, { out: "tone.mp3" }), server("tone.wav", "Make it even", { lufs: -18, to: "wav" }, { set: async (p) => { await pick("Own value")(p); await pick("WAV")(p); }, out: "tone.mp3" })],
};
