// Looks for photos: the same sums for the live picture (CSS) and the saved one.
// The matrices are the ones of the CSS filter standard.
const grey = (k) => { const q = 1 - k; return [0.2126 + 0.7874 * q, 0.7152 - 0.7152 * q, 0.0722 - 0.0722 * q, 0, 0.2126 - 0.2126 * q, 0.7152 + 0.2848 * q, 0.0722 - 0.0722 * q, 0, 0.2126 - 0.2126 * q, 0.7152 - 0.7152 * q, 0.0722 + 0.9278 * q, 0]; };
const sepia = (k) => { const q = 1 - k; return [0.393 + 0.607 * q, 0.769 - 0.769 * q, 0.189 - 0.189 * q, 0, 0.349 - 0.349 * q, 0.686 + 0.314 * q, 0.168 - 0.168 * q, 0, 0.272 - 0.272 * q, 0.534 - 0.534 * q, 0.131 + 0.869 * q, 0]; };
const saturate = (s) => [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s, 0];
const line = (k, o) => [k, 0, 0, o, 0, k, 0, o, 0, 0, k, o];
const contrast = (k) => line(k, 127.5 * (1 - k)), brightness = (k) => line(k, 0);
const look = (name, ...steps) => ({ name, css: steps.map(([f, v]) => `${f}(${v})`).join(" ") || "none", steps: steps.map(([f, v]) => ({ grayscale: grey, sepia, saturate, contrast, brightness })[f](v)) });

export const LOOKS = {
  plain: look("Natural"), bw: look("Black and white", ["grayscale", 1], ["contrast", 1.2]), warm: look("Warm", ["sepia", 0.35], ["saturate", 1.35]), old: look("Old photo", ["sepia", 0.8], ["contrast", 0.9], ["brightness", 1.05]),
  bold: look("Bold", ["saturate", 1.7], ["contrast", 1.15]), soft: look("Soft", ["saturate", 0.75], ["brightness", 1.1], ["contrast", 0.88]),
};
/** One pixel through a look: [r, g, b] -> [r, g, b]. */
export function through(rgb, name) {
  let c = rgb;
  for (const m of LOOKS[name].steps) c = [0, 4, 8].map((i) => Math.max(0, Math.min(255, m[i] * c[0] + m[i + 1] * c[1] + m[i + 2] * c[2] + m[i + 3])));
  return c;
}
/** A canvas with a look, as a new canvas. */
export function looked(c, name) {
  const { steps } = LOOKS[name];
  if (!steps.length) return c;
  const o = document.createElement("canvas"); o.width = c.width; o.height = c.height;
  const x = o.getContext("2d"); x.drawImage(c, 0, 0);
  const pic = x.getImageData(0, 0, o.width, o.height), d = pic.data;
  for (let i = 0; i < d.length; i += 4) { const [r, g, b] = through([d[i], d[i + 1], d[i + 2]], name); d[i] = r; d[i + 1] = g; d[i + 2] = b; }
  x.putImageData(pic, 0, 0);
  return o;
}
