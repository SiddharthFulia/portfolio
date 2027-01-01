// Whether this browser has WebGL, for who has to know at once. Trying it out
// makes a context, and that waits for the graphics card: at the start of a page
// for half a second. So the class has to do, and a browser that had the class
// and still gave no context is remembered.
const NONE = 'gl.none';

export function hasGL() {
  if (!window.WebGLRenderingContext) return false;
  try { return !localStorage.getItem(NONE); } catch { return true; }
}

/** Told by whoever has just asked for a context. */
export function rememberGL(has) {
  try { if (has) localStorage.removeItem(NONE); else localStorage.setItem(NONE, '1'); } catch { /* storage is off */ }
}
