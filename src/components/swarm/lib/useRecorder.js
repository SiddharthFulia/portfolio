import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_SECONDS = 60;
export const canRecord = () => !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

const toDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

/** Record speech and turn it into text. state: idle | recording | transcribing */
export function useRecorder({ onText, onError }) {
  const [state, setState] = useState('idle');
  const [seconds, setSeconds] = useState(0);
  const session = useRef(null);
  const callbacks = useRef({});
  callbacks.current = { onText, onError };

  const end = useCallback((keep) => {
    const s = session.current;
    if (!s) return;
    s.keep = keep;
    clearInterval(s.timer);
    if (s.recorder?.state !== 'inactive') s.recorder?.stop();
    s.stream.getTracks().forEach((t) => t.stop());
  }, []);

  const start = useCallback(async () => {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (err) {
      callbacks.current.onError(err.name === 'NotAllowedError'
        ? 'The microphone is blocked. Allow it in your browser settings to speak your message.'
        : 'No microphone was found.');
      return;
    }
    const mimeType = ['audio/webm;codecs=opus', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks = [];
    const s = { stream, recorder, keep: false, startedAt: Date.now() };
    session.current = s;
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = async () => {
      session.current = null;
      if (!s.keep || !chunks.length) { setState('idle'); return; }
      setState('transcribing');
      try {
        const dataUrl = await toDataUrl(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
        const { transcribeAudio } = await import('../../../api/ai');
        const { data, error } = await transcribeAudio({ dataUrl });
        const text = (data?.text || '').trim();
        if (error) callbacks.current.onError(`Your speech couldn't be turned into text. ${error}`);
        else if (!text) callbacks.current.onError("Nothing was heard. Try again a little closer to the microphone.");
        else callbacks.current.onText(text);
      } finally { setState('idle'); }
    };
    recorder.start(250);
    setSeconds(0);
    setState('recording');
    s.timer = setInterval(() => {
      const passed = Math.floor((Date.now() - s.startedAt) / 1000);
      setSeconds(passed);
      if (passed >= MAX_SECONDS) end(true);
    }, 250);
  }, [end]);

  useEffect(() => () => end(false), [end]);

  return { state, seconds, start, finish: () => end(true), cancel: () => end(false) };
}
