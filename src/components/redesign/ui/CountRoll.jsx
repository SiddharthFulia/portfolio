// A number that rolls to its new value, digit by digit. Same face and size as
// the text around it, with figures of one width, so nothing beside it moves.
//
//   <CountRoll value={12} />      room for more digits: <CountRoll value={5} digits={2} />
import { useState } from "react";
import "./category-rail.css";

const show = (n) => n.toLocaleString("en-US");

export default function CountRoll({ value, digits = 1, className = "" }) {
  const [step, setStep] = useState({ now: value, was: value, n: 0 });
  if (step.now !== value) setStep({ now: value, was: step.now, n: step.n + 1 });

  const now = show(step.now);
  const was = show(step.was).padStart(now.length).slice(-now.length);
  return (
    <span className={`roll ${className}`} data-way={step.now > step.was ? "up" : "down"}>
      <span aria-hidden className="roll-room">{"0".repeat(Math.max(digits, now.length))}</span>
      <span className="sr-only">{now}</span>
      <span aria-hidden className="roll-now">
        {[...now].map((d, i) =>
          d === was[i] ? (
            <span key={i} className="roll-digit">{d}</span>
          ) : (
            <span key={`${i}-${step.n}`} className="roll-digit" data-rolls="">
              <span>{d}</span>
              <span aria-hidden data-old={was[i]} />
            </span>
          )
        )}
      </span>
    </span>
  );
}

// "55 games", and "12 of 55 games" while a search or filter narrows the list.
export function CountLine({ count, total = count, unit: [one, many], more, className = "" }) {
  const rest = `${count === total ? "" : `of ${show(total)} `}${total === 1 ? one : many}${more ? ` · ${more}` : ""}`;
  return (
    <p className={`count-line ${className}`}>
      <span aria-hidden><CountRoll value={count} /> {rest}</span>
      <span aria-live="polite" className="sr-only">{show(count)} {rest}</span>
    </p>
  );
}
