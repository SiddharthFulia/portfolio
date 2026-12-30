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
/** Drags with real pointer events from the middle of a thing. */
async function drag(page, thing, dx, dy) {
  await thing.scrollIntoViewIfNeeded(); await page.waitForTimeout(120);
  const b = await thing.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2); await page.mouse.move(x + dx, y + dy); await page.mouse.up();
}

export default {
  "compress-image": [
    { files: ["photo.jpg"], with: { quality: 40 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([r.name, p.width, p.height], ["photo-small.webp", 640, 400]); assert.ok(p.at(100, 100)[0] > 230 && p.at(100, 100)[1] < 30, "the red quarter stays red"); } },
    { files: ["photo.jpg", "tall.webp"], with: { how: "size", kb: 20, to: "jpeg" }, check: (out, { assert }) => { assert.equal(out.length, 2); for (const r of out) assert.ok(r.bytes.length <= 20_000, `${r.name} has ${r.bytes.length} bytes`); } },
    { files: ["photo.jpg"], with: { edge: "1080" }, check: async ([r], { image }) => (await image(r.bytes, r.type)).width === 640 },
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
    { phone: true, do: async (page, help) => { // the arrow keys and a locked shape on a phone
      await open(page, help, "photo.jpg"); await page.getByRole("button", { name: "16 : 9" }).click();
      const b = await result(page, help); help.assert.ok(Math.abs(b.width / b.height - 16 / 9) < 0.02, `${b.width} x ${b.height}`);
      await page.getByRole("button", { name: /^bottom right corner/ }).focus(); for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowLeft");
      const c = await result(page, help); help.assert.ok(c.width < b.width && Math.abs(c.width / c.height - 16 / 9) < 0.02, `${c.width} x ${c.height}`);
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
};
