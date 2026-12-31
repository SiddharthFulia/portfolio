// The picture on the chess card: Paul Morphy's most famous finish, Paris 1858.
// White gives up the queen and mates on the next move. It plays through once
// when the card comes into view, and again on hover. With reduced motion the
// final position is simply there.
import { useEffect, useRef, useState } from "react";

// [piece, file, rank, moves: after which step it goes where, taken at step]
const PIECES = [
  ["bK", 4, 8], ["bB", 5, 8], ["bR", 7, 8],
  ["bP", 0, 7], ["bN", 3, 7, { 2: [1, 8] }], ["bP", 5, 7], ["bP", 6, 7], ["bP", 7, 7],
  ["bQ", 4, 6], ["bP", 4, 5], ["wB", 6, 5], ["wP", 4, 4],
  ["wQ", 1, 3, { 1: [1, 8] }, 2],
  ["wP", 0, 2], ["wP", 1, 2], ["wP", 2, 2], ["wP", 5, 2], ["wP", 6, 2], ["wP", 7, 2],
  ["wK", 2, 1], ["wR", 3, 1, { 3: [3, 8] }],
];
const TRAIL = [[], [[1, 3], [1, 8]], [[3, 7], [1, 8]], [[3, 1], [3, 8]]]; // squares of the last move
const MOVES = [["16", "Qb8+", "Nxb8"], ["17", "Rd8#", ""]];
const LAST = 3;
const WAIT = [700, 850, 850]; // before each move

const place = ([file, rank]) => ({ transform: `translate(${file * 100}%, ${(8 - rank) * 100}%)` });
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function ChessCover({ className = "" }) {
  const ref = useRef(null);
  const [step, setStep] = useState(() => (calm() ? LAST : 0));

  useEffect(() => {
    if (calm()) return undefined;
    let timer = 0;
    let playing = false;
    const play = () => {
      if (playing) return;
      playing = true;
      let at = 0;
      setStep(0);
      const next = () => {
        at += 1;
        setStep(at);
        if (at < LAST) timer = setTimeout(next, WAIT[at]);
        else playing = false;
      };
      timer = setTimeout(next, WAIT[0]);
    };
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((en) => en.isIntersecting)) return;
      io.disconnect();
      timer = setTimeout(play, 1100); // after the card has landed
    }, { threshold: 0.6 });
    io.observe(ref.current);
    const card = ref.current.closest(".group");
    const enter = (e) => { if (e.pointerType === "mouse") { clearTimeout(timer); playing = false; play(); } };
    card?.addEventListener("pointerenter", enter);
    return () => { clearTimeout(timer); io.disconnect(); card?.removeEventListener("pointerenter", enter); };
  }, []);

  return (
    <div ref={ref} role="img" aria-label="A chess game: White sacrifices the queen and mates on the next move" className={`pj-chess ${className}`}>
      <div className="pj-table">
      <div className="pj-board">
        {TRAIL.map((squares, s) => squares.map((sq) => (
          <span key={`${s}-${sq}`} className="pj-square" data-on={s === step} style={place(sq)} />
        )))}
        {PIECES.map(([piece, file, rank, moves, taken], i) => {
          const done = Object.keys(moves || {}).filter((s) => s <= step).pop();
          return (
            <img
              key={i}
              src={`/piece/cburnett/${piece}.svg`}
              alt=""
              width={45}
              height={45}
              className="pj-piece"
              data-moves={moves ? "" : undefined}
              data-mated={piece === "bK" && step === LAST ? "" : undefined}
              style={{ ...place(done ? moves[done] : [file, rank]), opacity: taken && step >= taken ? 0 : 1 }}
            />
          );
        })}
      </div>
      <div className="pj-sheet">
        <p className="pj-sheet-title">Mate in two</p>
        {MOVES.map(([n, white, black], row) => (
          <p key={n} className="pj-move">
            <span>{n}</span>
            <b data-on={step > row * 2}>{white}</b>
            <b data-on={step > row * 2 + 1}>{black}</b>
          </p>
        ))}
        <p className="pj-sheet-note">Morphy, Paris 1858</p>
      </div>
      </div>
    </div>
  );
}
