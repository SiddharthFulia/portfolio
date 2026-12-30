import { pngChunk, pngChunks } from "../../src/tools/kits/image/formats.js";

// photo.jpg: 640 x 400, quarters red, green / blue, white. logo.png: 300 x 200, an orange square on nothing.
const near = (assert, got, want, by = 14, what = "") => got.slice(0, want.length).forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= by, `${what} is ${got}, not ${want}`));
const RED = [254, 0, 0], GREEN = [0, 255, 0], BLUE = [0, 0, 254], WHITE = [255, 255, 255];

/** Opens files on a page of its own kind. */
async function open(page, { file }, ...names) {
  await page.locator(".tl-page input[type=file]").first().setInputFiles(names.map(file));
  await page.locator(".im-out .tl-result-line, .im-stage .tl-note").first().waitFor();
}
/** Waits until nothing is worked on any more, then takes what the download button gives. */
async function result(page, { save, image }) {
  await page.waitForTimeout(450);
  await page.waitForFunction(() => !document.querySelector(".tl-panel[aria-busy=true]"));
  const r = await save(page.locator(".tl-result-line").first().getByRole("button", { name: "Download", exact: true }));
  return { ...r, ...(/\.(png|jpe?g|webp)$/.test(r.name) ? await image(r.bytes, `image/${r.name.split(".").pop().replace("jpg", "jpeg")}`) : {}) };
}
/** Its box, once the page no longer moves under it and the picture is drawn. */
async function still(page, thing) {
  await thing.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !document.querySelector(".tl-panel[aria-busy=true]"));
  for (let was = ""; ;) { await page.waitForTimeout(150); const b = await thing.boundingBox(), now = JSON.stringify(b); if (now === was) return b; was = now; }
}
/** Drags with real pointer events from the middle of a thing. */
async function drag(page, thing, dx, dy) {
  await thing.scrollIntoViewIfNeeded(); await page.waitForTimeout(120);
  const b = await thing.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2); await page.mouse.move(x + dx, y + dy); await page.mouse.up();
}
/** Opens a file the way Windows gives one whose ending it doesn't know: without a kind. */
const openUnknown = (page, name, buffer) => page.evaluate(([n, b]) => { const box = document.querySelector(".tl-page input[type=file]"), d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], n)); box.files = d.files; box.dispatchEvent(new Event("change", { bubbles: true })); }, [name, Buffer.from(buffer).toString("base64")]);
/** The same picture twice, as an animation in a PNG file. */
function movingPng(b) {
  const list = pngChunks(b), body = Buffer.concat(list.filter((c) => c.type === "IDAT").map((c) => c.data)), size = b.subarray(16, 24), n = (...v) => { const o = Buffer.alloc(v.length * 4); v.forEach((x, i) => o.writeUInt32BE(x, i * 4)); return o; };
  const turn = (no) => pngChunk("fcTL", Buffer.concat([n(no), size, n(0, 0), Buffer.from([0, 1, 0, 10, 0, 0])]));
  return Buffer.concat([b.subarray(0, 33), pngChunk("acTL", n(2, 0)), turn(0), pngChunk("IDAT", body), turn(1), pngChunk("fdAT", Buffer.concat([n(2), body])), pngChunk("IEND", Buffer.alloc(0))]);
}
/** Like Safari, which gives a PNG when a canvas is asked for WebP. */
const withoutWebp = async (page) => { await page.addInitScript(() => { for (const name of ["toBlob", "toDataURL"]) { const own = HTMLCanvasElement.prototype[name]; HTMLCanvasElement.prototype[name] = function (...a) { return own.apply(this, a.map((x) => (x === "image/webp" ? "image/png" : x))); }; } }); await page.reload(); await page.locator(".tl-page input[type=file]").first().waitFor({ state: "attached" }); };
/** The file inside a data address in the result field. */
const inText = async (page) => { const t = await page.locator(".tl-out-text").inputValue(); return { t, bytes: Buffer.from(/base64,([A-Za-z0-9+/=]+)/.exec(t)?.[1] ?? t, "base64") }; };
const u32 = (b, at) => Buffer.from(b).readUInt32BE(at), ascii = (b, at, n) => Buffer.from(b).toString("latin1", at, at + n);
/** The photo with notes of a camera in it, put together here by hand: turned right, 1/250 s, Sydney. */
function withNotes({ file }) {
  const b = Buffer.alloc(400), jpg = file("photo.jpg").buffer; b.write("II*\0", 0, "latin1"); b.writeUInt32LE(8, 4);
  const list = (at, tags) => { b.writeUInt16LE(tags.length, at); tags.forEach(([tag, type, count, v], i) => { const p = at + 2 + i * 12; b.writeUInt16LE(tag, p); b.writeUInt16LE(type, p + 2); b.writeUInt32LE(count, p + 4); if (type === 3) b.writeUInt16LE(v, p + 8); else b.writeUInt32LE(v, p + 8); }); };
  list(8, [[0x10f, 2, 6, 200], [0x110, 2, 9, 210], [0x112, 3, 1, 6], [0x8769, 4, 1, 80], [0x8825, 4, 1, 140]]); b.write("Canon\0", 200, "latin1"); b.write("EOS R6 X\0", 210, "latin1");
  list(80, [[0x829a, 5, 1, 230], [0x829d, 5, 1, 238], [0x8827, 3, 1, 400], [0x9003, 2, 20, 250]]); [1, 250, 28, 10].forEach((n, i) => b.writeUInt32LE(n, 230 + i * 4)); b.write("2024:07:19 18:05:33\0", 250, "latin1");
  list(140, [[1, 2, 2, 0x53], [2, 5, 3, 280], [3, 2, 2, 0x45], [4, 5, 3, 304]]); [33, 1, 51, 1, 25, 1, 151, 1, 12, 1, 5436, 100].forEach((n, i) => b.writeUInt32LE(n, 280 + i * 4));
  return { name: "harbour.jpg", mimeType: "image/jpeg", buffer: Buffer.concat([jpg.subarray(0, 2), Buffer.from([0xff, 0xe1, 408 >> 8, 408 & 255]), Buffer.from("Exif\0\0", "latin1"), b, jpg.subarray(2), Buffer.from("a film hidden behind the picture")]) };
}

/** An animation of 8 x 8 px written byte by byte: one colour for each picture, delays in hundredths of a second. */
function tinyGif(colors, delays) {
  const out = [...Buffer.from("GIF89a"), 8, 0, 8, 0, 0x91, 0, 0]; for (let i = 0; i < 4; i++) out.push(...(colors[i] ?? [0, 0, 0])); out.push(0x21, 0xff, 11, ...Buffer.from("NETSCAPE2.0"), 3, 1, 0, 0, 0);
  // after two dots the table is emptied, so every code has three bits
  colors.forEach((_, n) => { const bits = []; const put = (c) => { for (let i = 0; i < 3; i++) bits.push((c >> i) & 1); }; for (let i = 0; i < 32; i++) { put(4); put(n); put(n); } put(5); const b = []; for (let i = 0; i < bits.length; i += 8) b.push(bits.slice(i, i + 8).reduce((s, v, k) => s | (v << k), 0)); out.push(0x21, 0xf9, 4, 0, delays[n], 0, 0, 0, 0x2c, 0, 0, 0, 0, 8, 0, 8, 0, 0, 2, b.length, ...b, 0); });
  return { name: "film.gif", mimeType: "image/gif", buffer: Buffer.from([...out, 0x3b]) };
}
/** What the browser's own reader finds in an animation. */
const film = (page, bytes) => page.evaluate(async (b) => { const d = new ImageDecoder({ data: new Uint8Array(b), type: "image/gif" }); await d.tracks.ready; await d.completed; const n = d.tracks.selectedTrack.frameCount, out = []; for (let i = 0; i < n; i++) { const { image } = await d.decode({ frameIndex: i }), c = new OffscreenCanvas(image.displayWidth, image.displayHeight), x = c.getContext("2d"); x.drawImage(image, 0, 0); out.push({ ms: image.duration / 1000, w: c.width, h: c.height, at: [...x.getImageData(c.width >> 2, c.height >> 2, 1, 1).data] }); } return { frames: out, loops: d.tracks.selectedTrack.repetitionCount }; }, [...bytes]);
/** A line drawn with a finger, as the phone sends it. */
async function finger(page, thing, points) {
  await thing.scrollIntoViewIfNeeded(); await page.waitForTimeout(150); const b = await thing.boundingBox(), cdp = await page.context().newCDPSession(page), at = ([x, y]) => [{ x: b.x + x * b.width, y: b.y + y * b.height }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(points[0]) }); for (const p of points.slice(1)) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(p) }); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await cdp.detach();
}
const line = (x0, y0, x1, y1, n = 12) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);

