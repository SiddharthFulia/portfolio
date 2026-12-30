// Raw WebGL2, so the page needs no three.js. A view (one place seen by one
// camera) is drawn sheet by sheet into a target of its own; the film shader then
// puts one or two of them on the screen, with motion blur.
import { AIR_FRAG, AIR_VERT, BEYOND, COPY_FRAG, FILM_FRAG, FRONT, FULL_VERT, PANES, ROOM, SHEET_FRAG, SHEET_VERT } from './shaders';

const WHOLE = [0, 0, 1, 1], NONE = [0, 0, 0, 0];
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });
const OVER = 0.45; // how far the ground of a view goes on past its picture, mirrored

// A grid of points over the picture, closer together where it matters: inside.
function grid(cols, rows) {
  const line = (n) => {
    const at = [-OVER, -OVER / 2];
    for (let i = 0; i <= n; i++) at.push(i / n);
    return [...at, 1 + OVER / 2, 1 + OVER];
  };
  const xs = line(cols), ys = line(rows), points = [], faces = [];
  for (const y of ys) for (const x of xs) points.push(x, y);
  for (let y = 0; y < ys.length - 1; y++) for (let x = 0; x < xs.length - 1; x++) {
    const k = y * xs.length + x, down = k + xs.length;
    faces.push(k, k + 1, down, k + 1, down + 1, down);
  }
  return [new Float32Array(points), new Uint32Array(faces)];
}

// Resolves to the renderer, or null when this browser can't show it.
export async function createRenderer(canvas, { flakes, gone }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const drop = () => gl.getExtension('WEBGL_lose_context')?.loseContext();

  // Compile without holding up the page: ask for the result only once it is there.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const link = (vert, frag) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    return program;
  };
  const programs = [link(SHEET_VERT, SHEET_FRAG), link(AIR_VERT, AIR_FRAG), link(FULL_VERT, FILM_FRAG), link(FULL_VERT, COPY_FRAG)];
  for (const program of programs) {
    while (parallel && !gone() && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await pause(16);
    if (gone() || !gl.getProgramParameter(program, gl.LINK_STATUS)) { drop(); return null; }
  }
  const [bent, air, film, copy] = programs.map((program) => {
    const at = {};
    for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(program, i);
      at[name] = gl.getUniformLocation(program, name);
    }
    return { program, at };
  });

  const shape = (data, size, faces) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
    if (faces) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
    }
    return { vao, count: (faces ?? data).length };
  };
  const mesh = shape(...(([points, faces]) => [points, 2, faces])(grid(168, 126)));
  const dust = shape(new Float32Array(flakes * 4).map(() => Math.random()), 4);
  const full = shape(new Float32Array([0, 0, 2, 0, 0, 2]), 2);

  // Three targets: where you are, where you are going, and the room behind the glass.
  let W = 0, H = 0;
  const targets = [0, 1, 2].map(() => ({ frame: gl.createFramebuffer(), color: gl.createTexture(), depth: gl.createRenderbuffer() }));
  const smooth = () => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const resize = (w, h) => {
    if (w === W && h === H) return;
    W = w; H = h;
    canvas.width = w; canvas.height = h;
    for (const t of targets) {
      gl.bindTexture(gl.TEXTURE_2D, t.color);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      smooth();
      gl.bindRenderbuffer(gl.RENDERBUFFER, t.depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.color, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.depth);
    }
  };

  const upload = (image) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    smooth();
    image.close();
    return texture;
  };
  const bind = (unit, texture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); };

  const begin = (slot) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets[slot].frame);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0.02, 0.025, 0.04, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  };

  // One sheet of a view { pic, map, plate?, front?, cut, frontCut?, deep, fire }
  // seen by `cam` { eye, yaw, pitch, fit }; the kinds are in shaders.js.
  const sheet = (kind, view, cam, { time, glass = 0 }) => {
    const { program, at } = bent, front = kind === FRONT || kind === PANES;
    gl.useProgram(program);
    if (kind === ROOM) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (kind === PANES) { gl.disable(gl.BLEND); gl.colorMask(false, false, false, true); }
    bind(0, front ? view.front : view.pic); bind(1, view.map); bind(2, view.plate ?? view.pic);
    gl.uniform1i(at.uPic, 0); gl.uniform1i(at.uMap, 1); gl.uniform1i(at.uPlate, 2);
    gl.uniform1i(at.uKind, kind);
    gl.uniform4fv(at.uCut, front ? view.frontCut : view.cut);
    gl.uniform4fv(at.uMaskCut, front ? view.frontCut : WHOLE);
    gl.uniform1f(at.uFlat, front ? 1 / view.far : kind === BEYOND ? view.deep[1] : 0);
    gl.uniform1f(at.uGlass, glass);
    gl.uniform4fv(at.uFit, cam.fit);
    gl.uniform3fv(at.uEye, cam.eye);
    gl.uniform4f(at.uTurn, Math.cos(cam.yaw), Math.sin(cam.yaw), Math.cos(cam.pitch), Math.sin(cam.pitch));
    gl.uniform3fv(at.uDeep, view.deep);
    gl.uniform4fv(at.uFire, view.fire ?? NONE);
    gl.uniform1f(at.uTime, time);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    gl.colorMask(true, true, true, true);
  };

  // Snow in the air from `from` metres on; with `flame`, sparks instead.
  const particles = (view, cam, { time, count, size, box, from = 0.12, show = 1, flame }) => {
    if (show <= 0) return;
    const { program, at } = air;
    gl.useProgram(program);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.uniform1f(at.uTime, time);
    gl.uniform1f(at.uTan, view.deep[0]);
    gl.uniform1f(at.uSize, size);
    gl.uniform1f(at.uFrom, from);
    gl.uniform1f(at.uSpark, flame ? 1 : 0);
    gl.uniform4fv(at.uFlame, flame ?? NONE);
    gl.uniform2f(at.uWind, 0.09, 0.05);
    gl.uniform3fv(at.uEye, cam.eye);
    gl.uniform3fv(at.uBox, box);
    gl.uniform4fv(at.uFit, cam.fit);
    gl.uniform1f(at.uShow, show);
    gl.bindVertexArray(dust.vao);
    gl.drawArrays(gl.POINTS, 0, Math.min(count, flakes));
  };

  // Puts the view of target `from` behind the open panes of target `slot`.
  const fill = (slot, from) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets[slot].frame);
    gl.useProgram(copy.program);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
    bind(0, targets[from].color);
    gl.uniform1i(copy.at.uA, 0);
    gl.bindVertexArray(full.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const show = ({ a, b, door, time }) => {
    const { program, at } = film;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.useProgram(program);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    bind(0, targets[0].color); bind(1, targets[1].color);
    gl.uniform1i(at.uA, 0); gl.uniform1i(at.uB, 1);
    gl.uniform4fv(at.uMoveA, a); gl.uniform4fv(at.uMoveB, b);
    gl.uniform3fv(at.uDoor, door);
    gl.uniform1f(at.uAspect, W / H);
    gl.uniform1f(at.uTime, time % 61);
    gl.bindVertexArray(full.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return { resize, upload, begin, sheet, particles, fill, show, drop };
}
