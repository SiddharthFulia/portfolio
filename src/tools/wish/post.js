// The card is folded twice and leaves for my inbox. It is a copy laid over the
// window: nothing waits for it, and without motion it is not there at all.
import { still } from "../../components/redesign/motion";

const SOFT = "cubic-bezier(0.45, 0, 0.2, 1)";

export function post(card, hue) {
  if (!card || still()) return;
  const r = card.getBoundingClientRect();
  const part = r.width / 3;
  const make = (css, ...kids) => { const el = document.createElement("div"); el.style.cssText = css; el.append(...kids); return el; };
  const side = "position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;";
  // One third of the card: the card on the front, plain paper on the back.
  const third = (i, origin, round = "0") => {
    const copy = card.cloneNode(true);
    copy.style.cssText += `;position:absolute;left:${-i * part}px;top:0;width:${r.width}px;height:${r.height}px;margin:0`;
    const back = make(`${side}transform:rotateY(180deg);border-radius:${round};background:linear-gradient(100deg, color-mix(in srgb, ${hue} 34%, var(--surface-2)), color-mix(in srgb, ${hue} 22%, var(--surface-2)));box-shadow:inset 0 0 0 1px color-mix(in srgb, ${hue} 50%, transparent)`);
    return make(`position:absolute;left:${i * part}px;top:0;width:${part + 0.5}px;height:100%;transform-style:preserve-3d;transform-origin:${origin}`, make(side, copy), back);
  };
  const left = third(0, "100% 50%", "0 20px 20px 0"), middle = third(1, "50% 50%"), right = third(2, "0 50%", "20px 0 0 20px");
  const seal = make(`position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border-radius:50%;background:${hue};transform:translateZ(4px);box-shadow:inset 0 0 0 3px rgb(255 255 255 / 0.35), 0 2px 5px rgb(0 0 0 / 0.35)`);
  const paper = make("position:absolute;inset:0;transform-style:preserve-3d;", middle, right, left, seal);
  const lift = make("position:absolute;inset:0;perspective:1100px;", paper);
  const host = make(`position:fixed;z-index:60;pointer-events:none;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;filter:drop-shadow(0 12px 14px rgb(0 0 0 / 0.3))`, lift);
  host.setAttribute("aria-hidden", "true");
  host.className = "ws-letter";
  host.style.setProperty("--hue", hue);
  host.inert = true;
  (card.closest("dialog") ?? document.body).append(host); // an open dialog is above everything in <body>

  const fold = (el, frames, delay, duration, easing = SOFT, fill = "forwards") => el.animate(frames, { delay, duration, easing, fill });
  fold(lift, [{ translate: "0 0" }, { translate: "0 -10px" }], 0, 320);
  fold(paper, [{ transform: "rotateX(0deg)" }, { transform: "rotateX(14deg)" }], 0, 420);
  fold(right, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-179.4deg) translateZ(-1px)" }], 140, 440);
  fold(left, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(179.4deg) translateZ(-2px)" }], 380, 440);
  fold(seal, [{ scale: "0", opacity: 0 }, { scale: "1.25", opacity: 1, offset: 0.6 }, { scale: "1", opacity: 1 }], 760, 240, "ease-out", "both");
  // Sideways and upwards at different speeds make a curve.
  const far = Math.min(window.innerWidth - r.left - r.width / 2, 520);
  fold(host, [{ translate: "0 0" }, { translate: `${far}px 0` }], 1040, 820, "cubic-bezier(0.3, 0, 0.7, 0.7)");
  fold(lift, [{ translate: "0 -10px", rotate: "0deg", scale: "1" }, { translate: "0 14px", rotate: "-5deg", scale: "0.96", offset: 0.28, easing: "cubic-bezier(0.5, 0, 0.8, 0.6)" }, { translate: `0 ${-(r.bottom + 160)}px`, rotate: "16deg", scale: "0.6" }], 1040, 820, "ease-out")
    .finished.catch(() => {}).then(() => host.remove());
}
