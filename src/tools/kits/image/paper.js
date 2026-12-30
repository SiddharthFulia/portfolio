// How large a picture can be printed, and how many pixels a print needs.
import { createElement } from "react";
import { problem } from "../../problem.js";

const PAPER = [["9 × 13 cm", 9, 13], ["10 × 15 cm", 10.16, 15.24], ["13 × 18 cm", 12.7, 17.78], ["A5", 14.8, 21], ["Letter", 21.59, 27.94], ["A4", 21, 29.7], ["A3", 29.7, 42], ["50 × 70 cm", 50, 70], ["A1", 59.4, 84.1], ["A0", 84.1, 118.9]];
const count = (s, name) => { const n = Number(String(s).replace(",", ".").replace(/\s/g, "")); if (!(n > 0 && n <= 200000)) problem(`Write the ${name} as a number.`); return n; };
const fmt = (n, d = 1) => n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: 0 });
const SAY = [[280, "Sharp, also from close up"], [200, "Good, hardly anybody sees a difference"], [140, "Fine on a wall, soft in the hand"], [90, "Only from two metres away"], [0, "Too few pixels, it looks blurred"]];
export const sayDpi = (dpi) => SAY.find(([n]) => dpi >= n)[1];

export const printSize = {
  kind: "form",
  fields: [
    { id: "ask", label: "I want to know", type: "choice", options: [["cm", "How large I can print"], ["px", "How many pixels I need"]], wide: true },
    { id: "w", label: "Width of the picture", type: "number", default: "4000", unit: "px", when: (v) => v.ask === "cm" }, { id: "h", label: "Height of the picture", type: "number", default: "3000", unit: "px", when: (v) => v.ask === "cm" },
    { id: "a", label: "Width of the print", type: "number", default: "30", unit: (v) => v.unit, when: (v) => v.ask === "px" }, { id: "b", label: "Height of the print", type: "number", default: "20", unit: (v) => v.unit, when: (v) => v.ask === "px" },
    { id: "unit", label: "Measured in", type: "choice", options: [["cm", "cm"], ["in", "inches"]] },
    { id: "dpi", label: "Dots per inch", type: "slider", min: 72, max: 600, step: 1, default: 300, hint: "300 for photos in the hand, 150 for posters." },
  ],
  async compute({ ask, w, h, a, b, unit, dpi }) {
    const by = unit === "cm" ? 2.54 : 1, draw = async (props) => (typeof document === "undefined" ? undefined : createElement((await import("./views.jsx")).Papers, props));
    if (ask === "px") {
      const A = count(a, "width of the print"), B = count(b, "height of the print"), W = Math.ceil((A / by) * dpi - 1e-9), H = Math.ceil((B / by) * dpi - 1e-9);
      return { big: { label: "Pixels you need", value: `${W} × ${H}`, note: `${fmt((W * H) / 1e6)} megapixels` }, picture: await draw({ print: { w: (A / by) * 2.54, h: (B / by) * 2.54, name: `Your print, ${fmt(A)} × ${fmt(B)} ${unit}` } }), rows: [[300, "in the hand"], [200, "on a wall"], [150, "poster"], [100, "seen from two metres"]].map(([d, what]) => [`${d} dpi`, `${Math.ceil((A / by) * d - 1e-9)} × ${Math.ceil((B / by) * d - 1e-9)}`, what]) };
    }
    const W = count(w, "width of the picture"), H = count(h, "height of the picture"), long = Math.max(W, H), less = Math.min(W, H);
    return {
      big: { label: `Largest print at ${dpi} dpi`, value: `${fmt((W / dpi) * by)} × ${fmt((H / dpi) * by)} ${unit}`, note: `${fmt((W * H) / 1e6)} megapixels` },
      picture: await draw({ print: { w: (W / dpi) * 2.54, h: (H / dpi) * 2.54, name: `Largest at ${dpi} dpi` }, pixels: [W, H] }),
      // on paper of another shape the side that has fewer pixels decides
      rows: PAPER.map(([name, s, l]) => { const d = Math.min(long / (l / 2.54), less / (s / 2.54)); return [name, `${Math.round(d)} dpi`, sayDpi(d)]; }),
    };
  },
};
