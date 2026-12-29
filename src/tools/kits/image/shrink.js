// Pictures that weigh less.
import { baseName } from "../../parts/files.js";
import { decode, encode } from "../../parts/pictures.js";

export const compressImage = {
  kind: "files", accept: "image/*", many: true, each: true, auto: true, compare: true,
  fields: [
    { id: "how", label: "Aim for", type: "choice", options: [["quality", "Quality"], ["size", "File size"]] },
    { id: "quality", label: "Quality", type: "slider", min: 10, max: 95, default: 72, unit: "%", when: (v) => v.how === "quality" },
    { id: "kb", label: "At most", type: "slider", min: 20, max: 2000, step: 10, default: 300, unit: " KB", when: (v) => v.how === "size" },
    { id: "to", label: "Save as", type: "choice", options: [["webp", "WebP"], ["jpeg", "JPG"]] },
    { id: "edge", label: "Longest side", type: "choice", options: [["0", "As it is"], ["2560", "2560 px"], ["1600", "1600 px"], ["1080", "1080 px"]] },
  ],
  async run(file, { how, quality, kb, to, edge }) {
    const pic = await decode(file);
    const scale = Number(edge) ? Math.min(1, Number(edge) / Math.max(pic.width, pic.height)) : 1;
    let w = Math.round(pic.width * scale), h = Math.round(pic.height * scale);
    const name = `${baseName(file.name)}-small.${to === "jpeg" ? "jpg" : to}`, type = `image/${to}`;
    let blob = await encode(pic, { width: w, height: h, type, quality: how === "quality" ? quality / 100 : 0.92 });
    if (how === "size") {
      // first less quality, then fewer pixels, until it fits
      for (let pass = 0; blob.size > kb * 1000 && pass < 5; pass++) {
        let lo = 0.3, hi = 0.92, best = null;
        for (let i = 0; i < 6; i++) { const q = (lo + hi) / 2; const b = await encode(pic, { width: w, height: h, type, quality: q }); if (b.size <= kb * 1000) { best = b; lo = q; } else hi = q; }
        if (best) { blob = best; break; }
        const less = Math.sqrt((kb * 1000) / blob.size) * 0.95;
        w = Math.max(16, Math.round(w * Math.min(0.85, less * 1.6))); h = Math.max(16, Math.round((w * pic.height) / pic.width));
        blob = await encode(pic, { width: w, height: h, type, quality: 0.6 });
      }
    }
    pic.close?.();
    return { blob, name, note: `${w} × ${h} px` };
  },
};
