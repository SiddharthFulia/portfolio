// The sheet of letters the pictures are made of: the shader's own text, run
// together and drawn once, white on black, one letter per slot.
import { FRAG } from "./shader";

export const COLS = 64;
export const ROWS = 32;
export const LETTER = 16; // width of a slot in pixels
const W = LETTER;
const H = 28;

export function drawLetters() {
  const text = FRAG.replace(/^#version.*\n/, "").replace(/\s+/g, " ").trim();
  const sheet = document.createElement("canvas");
  sheet.width = COLS * W;
  sheet.height = ROWS * H;
  const g = sheet.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, sheet.width, sheet.height);
  const face = '"Geist Mono", ui-monospace, Menlo, Consolas, monospace';
  g.font = `600 20px ${face}`;
  g.font = `600 ${((20 * W) / g.measureText("0").width).toFixed(2)}px ${face}`; // one letter fills one slot
  g.fillStyle = "#fff";
  g.textBaseline = "middle";
  for (let r = 0; r < ROWS; r++) {
    let line = "";
    while (line.length < COLS) line += `${text.slice((r * COLS + line.length) % text.length)} `;
    g.fillText(line.slice(0, COLS), 0, (r + 0.54) * H);
  }
  return sheet;
}
