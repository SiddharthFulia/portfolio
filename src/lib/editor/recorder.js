// Records a voice-over. The recording is turned into a WAV file, because what
// browsers record has no length in it and differs from one to the next.
export async function startRecording({ onLevel }) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error("This browser can't record sound.");
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch (err) {
    throw new Error(err.name === 'NotFoundError' ? 'No microphone found.' : 'The microphone is blocked. Allow it for this site in the browser and try again.');
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const meter = ctx.createAnalyser();
  meter.fftSize = 512;
  ctx.createMediaStreamSource(stream).connect(meter);
  const scope = new Float32Array(meter.fftSize);
  const recorder = new MediaRecorder(stream);
  const parts = [];
  recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  let raf = 0;
  const listen = () => {
    meter.getFloatTimeDomainData(scope);
    onLevel?.(scope.reduce((m, v) => Math.max(m, Math.abs(v)), 0));
    raf = requestAnimationFrame(listen);
  };
  const close = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); };
  recorder.start(500);
  listen();
  return {
    cancel() { recorder.onstop = null; if (recorder.state !== 'inactive') recorder.stop(); close(); ctx.close(); },
    async stop() {
      await new Promise((resolve) => { recorder.onstop = resolve; recorder.stop(); });
      close();
      const audio = await ctx.decodeAudioData(await new Blob(parts, { type: recorder.mimeType }).arrayBuffer());
      ctx.close();
      return wav(audio);
    },
  };
}

function wav(audio) {
  const data = audio.getChannelData(0);
  const bytes = new DataView(new ArrayBuffer(44 + data.length * 2));
  const text = (at, s) => { for (let i = 0; i < s.length; i += 1) bytes.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); bytes.setUint32(4, 36 + data.length * 2, true); text(8, 'WAVEfmt ');
  bytes.setUint32(16, 16, true); bytes.setUint16(20, 1, true); bytes.setUint16(22, 1, true);
  bytes.setUint32(24, audio.sampleRate, true); bytes.setUint32(28, audio.sampleRate * 2, true);
  bytes.setUint16(32, 2, true); bytes.setUint16(34, 16, true);
  text(36, 'data'); bytes.setUint32(40, data.length * 2, true);
  for (let i = 0; i < data.length; i += 1) bytes.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
  return new Blob([bytes.buffer], { type: 'audio/wav' });
}
