// Bytes for the wire. A game writes its whole picture with a Writer, always in the
// same order; diff() then finds the bytes that changed since the picture before.

export class Writer {
  constructor(size = 4096) {
    this.buf = new Uint8Array(size);
    this.view = new DataView(this.buf.buffer);
    this.n = 0;
  }
  start() { this.n = 0; return this; }
  u8(v) { this.buf[this.n++] = v; return this; }
  i8(v) { this.view.setInt8(this.n, v); this.n += 1; return this; }
  u16(v) { this.view.setUint16(this.n, v, true); this.n += 2; return this; }
  i16(v) { this.view.setInt16(this.n, v, true); this.n += 2; return this; }
  u32(v) { this.view.setUint32(this.n, v, true); this.n += 4; return this; }
  /** A number with `scale` steps to the unit, in 16 bits: fix(1.25, 1000) goes from -32.767 to 32.767. */
  fix(v, scale) { return this.i16(Math.max(-32767, Math.min(32767, Math.round(v * scale)))); }
  /** An angle in radians, any, in 16 bits. */
  turn(v) { return this.u16(Math.round(v * (65536 / (2 * Math.PI))) & 0xffff); }
  put(bytes) { this.buf.set(bytes, this.n); this.n += bytes.length; return this; }
  /** What was written. The memory is used again by the next start(). */
  bytes() { return this.buf.subarray(0, this.n); }
}

/** Reading past the end throws a RangeError. */
export class Reader {
  constructor(bytes, at = 0) {
    this.buf = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.n = at;
  }
  get left() { return this.buf.length - this.n; }
  u8() { const v = this.view.getUint8(this.n); this.n += 1; return v; }
  i8() { const v = this.view.getInt8(this.n); this.n += 1; return v; }
  u16() { const v = this.view.getUint16(this.n, true); this.n += 2; return v; }
  i16() { const v = this.view.getInt16(this.n, true); this.n += 2; return v; }
  u32() { const v = this.view.getUint32(this.n, true); this.n += 4; return v; }
  fix(scale) { return this.i16() / scale; }
  turn() { return this.u16() * ((2 * Math.PI) / 65536); }
  take(n) { if (n > this.left) throw new RangeError('past the end'); const b = this.buf.subarray(this.n, this.n + n); this.n += n; return b; }
}

// A diff: u16 length of the new picture, one bit for every eight bytes that hold a
// change, then for each of those a byte that says which, and the new bytes.

/** Appends the way from `before` to `now`. Returns how many bytes changed. */
export function diff(before, now, w) {
  const groups = (now.length + 7) >> 3;
  w.u16(now.length);
  const top = w.n;
  w.n += (groups + 7) >> 3;
  w.buf.fill(0, top, w.n);
  let changed = 0;
  for (let g = 0; g < groups; g++) {
    const from = g << 3, to = Math.min(now.length, from + 8);
    let mask = 0;
    const at = w.n;
    w.n += 1;
    for (let i = from; i < to; i++) {
      if (now[i] === (i < before.length ? before[i] : 0)) continue;
      mask |= 1 << (i - from);
      w.buf[w.n++] = now[i];
      changed++;
    }
    if (mask) { w.buf[at] = mask; w.buf[top + (g >> 3)] |= 1 << (g & 7); } else w.n = at;
  }
  return changed;
}

/** The new picture from the one before and a diff that starts where the reader is. */
export function patch(before, r) {
  const length = r.u16(), groups = (length + 7) >> 3;
  const out = new Uint8Array(length);
  out.set(before.length > length ? before.subarray(0, length) : before);
  const top = r.take((groups + 7) >> 3);
  for (let g = 0; g < groups; g++) {
    if (!(top[g >> 3] & (1 << (g & 7)))) continue;
    const mask = r.u8();
    for (let k = 0; k < 8; k++) if (mask & (1 << k)) out[(g << 3) + k] = r.u8();
  }
  return out;
}
