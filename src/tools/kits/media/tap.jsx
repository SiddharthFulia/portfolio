// Tap along to a song and read its tempo.
import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "../../../components/ui";
import Answer from "../../parts/Answer";
import { useFreeKeys } from "../../parts/pageKeys";
import { noteTable, paceOf, tempoOf } from "./tempo.js";
import "./md.css";

export const tapTempo = {
  kind: "page", start: { bpm: null }, titleOf: (s) => (s.bpm ? `${s.bpm} BPM` : "Tempo"),
  Page({ work }) {
    const { state, set } = work, taps = useRef([]), [now, setNow] = useState(null), [hit, setHit] = useState(0);
    const tap = useCallback((at) => {
      const l = taps.current;
      if (l.length && at - l.at(-1) > 2200) l.length = 0; // a pause starts a new count
      if (l.length && at - l.at(-1) < 60) return; // the same finger twice
      l.push(at); if (l.length > 60) l.shift();
      setHit((h) => h + 1);
      const t = tempoOf(l); setNow(t && { ...t, n: l.length });
      if (t && l.length >= 4) set({ bpm: Math.round(t.bpm * 10) / 10 });
    }, [set]);
    const free = useFreeKeys();
    useEffect(() => { const key = (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !(e.key.length === 1 || e.key === "Enter") || !(e.target.closest(".md-tap") || free(e.target))) return; e.preventDefault(); tap(e.timeStamp); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [tap, free]);
    const bpm = now ? now.bpm : state.bpm;
    return (
      <div className="tl-bench" data-form>
        <div className="tl-panel">
          <Button variant="bare" className="md-tap" onPointerDown={(e) => { if (e.button === 0) tap(e.timeStamp); }} onClick={(e) => { if (e.detail === 0) tap(e.timeStamp); }}>
            <i key={hit} data-go={hit > 0 || undefined} aria-hidden />
            <b>{bpm ? Math.round(bpm) : "Tap"}</b><span>{bpm ? "BPM" : "here, in time with the song"}</span>
          </Button>
          <p className="tl-hint text-center" role="status">{!now ? "Any key of the keyboard works as well." : now.n < 4 ? "Go on, a few more" : now.n < 9 || now.off > 25 ? `${now.n} taps, the more the better` : `${now.n} taps, steady to ${Math.max(1, Math.round(now.off))} thousandths of a second`}</p>
          {(now || state.bpm) && <Button variant="ghost" className="self-center" onClick={() => { taps.current = []; setNow(null); set({ bpm: null }); }} icon={<RotateCcw size={16} aria-hidden />}>Start again</Button>}
        </div>
        <div className="tl-panel" data-empty={!state.bpm || undefined}>
          {state.bpm ? <Answer {...{ big: { label: "Tempo", value: `${state.bpm} BPM`, copy: String(state.bpm), note: `That is ${paceOf(state.bpm)}. If you tapped only every second beat, the song has ${Math.round(state.bpm * 2)}. If you tapped twice a beat, it has ${Math.round(state.bpm / 2)}.` }, table: { head: ["Note", "Straight, ms", "Dotted, ms", "Triplet, ms"], rows: noteTable(state.bpm), file: "note-lengths.csv" }, note: "Set an echo or a delay to one of these times and it stays in the beat." }} /> : <p className="tl-nothing">Tap at least four times. Then the tempo stands here, with the times for echo and delay.</p>}
        </div>
      </div>
    );
  },
};
