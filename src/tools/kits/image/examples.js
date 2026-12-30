// Examples that are drawn here, for tools where a photo of the site shows nothing:
// a page on a table, a crooked horizon, a screenshot.
import { canvas, toBlob } from "../../parts/pictures.js";
import { buildTiff, entry, withExif } from "./exif.js";

const INK = "#23222c";
function sheet() {
  const c = canvas(840, 1100), x = c.getContext("2d");
  x.fillStyle = "#fffdf8"; x.fillRect(0, 0, 840, 1100);
  x.fillStyle = INK; x.font = "600 58px Georgia, serif"; x.fillText("Lemon cake", 80, 140);
  x.font = "30px Georgia, serif"; x.fillStyle = "#7a7686"; x.fillText("for eight, one hour", 80, 190);
  x.fillStyle = "#e9a13b"; x.fillRect(80, 225, 680, 5);
  x.fillStyle = INK; x.font = "34px Georgia, serif";
  ["250 g flour", "200 g sugar", "4 eggs", "120 ml oil", "2 lemons", "1 spoon baking powder"].forEach((t, i) => { x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(82, 283 + i * 62, 26, 26); if (i < 3) { x.beginPath(); x.moveTo(86, 296 + i * 62); x.lineTo(94, 305 + i * 62); x.lineTo(112, 276 + i * 62); x.stroke(); } x.fillText(t, 132, 309 + i * 62); });
  x.font = "31px Georgia, serif";
  ["Rub the peel into the sugar until it smells.", "Whisk in the eggs, then the oil and the juice.", "Fold in the flour. Do not stir for long.", "Bake at 175 degrees until a stick comes out dry."].forEach((t, i) => { x.fillStyle = "#e9a13b"; x.beginPath(); x.arc(97, 712 + i * 72, 21, 0, 7); x.fill(); x.fillStyle = "#fff"; x.textAlign = "center"; x.fillText(i + 1, 97, 723 + i * 72); x.textAlign = "left"; x.fillStyle = INK; x.fillText(t, 136, 723 + i * 72); });
  x.strokeStyle = "#c4553c"; x.lineWidth = 5; x.beginPath(); x.ellipse(655, 420, 88, 62, -0.5, 0, 7); x.stroke(); x.beginPath(); x.moveTo(585, 455); x.quadraticCurveTo(560, 470, 566, 486); x.stroke(); x.beginPath(); x.moveTo(700, 372); x.quadraticCurveTo(730, 330, 775, 340); x.quadraticCurveTo(760, 385, 706, 378); x.stroke();
  return c;
}
/** Where the corners of the page are in the example, clockwise from the top left. */
export const PAGE_CORNERS = [[0.2747, 0.2582], [0.7491, 0.2811], [0.8636, 0.8907], [0.0979, 0.8536]];
function page() {
  const W = 1200, H = 1240, c = canvas(W, H), x = c.getContext("2d"), src = sheet();
  const wood = x.createLinearGradient(0, 0, W, H); wood.addColorStop(0, "#8a5f3d"); wood.addColorStop(1, "#54361f"); x.fillStyle = wood; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${i % 3 ? "40,22,10" : "190,140,95"},${0.05 + (i % 5) * 0.02})`; x.lineWidth = 1 + (i % 4); x.beginPath(); const y = (i / 90) * H * 1.2 - 80; x.moveTo(0, y); x.bezierCurveTo(W * 0.3, y + Math.sin(i) * 26, W * 0.6, y + 30 + Math.cos(i * 2) * 20, W, y + 36); x.stroke(); }
  // row by row: the far edge is narrower, and rows there lie closer together
  const flat = canvas(W, H), f = flat.getContext("2d"), top = 334, bottom = 1082, near = 920, far = 570; // as a camera sees it from 40 degrees
  for (let y = top; y < bottom; y++) { const t = (y - top) / (bottom - top), w = far + (near - far) * t, v = (t * near) / w; f.drawImage(src, 0, Math.min(1099, v * 1100), 840, 1.6, (W - w) / 2, y, w, 1.6); }
  x.save(); x.translate(W / 2, H / 2); x.rotate(0.05); x.translate(-W / 2, -H / 2); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 40; x.shadowOffsetY = 18; x.drawImage(flat, 0, 0); x.restore();
  // a lamp on one side, a hand's shadow on the other
  const l = x.createRadialGradient(W * 0.22, H * 0.15, 60, W * 0.3, H * 0.3, H * 1.05); l.addColorStop(0, "rgba(255,214,150,.28)"); l.addColorStop(0.45, "rgba(120,80,40,.12)"); l.addColorStop(1, "rgba(12,6,20,.62)"); x.fillStyle = l; x.fillRect(0, 0, W, H);
  return c;
}
function screen(_, two = false) {
  const W = 1280, H = 800, c = canvas(W, H), x = c.getContext("2d"), box = (a, b, w, h, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  x.fillStyle = "#f6f4f0"; x.fillRect(0, 0, W, H); box(0, 0, 232, H, 0, two ? "#143d33" : "#1d1b27");
  box(28, 30, 34, 34, 10, "#f6b23c"); x.fillStyle = "#fff"; x.font = "600 20px system-ui, sans-serif"; x.fillText("Greenhouse", 76, 54);
  ["Overview", "Plants", "Watering", "Light", "Harvest"].forEach((t, i) => { if (!i) box(16, 100, 200, 44, 12, "rgba(255,255,255,.1)"); box(32, 114 + i * 52, 16, 16, 5, ["#f6b23c", "#34d399", "#22d3ee", "#a78bfa", "#f472b6"][i]); x.fillStyle = i ? "#a9a6b8" : "#fff"; x.font = "500 17px system-ui, sans-serif"; x.fillText(t, 62, 128 + i * 52); });
  x.fillStyle = INK; x.font = "650 34px system-ui, sans-serif"; x.fillText(two ? "Good evening, the tomatoes are ripe" : "Good morning, the tomatoes are fine", 272, 78); x.fillStyle = "#7c7888"; x.font = "18px system-ui, sans-serif"; x.fillText(two ? "23 plants, all of them have water" : "23 plants, 2 of them want water today", 272, 110);
  [["Humidity", two ? "71%" : "64%", "#22d3ee"], ["Warmth", "21.5 °C", "#f6b23c"], ["Ripe", "17", "#f472b6"]].forEach(([a, b, col], i) => { box(272 + i * 326, 142, 300, 128, 18, "#fff"); x.fillStyle = "#7c7888"; x.font = "17px system-ui, sans-serif"; x.fillText(a, 296 + i * 326, 180); x.fillStyle = INK; x.font = "650 40px system-ui, sans-serif"; x.fillText(b, 296 + i * 326, 232); box(296 + i * 326, 248, 90 + i * 60, 6, 3, col); });
  box(272, 296, 626, 464, 18, "#fff"); x.fillStyle = INK; x.font = "600 20px system-ui, sans-serif"; x.fillText("Growth this month", 298, 336);
  const pts = Array.from({ length: 30 }, (_, i) => [298 + i * 19.7, 690 - i * 8.5 - Math.sin(i * 0.8) * 22]); x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.strokeStyle = "#34a070"; x.lineWidth = 5; x.lineJoin = "round"; x.stroke(); x.lineTo(869, 730); x.lineTo(298, 730); x.closePath(); const g = x.createLinearGradient(0, 400, 0, 730); g.addColorStop(0, "rgba(52,160,112,.32)"); g.addColorStop(1, "rgba(52,160,112,0)"); x.fillStyle = g; x.fill();
  box(924, 296, 300, 464, 18, "#fff"); x.fillStyle = INK; x.fillText("To do", 948, 336); ["Water the basil", "Turn the herbs", "Open the roof", "Pick tomatoes", "Order soil"].forEach((t, i) => { box(948, 364 + i * 72, 26, 26, 8, i < (two ? 4 : 2) ? "#34a070" : "#e6e2da"); x.fillStyle = i < (two ? 4 : 2) ? "#a5a1af" : INK; x.font = "500 18px system-ui, sans-serif"; x.fillText(t, 990, 383 + i * 72); });
  return c;
}
async function tilted(load) {
  const pic = await createImageBitmap(await load("mountain")), a = (6.5 * Math.PI) / 180, c = canvas(940, 540), x = c.getContext("2d");
  x.translate(470, 270); x.rotate(a); x.drawImage(pic, -pic.width / 2, -pic.height / 2); return c;
}
/** The mountain as if a camera had written its notes into it. */
async function travel(example) {
  const pic = await createImageBitmap(await example("mountain")), c = canvas(pic.width, pic.height); c.getContext("2d").drawImage(pic, 0, 0);
  const jpg = new Uint8Array(await (await toBlob(c, "image/jpeg", 0.9)).arrayBuffer()), e = entry;
  return new Blob([withExif(jpg, buildTiff({
    main: [e(0x10e, 2, "Last light above the valley"), e(0x10f, 2, "Example"), e(0x110, 2, "Example Camera 7"), e(0x112, 3, 1), e(0x131, 2, "Firmware 1.4"), e(0x13b, 2, "A. Walker"), e(0x8298, 2, "© 2024 A. Walker")],
    photo: [e(0x829a, 5, [1, 250]), e(0x829d, 5, [56, 10]), e(0x8822, 3, 3), e(0x8827, 3, 200), e(0x9003, 2, "2024:11:17 16:42:08"), e(0x9011, 2, "+01:00"), e(0x9209, 3, 16), e(0x920a, 5, [350, 10]), e(0xa434, 2, "35 mm f/1.8")],
    gps: [e(1, 2, "N"), e(2, 5, [[46, 1], [33, 1], [2112, 100]]), e(3, 2, "E"), e(4, 5, [[7, 1], [53, 1], [2940, 100]]), e(5, 1, 0), e(6, 5, [2061, 1]), e(17, 5, [148, 1])],
  }))], { type: "image/jpeg" });
}
export const DRAWN = { travel, page, screen, evening: () => screen(null, true), tilted };
