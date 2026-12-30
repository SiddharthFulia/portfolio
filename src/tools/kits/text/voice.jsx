// The device reads a text out loud, and shows where it is.
import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import Note from "../../parts/Note";
import { duration, sentences, words } from "./units";
import "./text.css";

const SAMPLE = "Read your own text out loud before you send it. The ear finds what the eye has skipped: a missing word, a sentence that never ends, a joke that is none.\n\nClick any sentence to go on from there.";
const LANGS = new Intl.DisplayNames(["en"], { type: "language" });
const langName = (l) => { try { return LANGS.of(l.replace("_", "-")); } catch { return l; } };
const guess = (t) => (/\p{Script=Devanagari}/u.test(t) ? "hi" : /[\u3040-\u30ff]/.test(t) ? "ja" : /\p{Script=Hangul}/u.test(t) ? "ko" : /\p{Script=Han}/u.test(t) ? "zh" : /\p{Script=Arabic}/u.test(t) ? "ar" : /\p{Script=Cyrillic}/u.test(t) ? "ru" : /\p{Script=Greek}/u.test(t) ? "el" : /\p{Script=Hebrew}/u.test(t) ? "he"
  : [["en", /\b(the|and|is|of|to|you|that)\b/gi], ["de", /\b(der|die|und|ist|nicht|das|ein)\b/gi], ["fr", /\b(le|les|et|est|une|des|vous)\b/gi], ["es", /\b(el|los|y|es|una|que|por)\b/gi], ["it", /\b(il|che|di|è|una|per|non)\b/gi], ["pt", /\b(o|os|que|não|uma|é|para)\b/gi]].map(([l, re]) => [l, (t.slice(0, 3000).match(re) ?? []).length]).sort((a, b) => b[1] - a[1])[0][0]);

/** Only voices that are on the device: the others would send the text to their maker. */
function useVoices() {
  const [list, setList] = useState(null);
  useEffect(() => {
    const s = window.speechSynthesis;
    if (!s) { setList([]); return undefined; }
    const read = () => { const all = s.getVoices(); if (all.length) setList(all.filter((v) => v.localService)); };
    read(); s.addEventListener?.("voiceschanged", read);
    const id = setTimeout(() => setList((l) => l ?? []), 1500);
    return () => { clearTimeout(id); s.removeEventListener?.("voiceschanged", read); };
  }, []);
  return list;
}

