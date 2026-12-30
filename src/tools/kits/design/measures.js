// Published sizes: paper in mm, screens in points, and what follows from them.
const iso = (letter, list) => list.map(([w, h], i) => [`${letter}${i}`, w, h]);
export const PAPER = {
  a: ["A series", iso("A", [[841, 1189], [594, 841], [420, 594], [297, 420], [210, 297], [148, 210], [105, 148], [74, 105], [52, 74], [37, 52], [26, 37]])],
  b: ["B series", iso("B", [[1000, 1414], [707, 1000], [500, 707], [353, 500], [250, 353], [176, 250], [125, 176], [88, 125], [62, 88], [44, 62], [31, 44]])],
  c: ["Envelopes", [...iso("C", [[917, 1297], [648, 917], [458, 648], [324, 458], [229, 324], [162, 229], [114, 162], [81, 114]]).slice(3), ["DL", 110, 220], ["No. 10", 104.775, 241.3]]],
  us: ["North America", [["Tabloid", 279.4, 431.8], ["Legal", 215.9, 355.6], ["Letter", 215.9, 279.4], ["Executive", 184.15, 266.7], ["Half letter", 139.7, 215.9]]],
  photo: ["Photos", [["30 x 40 cm", 300, 400], ["20 x 30 cm", 200, 300], ["13 x 18 cm", 130, 180], ["10 x 15 cm", 102, 152], ["9 x 13 cm", 89, 127], ["Square 10 cm", 100, 100]]],
  card: ["Cards", [["Postcard, large", 148, 210], ["Postcard, A6", 105, 148], ["Business card, Europe", 55, 85], ["Business card, US", 50.8, 88.9], ["Business card, Japan", 55, 91], ["Bank card", 53.98, 85.6]]],
};
export const pixels = (mm, dpi) => (mm / 25.4) * dpi;

export function screenOf(w, h, inches) {
  const diagonal = Math.hypot(w, h), ppi = diagonal / inches;
  return { ppi, wide: w / ppi, high: h / ppi, pitch: 25.4 / ppi, millions: (w * h) / 1e6, sharp: 1 / (ppi * Math.tan(Math.PI / 180 / 60)) };
}

// name, width, height, top, bottom; lying down: side, bottom; radius of the glass; island | notch | bar
const phone = (name, w, h, top, bottom, side, low, radius, eye) => ({ name, w, h, top, bottom, side, low, radius, eye });
export const PHONES = [
  phone("iPhone 17 Pro Max, 16 Pro Max", 440, 956, 62, 34, 62, 21, 62, "island"),
  phone("iPhone 17, 17 Pro, 16 Pro", 402, 874, 62, 34, 62, 21, 62, "island"),
  phone("iPhone Air", 420, 912, 68, 34, 68, 21, 62, "island"),
  phone("iPhone 16 Plus, 15 Plus, 15 Pro Max, 14 Pro Max", 430, 932, 59, 34, 59, 21, 55, "island"),
  phone("iPhone 16, 15, 15 Pro, 14 Pro", 393, 852, 59, 34, 59, 21, 55, "island"),
  phone("iPhone 14 Plus, 13 Pro Max, 12 Pro Max", 428, 926, 47, 34, 47, 21, 53, "notch"),
  phone("iPhone 16e, 14, 13, 13 Pro, 12, 12 Pro", 390, 844, 47, 34, 47, 21, 47, "notch"),
  phone("iPhone 13 mini, 12 mini", 375, 812, 50, 34, 50, 21, 44, "notch"),
  phone("iPhone 11, XR", 414, 896, 48, 34, 48, 21, 41, "notch"),
  phone("iPhone 11 Pro Max, XS Max", 414, 896, 44, 34, 44, 21, 39, "notch"),
  phone("iPhone 11 Pro, XS, X", 375, 812, 44, 34, 44, 21, 39, "notch"),
  phone("iPhone SE, 8, 7, 6s", 375, 667, 20, 0, 0, 0, 0, "bar"),
];
