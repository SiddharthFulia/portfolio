// The inputs of one seat, each with the step it belongs to. An input holds until
// the next one. The server, the page's prediction and the replays of the tests all
// use this, so all three step a game with exactly the same inputs.
//
// `b`, if a game's input has it, are buttons as bits. `hit` is added here: the
// buttons that went down since the step before, also when they were let go again.

export class Track {
  constructor(neutral) {
    this.neutral = neutral;
    this.now = { ...neutral, hit: 0, seen: 0 };
    this.at = -1;         // the step of the newest input that was used
    this.next = [];       // later ones, in order
  }
  /** False when it is refused: it belongs to a step before one that was used already. */
  push(tick, input) {
    if (tick < this.at) return false;
    const list = this.next;
    let i = list.length;
    while (i && list[i - 1].tick > tick) i--;
    if (i && list[i - 1].tick === tick) list[i - 1] = { tick, input: merge(list[i - 1].input, input) };
    else list.splice(i, 0, { tick, input });
    return true;
  }
  /** The input for this step. The object is used again for the next one. */
  take(tick) {
    this.now.hit = 0;
    while (this.next.length && this.next[0].tick <= tick) {
      const { tick: at, input } = this.next.shift();
      const hit = this.now.hit | (input.b & ~this.now.b) | (input.hit || 0);
      Object.assign(this.now, input, { hit });
      this.at = at;
    }
    return this.now;
  }
  release() { this.next.length = 0; Object.assign(this.now, this.neutral, { hit: 0, seen: 0 }); }
}

const merge = (first, second) => ({ ...second, hit: (first.hit || 0) | (first.b & ~second.b) | (second.hit || 0) });
