// Pictures in and out of a canvas, for every image tool.
import { problem } from "../problem.js";

const MOST_PIXELS = 80e6;

// Safari opens WebP files but can't write them: its canvas gives a PNG instead.
export const WRITES_WEBP = typeof document === "undefined" || document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp");
/** Why a picture stays closed, and what helps. */
function closed(file) {
  const kind = (/^image\/(hei[cf]|tiff|jxl|avif)/.exec(file.type) ?? /\.(hei[cf]|tiff?|jxl|avif)$/i.exec(file.name ?? ""))?.[1].toLowerCase() ?? "";
  if (/^hei/.test(kind)) problem("This browser can't open HEIC photos. Safari can; or save the photo as JPG on your phone first.");
  if (/^(tif|jxl)/.test(kind)) problem(`This browser can't open ${kind === "jxl" ? "JPEG XL" : "TIFF"} pictures. Safari can; or save it as PNG or JPG in the program it comes from.`);
  if (kind) problem("This browser can't open this AVIF picture. An up to date Chrome, Edge, Firefox or Safari can, if the file is whole.");
  problem("That file is not a picture this browser can open.");
}

/** The picture in a file as an ImageBitmap, turned the way the camera meant it. */
export async function decode(file) {
  if (/svg/.test(file.type) || /\.svg$/i.test(file.name ?? "")) return decodeSvg(file);
  const pic = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => closed(file));
  if (pic.width * pic.height > MOST_PIXELS) problem(`This picture has ${Math.round((pic.width * pic.height) / 1e6)} megapixels, more than a browser can work on.`);
  return pic;
}

async function decodeSvg(file, edge = 2048) {
  const url = URL.createObjectURL(new Blob([await file.text()], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => problem("That SVG can't be drawn. It may have a mistake in it."));
    const w = img.naturalWidth || 512, h = img.naturalHeight || 512, k = Math.max(1, edge / Math.max(w, h));
    const c = canvas(Math.round(w * k), Math.round(h * k));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return createImageBitmap(c);
  } finally { URL.revokeObjectURL(url); }
}

export const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) });

export function toBlob(c, type = "image/png", quality) {
  return new Promise((ok, no) => c.toBlob((b) => (b && b.type === type ? ok(b) : no(Object.assign(new Error(b ? (type === "image/webp" ? "This browser can't write WebP files. Chrome, Edge and Firefox can; here, choose JPG or PNG." : `This browser can't write ${type.split("/")[1].toUpperCase()} files. Choose another format.`) : "The picture is too large for this browser."), { shown: true }))), type, quality));
}

/** Draws a picture at a size and gives back the file. JPG has no see-through parts: `back` fills them. */
export function encode(pic, { width = pic.width, height = pic.height, type = "image/png", quality = 0.9, back = type === "image/jpeg" ? "#ffffff" : null } = {}) {
  const c = canvas(width, height), x = c.getContext("2d");
  if (back) { x.fillStyle = back; x.fillRect(0, 0, c.width, c.height); }
  x.imageSmoothingQuality = "high";
  x.drawImage(pic, 0, 0, c.width, c.height);
  return toBlob(c, type, quality);
}
