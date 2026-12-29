// Paints a live card into a 2D canvas, so the warp has a picture to bend.
// Everything is measured from the real DOM (computed styles + text rects):
// the picture has to be indistinguishable from the card it hands over to.

// Room around the card for its drop shadow, in CSS px, on whole picture pixels.
export const padFor = (dpr) => Math.ceil(36 * dpr) / dpr;

const splitLayers = (s) => s.split(/,(?![^(]*\))/).map((p) => p.trim());

function parseShadow(css) {
  if (!css || css === "none") return [];
  return splitLayers(css).map((layer) => {
    const color = layer.match(/^[a-z]+\([^)]*\)/i)?.[0] ?? "transparent";
    const [x = 0, y = 0, blur = 0, spread = 0] = (layer.replace(color, "").match(/-?[\d.]+px/g) || []).map(parseFloat);
    return { color, x, y, blur, spread, inset: /inset/.test(layer) };
  });
}

// Any CSS colour (var(), oklch, color-mix…) → [r, g, b] in 0-255.
let probeCtx;
export function readColor(css, scope) {
  const el = document.createElement("span");
  el.style.cssText = `position:absolute;visibility:hidden;transition:none;color:${css}`;
  scope.appendChild(el);
  const resolved = getComputedStyle(el).color;
  el.remove();
  probeCtx ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  probeCtx.clearRect(0, 0, 1, 1);
  probeCtx.fillStyle = resolved;
  probeCtx.fillRect(0, 0, 1, 1);
  return [...probeCtx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}

// Set in device pixels, with the font scaled up the way the browser does it on
// a dense screen: that is what makes every line land on the same pixel row.
function drawText(ctx, root, pad, dpr) {
  const at = root.getBoundingClientRect();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, Math.round(pad * dpr), Math.round(pad * dpr));
  ctx.textBaseline = "alphabetic";
  ctx.fontKerning = "normal";
  const spaced = "letterSpacing" in ctx;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.data.trim()) continue;
    const cs = getComputedStyle(node.parentElement);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * dpr}px ${cs.fontFamily}`;
    ctx.fillStyle = cs.color;
    const tracked = (parseFloat(cs.letterSpacing) || 0) * dpr;
    if (spaced) ctx.letterSpacing = `${tracked}px`;
    // word by word, so wrapped lines land where the browser put them
    const unit = tracked && !spaced ? /\S/gu : /\S+/gu;
    for (const m of node.data.matchAll(unit)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getClientRects()[0];
      if (!r) continue;
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText(m[0]);
      const slack = (r.height * dpr - up - down) / 2;
      ctx.fillText(m[0], (r.left - at.left) * dpr, Math.round((r.top - at.top) * dpr + slack + up));
    }
  }
  ctx.restore();
}

function drawPoster(ctx, img, w, h) {
  if (!img?.complete || !img.naturalWidth) return;
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const cs = getComputedStyle(img);
  ctx.save();
  ctx.globalAlpha = parseFloat(cs.opacity);
  ctx.globalCompositeOperation = cs.mixBlendMode === "normal" ? "source-over" : cs.mixBlendMode;
  ctx.drawImage(img, (w - img.naturalWidth * k) / 2, (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  ctx.restore();
}

export function paintCard(card, w, h, hue, dpr) {
  const PAD = padFor(dpr);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((w + PAD * 2) * dpr);
  canvas.height = Math.round((h + PAD * 2) * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.translate(PAD, PAD);

  const cs = getComputedStyle(card);
  const radius = parseFloat(cs.borderTopLeftRadius) || 0;
  const line = parseFloat(cs.borderTopWidth) || 0;
  const shadows = parseShadow(cs.boxShadow);
  const shape = (inset, r = Math.max(0, radius - inset)) => {
    const p = new Path2D();
    p.roundRect(inset, inset, w - inset * 2, h - inset * 2, r);
    return p;
  };

  // drop shadows, only outside the card like CSS does it
  for (const s of shadows.filter((l) => !l.inset)) {
    ctx.save();
    const outside = new Path2D();
    outside.rect(-PAD, -PAD, w + PAD * 2, h + PAD * 2);
    outside.addPath(shape(0));
    ctx.clip(outside, "evenodd");
    // draw the caster far away so only its shadow lands here
    const far = 4000;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = s.blur * dpr;
    ctx.shadowOffsetX = (s.x + far) * dpr;
    ctx.shadowOffsetY = s.y * dpr;
    ctx.translate(-far, 0);
    ctx.fill(shape(-s.spread, Math.max(0, radius + s.spread)));
    ctx.restore();
  }

  ctx.fillStyle = cs.backgroundColor;
  ctx.fill(shape(0));

  ctx.save();
  ctx.clip(shape(line));
  const iw = w - line * 2;
  const ih = h - line * 2;
  // inset top highlight; like in CSS, below everything inside the card
  for (const s of shadows.filter((l) => l.inset)) {
    const edge = new Path2D();
    edge.rect(-10, -10, w + 20, h + 20);
    const hole = new Path2D();
    hole.roundRect(line + s.x, line + s.y, iw, ih, Math.max(0, radius - line));
    edge.addPath(hole);
    ctx.fillStyle = s.color;
    ctx.fill(edge, "evenodd");
  }
  // the hue wash: radial-gradient(80% 60% at 85% 0%, hue 32%, transparent 70%) at 55%
  ctx.save();
  ctx.translate(line + iw * 0.85, line);
  ctx.scale(iw * 0.8, ih * 0.6);
  const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  wash.addColorStop(0, `rgba(${hue.join(",")},${0.32 * 0.55})`);
  wash.addColorStop(0.7, `rgba(${hue.join(",")},0)`);
  ctx.fillStyle = wash;
  ctx.fillRect(-2, -2, 4, 4);
  ctx.restore();
  drawPoster(ctx, card.querySelector("img"), w, h);
  ctx.restore();

  if (line) {
    const ring = shape(0);
    ring.addPath(shape(line));
    ctx.fillStyle = cs.borderTopColor;
    ctx.fill(ring, "evenodd");
  }

  drawText(ctx, card, PAD, dpr);
  return canvas;
}
