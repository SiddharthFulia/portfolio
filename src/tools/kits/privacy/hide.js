// Hides a text in a picture: every colour of a pixel is a number from 0 to 255, and
// its last bit can't be seen. Three bits fit into each pixel that is not transparent.
//
// What is written, one bit after the other, the highest bit of a byte first:
//   4 bytes  the letters HIDE
//   1 byte   1, the version
//   1 byte   1 when the text is locked with a password (crypt.js), 0 when not
//   4 bytes  how many bytes follow, 4 bytes their CRC32, then the bytes (UTF-8)
import { baseName, sizeOf } from "../../parts/files.js";
import { decode } from "../../parts/pictures.js";
import { problem } from "../../problem.js";
import { lock, unlock } from "./crypt.js";
import { hashOf } from "./hashes.js";

const HEAD = 14, LETTERS = [0x48, 0x49, 0x44, 0x45];
/** Puts the bytes into the last bits of the colours, `rgba` is changed. */
export function writeBits(rgba, bytes) {
  const need = bytes.length * 8; let bit = 0;
  for (let p = 0; p < rgba.length && bit < need; p += 4) { if (rgba[p + 3] !== 255) continue; for (let c = 0; c < 3 && bit < need; c++, bit++) rgba[p + c] = (rgba[p + c] & 254) | ((bytes[bit >> 3] >> (7 - (bit & 7))) & 1); }
  return bit >= need;
}
export function readBits(rgba, count) {
  const out = new Uint8Array(count), need = count * 8; let bit = 0;
  for (let p = 0; p < rgba.length && bit < need; p += 4) { if (rgba[p + 3] !== 255) continue; for (let c = 0; c < 3 && bit < need; c++, bit++) out[bit >> 3] |= (rgba[p + c] & 1) << (7 - (bit & 7)); }
  return bit >= need ? out : null;
}
export const roomIn = (rgba) => { let n = 0; for (let p = 3; p < rgba.length; p += 4) if (rgba[p] === 255) n++; return Math.floor((n * 3) / 8) - HEAD; };
export function wrap(data, locked) { const all = new Uint8Array(HEAD + data.length), v = new DataView(all.buffer); all.set(LETTERS); all[4] = 1; all[5] = locked ? 1 : 0; v.setUint32(6, data.length); all.set(hashOf("crc32", data), 10); all.set(data, HEAD); return all; }
export function unwrap(rgba) {
  const head = readBits(rgba, HEAD);
  if (!head || !LETTERS.every((c, i) => head[i] === c)) problem("There is no text in this picture that was hidden with this page. If there should be one, somebody has saved, shrunk or cropped the picture since.");
  const long = new DataView(head.buffer).getUint32(6), all = long < rgba.length ? readBits(rgba, HEAD + long) : null, data = all?.slice(HEAD);
  if (!data || hashOf("crc32", data).some((b, i) => b !== head[10 + i])) problem("There was a text in this picture, but it was damaged when the picture was changed.");
  return { data, locked: head[5] === 1 };
}

/** The colours of a picture. For reading a hidden text they have to be exactly those in the file. */
async function pixels(file, exact = true) {
  let pic; if (!exact) pic = await decode(file); else try { pic = await createImageBitmap(file, { colorSpaceConversion: "none", premultiplyAlpha: "none" }); } catch { problem("This can't be opened as a picture."); }
  if (pic.width * pic.height > 60e6) problem("This picture has more than 60 million pixels, too many for a web page. Make it smaller first.");
  const c = document.createElement("canvas"); c.width = pic.width; c.height = pic.height;
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(pic, 0, 0);
  return { c, g, data: g.getImageData(0, 0, c.width, c.height) };
}

export const hideTextInPicture = {
  kind: "files", each: true, accept: "image/*", verb: "Hide it",
  fields: [
    { id: "text", label: "The text to hide", type: "area", rows: 4, default: "Meet me at the old bridge." },
    { id: "password", label: "Password (you can leave it empty)", type: "password", default: "", wide: true, hint: "Without one, everybody who knows this page can read the text." },
  ],
  title: "Drop a picture", note: "A photo with many details is best.",
  nothing: "The picture with the text appears here. It looks the same.",
  async run(file, { text, password }) {
    if (!text) problem("Type the text to hide.");
    const { c, g, data } = await pixels(file, false), room = roomIn(data.data), plain = new TextEncoder().encode(text);
    const inside = password ? new Uint8Array(await (await lock(plain, { type: "text/plain" }, password)).arrayBuffer()) : plain;
    if (inside.length > room) problem(room < 1 ? "This picture is transparent or too small, there is no room in it." : `The text needs ${sizeOf(inside.length)}, and only ${sizeOf(room)} fit into this picture. Take a larger one.`);
    writeBits(data.data, wrap(inside, !!password)); g.putImageData(data, 0, 0);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
    // some browsers change the pixels a little to protect against tracking
    try { const back = unwrap((await pixels(blob)).data.data); if (back.data.length !== inside.length) throw new Error("short"); } catch { problem("This browser changes the colours of pictures to protect you from tracking, and that destroys the text. Try it in another browser."); }
    return [{ blob, name: `${baseName(file.name)}-with-text.png`, note: `${sizeOf(inside.length)} of ${sizeOf(room)} used` }, { note: `Send it as a file. ${password ? "" : "Anybody who looks for it finds it, so take a password for real secrets. "}Messengers, social networks and picture programs shrink pictures, and that destroys the text.` }];
  },
};
export const readHiddenText = {
  kind: "files", each: true, auto: true, accept: "image/*",
  fields: [{ id: "password", label: "Password, if there is one", type: "password", default: "", wide: true }],
  title: "Drop the picture", note: "The PNG file as it was made, not a photo of it.",
  async run(file, { password }) {
    const { data, locked } = unwrap((await pixels(file)).data.data);
    if (locked && !password) problem("There is a text in it, locked with a password. Type the password.");
    return { text: locked ? await (await unlock(new Blob([data]), password)).blob.text() : new TextDecoder().decode(data), label: "The hidden text", file: "text.txt" };
  },
};
