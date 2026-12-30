// Bytes for the wire. A game writes its whole picture with a Writer, always in the
// same order; diff() then finds the bytes that changed since the picture before.

export class Writer {
  constructor(size = 8192) {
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

// A diff: u16 length of the new picture, then where the changes are, in groups of
// eight bytes: one bit for every group, or, when the top bit of the length is set
// (few changes in a large picture), a list with the way from one changed group to
// the next, 255 for "farther", 0 at the end. Then for every changed group a byte
// that says which of its bytes are new, and those bytes.

const LIST = 0x8000;
const changedGroups = new Uint16Array(4096);

/** Appends the way from `before` to `now`. Returns how many groups changed. */
export function diff(before, now, w) {
  const groups = (now.length + 7) >> 3, old = Math.min(before.length, now.length);
  let many = 0, last = -1, list = 1;
  for (let i = 0; i < now.length; i++) {
    if (now[i] === (i < old ? before[i] : 0)) continue;
    const g = i >> 3;
    changedGroups[many++] = g;
    list += 1 + Math.floor((g - last - 1) / 254);
    last = g;
    i |= 7;
  }
  const bits = (groups + 7) >> 3;
  if (list < bits) {
    w.u16(now.length | LIST);
    let from = -1;
    for (let k = 0; k < many; k++) {
      let way = changedGroups[k] - from;
      for (; way > 254; way -= 254) w.u8(255);
      w.u8(way);
      from = changedGroups[k];
    }
    w.u8(0);
  } else {
    w.u16(now.length);
    const top = w.n;
    w.n += bits;
    w.buf.fill(0, top, w.n);
    for (let k = 0; k < many; k++) w.buf[top + (changedGroups[k] >> 3)] |= 1 << (changedGroups[k] & 7);
  }
  for (let k = 0; k < many; k++) {
    const from = changedGroups[k] << 3, to = Math.min(now.length, from + 8), at = w.n++;
    let mask = 0;
    for (let i = from; i < to; i++) if (now[i] !== (i < old ? before[i] : 0)) { mask |= 1 << (i - from); w.buf[w.n++] = now[i]; }
    w.buf[at] = mask;
  }
  return many;
}

/** The new picture from the one before and a diff that starts where the reader is. */
export function patch(before, r) {
  const head = r.u16(), length = head & (LIST - 1), groups = (length + 7) >> 3;
  const out = new Uint8Array(length), changed = [];
  out.set(before.length > length ? before.subarray(0, length) : before);
  if (head & LIST) {
    let g = -1;
    for (let way; (way = r.u8());) { g += Math.min(way, 254); if (way < 255) changed.push(g); }
  } else {
    const top = r.take((groups + 7) >> 3);
    for (let g = 0; g < groups; g++) if (top[g >> 3] & (1 << (g & 7))) changed.push(g);
  }
  for (const g of changed) {
    const mask = r.u8();
    for (let k = 0; k < 8; k++) if (mask & (1 << k)) out[(g << 3) + k] = r.u8();
  }
  return out;
}
