// Sizes of paper, in points.
export const MM = 72 / 25.4;
const PAPERS = [["a3", "A3", 841.89, 1190.55], ["a4", "A4", 595.28, 841.89], ["a5", "A5", 419.53, 595.28], ["a6", "A6", 297.64, 419.53], ["letter", "Letter", 612, 792], ["legal", "Legal", 612, 1008], ["tabloid", "Tabloid", 792, 1224]];

export const paperChoice = (more = [], start = "a4") => ({ id: "paper", label: "Paper", type: "choice", options: [...more, ...PAPERS.map(([id, name]) => [id, name])], default: start });
/** [width, height] of a paper, on its side when asked. */
export function paperSize(id, wide = false) {
  const [, , w, h] = PAPERS.find((p) => p[0] === id) ?? PAPERS[1];
  return wide ? [h, w] : [w, h];
}
export function paperName(w, h) {
  const [a, b] = [Math.min(w, h), Math.max(w, h)], p = PAPERS.find(([, , x, y]) => Math.abs(a - x) < 4 && Math.abs(b - y) < 4);
  return p ? `${p[1]}${w > h ? " on its side" : ""}` : `${Math.round(w / MM)} × ${Math.round(h / MM)} mm`;
}