export default {
  "compress-image": [
    { files: ["photo.jpg"], with: { quality: 40 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([r.name, p.width, p.height], ["photo-small.webp", 640, 400]); assert.ok(p.at(100, 100)[0] > 230 && p.at(100, 100)[1] < 30, "the red quarter stays red"); } },
    { files: ["photo.jpg", "tall.webp"], with: { how: "size", kb: 20, to: "jpeg" }, check: (out, { assert }) => { assert.equal(out.length, 2); for (const r of out) assert.ok(r.bytes.length <= 20_000, `${r.name} has ${r.bytes.length} bytes`); } },
    { files: ["photo.jpg"], with: { edge: "1080" }, check: async ([r], { image }) => (await image(r.bytes, r.type)).width === 640 },
    { files: ["photo.jpg"], with: { how: "size", kb: 300, to: "jpeg" }, check: ([r], { assert, file }) => { assert.equal(Buffer.compare(Buffer.from(r.bytes), file("photo.jpg").buffer), 0, "a file that fits already is not written anew"); assert.match(r.note, /Under 300 KB already/); } },
    { do: async (page, help) => { // colour noise can't be made light by less quality alone, and that is said
      const noise = await page.evaluate(() => { const c = Object.assign(document.createElement("canvas"), { width: 900, height: 700 }), x = c.getContext("2d"), d = x.createImageData(900, 700); let n = 7; for (let i = 0; i < d.data.length; i++) { n = (n * 48271) % 2147483647; d.data[i] = i % 4 === 3 ? 255 : n & 255; } x.putImageData(d, 0, 0); return c.toDataURL("image/jpeg", 0.9).split(",")[1]; });
      await page.getByRole("radio", { name: "File size" }).click().catch(() => {}); await page.locator(".tl-page input[type=file]").first().setInputFiles({ name: "noise.jpg", mimeType: "image/jpeg", buffer: Buffer.from(noise, "base64") }); await page.getByRole("radio", { name: "File size" }).click(); await page.getByRole("slider", { name: "At most" }).focus(); await page.keyboard.press("Home"); await page.getByText(/fewer pixels too: it was 900 × 700/).waitFor(); help.assert.ok((await result(page, help)).bytes.length <= 20_000);
    } },
    { do: async (page, help) => { await withoutWebp(page); await page.locator(".tl-page input[type=file]").first().setInputFiles(help.file("tall.webp")); await page.getByRole("radio", { name: "JPG" }).waitFor(); help.assert.equal(await page.getByRole("radio", { name: "WebP" }).count(), 0, "no choice that can't work"); help.assert.equal((await result(page, help)).name, "tall-small.jpg"); } },
    { do: async (page, help) => { const dot = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"); await page.locator(".tl-page input[type=file]").first().setInputFiles({ name: "dot.png", mimeType: "image/png", buffer: dot }); await page.getByText(/As WebP it would be larger, so it stays as it was/).waitFor(); help.assert.equal((await result(page, help)).name, "dot.png"); } },
    { files: ["logo.png"], with: { to: "jpeg", back: "#112233" }, check: async ([r], { image, assert }) => near(assert, (await image(r.bytes, r.type)).at(5, 5), [0x11, 0x22, 0x33], 4, "the colour behind it") },
    { files: ["logo.png"], with: { to: "jpeg" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.ok(p.at(5, 5).slice(0, 3).every((v) => v > 245), "see-through becomes white, not black"); } },
    { files: ["broken.jpg"], error: /not a picture/ },
  ],

  // Shape
  "crop-image": [
    // a square, 94% of the 400 px that fit
    { files: ["photo.jpg"], with: { ratio: "1:1" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([r.name, p.width, p.height], ["photo-cropped.jpg", 376, 376]); } },
    { do: async (page, help) => { // exact numbers: the green quarter and nothing else
      await open(page, help, "photo.jpg");
      for (const [name, value] of [["Width", 320], ["Height", 200], ["From left", 320], ["From top", 0]]) { await page.getByLabel(name, { exact: true }).fill(String(value)); await page.keyboard.press("Tab"); }
      await page.getByRole("radio", { name: "PNG" }).click();
      const p = await result(page, help);
      help.assert.deepEqual([p.width, p.height], [320, 200]); for (const [x, y] of [[4, 4], [315, 4], [4, 194], [315, 194]]) near(help.assert, p.at(x, y), GREEN, 24, `${x}, ${y}`);
    } },
    { do: async (page, help) => { // with a hand: the right side goes 100 px to the left, then the box to the top left corner
      await open(page, help, "photo.jpg"); await page.waitForTimeout(400);
      const box = await page.locator(".im-box").boundingBox(), before = (await result(page, help)).width;
      await drag(page, page.getByRole("button", { name: /^right side/ }), -100, 0);
      const after = await result(page, help); help.assert.ok(Math.abs(before - after.width - (100 / box.width) * 640) <= 2, `${before} became ${after.width}`);
      await drag(page, page.getByRole("button", { name: /^The part that stays/ }), -900, -900);
      const p = await result(page, help); near(help.assert, p.at(2, 2), RED, 20, "top left"); help.assert.equal(p.width, after.width);
    } },
    { do: async (page, help) => { // the button was let go where the page couldn't see it: the side stays, and the next press works
      await open(page, help, "photo.jpg"); await page.waitForTimeout(400); const side = page.getByRole("button", { name: /^right side/ }), wide = () => page.getByRole("textbox", { name: "Width" }).inputValue(), b = await side.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      await side.evaluate((el) => el.addEventListener("pointerdown", (e) => { window.whose = e.pointerId; }, { capture: true, once: true }));
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 60, y); await page.waitForTimeout(400); const then = await wide();
      await side.evaluate((el) => el.dispatchEvent(new PointerEvent("pointermove", { pointerId: window.whose, buttons: 0, clientX: 5, clientY: 5, bubbles: true }))); await page.mouse.move(x - 160, y); await page.waitForTimeout(400);
      help.assert.equal(await wide(), then); await page.mouse.up(); help.assert.equal(String((await result(page, help)).width), then);
    } },
    { phone: true, do: async (page, help) => { // the arrow keys and a locked shape on a phone
      await open(page, help, "photo.jpg"); await page.getByRole("button", { name: "16 : 9" }).click();
      const b = await result(page, help); help.assert.ok(Math.abs(b.width / b.height - 16 / 9) < 0.02, `${b.width} x ${b.height}`);
      await page.getByRole("button", { name: /^bottom right corner/ }).focus(); for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowLeft");
      const c = await result(page, help); help.assert.ok(c.width < b.width && Math.abs(c.width / c.height - 16 / 9) < 0.02, `${c.width} x ${c.height}`);
      await page.getByRole("textbox", { name: "Width" }).fill("100,6"); await page.keyboard.press("Tab"); help.assert.equal((await result(page, help)).width, 101, "a comma works too");
    } },
    { files: ["broken.png"], error: /not a picture/ },
  ],
  "rotate-image": [
    // a quarter to the right: the blue quarter was at the bottom left and is now at the top left
    { files: ["photo.jpg"], with: { quarter: 1, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.deepEqual([p.width, p.height], [400, 640]); near(assert, p.at(100, 100), BLUE, 6, "top left"); near(assert, p.at(300, 100), RED, 6, "top right"); near(assert, p.at(300, 500), GREEN, 6, "bottom right"); } },
    // 640 x 400 turned by 45 degrees needs (640 + 400) / sqrt(2) = 735.4 px each way
    { files: ["photo.jpg"], with: { angle: 45, edge: "clear", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.deepEqual([p.width, p.height], [735, 735]); assert.equal(p.at(3, 3)[3], 0); } },
    { files: ["photo.jpg"], with: { angle: -10, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); for (const [x, y] of [[0, 0], [p.width - 1, 0], [0, p.height - 1], [p.width - 1, p.height - 1]]) assert.equal(p.at(x, y)[3], 255, "no empty corner"); assert.ok(p.width < 640 && p.height < 400 && p.width > 450); } },
  ],
  "flip-image": [
    { files: ["photo.jpg"], with: { to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 100), GREEN, 6, "top left"); near(assert, p.at(100, 300), WHITE, 6, "bottom left"); } },
    { files: ["photo.jpg"], with: { way: "both", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 100), WHITE, 6, "top left"); near(assert, p.at(500, 300), RED, 6, "bottom right"); } },
    // "As it was" can't be kept for a GIF, and that is said
    { do: async (page, help) => { await open(page, { file: (f) => f }, tinyGif([[255, 0, 0], [0, 255, 0]], [10, 10])); help.assert.equal((await result(page, help)).name, "film-mirrored.png"); await page.getByText(/GIF becomes PNG\. Only the first picture of the animation/).waitFor(); } },
    { do: async (page, help) => { await withoutWebp(page); await open(page, help, "tall.webp"); help.assert.equal((await result(page, help)).name, "tall-mirrored.jpg"); await page.getByText(/WebP becomes JPG/).waitFor(); } },
  ],
  "straighten-page": [
    // the points start at 12% and 88%: 0.76 x 640 = 486 and 0.76 x 400 = 304
    { files: ["photo.jpg"], with: { scan: "0" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([p.width, p.height], [486, 304]); near(assert, p.at(20, 20), RED, 20, "top left"); near(assert, p.at(470, 290), WHITE, 20, "bottom right"); } },
    { files: ["photo.jpg"], with: { scan: "0", shape: "a4" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.ok(Math.abs(p.width / p.height - 297 / 210) < 0.01, `${p.width} x ${p.height}`); } },
    { do: async (page, help) => { // top left goes to the far right: the lines cross
      await open(page, help, "photo.jpg"); const b = await page.locator(".im-box").boundingBox();
      await drag(page, page.getByRole("button", { name: /^Top left corner/ }), b.width * 0.85, b.height * 0.4);
      await page.getByText(/The lines cross/).waitFor();
    } },
  ],
  "clean-scan": [
    // grey that grows from black to white is light on paper: what is left of it is white, without colour
    { files: ["tall.webp"], with: { to: "png", look: "gray" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.ok(p.at(100, 500)[0] > 245 && p.at(100, 350)[0] > 235, `${p.at(100, 350)}`); } },
  ],
  "circle-crop": [
    // the middle 400 px: x = 100 is 220 in the photo and red, x = 300 is 420 and green
    { files: ["photo.jpg"], with: { ring: 0 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.deepEqual([r.name, p.width, p.height], ["photo-cut.png", 400, 400]); assert.equal(p.at(5, 5)[3], 0); near(assert, p.at(100, 150), RED, 6, "left"); near(assert, p.at(300, 150), GREEN, 6, "right"); } },
    { files: ["photo.jpg"], with: { ring: 10, ringColor: "#123456", size: "256" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.equal(p.width, 256); near(assert, p.at(128, 8), [0x12, 0x34, 0x56], 2, "the ring"); } },
    { do: async (page, help) => { await open(page, help, "photo.jpg"); await drag(page, page.getByRole("button", { name: /^The picture in the shape/ }), 600, 0); const p = await result(page, help); near(help.assert, p.at(300, 150), RED, 6, "dragged to the left end, so 300 is still red:"); } },
  ],
  "shape-crop": [
    { files: ["photo.jpg"], with: { shape: "diamond", ring: 0, size: "512" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.equal(p.width, 512); assert.equal(p.at(60, 60)[3], 0); assert.equal(p.at(256, 100)[3], 255); } },
  ],
  "round-corners": [
    { files: ["photo.jpg"], with: { radius: 50 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.equal(p.at(20, 20)[3], 0); near(assert, p.at(220, 3), [...RED, 255], 6, "the top side"); } },
    { files: ["photo.jpg"], with: { radius: 30, which: "bottom" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.equal(p.at(0, 0)[3], 255); assert.equal(p.at(0, 399)[3], 0); } },
  ],
  "frame-image": [
    // 10% of the shorter side, 400 px, on each side
    { files: ["photo.jpg"], with: { style: "line", width: 10, color: "#00ff00", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.deepEqual([p.width, p.height], [720, 480]); near(assert, p.at(39, 100), GREEN, 1, "the frame"); near(assert, p.at(44, 100), RED, 10, "the picture"); } },
    { files: ["photo.jpg"], with: { style: "instant", width: 5, words: "Hello" }, check: async ([r], { image }) => { const p = await image(r.bytes, r.type); return p.width === 680 && p.height > 480; } },
  ],
  "pad-image": [
    { files: ["photo.jpg"], with: { back: "color", color: "#ff00ff", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.deepEqual([p.width, p.height], [640, 640]); near(assert, p.at(320, 60), [255, 0, 255], 1, "above"); near(assert, p.at(100, 200), RED, 6, "the picture"); } },
    { files: ["photo.jpg"], with: { ratio: "own", own: "2 x 1", back: "clear" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([p.width, p.height], [800, 400]); } },
    { files: ["photo.jpg"], with: { ratio: "own", own: "wide" }, error: /two numbers/ },
  ],
  "trim-image": [
    { files: ["logo.png"], check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.deepEqual([p.width, p.height], [100, 100]); near(assert, p.at(1, 1), [255, 136, 0, 255], 2, "the square"); } },
    { files: ["photo.jpg"], check: async ([r], { image }) => (await image(r.bytes, r.type)).width === 640 },
  ],
  "split-image": [
    { files: ["photo.jpg"], with: { cols: 2, rows: 2, square: "0", to: "png" }, check: async ([r], { image, zip, assert }) => { const z = zip(r.bytes); assert.deepEqual(Object.keys(z), ["photo-1.png", "photo-2.png", "photo-3.png", "photo-4.png"]); const p = await image(z["photo-3.png"]); assert.deepEqual([p.width, p.height], [320, 200]); near(assert, p.at(160, 100), BLUE, 6, "the third piece"); } },
    { files: ["photo.jpg"], with: { cols: 2, rows: 2, square: "1", order: "post", to: "png" }, check: async ([r], { image, zip, assert }) => { const p = await image(zip(r.bytes)["photo-1.png"]); assert.deepEqual([p.width, p.height], [200, 200]); near(assert, p.at(100, 100), WHITE, 6, "the first to post is the last piece:"); } },
  ],
  "carousel-split": [
    { files: ["photo.jpg"], with: { slides: 2, shape: "1:1", to: "png" }, check: async ([r], { image, zip, assert }) => { const z = zip(r.bytes); assert.equal(Object.keys(z).length, 2); const p = await image(z["photo-2.png"]); assert.deepEqual([p.width, p.height], [320, 320]); near(assert, p.at(5, 5), GREEN, 20, "the second slide"); } },
  ],

  // Light and colour
  "adjust-photo": [
    { files: ["photo.jpg"], with: { brightness: 0, contrast: 0, highlights: 0, shadows: 0, saturation: 0, sharp: 0 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([r.name, p.width, p.height], ["photo-adjusted.jpg", 640, 400]); near(assert, p.at(100, 100), [255, 0, 0], 6, "with everything at 0 red"); } },
    // without colour each quarter becomes its own lightness: 0.2126, 0.7152 and 0.0722 of 255
    { files: ["photo.jpg"], with: { brightness: 0, contrast: 0, highlights: 0, shadows: 0, saturation: -100, sharp: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 100), [54, 54, 54], 4, "red"); near(assert, p.at(500, 100), [182, 182, 182], 4, "green"); near(assert, p.at(100, 300), [18, 18, 18], 4, "blue"); } },
    { files: ["broken.jpg"], error: /not a picture/ },
  ],
  "photo-filters": [
    { files: ["photo.jpg"], with: { look: "ink", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes), c = p.at(100, 100); assert.equal(r.name, "photo-filter.png"); assert.ok(c[0] === c[1] && c[1] === c[2], "ink has no colour"); } },
    { files: ["photo.jpg"], with: { look: "ink", amount: 0, to: "png" }, check: async ([r], { image, assert }) => near(assert, (await image(r.bytes)).at(100, 100), [254, 0, 0], 4, "with strength 0 red") },
  ],
  "black-and-white": [
    // only red counts: the red quarter becomes white, green and blue black
    { files: ["photo.jpg"], with: { r: 100, g: 0, b: 0, contrast: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 100), [254, 254, 254], 4, "red"); near(assert, p.at(500, 100), [0, 0, 0], 4, "green"); near(assert, p.at(100, 300), [0, 0, 0], 4, "blue"); } },
  ],
  "duotone-image": [
    { files: ["photo.jpg"], with: { dark: "#102030", light: "#ffcc00", contrast: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(500, 300), [255, 204, 0], 3, "white"); near(assert, p.at(100, 100), [0x10 + (0xff - 0x10) * 0.2126, 0x20 + (0xcc - 0x20) * 0.2126, 0x30 * (1 - 0.2126)], 4, "red"); } },
  ],
  "invert-colors": [
    { files: ["photo.jpg"], with: { to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 100), [0, 255, 255], 4, "red"); near(assert, p.at(500, 300), [0, 0, 0], 3, "white"); } },
    { files: ["photo.jpg"], with: { mode: "light", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes), c = p.at(100, 100); near(assert, p.at(500, 300), [0, 0, 0], 3, "white"); assert.ok(c[0] > c[1] && c[1] === c[2], "red stays reddish"); } },
  ],
  "two-colors": [
    { files: ["tall.webp"], with: { auto: "0", level: 50, soft: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 280), [0, 0, 0], 2, "above the middle"); near(assert, p.at(100, 325), [255, 255, 255], 2, "below the middle"); } },
    { files: ["tall.webp"], with: { to: "png", soft: 0 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 270), [0, 0, 0], 2, "the level it finds is near the middle:"); near(assert, p.at(100, 330), [255, 255, 255], 2, "below"); } },
  ],
  "film-look": [
    { files: ["photo.jpg"], with: { grain: 0, vignette: 100, leak: 0, fade: 0, warmth: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.ok(p.at(639, 399)[0] < p.at(360, 230)[0] - 60, "the corner is darker than the middle"); assert.ok(p.at(330, 210)[0] > 245, "the middle stays white"); } },
  ],
  "blur-image": [
    { files: ["photo.jpg"], with: { keep: "none", size: 5, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(320, 100), [127, 127, 0], 12, "on the edge of red and green"); near(assert, p.at(60, 60), [254, 0, 0], 6, "far from it"); } },
    { files: ["photo.jpg"], with: { keep: "spot", x: 50, y: 25, reach: 10, size: 5, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(306, 100), [254, 0, 0], 12, "sharp at the point"); assert.ok(p.at(306, 398)[0] > 40, "blurred away from it"); } },
  ],
  "sharpen-image": [
    { files: ["tall.webp"], with: { amount: 0, to: "png" }, check: async ([r], { image, assert }) => near(assert, (await image(r.bytes)).at(100, 300), [128, 128, 128], 4, "with 0 the middle") },
    { files: ["photo.jpg"], with: { amount: 100, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.equal(p.width, 640); near(assert, p.at(60, 60), [254, 0, 0], 4, "plain areas"); } },
  ],

  // Words on pictures
  "text-on-image": [
    { do: async (page, help) => { // a magenta label around the words, right in the middle of the picture
      await open(page, help, "photo.jpg"); await page.getByLabel("Your words", { exact: true }).fill("Hello there"); await page.getByRole("button", { name: "Label", exact: true }).click(); await page.getByLabel("Second colour", { exact: true }).fill("#ff00ff"); await page.getByRole("radio", { name: "PNG" }).click();
      const p = await result(page, help); let left = 999, right = 0, top = 999, bottom = 0;
      for (let y = 0; y < 400; y++) for (let x = 0; x < 640; x++) { const [r, g, b] = p.at(x, y); if (r > 245 && g < 12 && b > 245) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); } }
      help.assert.ok(right - left > 150 && Math.abs((left + right) / 2 - 320) < 3 && Math.abs((top + bottom) / 2 - 200) < 3, `${left} to ${right}, ${top} to ${bottom}`);
      await drag(page, page.getByRole("button", { name: /^The words/ }), 0, -100); const q = await result(page, help); help.assert.notEqual(Buffer.compare(p.bytes, q.bytes), 0, "dragging moves the words");
    } },
  ],
  "meme-maker": [
    { files: ["photo.jpg"], with: { bar: 1, barText: "Me:", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.ok(p.width === 640 && p.height > 420 && p.height < 520, `${p.height}`); near(assert, p.at(630, 4), WHITE, 1, "the bar"); near(assert, p.at(10, p.height - 395), RED, 8, "the picture under it"); } },
    { files: ["photo.jpg"], with: { to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); let white = 0; for (let x = 40; x < 300; x++) if (p.at(x, 44).every((v) => v > 250)) white++; assert.ok(white > 15, `${white} white points of the top line`); } },
    { do: async (page, help) => { // many words get smaller, instead of running out of the picture and over the line below
      await open(page, help, "photo.jpg"); await page.getByRole("textbox", { name: "Your words" }).fill("When you open forty tabs to compare one picture and the last is the first again. ".repeat(3)); await page.getByRole("radio", { name: "PNG" }).click(); const p = await result(page, help); let top = 0, middle = 0, words = 0;
      for (let x = 4; x < 316; x++) { for (let y = 0; y < 2; y++) top += p.at(x, y)[1] > 200; for (let y = 188; y < 199; y++) middle += p.at(x, y)[1] > 200; for (let y = 10; y < 180; y += 3) words += p.at(x, y)[1] > 200; } help.assert.deepEqual([top, middle], [0, 0]); help.assert.ok(words > 200);
    } },
  ],
  "watermark-image": [
    { files: ["photo.jpg", "logo.png"], with: { words: "MINE", x: 0, y: 0, alpha: 100, size: 20, color: "#ffff00", to: "png" }, check: async (list, { image, assert }) => { const p = await image(list[0].bytes); const yellow = (x0, y0) => { let n = 0; for (let y = y0; y < y0 + 200; y += 2) for (let x = x0; x < x0 + 320; x += 2) { const [r, g, b] = p.at(x, y); if (r > 240 && g > 240 && b < 30) n++; } return n; }; assert.ok(yellow(0, 0) > 200, "top left"); assert.equal(yellow(0, 200), 0, "bottom left"); } },
    { files: ["photo.jpg"], with: { words: "MINE", tiled: 1, alpha: 100, angle: -30, color: "#ffff00", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); for (const [x0, y0] of [[0, 0], [320, 0], [0, 200]]) { let n = 0; for (let y = y0; y < y0 + 200; y += 2) for (let x = x0; x < x0 + 320; x += 2) { const [a, b, c] = p.at(x, y); if (a > 230 && b > 230 && c < 60) n++; } assert.ok(n > 20, `${x0}, ${y0}: ${n}`); } } },
    { files: ["photo.jpg"], with: { words: "All rights to this picture stay with me and with nobody else in the world", alpha: 100, size: 30, color: "#ffff00", y: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); let edge = 0, all = 0; for (let y = 0; y < 60; y++) for (let x = 0; x < 320; x++) { const [a, b, c] = p.at(x, y), on = a > 230 && b > 200 && c < 60; all += on; if (x < 8) edge += on; } assert.ok(all > 100, `${all} yellow points`); assert.equal(edge, 0, "the first letter is whole"); } },
    { files: ["photo.jpg"], with: { words: " " }, error: /words of your mark/ },
  ],
  "date-stamp": [
    { files: ["photo.jpg"], with: { own: "2001-02-03", form: "dots", color: "#ff00ff", glow: 0, size: 10, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes), n = [0, 0, 0, 0]; for (let y = 0; y < 400; y++) for (let x = 0; x < 640; x++) { const [a, b, c] = p.at(x, y); if (a > 240 && b < 30 && c > 240) n[(y > 199) * 2 + (x > 319)]++; } assert.ok(n[3] > 300 && n[0] + n[1] + n[2] === 0, n.join(", ")); } },
    { do: async (page, help) => { await open(page, help, "photo.jpg"); await page.getByText(/no date from a camera/).waitFor(); } },
  ],
  "blur-areas": [
    { do: async (page, help) => { // a solid box from 25% to 50%, drawn with the mouse
      await open(page, help, "photo.jpg"); await page.getByRole("radio", { name: "PNG" }).click(); await page.getByRole("radio", { name: "Solid" }).click();
      const b = await still(page, page.locator(".im-box"));
      await page.mouse.move(b.x + b.width * 0.25, b.y + b.height * 0.1); await page.mouse.down(); await page.mouse.move(b.x + b.width * 0.4, b.y + b.height * 0.3); await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.4); await page.mouse.up();
      const p = await result(page, help); near(help.assert, p.at(240, 100), [16, 16, 20], 1, "covered"); near(help.assert, p.at(140, 100), RED, 6, "beside it"); near(help.assert, p.at(340, 100), GREEN, 6, "to the right");
      await page.locator(".im-item-hold").focus(); await page.keyboard.press("Delete"); const q = await result(page, help); near(help.assert, q.at(240, 100), RED, 6, "after Delete");
    } },
    { phone: true, do: async (page, help) => { // the button puts a place in the middle: red and green mix
      await open(page, help, "photo.jpg"); await page.getByRole("radio", { name: "PNG" }).click(); await page.getByRole("button", { name: "Add a place" }).click();
      const p = await result(page, help), [r, g] = p.at(320, 180); help.assert.ok(r > 60 && r < 200 && g > 60 && g < 200, `${p.at(320, 180)}`);
    } },
  ],

  // Colours of a picture
  "replace-color": [
    { files: ["photo.jpg"], with: { from: "#fe0000", into: "#0000fe", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 100), BLUE, 8, "was red"); near(assert, p.at(500, 100), GREEN, 8, "stays green"); near(assert, p.at(500, 300), WHITE, 4, "stays white"); } },
    { do: async (page, help) => { await open(page, help, "photo.jpg"); const b = await still(page, page.locator(".im-box")); await page.mouse.click(b.x + b.width * 0.8, b.y + b.height * 0.2); help.assert.match(await page.getByLabel("This colour", { exact: true }).inputValue(), /^#0[0-2]f[d-f]0[0-2]$/); } },
  ],
  "transparent-background": [
    { do: async (page, help) => { // only the red quarter goes
      await open(page, help, "photo.jpg"); const b = await still(page, page.locator(".im-box")); await page.mouse.click(b.x + b.width * 0.2, b.y + b.height * 0.2);
      const p = await result(page, help); help.assert.equal(p.at(100, 100)[3], 0); for (const [x, y] of [[500, 100], [100, 300], [500, 300]]) help.assert.equal(p.at(x, y)[3], 255, `${x}, ${y}`);
      await page.getByRole("button", { name: "Take back", exact: true }).click(); await page.getByText("It starts with the four corners").waitFor();
    } },
    { files: ["tall.webp"], with: { reach: 5, soft: 0 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.equal(p.at(100, 2)[3], 0, "black corner"); assert.equal(p.at(100, 598)[3], 0, "white corner"); assert.equal(p.at(100, 300)[3], 255, "grey stays"); } },
  ],
  "color-picker-image": [
    { do: async (page, help) => {
      await page.locator(".tl-page input[type=file]").first().setInputFiles(help.file("photo.jpg")); await page.locator(".im-open").getByText("photo.jpg").waitFor(); await page.waitForTimeout(400);
      const b = await page.locator(".im-box").boundingBox(); await page.mouse.click(b.x + b.width * 0.2, b.y + b.height * 0.8); await page.mouse.move(2, 2);
      help.assert.match(await page.locator(".im-color b").innerText(), /^#0000F[DEF]$/); help.assert.match(await page.locator(".im-set").innerText(), /hsl\(240, 100%, 50%\)/);
    } },
    { phone: true, do: async (page, help) => { const drop = page.getByRole("button", { name: /^Take a colour/ }); await drop.focus(); for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight"); await page.keyboard.press("Enter"); await page.getByRole("button", { name: "Copy all" }).waitFor(); help.assert.equal(await page.locator(".im-out .tl-swatches li").count(), 1); } },
  ],
  "image-palette": [
    { do: async (page, help) => { // four quarters are four colours, a quarter each
      await page.goto(page.url().split("?")[0] + "?count=4"); await open(page, help, "photo.jpg"); await result(page, help);
      const t = await page.locator(".im-set .tl-swatches").innerText(); help.assert.equal((t.match(/25%/g) ?? []).length, 4, t); help.assert.match(t, /#0[0-9a-f]ff0[0-9a-f]/);
    } },
    { files: ["photo.jpg"], with: { count: 4, card: "only", codes: 0, sort: "light", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.equal(p.width, 640); near(assert, p.at(80, 20), BLUE, 6, "darkest first"); near(assert, p.at(560, 20), WHITE, 3, "white last"); } },
  ],
  "image-histogram": [
    { do: async (page, help) => { // brightness of red 54, green 182, blue 18, white 255: 127 on average
      await page.locator(".tl-page input[type=file]").first().setInputFiles(help.file("photo.jpg")); await page.getByText("640 × 400").waitFor();
      const t = await page.locator(".im-out .tl-stats").innerText(); help.assert.match(t, /Average\s+127/); help.assert.match(t, /Pure white\s+2[45]\.\d%/); await page.getByText(/Overexposed/).waitFor();
    } },
  ],

  // Made into art
  "pixelate-image": [
    { files: ["photo.jpg"], with: { across: 8, exact: 1, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.deepEqual([p.width, p.height], [8, 5]); near(assert, p.at(0, 0), RED, 6, "top left"); near(assert, p.at(7, 0), GREEN, 6, "top right"); near(assert, p.at(0, 4), BLUE, 6, "bottom left"); } },
    { files: ["tall.webp"], with: { across: 40, colors: "ink", mix: "none", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 50), [0, 0, 0], 0, "dark"); near(assert, p.at(100, 550), WHITE, 0, "bright"); } },
  ],
  "halftone-image": [
    { files: ["tall.webp"], with: { ink: "#112233", paper: "#ffeedd", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 6), [0x11, 0x22, 0x33], 8, "black is all ink"); near(assert, p.at(100, 594), [0xff, 0xee, 0xdd], 8, "white is all paper"); } },
  ],
  "low-poly": [
    { files: ["photo.jpg"], with: { count: 300, to: "svg" }, check: async ([r], { assert }) => { const t = new TextDecoder().decode(r.bytes); assert.match(t, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 640 400"/); assert.ok((t.match(/<path/g) ?? []).length > 250); assert.match(t, /fill="#fe0000"/); } },
    { files: ["photo.jpg"], with: { count: 300, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(60, 60), RED, 8, "red"); near(assert, p.at(580, 340), WHITE, 8, "white"); assert.equal(p.at(0, 0)[3], 255); } },
  ],
  "pencil-sketch": [{ files: ["photo.jpg"], with: { dark: 60, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes), row = Array.from({ length: 60 }, (_, i) => p.at(290 + i, 100)[0]); assert.ok(p.at(160, 100)[0] > 235, "a plain surface is paper"); assert.ok(Math.min(...row) < 190, `the edge is drawn, darkest ${Math.min(...row)}`); } }],
  "coloring-page": [{ files: ["photo.jpg"], with: { ink: "#000000", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes), row = Array.from({ length: 40 }, (_, i) => p.at(300 + i, 100)[0]); near(assert, p.at(160, 100), WHITE, 3, "inside"); assert.ok(Math.min(...row) < 90, `the outline, darkest ${Math.min(...row)}`); } }],
  "painting-effect": [{ files: ["photo.jpg"], with: { color: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 100), RED, 8, "red"); near(assert, p.at(500, 100), GREEN, 8, "green"); near(assert, p.at(500, 300), WHITE, 6, "white"); } }],
  "glitch-image": [
    { files: ["photo.jpg"], with: { shift: 0, slices: 0, lines: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(100, 100), RED, 4, "nothing set, nothing changed"); near(assert, p.at(300, 380), BLUE, 6, "down to the edge"); } },
    { files: ["photo.jpg"], with: { shift: 80, slices: 0, lines: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); let mixed = 0; for (let x = 280; x < 360; x++) { const [a, b] = p.at(x, 100); if ((a > 200 && b > 200) || (a < 60 && b < 60)) mixed++; } assert.ok(mixed > 3, "red and green come apart"); } },
  ],
  kaleidoscope: [{ files: ["photo.jpg"], with: { parts: 4, angle: 0, x: 50, y: 50, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.equal(p.width, p.height); const n = p.width - 1; for (const [x, y] of [[60, 90], [120, 40], [150, 180]]) near(assert, p.at(x, y), p.at(n - x, y), 30, `mirrored at ${x}, ${y}`); } }],
  "ascii-art": [
    { files: ["tall.webp"], with: { across: 40, to: "txt" }, check: async ([r], { assert }) => { const rows = new TextDecoder().decode(r.bytes).trimEnd().split("\n"), all = new TextDecoder().decode(r.bytes).split("\n"); assert.equal(all.length - 1, 60, "600 high, letters twice as high as wide"); assert.equal(all[0].trim(), "", "black is empty"); assert.equal(rows.at(-1), "@".repeat(40)); } },
    { files: ["tall.webp"], with: { across: 40, to: "html" }, check: async ([r], { assert }) => assert.match(new TextDecoder().decode(r.bytes), /^<!doctype html>[\s\S]*<pre[\s\S]*<\/pre>/) },
  ],
  "stitch-pattern": [
    { do: async (page, help) => { // 64 x 40 stitches in four quarters: 640 of each
      await page.goto(page.url().split("?")[0] + "?across=64&count=4"); await open(page, help, "photo.jpg"); await result(page, help); await page.getByText("64 × 40 stitches").waitFor();
      help.assert.deepEqual(await page.locator(".im-threads b").allInnerTexts(), ["640", "640", "640", "640"]);
    } },
  ],

  // Another format
  "convert-image": [
    { files: ["photo.jpg"], with: { to: "bmp" }, check: async ([r], { image, assert }) => { assert.equal(ascii(r.bytes, 0, 2), "BM"); assert.equal(Buffer.from(r.bytes).readInt32LE(18), 640); const p = await image(r.bytes, "image/bmp"); near(assert, p.at(100, 300), BLUE, 6, "blue"); } },
    { files: ["photo.jpg"], with: { to: "gif" }, check: async ([r], { image, assert }) => { assert.equal(ascii(r.bytes, 0, 6), "GIF89a"); const p = await image(r.bytes, "image/gif"); assert.deepEqual([p.width, p.height], [640, 400]); near(assert, p.at(500, 100), GREEN, 10, "green"); } },
    { files: ["logo.png"], with: { to: "gif" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, "image/gif"); assert.equal(p.at(5, 5)[3], 0, "still see-through"); near(assert, p.at(150, 100), [255, 136, 0, 255], 8, "orange"); } },
    { files: ["photo.jpg"], with: { to: "tiff" }, check: ([r], { assert }) => { assert.match(ascii(r.bytes, 0, 4), /^(II\*\0|MM\0\*)$/); assert.equal(r.name, "photo.tiff"); } },
    { files: ["photo.jpg", "broken.png"], with: { to: "png" }, error: /broken\.png: That file is not a picture/ },
  ],
  "jpg-to-png": [{ files: ["photo.jpg"], check: async ([r], { image, assert }) => { assert.equal(r.name, "photo.png"); assert.equal(ascii(r.bytes, 1, 3), "PNG"); near(assert, (await image(r.bytes)).at(100, 100), RED, 4, "red"); } }],
  "png-to-jpg": [{ files: ["logo.png"], with: { back: "#112233" }, check: async ([r], { image, assert }) => { assert.equal(r.name, "logo.jpg"); assert.equal(r.bytes[0], 0xff); near(assert, (await image(r.bytes, "image/jpeg")).at(10, 10), [0x11, 0x22, 0x33], 4, "the colour behind it"); } }],
  "webp-to-jpg": [{ files: ["tall.webp"], check: async ([r], { image, assert }) => { const p = await image(r.bytes, "image/jpeg"); assert.deepEqual([r.name, p.width, p.height], ["tall.jpg", 200, 600]); assert.ok(p.at(100, 5)[0] < 12 && p.at(100, 594)[0] > 243); } }],
  "webp-to-png": [{ do: async (page, help) => { await openUnknown(page, "tall.webp", help.file("tall.webp").buffer); await page.locator(".tl-result-line").waitFor(); help.assert.equal((await result(page, help)).name, "tall.png"); } }, { files: ["tall.webp"], check: ([r], { assert }) => { assert.equal(r.name, "tall.png"); assert.deepEqual([u32(r.bytes, 16), u32(r.bytes, 20)], [200, 600]); } }],
  "avif-to-jpg": [{ do: async (page) => { await openUnknown(page, "IMG_1.HEIC", Buffer.from("AAAAGGZ0eXBoZWljAAAAAG1pZjFoZWlj", "base64")); await page.getByText(/can't open HEIC photos\. Safari can/).waitFor(); await openUnknown(page, "scan.tif", Buffer.from("II*\0nothing here")); await page.getByText(/can't open TIFF pictures/).waitFor(); } }, { files: ["photo.jpg"], check: ([r], { assert }) => { assert.equal(r.name, "photo.jpg"); assert.equal(ascii(r.bytes, 6, 4), "JFIF"); } }],
  "image-to-webp": [{ do: async (page, help) => { await withoutWebp(page); await page.locator(".tl-page input[type=file]").first().setInputFiles(help.file("photo.jpg")); await page.getByText(/can't write WebP files\. Chrome, Edge and Firefox can/).waitFor(); } }, { files: ["photo.jpg"], check: async ([r], { image, assert }) => { assert.equal(ascii(r.bytes, 8, 4), "WEBP"); assert.equal((await image(r.bytes, "image/webp")).width, 640); } }],
  "png-to-ico": [{ files: ["logo.png"], check: ([r], { assert }) => { const b = Buffer.from(r.bytes); assert.deepEqual([b.readUInt16LE(0), b.readUInt16LE(2), b.readUInt16LE(4)], [0, 1, 4], "an icon with four pictures"); assert.deepEqual([6, 22, 38, 54].map((at) => b[at]), [16, 32, 48, 0]); assert.equal(ascii(b, b.readUInt32LE(18) + 1, 3), "PNG"); } },
    { do: async (page, help) => { await page.locator(".tl-page input[type=file]").setInputFiles(help.file("logo.png")); const seen = page.locator(".im-icons img"); await seen.nth(3).waitFor(); help.assert.deepEqual(await seen.evaluateAll((l) => l.map((i) => i.naturalWidth)), [256, 48, 32, 16]); } }],
  "svg-to-png": [
    { files: ["drawing.svg"], with: { width: 600 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.deepEqual([r.name, p.width, p.height], ["drawing-600.png", 600, 400]); } },
    { files: ["drawing.svg"], with: { width: "600,2" }, check: ([r], { assert }) => assert.equal(r.name, "drawing-600.png") },
    { files: ["drawing.svg"], with: { width: 0 }, error: /width from 1/ },
    { files: ["broken.svg"], error: /mistake|not an SVG/ },
  ],
  "image-to-base64": [
    { do: async (page, { file, assert }) => { await page.locator(".tl-page input[type=file]").setInputFiles(file("logo.png")); await page.locator(".tl-out-text").waitFor(); const { t, bytes } = await inText(page); assert.match(t, /^data:image\/png;base64,/); assert.equal(Buffer.compare(bytes, file("logo.png").buffer), 0, "the very same bytes"); } },
    { files: ["broken.png"], error: /not a picture/ },
  ],
  "base64-to-image": [
    { do: async (page, { file, assert, save }) => { await page.locator(".tl-area").first().fill(`<img src="data:image/png;base64,${file("logo.png").buffer.toString("base64")}" alt="">`); await page.getByText("300 × 200 px").waitFor(); const r = await save(page.getByRole("button", { name: "Download" })); assert.equal(r.name, "picture.png"); assert.equal(Buffer.compare(Buffer.from(r.bytes), file("logo.png").buffer), 0); } },
    { do: async (page) => { await page.locator(".tl-area").first().fill("iVBORw0KGgo*AAA"); await page.getByText("At place 12 there is “*”").waitFor(); await page.locator(".tl-area").first().fill("SGVsbG8gd29ybGQ="); await page.getByText("is not a picture").waitFor(); } },
  ],

  // Another size
  "resize-image": [
    { files: ["photo.jpg"], with: { width: 320 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([r.name, p.width, p.height], ["photo-320x200.jpg", 320, 200]); near(assert, p.at(50, 50), RED, 6, "red"); } },
    { files: ["photo.jpg"], with: { width: 300, height: 300, fit: "cut", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); assert.deepEqual([p.width, p.height], [300, 300]); near(assert, p.at(5, 5), RED, 8, "no edge"); } },
    { files: ["photo.jpg"], with: { width: 300, height: 300, fit: "pad", back: "#ff00ff", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes); near(assert, p.at(150, 5), [255, 0, 255], 1, "the edge"); near(assert, p.at(50, 100), RED, 8, "the picture"); } },
    { files: ["photo.jpg"], with: { how: "percent", percent: 25 }, check: async ([r], { image }) => (await image(r.bytes, r.type)).width === 160 },
    { files: ["photo.jpg", "tall.webp"], with: { how: "edge", edge: 300 }, check: (out, { assert }) => assert.deepEqual(out.map((r) => r.name), ["photo-300x188.jpg", "tall-100x300.webp"]) },
    { files: ["photo.jpg"], with: { width: "", height: "" }, error: /width, a height or both/ },
  ],
  "responsive-images": [
    { files: ["photo.jpg"], with: { widths: "160, 320, 1200", alt: 'A "quoted" view' }, check: async (out, { image, assert }) => { assert.deepEqual(out.map((r) => r.name), ["photo-160.webp", "photo-320.webp", "photo-640.webp"]); assert.equal((await image(out[0].bytes, out[0].type)).height, 100); } },
    { do: async (page, { file, assert }) => { await page.getByRole("button", { name: /Try it with/ }).first().click(); await page.locator(".tl-out-text").waitFor(); const t = await page.locator(".tl-out-text").inputValue(); assert.match(t, /srcset="example-mountain-400\.webp 400w,\s+example-mountain-800\.webp 800w,/); assert.match(t, /width="1120" height="640"/); assert.ok(file); } },
    { files: ["photo.jpg"], with: { widths: "wide" }, error: /as numbers/ },
  ],
  "set-dpi": [
    // 300 dots per inch are 300 / 0.0254 = 11811 per metre
    { files: ["logo.png"], with: { dpi: "300" }, check: async ([r], { image, assert, file }) => { const at = Buffer.from(r.bytes).indexOf("pHYs"); assert.ok(at > 0); assert.deepEqual([u32(r.bytes, at + 4), u32(r.bytes, at + 8), r.bytes[at + 12]], [11811, 11811, 1]); const a = await image(r.bytes), b = await image(file("logo.png").buffer); assert.deepEqual(a.at(150, 100), b.at(150, 100)); } },
    { files: ["photo.jpg"], with: { dpi: "own", own: 240 }, check: ([r], { assert, file }) => { assert.deepEqual([...r.bytes.slice(13, 18)], [1, 0, 240, 0, 240], "dots per inch, 240 each way"); assert.equal(Buffer.compare(Buffer.from(r.bytes.slice(-2000)), file("photo.jpg").buffer.subarray(-2000)), 0, "the picture itself is untouched"); } },
    { files: ["photo.jpg"], with: { dpi: "own", own: "72,5" }, check: ([r], { assert }) => { assert.deepEqual([...r.bytes.slice(13, 18)], [1, 0, 73, 0, 73]); assert.match(r.note, /Only whole numbers/); } },
    { files: ["tall.webp"], check: ([r], { assert }) => { assert.equal(r.name, "tall-300dpi.png"); assert.match(r.note, /Saved as PNG/); } },
    { files: ["photo.jpg"], with: { dpi: "own", own: "many" }, error: /from 1 to 9999/ },
  ],
  "print-size": [
    { with: { w: "4000", h: "3000" }, want: "33.9 × 25.4 cm" }, // 4000 / 300 x 2.54 = 33.87
    { with: { w: "3000", h: "2400", unit: "in" }, want: "10 × 8 in" },
    { with: { ask: "px", a: "10", b: "8", unit: "in" }, want: "3000 × 2400" },
    { with: { ask: "px", a: "21", b: "29.7" }, want: "2481 × 3508" }, // A4 at 300 dpi, rounded up
    { with: { w: "wide" }, error: /width of the picture as a number/ },
  ],

  // What is in the file
  "read-metadata": [
    { do: async (page, help) => { // 33° 51' 25" S is -33.856944, 151° 12' 54.36" E is 151.2151
      await page.locator(".tl-page input[type=file]").setInputFiles(withNotes(help)); await page.getByText("-33.856944").waitFor(); const t = await page.locator(".im-meta").innerText();
      for (const want of ["151.215100", "2024-07-19 18:05:33", "Canon EOS R6 X", "1/250 s", "f/2.8", "400", "turned right", "400 × 640 px"]) help.assert.ok(t.includes(want), `${want} is missing in ${t}`);
      await page.locator(".im-map path[data-here]").waitFor({ state: "attached" });
      const r = await help.save(page.getByRole("button", { name: "Save it without all this" })); help.assert.ok(!Buffer.from(r.bytes).includes("Canon") && !Buffer.from(r.bytes).includes("hidden"));
    } },
    { do: async (page, { file }) => { await page.locator(".tl-page input[type=file]").setInputFiles(file("photo.jpg")); await page.getByText(/Nobody wrote anything|Words in the file/).first().waitFor(); } },
    { files: ["broken.jpg"], error: /not a picture/ },
  ],
  "remove-metadata": [
    { do: async (page, help) => {
      await page.locator(".tl-page input[type=file]").setInputFiles(withNotes(help)); await page.getByText(/with it the place where it was taken/).waitFor();
      const r = await help.save(page.locator(".tl-result-line").getByRole("button", { name: "Download" })), b = Buffer.from(r.bytes); help.assert.ok(!b.includes("Canon") && !b.includes("2024:07") && !b.includes("hidden")); help.assert.equal(b.subarray(-2).toString("hex"), "ffd9");
      const p = await help.image(r.bytes, "image/jpeg"); help.assert.deepEqual([p.width, p.height], [400, 640], "it still stands upright");
    } },
    { do: async (page, help) => { await page.locator(".tl-page input[type=file]").setInputFiles(withNotes(help)); const gone = page.locator(".im-gone del"); await gone.first().waitFor(); const t = await gone.allInnerTexts(); help.assert.equal(t[0], "-33.856944", "the place comes first"); help.assert.ok(t.includes("Canon EOS R6 X")); } },
    { files: ["logo.png"], check: ([r], { assert, file }) => { assert.equal(r.name, "logo-clean.png"); assert.ok(Math.abs(r.bytes.length - file("logo.png").buffer.length) < 200); } },
  ],
  "edit-metadata": [
    { files: ["photo.jpg"], with: { artist: "Zoë Müller", taken: "2020-01-02T03:04" }, check: ([r], { assert }) => { const b = Buffer.from(r.bytes); assert.ok(b.includes(Buffer.from("Zoë Müller\0", "utf8")) && b.includes("2020:01:02 03:04:00\0")); } },
    { do: async (page, help) => { await page.locator(".tl-page input[type=file]").setInputFiles(withNotes(help)); await page.getByLabel("Take the place out").check(); await page.getByLabel("Copyright", { exact: true }).fill("© 2026 Nobody"); await page.getByText(/Copyright: © 2026 Nobody/).waitFor(); await page.waitForTimeout(400); const r = await help.save(page.locator(".tl-result-line").getByRole("button", { name: "Download" })), b = Buffer.from(r.bytes); help.assert.ok(b.includes("Canon"), "the camera stays"); help.assert.equal(b.indexOf(Buffer.from([0x25, 0x88])), -1, "no list of places"); } },
  ],
  "compare-images": [
    { do: async (page, { file, assert }) => { // the same picture twice, then one with a square on it
      const input = () => page.locator(".tl-page input[type=file]").first(); await input().setInputFiles([file("photo.jpg"), { ...file("photo.jpg"), name: "again.jpg" }]); await page.getByText("No pixel is different.").waitFor();
      await page.getByRole("button", { name: "Changes", exact: true }).click(); await page.getByText("Red is different").waitFor(); await page.getByRole("button", { name: "Remove again.jpg" }).click();
      await page.locator(".tl-page input[type=file]").last().setInputFiles(file("tall.webp")); await page.getByText(/The sizes differ: 640 × 400 and 200 × 600 px/).waitFor(); assert.match(await page.locator(".im-set [role=status]").innerText(), /[6-9]\d\.\d% of the picture is different/);
    } },
    { do: async (page, { assert }) => { // one changed pixel in a large picture is not lost, though the stage shows a small copy
      const make = (dots) => page.evaluate((n) => { const c = Object.assign(document.createElement("canvas"), { width: 2400, height: 1000 }), x = c.getContext("2d"); x.fillStyle = "#808080"; x.fillRect(0, 0, 2400, 1000); x.fillStyle = n > 1 ? "#ffffff" : "#838383"; if (n) x.fillRect(1201, 501, 1, 1); return c.toDataURL().split(",")[1]; }, dots);
      const files = await Promise.all([0, 1, 2].map(async (n) => ({ name: `${n}.png`, mimeType: "image/png", buffer: Buffer.from(await make(n), "base64") }))), status = page.locator(".im-set [role=status]");
      await page.locator(".tl-page input[type=file]").first().setInputFiles([files[0], files[2]]); await page.getByText(/Less than 0\.1% of the picture is different, all of it between 50% and 50% across/).waitFor();
      await page.getByRole("button", { name: "Remove 2.png" }).click(); await page.locator(".tl-page input[type=file]").last().setInputFiles(files[1]); await page.getByText("apart from the small changes that are ignored").waitFor(); assert.match(await status.innerText(), /^No pixel is different, apart/);
    } },
    { phone: true, do: async (page) => { await page.getByRole("slider", { name: "First and second picture" }).focus(); for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft"); for (const n of ["Fade", "Side by side", "Changes"]) await page.getByRole("button", { name: n, exact: true }).click(); } },
  ],
  "similar-images": [
    { do: async (page, help) => { // the photo, a smaller copy of it as PNG, and two that have nothing to do with it
      const png = await page.evaluate(async (d) => { const b = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${d}`)).blob()), c = new OffscreenCanvas(320, 200); c.getContext("2d").drawImage(b, 0, 0, 320, 200); return [...new Uint8Array(await (await c.convertToBlob()).arrayBuffer())]; }, help.file("photo.jpg").buffer.toString("base64"));
      await page.locator(".tl-page input[type=file]").setInputFiles([{ name: "small.png", mimeType: "image/png", buffer: Buffer.from(png) }, help.file("photo.jpg"), help.file("logo.png"), help.file("tall.webp")]);
      await page.locator(".im-groups").waitFor(); help.assert.equal(await page.locator(".im-groups section").count(), 1); help.assert.deepEqual(await page.locator(".im-groups b").allInnerTexts(), ["photo.jpg", "small.png"]);
    } },
    { do: async (page, help) => { // a black and white copy is another picture, nobody should delete one of the two
      const make = (filter) => page.evaluate((f) => { const c = Object.assign(document.createElement("canvas"), { width: 300, height: 200 }), x = c.getContext("2d"), d = x.createImageData(300, 200); for (let i = 0; i < 60000; i++) { const a = i % 300, b = (i / 300) | 0, p = [a * 0.8, 180 - b * 0.7, 90 + 60 * Math.sin(a / 30)], l = 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]; d.data.set([...(f ? [l, l, l] : p), 255], i * 4); } x.putImageData(d, 0, 0); return c.toDataURL().split(",")[1]; }, filter);
      const list = []; for (const [name, f] of [["colour.png", false], ["grey.png", true]]) list.push({ name, mimeType: "image/png", buffer: Buffer.from(await make(f), "base64") });
      await page.locator(".tl-page input[type=file]").setInputFiles(list); await page.getByText("No two of these 2 pictures are alike.").waitFor(); await page.getByRole("radio", { name: "Loosely" }).click(); await page.locator(".im-groups section").waitFor(); help.assert.equal(await page.locator(".im-groups b").count(), 2);
    } },
  ],

  // Several in one
  "combine-images": [
    // 400 px high both, 6 px between them
    { files: ["photo.jpg", "tall.webp"], check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([r.name, p.width, p.height], ["combined.png", 779, 400]); near(assert, p.at(100, 100), RED); near(assert, p.at(643, 200), WHITE, 1); assert.ok(p.at(710, 10)[0] < 30 && p.at(710, 390)[0] > 225); } },
    { files: ["photo.jpg", "tall.webp"], with: { way: "down", gap: 0, edge: 10, back: "#112233" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([p.width, p.height], [240, 765]); near(assert, p.at(5, 5), [17, 34, 51], 1); near(assert, p.at(30, 30), RED, 20); } },
    { do: async (page, { file }) => { await page.locator(".tl-page input[type=file]").setInputFiles(file("photo.jpg")); await page.getByText("Add at least 2 pictures.").first().waitFor(); } },
  ],
  "collage-maker": [
    { do: async (page, help) => { // two halves of a square; the photo is dragged until its left side shows
      await open(page, help, "photo.jpg", "logo.png"); let p = await result(page, help); help.assert.deepEqual([p.name, p.width, p.height], ["collage.png", 1080, 1080]); near(help.assert, p.at(500, 100), GREEN, 20); near(help.assert, p.at(40, 100), RED, 20); near(help.assert, p.at(540, 540), WHITE, 1, "the gap");
      await drag(page, page.getByRole("button", { name: /^photo\.jpg\. Drag/ }), 300, 0); p = await result(page, help); near(help.assert, p.at(500, 100), RED, 20, "after dragging"); near(help.assert, p.at(500, 900), BLUE, 20, "after dragging");
      await page.getByRole("button", { name: /^1: photo\.jpg/ }).focus(); await page.keyboard.press("ArrowRight"); await page.getByRole("button", { name: /^2: photo\.jpg/ }).waitFor(); p = await result(page, help); near(help.assert, p.at(1000, 900), WHITE, 20, "on the right now");
    } },
    { phone: true, do: async (page, help) => { await open(page, help, "photo.jpg", "logo.png", "tall.webp"); await page.getByRole("button", { name: "Layout 2" }).click(); const cell = page.getByRole("button", { name: /^photo\.jpg\. Drag/ }), before = await result(page, help); await finger(page, cell, line(0.3, 0.5, 0.9, 0.5)); const after = await result(page, help); help.assert.notDeepEqual(before.at(500, 100), after.at(500, 100)); help.assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); } },
  ],
  "sprite-sheet": [
    { do: async (page, help) => { // every place 640 x 400, the pictures in the middle of it
      await open(page, help, "logo.png", "photo.jpg", "drawing.svg"); await page.getByRole("radio", { name: "One row" }).click(); const p = await result(page, help); help.assert.deepEqual([p.name, p.width, p.height], ["sprites.png", 1924, 400]); near(help.assert, p.at(170 + 150, 200), [255, 136, 0], 2); near(help.assert, p.at(642 + 100, 100), RED); near(help.assert, p.at(1544 + 5, 165), [32, 64, 128], 3);
      const css = await page.locator(".tl-out-text").inputValue(); help.assert.match(css, /\.sprite-logo \{ width: 300px; height: 200px; background-position: -170px -100px; \}/); help.assert.match(css, /\.sprite-photo \{ width: 640px; height: 400px; background-position: -642px 0; \}/);
    } },
    { do: async (page, help) => { // packed tightly: nothing lies on anything else, and the ZIP holds all three files
      await open(page, help, "logo.png", "photo.jpg", "tall.webp", "drawing.svg"); await page.getByText("ZIP with CSS and JSON").click(); const r = await result(page, help), z = help.zip(r.bytes); help.assert.deepEqual(Object.keys(z).sort(), ["sprites.css", "sprites.json", "sprites.png"]);
      const { frames, width, height } = JSON.parse(Buffer.from(z["sprites.json"]).toString()), l = Object.values(frames); help.assert.equal(l.length, 4); for (const a of l) { help.assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= width && a.y + a.h <= height); for (const b of l) if (a !== b) help.assert.ok(a.x + a.w + 2 <= b.x || b.x + b.w + 2 <= a.x || a.y + a.h + 2 <= b.y || b.y + b.h + 2 <= a.y, "two lie on each other"); }
      const png = await help.image(z["sprites.png"], "image/png"), f = frames.photo; help.assert.deepEqual([png.width, png.height], [width, height]); near(help.assert, png.at(f.x + 500, f.y + 100), GREEN);
    } },
  ],

  // Moving pictures
  "gif-maker": [
    { do: async (page, help) => { await open(page, help, "photo.jpg", "tall.webp"); const r = await result(page, help), g = await film(page, r.bytes); help.assert.equal(r.name, "animation.gif"); help.assert.deepEqual(g.frames.map((f) => [f.ms, f.w, f.h]), [[800, 480, 300], [800, 480, 300]]); near(help.assert, g.frames[0].at, RED, 20); help.assert.ok(g.frames[1].at[0] < 160 && Math.abs(g.frames[1].at[0] - g.frames[1].at[2]) < 24, "grey"); help.assert.ok(g.loops === null || g.loops === Infinity || g.loops > 1e6, String(g.loops)); } },
    { do: async (page, help) => { // there and back is 1 2 3 2; five steps between two pictures
      await open(page, help, "photo.jpg", "tall.webp", "logo.png"); await page.getByLabel("Forwards, then backwards").check(); let g = await film(page, (await result(page, help)).bytes); help.assert.equal(g.frames.length, 4); await page.getByLabel("Fade from one to the next").check(); g = await film(page, (await result(page, help)).bytes); help.assert.equal(g.frames.length, 4 + 4 * 5);
      await page.getByRole("radio", { name: "Once" }).click(); g = await film(page, (await result(page, help)).bytes); help.assert.equal(g.frames.length, 4 + 3 * 5, "nothing leads back when it stops"); help.assert.equal(g.loops, 0);
    } },
    { files: ["broken.gif", "photo.jpg"], error: /not a picture/ },
  ],
  "gif-to-frames": [
    { do: async (page, help) => {
      await page.locator(".tl-page input[type=file]").setInputFiles(tinyGif([[255, 0, 0], [0, 255, 0], [0, 0, 255]], [10, 20, 30])); await page.locator(".tl-result-line").waitFor(); const said = await page.locator(".tl-page").innerText(); for (const w of ["8 × 8", "0.6 s", "3 · 0.30 s"]) help.assert.ok(said.includes(w), w);
      for (const [i, c] of [RED, GREEN, BLUE].entries()) { const r = await help.save(page.getByRole("button", { name: `Save picture ${i + 1},` })), p = await help.image(r.bytes, "image/png"); help.assert.equal(r.name, `film-${i + 1}.png`); near(help.assert, p.at(4, 4), c, 1); }
    } },
    { do: async (page) => { const huge = tinyGif([[255, 0, 0], [0, 255, 0], [0, 0, 255], [9, 9, 9]], [5, 5, 5, 5]); huge.buffer.writeUInt16LE(8000, 6); huge.buffer.writeUInt16LE(8000, 8); await page.locator(".tl-page input[type=file]").setInputFiles(huge); await page.getByText("4 pictures of 8000 × 8000 px are too much").waitFor(); } },
    { files: ["logo.png"], check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([p.width, p.height, p.at(5, 5)[3]], [300, 200, 0]); near(assert, p.at(150, 100), [255, 136, 0], 1); } },
    { do: async (page) => { await page.locator(".tl-page input[type=file]").setInputFiles({ name: "still.gif", mimeType: "image/gif", buffer: tinyGif([[255, 0, 0]], [10]).buffer }); await page.getByText("This file has a single picture").waitFor(); if (await page.getByText("Per second").count()) throw new Error("one picture has no speed"); } },
    { do: async (page, help) => { // a browser that takes only GIF files apart, such as Safari
      await page.addInitScript(() => { delete window.ImageDecoder; }); await page.reload(); const box = page.locator(".tl-page input[type=file]"), logo = help.file("logo.png"); await box.setInputFiles({ ...logo, name: "move.png", buffer: movingPng(logo.buffer) }); await page.getByText(/can only take GIF files apart\. Chrome, Edge and Firefox can/).waitFor();
      await box.setInputFiles(logo); await page.getByText("This file has a single picture").waitFor();
    } },
    { files: ["broken.gif"], error: /.+/ },
  ],
  "edit-gif": [
    { do: async (page, help) => { // twice as fast, then the other way round
      await page.locator(".tl-page input[type=file]").setInputFiles(tinyGif([[255, 0, 0], [0, 255, 0], [0, 0, 255]], [10, 20, 30])); await page.locator(".tl-result-line").waitFor(); const slider = page.getByRole("slider", { name: "Speed" }), get = async () => { await page.waitForTimeout(700); await page.waitForFunction(() => !document.querySelector("[aria-busy=true]")); return film(page, (await help.save(page.locator(".tl-result-line").getByRole("button", { name: "Download" }))).bytes); };
      await slider.focus(); for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowRight"); let g = await get(); help.assert.deepEqual(g.frames.map((f) => f.ms), [50, 100, 150]); near(help.assert, g.frames[2].at, BLUE, 1);
      await page.getByRole("radio", { name: "Backwards" }).click(); g = await get(); help.assert.deepEqual(g.frames.map((f) => f.ms), [150, 100, 50]); near(help.assert, g.frames[0].at, BLUE, 2); near(help.assert, g.frames[2].at, RED, 2);
      await page.getByRole("radio", { name: "There and back" }).click(); g = await get(); help.assert.equal(g.frames.length, 4);
    } },
    { files: ["broken.gif"], error: /.+/ },
  ],

  // Icons
  "favicon-maker": [
    { do: async (page, help) => { // the letters it starts with
      await page.locator(".im-out .tl-result-line").waitFor(); const r = await result(page, help), z = help.zip(r.bytes); help.assert.equal(r.name, "favicon.zip"); help.assert.deepEqual(Object.keys(z).sort(), ["apple-touch-icon.png", "favicon.ico", "head.html", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "site.webmanifest"]);
      const ico = Buffer.from(z["favicon.ico"]); help.assert.deepEqual([ico.readUInt16LE(2), ico.readUInt16LE(4), ico[6], ico[22], ico[38]], [1, 3, 16, 32, 48]); const p = await help.image(z["apple-touch-icon.png"], "image/png"); help.assert.equal(p.width, 180); near(help.assert, p.at(2, 2), [246, 178, 60], 1, "full to the corner"); const q = await help.image(z["icon-192.png"], "image/png"); help.assert.equal(q.at(1, 1)[3], 0, "rounded corner"); near(help.assert, q.at(96, 8), [246, 178, 60], 1);
      const m = JSON.parse(Buffer.from(z["site.webmanifest"]).toString()); help.assert.deepEqual([m.name, m.icons.length, m.icons[2].purpose], ["My website", 3, "maskable"]);
    } },
    { do: async (page, help) => { await open(page, help, "logo.png"); help.assert.ok(await page.getByRole("radio", { name: "A picture" }).isChecked()); const z = help.zip((await result(page, help)).bytes), p = await help.image(z["icon-512.png"], "image/png"); near(help.assert, p.at(256, 256), [255, 136, 0], 2); await page.getByRole("radio", { name: "Letters" }).click(); await page.getByLabel("One to three letters").fill("AB"); await page.waitForTimeout(300); help.assert.ok(await page.getByRole("radio", { name: "Letters" }).isChecked(), "it stays with letters"); } },
    { do: async (page, help) => { await open(page, help, "photo.jpg"); await page.waitForTimeout(500); const z = help.zip((await result(page, help)).bytes); near(help.assert, (await help.image(z["apple-touch-icon.png"], "image/png")).at(2, 2), RED, 12, "a photo has no coloured rim"); } },
    { do: async (page, help) => { await open(page, help, "logo.png"); await page.waitForTimeout(500); const z = help.zip((await result(page, help)).bytes); help.assert.equal((await help.image(z["icon-512.png"], "image/png")).at(256, 20)[3], 0, "a logo stands on nothing"); near(help.assert, (await help.image(z["apple-touch-icon.png"], "image/png")).at(5, 5), WHITE, 0, "and on white where a phone wants a full square"); } },
  ],
  "app-icon-set": [
    { files: ["photo.jpg"], check: async ([r], { zip, image, assert }) => {
      const z = zip(r.bytes), set = JSON.parse(Buffer.from(z["ios/AppIcon.appiconset/Contents.json"]).toString()); assert.equal(set.images.length, 18); for (const i of set.images) assert.ok(z[`ios/AppIcon.appiconset/${i.filename}`], i.filename); const size = async (n) => (await image(z[n], "image/png")).width;
      assert.deepEqual([await size("ios/AppIcon.appiconset/icon-167.png"), await size("ios/AppIcon.appiconset/icon-1024.png"), await size("android/res/mipmap-hdpi/ic_launcher.png"), await size("android/res/mipmap-xxxhdpi/ic_launcher_foreground.png"), await size("play-store-512.png")], [167, 1024, 72, 432, 512]); assert.equal((await image(z["app-store-1024.png"], "image/png")).at(3, 3)[3], 255, "no see-through corner"); // a photo fills the icon, and around it goes the colour of its own edge: red, green, blue and white mixed
      near(assert, (await image(z["app-store-1024.png"], "image/png")).at(3, 3), RED, 12, "no coloured rim"); assert.match(Buffer.from(z["android/res/values/ic_launcher_background.xml"]).toString(), /#[78][0-9A-F][78][0-9A-F][78][0-9A-F]</);
    } },
    { files: ["photo.jpg"], with: { ios: false, droid: false, store: false }, error: /at least one/ },
  ],

  // For a purpose
  "screenshot-frame": [
    // a tenth of 640 px around it
    { files: ["photo.jpg"], with: { frame: "none", pad: 10, shadow: 0, round: 0, to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([r.name, p.width, p.height], ["photo-framed.png", 768, 528]); near(assert, p.at(70, 70), RED); near(assert, p.at(700, 70), GREEN); assert.ok(p.at(60, 300)[2] < 140 && p.at(60, 300)[0] > 200, "the background"); } },
    { files: ["photo.jpg"], with: { ratio: "1:1", pad: 10, back: "clear", to: "png" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.equal(p.width, p.height); assert.equal(p.at(2, 2)[3], 0); assert.equal(p.at(p.width / 2, p.height / 2)[3], 255); } },
    { phone: true, do: async (page, help) => { await open(page, help, "tall.webp"); await page.getByLabel("Put it in").selectOption({ label: "Phone" }); const r = await result(page, help); help.assert.ok(r.height > 600); } },
  ],
  "passport-photo": [
    // 35 x 45 mm at 300 dots per inch, and the number stands in the file
    { files: ["photo.jpg"], with: { paper: "one" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type), b = Buffer.from(r.bytes); assert.deepEqual([p.width, p.height], [413, 531]); assert.equal(ascii(b, 6, 4), "JFIF"); assert.deepEqual([b[13], b.readUInt16BE(14)], [1, 300]); } },
    // The pixels India's passport site asks for (notice of the Ministry of External Affairs, in force since 1 December 2025)
    { files: ["photo.jpg"], with: { size: "in", paper: "one" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([p.width, p.height], [630, 810]); } },
    { files: ["photo.jpg"], check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([p.width, p.height], [1800, 1200]); near(assert, p.at(2, 2), WHITE, 3); let n = 0, on = false; for (let x = 0; x < 1800; x++) { const c = p.at(x, 60), ink = c[1] < 200 || c[0] < 200; if (ink && !on) n++; on = ink; } assert.ok(n >= 4, `${n} photos next to each other`); } },
    { files: ["photo.jpg"], with: { size: "us", copies: 3 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([p.width, p.height], [1800, 1200]); near(assert, p.at(900, 900), WHITE, 6, "three only"); near(assert, p.at(700, 100), RED, 24, "the second one"); } },
    { phone: true, do: async (page, help) => { await open(page, help, "photo.jpg"); const pad = page.locator("[data-pan]"); await pad.waitFor(); near(help.assert, (await result(page, help)).at(338, 107), GREEN, 24); await finger(page, pad, line(0.2, 0.5, 0.95, 0.5)); near(help.assert, (await result(page, help)).at(338, 107), RED, 24, "moved to the right"); help.assert.ok(await page.locator(".im-head").isVisible()); } },
  ],
  "placeholder-image": [
    { do: async (page, help) => { await page.getByLabel("Width").fill("320"); await page.getByLabel("Height").fill("180"); await page.getByLabel("Words on it").fill("<b>& co"); await page.waitForTimeout(500); const r = await help.save(page.locator(".im-decoded").getByRole("button", { name: "Download" })), t = Buffer.from(r.bytes).toString(); help.assert.equal(r.name, "placeholder-320x180.svg"); help.assert.ok(t.includes('viewBox="0 0 320 180"') && t.includes("&lt;b&gt;&amp; co")); const html = await page.locator(".tl-out-text").inputValue(); help.assert.deepEqual(await page.evaluate(async (h) => { const i = new DOMParser().parseFromString(h, "text/html").querySelector("img"), n = new Image(); n.src = i.src; await n.decode(); return [n.naturalWidth, n.naturalHeight]; }, html), [320, 180]); } },
    { do: async (page, help) => { await page.getByText("PNG", { exact: true }).click(); await page.waitForTimeout(700); const r = await help.save(page.locator(".im-decoded").getByRole("button", { name: "Download" })), p = await help.image(r.bytes, "image/png"); help.assert.deepEqual([p.width, p.height], [1200, 630]); near(help.assert, p.at(5, 5), [43, 41, 55], 1); await page.getByLabel("Width").fill("0"); await page.getByText("Write a width and a height from 1 to 8000.").waitFor(); } },
  ],

  // By hand
  "signature-pad": [
    { do: async (page, help) => {
      const pad = page.locator(".im-paper canvas"); await pad.scrollIntoViewIfNeeded(); const b = await pad.boundingBox(), go = async (points) => { const [[x, y], ...rest] = points.map(([p, q]) => [b.x + p * b.width, b.y + q * b.height]); await page.mouse.move(x, y); await page.mouse.down(); for (const [p, q] of rest) await page.mouse.move(p, q); await page.mouse.up(); };
      await go(line(0.2, 0.5, 0.8, 0.5)); const r = await result(page, help); help.assert.deepEqual([r.name, r.width], ["signature.png", 1200]); help.assert.equal(r.at(2, 2)[3], 0, "see-through"); const m = r.at(600, Math.round(r.height / 2)); help.assert.deepEqual(m, [26, 63, 174, 255]);
      await go(line(0.3, 0.3, 0.3, 0.8)); await page.getByRole("button", { name: "Undo" }).click(); const back = await result(page, help); help.assert.equal(back.height, r.height, "one step back"); await page.getByRole("radio", { name: "SVG" }).click(); const s = Buffer.from((await result(page, help)).bytes).toString(); help.assert.match(s, /^<svg [^>]*viewBox="0 0 \d+ \d+"><path fill="#1a3fae" d="M/); help.assert.ok(!/NaN/.test(s));
      await page.getByRole("button", { name: "Clear" }).click(); await page.getByText("as soon as there is one").waitFor();
    } },
    { phone: true, do: async (page, help) => { const pad = page.locator(".im-paper canvas"), y = await page.evaluate(() => scrollY); await finger(page, pad, line(0.15, 0.3, 0.85, 0.7)); const at = await page.evaluate(() => scrollY); await finger(page, pad, line(0.2, 0.7, 0.5, 0.2)); help.assert.equal(await page.evaluate(() => scrollY), at, `the page moved while signing (${y})`); const r = await result(page, help); help.assert.ok(r.height > 300 && r.width === 1200); } },
    { do: async (page, help) => { await page.locator(".im-paper canvas").focus(); await page.keyboard.press("Space"); for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+ArrowRight"); await page.keyboard.press("Space"); const r = await result(page, help); help.assert.equal(r.width, 1200, "signed with the keyboard"); } },
  ],
  "drawing-pad": [
    { do: async (page, help) => { // a line on the left, seen on both sides; then rubbed out in the middle
      const pad = page.locator(".im-paper canvas"); await page.getByLabel("Mirror left and right").check(); await page.getByLabel("Thinner when fast, like ink").uncheck(); await pad.scrollIntoViewIfNeeded(); const go = async (points) => { const b = await pad.boundingBox(), [[x, y], ...rest] = points.map(([p, q]) => [b.x + p * b.width, b.y + q * b.height]); await page.mouse.move(x, y); await page.mouse.down(); for (const [p, q] of rest) await page.mouse.move(p, q); await page.mouse.up(); };
      await go(line(0.25, 0.2, 0.25, 0.8)); let p = await result(page, help); help.assert.deepEqual([p.name, p.width, p.height], ["drawing.png", 2000, 1250]); near(help.assert, p.at(500, 600), [22, 22, 28], 2); near(help.assert, p.at(1500, 600), [22, 22, 28], 2, "in the mirror"); near(help.assert, p.at(1000, 600), WHITE, 0);
      await page.getByRole("button", { name: "Eraser" }).click(); await go(line(0.2, 0.5, 0.3, 0.5)); p = await result(page, help); near(help.assert, p.at(500, 625), WHITE, 0, "rubbed out"); near(help.assert, p.at(1500, 625), WHITE, 0); near(help.assert, p.at(500, 400), [22, 22, 28], 2);
      await page.keyboard.press("Control+z"); p = await result(page, help); near(help.assert, p.at(500, 625), [22, 22, 28], 2, "one step back"); await page.keyboard.press("Control+Shift+z"); p = await result(page, help); near(help.assert, p.at(500, 625), WHITE, 0, "and forwards");
    } },
    { phone: true, do: async (page, help) => { await finger(page, page.locator(".im-paper canvas"), line(0.2, 0.2, 0.8, 0.8)); const p = await result(page, help); help.assert.ok(p.at(1000, 625)[0] < 60); } },
  ],

  // Drawings made of lines
  "optimize-svg": [
    { do: async (page, help) => {
      const text = `<?xml version="1.0"?><!-- made by hand --><svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" version="1.1" viewBox="0 0 100 100"><metadata>x</metadata>\n  <g>\n    <rect id="box" inkscape:label="a" x="10.0000" y="0.500" width="20.123456" height="5" fill="#FF8800"/>\n    <path d="M 10.001 , 10 L 20 10 L 20 20 Z" fill="black"/></g><g></g></svg>`;
      await page.locator(".tl-page input[type=file]").setInputFiles({ name: "test.svg", mimeType: "image/svg+xml", buffer: Buffer.from(text) }); await page.getByText(/Looks the same/).waitFor(); const r = await help.save(page.locator(".tl-result-line").getByRole("button", { name: "Download" }));
      help.assert.equal(Buffer.from(r.bytes).toString(), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="10" y=".5" width="20.12" height="5" fill="#f80"/><path d="M10 10H20V20z" fill="#000"/></svg>');
    } },
    { do: async (page, help) => { // names that are used stay, and a drawing with CSS keeps its groups
      const text = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10"><style>g > rect { fill: red }</style><defs><path id="p" d="M0 0L1.23456 0"/><path id="q" d="M0 0L1 0"/></defs><g><rect width="5" height="5"/></g><use xlink:href="#p"/><title>Kept</title></svg>      `;
      await page.locator(".tl-page input[type=file]").setInputFiles({ name: "b.svg", mimeType: "image/svg+xml", buffer: Buffer.from(text) }); await page.locator(".tl-result-line").waitFor(); const s = Buffer.from((await help.save(page.locator(".tl-result-line").getByRole("button", { name: "Download" }))).bytes).toString(); help.assert.ok(s.includes('id="p"') && !s.includes('id="q"') && s.includes("<g><rect") && s.includes("<title>Kept") && s.includes('xlink:href="#p"') && s.includes('d="M0 0H1.235"'), s);
    } },
    { files: ["drawing.svg"], check: ([r], { assert, file }) => { assert.ok(r.bytes.length < file("drawing.svg").buffer.length); assert.ok(!Buffer.from(r.bytes).toString().includes("a comment")); } },
    { files: ["broken.svg"], error: /mistake|not an SVG/ },
  ],
  "svg-viewer": [
    { do: async (page, help) => {
      const area = page.getByRole("textbox", { name: "Or its text" }); await area.fill('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20"><rect id="red" width="40" height="20" fill="red"/><circle cx="10" cy="10" r="5" fill="#00ff00"/><script>document.title="no"</script></svg>'); await page.getByText("40 × 20").waitFor(); await page.getByText(/There is a program in this file/).waitFor();
      await page.getByLabel("Another colour for red").fill("#0000ff"); help.assert.match(await area.inputValue(), /<rect id="red" width="40" height="20" fill="#0000ff"\/>/); await page.getByText("PNG", { exact: true }).click(); const p = await result(page, help); help.assert.deepEqual([p.name, p.width, p.height], ["drawing-1024.png", 1024, 512]); near(help.assert, p.at(900, 100), [0, 0, 255], 1); near(help.assert, p.at(256, 256), [0, 255, 0], 1); help.assert.notEqual(await page.title(), "no");
      await area.fill("<svg><rect></svg>"); await page.getByText(/That SVG has a mistake in it/).waitFor();
    } },
    { phone: true, do: async (page, help) => { await page.locator(".tl-page input[type=file]").setInputFiles(help.file("drawing.svg")); await page.getByText("120 × 80").waitFor(); await page.getByRole("button", { name: "Dark", exact: true }).click(); help.assert.equal((await help.save(page.locator(".im-out").getByRole("button", { name: "Download" }))).name, "drawing.svg"); } },
  ],
};
