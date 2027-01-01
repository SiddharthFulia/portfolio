// The sound of the machine, made here: no files. Air is filtered noise, clicks
// are very short bursts of it. Nothing exists before the visitor's first press,
// and nothing is heard while the sound is switched off.
export function createSound(on) {
  let ctx = null, noise, air, airPitch, hum, humPitch, charging, chargePitch, out;
  let heard = 0; // the last time there was something to hear

  function start() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || ctx) return;
    ctx = new Ctx();
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const gain = (to, value = 0) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g; };
    out = gain(ctx.destination, on ? 0.5 : 0);

    air = gain(out);
    airPitch = ctx.createBiquadFilter(); airPitch.type = 'bandpass'; airPitch.Q.value = 0.7;
    airPitch.connect(air);
    const wind = ctx.createBufferSource(); wind.buffer = noise; wind.loop = true; wind.connect(airPitch); wind.start();

    const voice = (type, to) => { const o = ctx.createOscillator(); o.type = type; o.connect(to); o.start(); return o.frequency; };
    hum = gain(out); humPitch = voice('sine', hum);
    charging = gain(out); chargePitch = voice('triangle', charging);
  }

  // Whoever leaves the page while it wakes up closes it, and then that fails.
  const wake = () => { heard = performance.now(); if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); };

  function burst(pitch, length, loud, q = 1.2) {
    if (!ctx || !on) return;
    wake();
    const t = ctx.currentTime, src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; filter.type = 'bandpass'; filter.frequency.value = pitch; filter.Q.value = q;
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter).connect(g).connect(out);
    src.start(t, Math.random()); src.stop(t + length + 0.02);
  }
  const glide = (param, value, time = 0.08) => param.setTargetAtTime(value, ctx.currentTime, time);

  return {
    /** Follows the fans once per frame. In slow motion the air gets slow too. */
    frame(power, speed) {
      if (!ctx) return;
      const turns = power * Math.min(1, Math.max(speed, 0.12));
      if (on && turns > 0.004) wake();
      else if (performance.now() - heard > 1500) { if (ctx.state === 'running') ctx.suspend(); return; }
      glide(air.gain, turns ** 1.4 * 0.16); glide(airPitch.frequency, 160 + turns * 620);
      glide(hum.gain, turns * 0.05); glide(humPitch, 34 + turns * 74);
    },
    /** The page is hidden or left the picture. frame() wakes it up again. */
    sleep() { ctx?.suspend(); },
    press(down) { start(); if (down) burst(1900, 0.03, 0.5); else burst(900, 0.05, 0.25); },
    charge(v) { if (ctx) { if (v && on) wake(); glide(charging.gain, on ? v * 0.05 : 0, 0.03); glide(chargePitch, 70 + v * v * 260, 0.03); } },
    power(v) { burst(v ? 240 : 140, 0.22, 1.3, 0.8); burst(2600, 0.04, 0.35); },
    part(order) { burst(700 + order * 1500, 0.045, 0.22, 3); },
    tick() { burst(3400, 0.018, 0.12, 4); },
    set(v) { on = v; if (ctx) glide(out.gain, v ? 0.5 : 0, 0.05); },
    dispose() { ctx?.close(); ctx = null; },
  };
}
