// The renderer: raw WebGL2 like the other effects on this page, so the home
// page doesn't have to load three.js for it. One draw call for the wall and one
// for the picture being pointed at.
import { VERT, FRAG } from './shaders.js';

const UNIFORMS = ['uView', 'uEye', 'uSize', 'uTilt', 'uSpin', 'uLift', 'uCard', 'uCardX', 'uCardY', 'uSkip', 'uNow', 'uNext',
  'uSwap', 'uFog', 'uEnds', 'uTone', 'uGrout', 'uGlow', 'uDim', 'uShow', 'uEdge'];
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });
const nextFrame = () => new Promise((done) => { requestAnimationFrame(done); });

// A grid of w × h quads over one picture, as one triangle strip per row.
function grid(w, h) {
  const points = [], faces = [];
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) points.push(x / w - 0.5, y / h - 0.5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * (w + 1) + x;
    faces.push(k, k + 1, k + w + 1, k + 1, k + w + 2, k + w + 1);
  }
  return [new Float32Array(points), new Uint16Array(faces)];
}

// Resolves to the renderer, or null without WebGL2 or when `gone()` turns true.
export async function createRenderer(canvas, { tiles, w, h, tilt }, { bends = [7, 4], anisotropy = 8, gone = () => false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const drop = () => gl.getExtension('WEBGL_lose_context')?.loseContext();

  // Compile without holding up the page: ask for the result only once it is there.
  // The extension comes before the link, or that question would wait as well.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  while (parallel && !gone() && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await pause(16);
  if (gone() || !gl.getProgramParameter(program, gl.LINK_STATUS)) { drop(); return null; }
  const at = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)]));

  const [points, faces] = grid(...bends);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffers = [
    [gl.ARRAY_BUFFER, points],
    [gl.ARRAY_BUFFER, new Float32Array(tiles.flatMap((t) => [t.angle, t.u, t.picture]))],
    [gl.ELEMENT_ARRAY_BUFFER, faces],
  ].map(([target, data], k) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    if (k < 2) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, k ? 3 : 2, gl.FLOAT, false, 0, 0); }
    return buffer;
  });
  gl.vertexAttribDivisor(1, 1);

  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform2f(at.uSize, w, h);
  gl.uniform2f(at.uTilt, Math.cos(tilt), Math.sin(tilt));
  gl.uniform1i(at.uNow, 0);
  gl.uniform1i(at.uNext, 1);

  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const sharp = aniso ? Math.min(anisotropy, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;
  let now = null, next = null;

  // Cuts an atlas into a texture array, one layer a picture, on the graphics
  // card itself. Layers can't bleed into each other, however far away they are.
  // One row of pictures per frame: all at once would hold up the page's scroll.
  const cut = async (image, { count, cols }) => {
    const rows = Math.ceil(count / cols), tw = image.width / cols, th = image.height / rows;
    const sheet = gl.createTexture(), layers = gl.createTexture(), frame = gl.createFramebuffer();
    const drawing = () => { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.bindTexture(gl.TEXTURE_2D_ARRAY, layers); };
    drawing();
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, image.width, th);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(tw)) + 1, gl.RGBA8, tw, th, count);
    for (let r = 0; r < rows; r++) {
      const strip = await createImageBitmap(image, 0, r * th, image.width, th, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      if (gone() || gl.isContextLost()) { strip.close(); return null; }
      drawing();
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, strip);
      strip.close();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0);
      for (let i = r * cols; i < Math.min(count, (r + 1) * cols); i++) gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, (i % cols) * tw, 0, tw, th);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      await nextFrame();
      if (gone() || gl.isContextLost()) return null;
    }
    drawing();
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp > 1) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, sharp);
    gl.deleteFramebuffer(frame);
    gl.deleteTexture(sheet);
    await nextFrame();
    return layers;
  };
  const bind = () => [now, next || now].forEach((t, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); });

  let height = 1;
  return {
    lost: () => gl.isContextLost(),
    // Gives the wall its pictures. A second set fades in over the first as `swap`
    // runs to 1. Resolves to false if it was too late for them.
    async pictures(image, sheet, wanted = () => true) {
      const layers = await cut(image, sheet);
      if (!layers) return false;
      if (gone() || gl.isContextLost() || !wanted()) { gl.deleteTexture(layers); return false; }
      if (!now) now = layers; else { if (next) gl.deleteTexture(next); next = layers; }
      bind();
      return true;
    },
    swapped() {
      if (!next) return;
      gl.deleteTexture(now); now = next; next = null; bind();
    },
    ready: () => !!now,
    resize(cssW, cssH, ratio) {
      const W = Math.max(1, Math.round(cssW * ratio)), H = Math.max(1, Math.round(cssH * ratio));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      height = H;
    },
    // f: view, eye, spin, fog[2], ends[2], tone[4], grout[3], glow[4], swap, show,
    // dim, edge (share of the height), and lifted: up to three { index, lift, card, x, y }.
    draw(f) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniformMatrix4fv(at.uView, false, f.view);
      gl.uniform3fv(at.uEye, f.eye);
      gl.uniform1f(at.uSpin, f.spin);
      gl.uniform2fv(at.uFog, f.fog);
      gl.uniform2fv(at.uEnds, f.ends);
      gl.uniform4fv(at.uTone, f.tone);
      gl.uniform4fv(at.uGlow, f.glow);
      gl.uniform3fv(at.uGrout, f.grout);
      gl.uniform1f(at.uSwap, next ? f.swap : 0);
      gl.uniform1f(at.uShow, f.show);
      gl.uniform2f(at.uEdge, f.edge * height, height);
      gl.uniform1f(at.uDim, f.dim);
      gl.uniform1f(at.uLift, 0);
      gl.uniform3i(at.uSkip, ...[0, 1, 2].map((k) => f.lifted[k]?.index ?? -1));
      gl.drawElementsInstanced(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0, tiles.length);
      if (!f.lifted.length) return;
      gl.uniform3i(at.uSkip, -1, -1, -1);
      gl.disableVertexAttribArray(1);
      for (const { index, lift, card, x, y } of f.lifted) {
        gl.uniform1f(at.uLift, Math.max(1e-4, lift));
        gl.uniform3fv(at.uCard, card);
        gl.uniform3fv(at.uCardX, x);
        gl.uniform3fv(at.uCardY, y);
        gl.vertexAttrib3f(1, tiles[index].angle, tiles[index].u, tiles[index].picture);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      }
      gl.enableVertexAttribArray(1);
    },
    // Gives everything back at once, without waiting for the garbage collector.
    destroy() {
      for (const t of [now, next]) if (t) gl.deleteTexture(t);
      buffers.forEach((b) => gl.deleteBuffer(b));
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      drop();
      canvas.width = canvas.height = 1;
    },
  };
}
