// Work experience as a run of chapters. Picks the pinned stage, the phone
// cards or the calm list; all three show the same roles, dates and text.
import { useCallback, useRef } from "react";
import ChapterCards from "./ChapterCards";
import ChapterStage from "./ChapterStage";
import useStageMode from "./useStageMode";
import "./clip-reveal.css";

export default function ChapterTimeline({ items, header }) {
  const ref = useRef(null);
  const [mode, setMode] = useStageMode(ref);
  const onTooTall = useCallback(() => setMode("cards"), [setMode]);

  return (
    <div ref={ref} data-chapters={mode}>
      {mode === "stage"
        ? <ChapterStage items={items} header={header} onTooTall={onTooTall} />
        : <>{header}<ChapterCards key={mode} items={items} animate={mode === "cards"} /></>}
    </div>
  );
}
