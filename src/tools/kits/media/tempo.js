// The tempo of taps, and how long notes are at a tempo.
/** Times in milliseconds -> { bpm, steady 0 to 1 }. A line through all taps, so one bad tap hardly matters. */
export function tempoOf(taps) {
  const n = taps.length;
  if (n < 2) return null;
  const mx = (n - 1) / 2, my = taps.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0;
  taps.forEach((t, i) => { sxy += (i - mx) * (t - my); sxx += (i - mx) ** 2; });
  const beat = sxy / sxx, off = Math.sqrt(taps.reduce((s, t, i) => s + (t - my - beat * (i - mx)) ** 2, 0) / n);
  return { bpm: 60000 / beat, beat, off };
}
export const NOTE_LENGTHS = [["Whole", 4], ["Half", 2], ["Quarter", 1], ["Eighth", 0.5], ["Sixteenth", 0.25], ["Thirty-second", 0.125]];
/** Thousandths of a second for straight, dotted and triplet notes. */
export const noteTable = (bpm) => NOTE_LENGTHS.map(([name, beats]) => { const ms = (60000 / bpm) * beats, r = (v) => Math.round(v * 10) / 10; return [name, r(ms), r(ms * 1.5), r((ms * 2) / 3)]; });
export const PACE = [[40, "very slow"], [60, "slow, largo"], [76, "slow, adagio"], [108, "walking, andante"], [120, "medium, moderato"], [156, "quick, allegro"], [176, "lively, vivace"], [200, "fast, presto"], [Infinity, "very fast, prestissimo"]];
export const paceOf = (bpm) => PACE.find(([most]) => bpm < most)[1];
