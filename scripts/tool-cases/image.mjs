export default {
  "compress-image": [
    { files: ["photo.jpg"], with: { quality: 40 }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.deepEqual([r.name, p.width, p.height], ["photo-small.webp", 640, 400]); assert.ok(p.at(100, 100)[0] > 230 && p.at(100, 100)[1] < 30, "the red quarter stays red"); } },
    { files: ["photo.jpg", "tall.webp"], with: { how: "size", kb: 20, to: "jpeg" }, check: (out, { assert }) => { assert.equal(out.length, 2); for (const r of out) assert.ok(r.bytes.length <= 20_000, `${r.name} has ${r.bytes.length} bytes`); } },
    { files: ["photo.jpg"], with: { edge: "1080" }, check: async ([r], { image }) => (await image(r.bytes, r.type)).width === 640 },
    { files: ["logo.png"], with: { to: "jpeg" }, check: async ([r], { image, assert }) => { const p = await image(r.bytes, r.type); assert.ok(p.at(5, 5).slice(0, 3).every((v) => v > 245), "see-through becomes white, not black"); } },
    { files: ["broken.jpg"], error: /not a picture/ },
  ],
};
