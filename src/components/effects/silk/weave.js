// Draws the cloth: one fine mesh in raw WebGL2, no library.
import { SHADE_FRAG, SHADE_VERT, SILK_FRAG, SILK_VERT } from './shaders';

const DOWN = 72;     // rows of the mesh
const EYE = 1500;    // CSS px from the eye to the page

export async function createWeave(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  // Both programs compile side by side, and the page does not wait for them.
  const background = gl.getExtension('KHR_parallel_shader_compile');
  const programs = [[SILK_VERT, SILK_FRAG], [SHADE_VERT, SHADE_FRAG]].map((sources) => {
    const p = gl.createProgram();
    sources.forEach((src, i) => {
      const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s);
    });
    gl.linkProgram(p);
    return p;
  });
  const busy = () => programs.some((p) => !gl.getProgramParameter(p, background.COMPLETION_STATUS_KHR));
  for (let i = 0; background && i < 200 && !gl.isContextLost() && busy(); i++) await new Promise(requestAnimationFrame);
  if (programs.some((p) => !gl.getProgramParameter(p, gl.LINK_STATUS))) return null;
  const [silk, shade] = programs.map((p) => {
    const at = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(p, i);
      at[name] = gl.getUniformLocation(p, name);
    }
    return { p, at };
  });
  const set = ({ p, at }, values) => {
    gl.useProgram(p);
    for (const [name, v] of Object.entries(values)) {
      if (typeof v === 'number') gl.uniform1f(at[name], v); else gl[`uniform${v.length}fv`](at[name], v);
    }
  };

  const texture = (unit, filter) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  texture(1, gl.LINEAR); // the heading
  texture(0, gl.NEAREST); // the points of the cloth
  gl.useProgram(silk.p); gl.uniform1i(silk.at.uPrint, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthFunc(gl.LEQUAL);

  let grid = null, corners = 0;

  return {
    // A sheet of this many points and this width; returns the array they go into.
    hang({ cols, rows, left, width, foldWidth }) {
      const across = Math.min(320, Math.ceil(width / 5)), row = across + 1;
      const mesh = new Float32Array(row * (DOWN + 1) * 2), order = new Uint16Array(across * DOWN * 6);
      for (let r = 0, i = 0; r <= DOWN; r++) for (let c = 0; c <= across; c++) { mesh[i++] = c / across; mesh[i++] = r / DOWN; }
      for (let r = 0, i = 0; r < DOWN; r++) {
        for (let c = 0; c < across; c++, i += 6) { const a = r * row + c, b = a + row; order.set([a, b, a + 1, a + 1, b, b + 1], i); }
      }
      gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
      corners = order.length;
      grid = { left, width, w: cols + 2, h: rows + 2, points: new Float32Array((cols + 2) * (rows + 2) * 4) };
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, grid.w, grid.h, 0, gl.RGBA, gl.FLOAT, null);
      set(silk, { uGrid: [cols, rows], uFold: foldWidth * 0.14 });
      set(shade, { uGrid: [cols, rows], uDrop: 46 });
      return grid.points;
    },
    // Size of the canvas, and how far down the sheet reaches on it.
    size(w, h, scale, height) {
      canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      for (const program of [silk, shade]) set(program, { uSize: [w, h], uSpan: [grid.left, grid.width, height, EYE] });
    },
    dye({ dark, ...colors }) { set(silk, colors); set(shade, { uDark: dark }); },
    // null takes the words off again
    print(words) {
      set(silk, { uPrintBox: words ? [words.x, words.y, words.w, words.h] : [-1e6, 0, 1, 1] });
      if (!words) return;
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words.canvas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.activeTexture(gl.TEXTURE0);
    },
    // worn: how far the words have gone from the page to the silk, 0 to 1
    draw(worn) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grid.w, grid.h, gl.RGBA, gl.FLOAT, grid.points);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(shade.p);
      gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
      gl.enable(gl.DEPTH_TEST);
      set(silk, { uWorn: worn });
      gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
