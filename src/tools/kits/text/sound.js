// Morse as a tone and as a light. A dit is 1.2 / speed seconds long (the word PARIS).
export function playMorse(list, speed, onLetter, onEnd) {
  const ctx = new AudioContext(), gain = ctx.createGain(), tone = ctx.createOscillator(), dit = 1.2 / speed;
  tone.frequency.value = 620; gain.gain.value = 0; tone.connect(gain).connect(ctx.destination); tone.start();
  let t = ctx.currentTime + 0.08;
  const marks = [], lights = [];
  const beep = (n) => { gain.gain.setTargetAtTime(0.28, t, 0.004); gain.gain.setTargetAtTime(0, t + n * dit, 0.004); lights.push([t, t + n * dit]); t += (n + 1) * dit; };
  list.forEach((c, i) => { if (!c) { t += 4 * dit; return; } marks.push([t, i]); for (const s of c[1]) beep(s === "-" ? 3 : 1); t += 2 * dit; });
  const end = t;
  let frame = 0, over = false;
  const lamp = document.getElementById("tx-lamp");
  const stop = () => { if (over) return; over = true; cancelAnimationFrame(frame); ctx.close(); if (lamp) lamp.style.opacity = ""; onEnd(); };
  let last = -1;
  const look = () => {
    const now = ctx.currentTime;
    if (now >= end) { stop(); return; }
    let i = -1; for (const [at, k] of marks) if (at <= now) i = k; else break;
    if (i !== last) { last = i; onLetter(i); }
    if (lamp) lamp.style.opacity = lights.some(([a, b]) => a <= now && now < b) ? 1 : 0.18;
    frame = requestAnimationFrame(look);
  };
  onLetter(list.findIndex(Boolean));
  look();
  return stop;
}
