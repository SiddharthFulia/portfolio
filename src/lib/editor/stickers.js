// Stickers, drawn for this editor. Each one is a few paths on a 100 x 100 board
// (wider ones say so). "a" and "b" are the two colours the visitor can change.
const wavy = (n, r1, r2) => {
  let d = '';
  for (let i = 0; i <= n * 2; i += 1) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? r2 : r1;
    d += `${i ? 'L' : 'M'}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
  }
  return `${d}Z`;
};
const INK = '#17161c';
const PAPER = '#ffffff';

const DEFS = {
  sparkle: { label: 'Sparkle', a: '#ffd166', b: '#ffffff', parts: [
    { d: 'M46 6C50 34 60 45 88 50C60 55 50 66 46 94C42 66 32 55 4 50C32 45 42 34 46 6Z', fill: 'a' },
    { d: 'M82 8C83.5 18 87 22 97 24C87 26 83.5 30 82 40C80.5 30 77 26 67 24C77 22 80.5 18 82 8Z', fill: 'b' },
  ] },
  heart: { label: 'Heart', a: '#f43f5e', b: '#ffffff', parts: [
    { d: 'M50 90C16 66 6 48 6 32C6 17 17 8 29 8C39 8 46 13 50 21C54 13 61 8 71 8C83 8 94 17 94 32C94 48 84 66 50 90Z', fill: 'a' },
    { d: 'M20 32C20 26 24 21 30 20', stroke: 'b', width: 6, soft: 0.75 },
  ] },
  bolt: { label: 'Bolt', a: '#ffd166', b: INK, parts: [
    { d: 'M58 4L16 56H44L36 96L84 38H54Z', fill: 'a', stroke: 'b', width: 5 },
  ] },
  flame: { label: 'Flame', a: '#ff6b35', b: '#ffd166', parts: [
    { d: 'M52 4C56 22 80 34 80 62C80 82 66 96 50 96C33 96 20 82 20 64C20 50 28 44 32 32C38 36 41 42 42 48C50 38 54 22 52 4Z', fill: 'a' },
    { d: 'M50 92C40 92 34 84 34 74C34 62 46 58 49 44C58 54 66 62 66 74C66 85 59 92 50 92Z', fill: 'b' },
  ] },
  crown: { label: 'Crown', a: '#ffc93c', b: '#f43f5e', parts: [
    { d: 'M10 78L4 30L30 48L50 14L70 48L96 30L90 78Z', fill: 'a', stroke: INK, width: 4 },
    { d: 'M10 84H90', stroke: 'a', width: 9 },
    { d: 'M50 56m-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0', fill: 'b' },
    { d: 'M27 62m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M73 62m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0', fill: 'b' },
  ] },
  check: { label: 'Check badge', a: '#22c55e', b: PAPER, parts: [
    { d: wavy(12, 47, 41), fill: 'a' },
    { d: 'M29 52L44 66L72 36', stroke: 'b', width: 10 },
  ] },
  cross: { label: 'Cross badge', a: '#ef4444', b: PAPER, parts: [
    { d: wavy(12, 47, 41), fill: 'a' },
    { d: 'M34 34L66 66M66 34L34 66', stroke: 'b', width: 10 },
  ] },
  pin: { label: 'Map pin', a: '#f43f5e', b: PAPER, parts: [
    { d: 'M50 96C32 70 18 56 18 36C18 18 32 5 50 5C68 5 82 18 82 36C82 56 68 70 50 96Z', fill: 'a' },
    { d: 'M50 36m-13 0a13 13 0 1 0 26 0a13 13 0 1 0 -26 0', fill: 'b' },
  ] },
  bell: { label: 'Bell', a: '#ffd166', b: '#f43f5e', parts: [
    { d: 'M50 10C32 10 24 24 24 40C24 60 16 66 12 74H88C84 66 76 60 76 40C76 24 68 10 50 10Z', fill: 'a', stroke: INK, width: 4 },
    { d: 'M40 80C40 88 45 92 50 92C55 92 60 88 60 80Z', fill: INK },
    { d: 'M76 20m-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0', fill: 'b' },
  ] },
  play: { label: 'Play', a: '#f43f5e', b: PAPER, parts: [
    { d: 'M20 18H80Q96 18 96 34V66Q96 82 80 82H20Q4 82 4 66V34Q4 18 20 18Z', fill: 'a' },
    { d: 'M40 34L68 50L40 66Z', fill: 'b', stroke: 'b', width: 4 },
  ] },
  quote: { label: 'Quote marks', a: '#f6b23c', b: PAPER, parts: [
    { d: 'M42 20C20 28 8 44 8 64C8 76 16 84 27 84C38 84 45 76 45 66C45 56 38 49 28 49C27 49 26 49 25 49.3C27 41 34 34 46 29ZM92 20C70 28 58 44 58 64C58 76 66 84 77 84C88 84 95 76 95 66C95 56 88 49 78 49C77 49 76 49 75 49.3C77 41 84 34 96 29Z', fill: 'a' },
  ] },
  arrow: { label: 'Drawn arrow', ratio: 1.3, a: '#ffffff', b: INK, parts: [
    { d: 'M10 82C22 34 62 18 108 40', stroke: 'a', width: 9 },
    { d: 'M84 18L112 41L80 58', stroke: 'a', width: 9 },
  ] },
  loop: { label: 'Loop arrow', ratio: 1.4, a: '#ffd166', b: INK, parts: [
    { d: 'M8 70C28 40 62 30 74 48C84 64 58 78 54 60C50 40 84 24 126 46', stroke: 'a', width: 8 },
    { d: 'M106 26L129 47L102 62', stroke: 'a', width: 8 },
  ] },
  ring: { label: 'Drawn circle', ratio: 1.6, a: '#f43f5e', b: INK, parts: [
    { d: 'M112 14C70 0 14 14 9 50C5 82 62 98 108 90C150 82 164 48 136 24C116 8 74 6 44 18', stroke: 'a', width: 6 },
  ] },
  underline: { label: 'Underline', ratio: 4, a: '#f43f5e', b: INK, parts: [
    { d: 'M10 42C130 14 260 12 390 30C290 28 180 40 96 70C180 54 260 54 330 66', stroke: 'a', width: 11 },
  ] },
  marks: { label: 'Look here', a: '#ffd166', b: INK, parts: [
    { d: 'M50 6V34M18 18L32 42M82 18L68 42M4 50L24 58M96 50L76 58', stroke: 'a', width: 8 },
  ] },
  sale: { label: 'Burst tag', a: '#f43f5e', b: PAPER, parts: [
    { d: wavy(18, 49, 40), fill: 'a' },
    { text: 'SALE', x: 50, y: 60, size: 26, fill: 'b' },
  ] },
  fresh: { label: 'New tag', ratio: 1.9, a: '#22c55e', b: PAPER, parts: [
    { d: 'M20 12H150L184 50L150 88H20Q6 88 6 74V26Q6 12 20 12Z', fill: 'a' },
    { d: 'M150 50m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', fill: 'b' },
    { text: 'NEW', x: 76, y: 67, size: 48, fill: 'b' },
  ] },
  rec: { label: 'Recording', ratio: 2.2, a: '#ef4444', b: PAPER, parts: [
    { d: 'M34 50m-20 0a20 20 0 1 0 40 0a20 20 0 1 0 -40 0', fill: 'a' },
    { text: 'REC', x: 140, y: 71, size: 58, fill: 'b' },
  ] },
  finder: { label: 'Viewfinder', ratio: 1.6, a: '#ffffff', b: '#ef4444', parts: [
    { d: 'M6 30V6H36M124 6H154V30M154 70V94H124M36 94H6V70', stroke: 'a', width: 5 },
    { d: 'M80 40V60M70 50H90', stroke: 'a', width: 3 },
  ] },
  sun: { label: 'Sun', a: '#ffc93c', b: '#ff8c42', parts: [
    { d: 'M50 2V16M50 84V98M2 50H16M84 50H98M16 16L26 26M74 74L84 84M84 16L74 26M26 74L16 84', stroke: 'b', width: 7 },
    { d: 'M50 50m-24 0a24 24 0 1 0 48 0a24 24 0 1 0 -48 0', fill: 'a' },
  ] },
  cloud: { label: 'Cloud', ratio: 1.45, a: '#ffffff', b: '#c7d7ee', parts: [
    { d: 'M36 88C16 88 6 76 6 62C6 48 17 38 31 38C35 18 52 8 70 8C90 8 104 20 107 38C125 38 139 48 139 64C139 79 127 88 110 88Z', fill: 'a' },
    { d: 'M36 88C24 88 14 82 9 74C40 82 90 82 137 72C133 82 123 88 110 88Z', fill: 'b' },
  ] },
  leaf: { label: 'Leaf', a: '#4ade80', b: '#166534', parts: [
    { d: 'M90 8C40 10 12 34 14 68C15 76 18 82 22 86C60 90 94 66 90 8Z', fill: 'a' },
    { d: 'M12 94C28 66 48 46 72 28', stroke: 'b', width: 5 },
  ] },
  confetti: { label: 'Confetti', a: '#f43f5e', b: '#22d3ee', parts: [
    { d: 'M14 16L26 10L30 22L18 28ZM70 8L80 20L68 26ZM84 58L96 62L88 74ZM42 74L54 78L48 90Z', fill: 'a' },
    { d: 'M48 20C56 26 40 34 50 42M12 58C22 52 24 68 34 62M74 84C70 74 88 80 84 90', stroke: 'b', width: 5 },
    { d: 'M62 52m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M30 44m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M90 36m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M20 84m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0', fill: '#ffd166' },
  ] },
};

function draw(def, ctx, w, h, o) {
  const color = (c) => (c === 'a' ? o.color || def.a : c === 'b' ? o.color2 || def.b : c);
  ctx.save();
  ctx.scale(w / (100 * (def.ratio || 1)), h / 100);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of def.parts) {
    ctx.globalAlpha = p.soft || 1;
    if (p.text) {
      ctx.font = `900 ${p.size}px "Archivo Black", "Geist", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = color(p.fill);
      ctx.fillText(p.text, p.x, p.y);
      continue;
    }
    const path = new Path2D(p.d);
    if (p.fill) { ctx.fillStyle = color(p.fill); ctx.fill(path); }
    if (p.stroke) { ctx.strokeStyle = color(p.stroke); ctx.lineWidth = p.width; ctx.stroke(path); }
  }
  ctx.restore();
}

export const STICKERS = Object.fromEntries(Object.entries(DEFS).map(([id, def]) => [id, {
  id, label: def.label, ratio: def.ratio || 1, a: def.a, b: def.b,
  draw: (ctx, w, h, o) => draw(def, ctx, w, h, o),
}]));