function Page({ tool, work }) {
  const { text = "", rate = 1, pitch = 1, voice = "" } = work.state, shown = text.trim() ? text : SAMPLE;
  const voices = useVoices(), parts = useMemo(() => sentences(shown), [shown]);
  const [at, setAt] = useState(null), [word, setWord] = useState(null), [state, setState] = useState("off");
  const [error, setError] = useState(""), turn = useRef(0), live = useRef({}), here = useRef(null);
  const lang = useMemo(() => guess(shown), [shown]);
  const own = voices?.find((v) => v.voiceURI === voice), used = own ?? voices?.find((v) => v.lang.toLowerCase().startsWith(lang) && v.default) ?? voices?.find((v) => v.lang.toLowerCase().startsWith(lang)) ?? voices?.[0];
  live.current = { parts, used, rate, pitch };

  const stop = () => { turn.current += 1; window.speechSynthesis?.cancel(); setState("off"); setAt(null); setWord(null); };
  const from = (i) => {
    const mine = ++turn.current, s = window.speechSynthesis, { parts: p, used: v, rate: r, pitch: h } = live.current;
    s.cancel(); setError("");
    if (i >= p.length || !v) { setState("off"); setAt(null); setWord(null); return; }
    setAt(i); setWord(null); setState("on");
    const u = new SpeechSynthesisUtterance(p[i].text);
    u.voice = v; u.lang = v.lang; u.rate = r; u.pitch = h;
    u.onboundary = (e) => { if (mine === turn.current && (e.name ?? "word") === "word") { const m = /^[^\s]+/.exec(p[i].text.slice(e.charIndex)); if (m) setWord([e.charIndex, e.charIndex + (e.charLength || m[0].length)]); } };
    u.onend = () => { if (mine === turn.current) from(i + 1); };
    u.onerror = (e) => { if (mine === turn.current && !["canceled", "interrupted"].includes(e.error)) { setError("The voice stopped. Choose another one and try again."); setState("off"); } };
    live.current.said = u; // kept, or some browsers forget it before it ends
    s.speak(u);
  };
  useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state !== "off") stop(); }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
  // a new voice or speed goes on with the same sentence
  const again = useRef(0);
  useEffect(() => { if (state !== "on") return undefined; clearTimeout(again.current); again.current = setTimeout(() => from(at ?? 0), 250); return () => clearTimeout(again.current); }, [rate, pitch, voice]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const e = here.current, b = e?.parentElement; if (b) { const y = e.offsetTop - b.offsetTop; if (y < b.scrollTop || y + e.offsetHeight > b.scrollTop + b.clientHeight) b.scrollTo({ top: y - 40 }); } }, [at]);
  const play = () => { const s = window.speechSynthesis; if (state === "on") { s.pause(); setState("held"); } else if (state === "held") { s.resume(); setState("on"); } else from(0); };
  const byLang = useMemo(() => { const m = new Map(); for (const v of voices ?? []) { const l = langName(v.lang); m.set(l, [...(m.get(l) ?? []), v]); } return [...m].sort((a, b) => a[0].localeCompare(b[0])); }, [voices]);
  const none = voices && !voices.length;
  return (
    <div className="tl-bench" data-two>
      <div className="tl-panel">
        <div className="tl-in">
          <div className="tl-panel-head"><label htmlFor={`${tool.slug}-in`} className="tl-label">Your text</label>{text && <Button variant="subtle" onClick={() => work.set({ text: "" })}>Clear</Button>}</div>
          <textarea id={`${tool.slug}-in`} className="tl-input tl-area tl-in-text" value={text} placeholder={SAMPLE} spellCheck onChange={(e) => work.set({ text: e.target.value.slice(0, 500_000) })} />
        </div>
        {voices?.length > 0 && (
          <div className="tl-fields">
            <div className="tl-field" data-wide><label className="tl-label" htmlFor="tx-voice">Voice</label>
              <select id="tx-voice" className="tl-input tl-select" value={used?.voiceURI} onChange={(e) => work.set({ voice: e.target.value })}>{byLang.map(([l, v]) => <optgroup key={l} label={l}>{v.map((x) => <option key={x.voiceURI} value={x.voiceURI}>{x.name.replace(/^(Microsoft|Google|Apple) /, "").replace(/ - .*$/, "")}, {l}</option>)}</optgroup>)}</select></div>
            <div className="tl-field"><p className="tl-label">Speed<b>{rate.toFixed(1)}</b></p><Slider min={0.5} max={2.5} step={0.1} value={rate} onChange={(v) => work.set({ rate: v })} aria-label="Speed" /></div>
            <div className="tl-field"><p className="tl-label">Pitch<b>{pitch.toFixed(1)}</b></p><Slider min={0.5} max={1.8} step={0.1} value={pitch} onChange={(v) => work.set({ pitch: v })} aria-label="Pitch" /></div>
          </div>
        )}
      </div>
      <div className="tl-panel">
        {!text.trim() && <p className="tl-hint">An example, until you write something of your own.</p>}
        <div className="tx-paper tx-aloud" role="group" aria-label="Your text, sentence by sentence">
          {parts.map((p, i) => <span key={i} ref={i === at ? here : null} data-on={i === at || undefined} onClick={() => !none && from(i)}>{i === at && word ? <>{p.text.slice(0, word[0])}<mark>{p.text.slice(word[0], word[1])}</mark>{p.text.slice(word[1])}</> : p.text}</span>)}
        </div>
        {none ? <Note kind="error">This browser has no voice of its own on this device. Add one in the language settings of your system, or open this page in another browser.</Note> : (
          <div className="tl-actions">
            <Button variant="primary" size="large" disabled={!voices} onClick={play} icon={state === "on" ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}>{state === "on" ? "Pause" : state === "held" ? "Go on" : "Read it out"}</Button>
            {state !== "off" && <Button variant="secondary" size="large" onClick={stop} icon={<Square size={15} aria-hidden />}>Stop</Button>}
          </div>
        )}
        {!none && used && !used.lang.toLowerCase().startsWith(lang) && <Note>{`Your text looks like ${langName(lang)}, and ${voices.some((v) => v.lang.toLowerCase().startsWith(lang)) ? `this voice speaks ${langName(used.lang)}. Choose another one above.` : "there is no voice for it on this device. Add one in the language settings of your system, and open this page again."}`}</Note>}
        {error && <Note kind="error">{error}</Note>}
        <p className="tl-hint">About {duration((words(shown).length / (165 * rate)) * 60)}. Only voices that are on your device are offered, so the text stays here.</p>
      </div>
    </div>
  );
}
export const readAloud = { kind: "page", Page, start: { text: "", rate: 1, pitch: 1, voice: "" }, titleOf: (s) => s.text.trim().split("\n")[0] };
