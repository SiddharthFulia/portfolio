// Sounds made in the browser. They are planned on the clock of the sound card,
// so a bell rings on time even while the tab is in the background.
let ctx;
export function sounds() {
  const C = window.AudioContext ?? window.webkitAudioContext;
  if (!C) return null;
  ctx ??= new C();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}
function note(at, hertz, long, loud = 0.25, type = "sine") {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = hertz;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + long + 0.02);
  return o;
}
const TUNES = {
  bell: [[0, 880, 1.6], [0, 1320, 1.1], [0.7, 880, 1.6], [0.7, 1320, 1.1], [1.4, 880, 2.2], [1.4, 1320, 1.6]],
  go: [[0, 988, 0.5]], rest: [[0, 523, 0.7]], tick: [[0, 660, 0.12]],
};
/** Plans a tune so many seconds from now. Gives back what stops it. */
export function ring(tune, seconds = 0) {
  const c = sounds();
  if (!c) return () => {};
  const at = c.currentTime + Math.max(0, seconds) + 0.03, all = TUNES[tune].map(([t, hz, long]) => note(at + t, hz, long));
  return () => all.forEach((o) => { try { o.stop(); } catch { /* it has rung already */ } });
}
/** The clock of the sound card, and whether it runs: a browser wants a tap on the page first, and a sleeping phone stops it. */
export const soundClock = () => ({ at: ctx?.currentTime ?? 0, runs: ctx?.state === "running" });
/** One beat of the metronome at a moment of the sound clock. */
export const beat = (at, strong, loud = 1) => note(at, strong ? 1568 : 1046, 0.05, (strong ? 0.4 : 0.24) * loud, "triangle");
