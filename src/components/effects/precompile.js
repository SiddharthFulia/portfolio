// Builds a three.js scene's shaders without freezing the page.
//
// three (0.157) asks each program for its uniforms right after linking it, and
// that question makes the page wait for the driver. So the programs are linked
// once on throwaway copies of the materials with the question muted, and we
// wait for the driver between tasks. The real materials then find their
// programs in the browser's cache.
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });

export async function precompile(renderer, scene, camera, gone = () => false) {
  const gl = renderer.getContext();
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  if (ext) {
    const real = new Map(), copies = new Map();
    const copy = (m) => { if (!copies.has(m)) copies.set(m, m.clone()); return copies.get(m); };
    scene.traverse((o) => {
      if (!o.material) return;
      real.set(o, o.material);
      o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
    });
    const ask = gl.getProgramParameter;
    gl.getProgramParameter = (program, what) => (what === gl.ACTIVE_UNIFORMS ? 0 : ask.call(gl, program, what));
    try { renderer.compile(scene, camera); } finally {
      delete gl.getProgramParameter;
      real.forEach((m, o) => { o.material = m; });
    }
    const busy = () => renderer.info.programs.some((p) => !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR));
    for (let i = 0; i < 120 && !gone() && !gl.isContextLost() && busy(); i++) await pause(16);
    copies.forEach((m) => m.dispose()); // takes their programs along: those have no uniforms
  }
  if (!gone() && !gl.isContextLost()) renderer.compile(scene, camera);
}
