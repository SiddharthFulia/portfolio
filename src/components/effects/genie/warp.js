// The bend itself: one quad per card, and a fragment shader that works
// backwards from each screen pixel to the spot on the card it came from.
// Exact per pixel, so there is no mesh to facet and no edges to alias.
import { padFor } from "./paintCard";

const VERT = `#version 300 es
uniform vec4 uBox;   // quad to cover, section px
uniform vec4 uView;  // canvas origin + size, section px
out vec2 vPos;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vPos = mix(uBox.xy, uBox.zw, c);
  vec2 p = (vPos - uView.xy) / uView.zw * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vPos;
out vec4 frag;
uniform sampler2D uTex;
uniform vec4 uSlot;    // card's resting box: x, width, height, y of the edge far from the dock
uniform vec4 uDock;    // neck centre x, y, neck width, corner radius of the card
uniform vec3 uEdge;    // where the far and near edges are right now; how far the neck runs on
uniform vec3 uShape;   // funnel strength, stretch, upside down
uniform vec3 uHue;
uniform vec3 uTexel;   // one CSS px in texture space, and the margin around the card
#define PAD uTexel.z
#define TEXEL uTexel.xy
vec4 card(vec2 at, vec2 dx, vec2 dy) {
  vec2 uv = (at + PAD) * TEXEL;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
  return textureGrad(uTex, uv, dx, dy);
}
void main() {
  // The funnel is fixed in space and the card flows through it.
  float s = clamp((vPos.y - uSlot.w) / (uDock.y - uSlot.w), 0.0, 1.0);
  s = s * s * s * (s * (s * 6.0 - 15.0) + 10.0) * uShape.x;
  float left = mix(uSlot.x, uDock.x - uDock.z * 0.5, s);
  float w = mix(uSlot.y, uDock.z, s);
  float u = (vPos.x - left) / w;

  // Closer to the neck the card runs faster, so it is pulled longer there.
  float t = (vPos.y - uEdge.x) / (uEdge.y - uEdge.x);
  float v = t + uShape.y * t * (1.0 - t);
  float beyond = (vPos.y - uEdge.y) * sign(uEdge.z);
  if (beyond > 0.0 && beyond < abs(uEdge.z)) v = 0.95;
  v = mix(v, 1.0 - v, uShape.z);

  vec2 at = vec2(u, v) * uSlot.yz;
  vec2 dx = dFdx(at) * TEXEL;
  vec2 dy = dFdy(at) * TEXEL;
  vec4 c = card(at, dx, dy);

  // distance to the side edges in screen px, measured across the slant
  float e = min(u, 1.0 - u);
  float edge = e / max(length(vec2(dFdx(u), dFdy(u))), 1e-6);
  float cover = smoothstep(-0.7, 0.7, edge);
  // 0 in the rounded corners: there the picture's own outline is the right one
  float straight = smoothstep(uDock.w * 0.5, uDock.w * 1.1, min(v, 1.0 - v) * uSlot.z);
  if (uShape.x > 0.002 && abs(edge) < 2.5) {
    // redraw the silhouette from an inner and an outer sample, so it stays
    // smooth however far it leans
    float away = u < 0.5 ? 1.0 : -1.0;
    float side = u < 0.5 ? 0.0 : uSlot.y;
    vec4 inner = card(vec2(side + away * max(2.0, e * uSlot.y), at.y), dx, dy);
    vec4 outer = card(vec2(side - away * 1.5, at.y), dx, dy);
    c = mix(c, mix(outer, inner, cover), straight * smoothstep(0.002, 0.08, uShape.x));
  }

  // Squeezed down it would only be a dark thread: let the card's hue
  // concentrate in the neck, with a thin bright rim. Both vanish at rest.
  float squeeze = 1.0 - w / uSlot.y;
  float round = 1.0 - (2.0 * u - 1.0) * (2.0 * u - 1.0);
  c.rgb = mix(c.rgb, uHue * c.a, squeeze * squeeze * mix(0.42, 0.78, max(round, 0.0)));
  float rim = cover * straight * (1.0 - smoothstep(0.7, 2.0, edge)) * smoothstep(0.0, 0.35, uShape.x);
  c = mix(c, vec4(uHue, 1.0), rim * (0.25 + 0.6 * squeeze));
  frag = c;
}`;

export function createWarp() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const loc = Object.fromEntries(["uBox", "uView", "uSlot", "uDock", "uEdge", "uShape", "uHue", "uTexel"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const maxAniso = aniso ? Math.min(16, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;

  return {
    canvas,
    upload(picture, dpr, old) {
      const tex = old ?? gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
      return Object.assign(tex, { dpr, size: [picture.width, picture.height] });
    },
    // (x, y, w, h): the part of the section the canvas covers right now
    begin(x, y, w, h) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(loc.uView, x, y, w, h);
    },
    draw(c, g) {
      const dpr = c.tex.dpr;
      const PAD = padFor(dpr);
      const end = g.near + g.tail;
      const top = Math.min(g.far, end) - PAD;
      const bottom = Math.max(g.far, end) + PAD;
      const half = g.neck / 2;
      gl.uniform4f(loc.uBox, Math.min(c.x, g.dockX - half) - PAD, top, Math.max(c.x + c.w, g.dockX + half) + PAD, bottom);
      gl.uniform4f(loc.uSlot, c.x, c.w, c.h, g.farRest);
      gl.uniform4f(loc.uDock, g.dockX, g.dockY, g.neck, c.radius);
      gl.uniform3f(loc.uEdge, g.far, g.near, g.tail);
      gl.uniform3f(loc.uShape, g.funnel, g.stretch, g.flip);
      gl.uniform3f(loc.uTexel, dpr / c.tex.size[0], dpr / c.tex.size[1], PAD);
      gl.uniform3f(loc.uHue, c.hue[0] / 255, c.hue[1] / 255, c.hue[2] / 255);
      gl.bindTexture(gl.TEXTURE_2D, c.tex);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
