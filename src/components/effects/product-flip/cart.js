// Cartridge measurements shared by the 3D model and the flat fallback.
// World units; y = 0 is the lip of the slot, z = 0 the middle of the shell.
export const CART = { w: 2.3, h: 2.62, d: 0.4, r: 0.13, seat: 0.34 }
export const STICKER = { w: 1.96, h: 1.96 * (872 / 1024), y: -0.12 }
export const LIFT = 0.92        // how far it pops out of the slot
export const VIEW = { d: 9.5, y: 4.6 } // camera distance and height

// For pictures drawn once: drawn by the CPU, because the first paint would
// otherwise wait for the GPU to compile a shader for every kind of shape in them.
export const DRAW_ONCE = { willReadFrequently: true }

// Pixels per world unit for a stage of this size.
export function scaleFor(w, h) {
  const px = Math.min(h * 0.62, w * 0.76 * (CART.h / CART.w), 440)
  return Math.max(px, Math.min(h * 0.76, 190)) / CART.h // in a low window it keeps clear of the upper edge
}
