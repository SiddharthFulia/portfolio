// Fair chance, from the random numbers the browser makes for keys.
/** A whole number from 0 up to, but not including n. No number is favoured. */
export function below(n) {
  if (n < 2) return 0;
  const most = Math.floor(4294967296 / n) * n, box = new Uint32Array(1);
  do crypto.getRandomValues(box); while (box[0] >= most);
  return box[0] % n;
}
export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const k = below(i + 1); [out[i], out[k]] = [out[k], out[i]]; }
  return out;
}
/** Names from a field: one on each line, or in one line with commas. */
export const namesIn = (text) => { const l = text.split(/\r\n?|\n/); return (l.length > 1 ? l : text.split(/[,;]/)).map((s) => s.trim()).filter(Boolean); };
