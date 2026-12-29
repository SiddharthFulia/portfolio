// Ways to fly besides scrolling: drag with a mouse, arrow keys to hop between
// rows, click or Tab to bring a tile close, Escape to go back.
export function bindControls({ stage, root, isFlying, hop, flyTo, close, setScroll }) {
  let drag = null;
  let swallow = false;

  const down = (e) => {
    swallow = false;
    if (!isFlying() || e.button !== 0 || e.pointerType === "touch") return;
    if (e.target.closest("a, button") || !e.target.closest(".fly-stage, .fly-world")) return;
    drag = { y: e.clientY, from: window.scrollY, moved: false, v: 0, at: e.timeStamp, last: e.clientY };
  };
  const move = (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dy) < 6) return;
    drag.moved = true;
    root.dataset.flyDrag = "";
    const dt = Math.max(e.timeStamp - drag.at, 1);
    drag.v = drag.v * 0.6 + ((e.clientY - drag.last) / dt) * 0.4;
    drag.at = e.timeStamp;
    drag.last = e.clientY;
    setScroll(Math.max(0, drag.from - dy * 1.6));
  };
  const up = (e) => {
    if (!drag) return;
    const { moved, v, at } = drag;
    drag = null;
    delete root.dataset.flyDrag;
    if (!moved) return;
    swallow = e.type === "pointerup"; // a cancelled drag sends no click
    if (isFlying() && Math.abs(v) > 0.15 && e.timeStamp - at < 80) {
      setScroll(Math.max(0, window.scrollY - v * 520), { easing: (k) => 1 - (1 - k) ** 3 });
    }
  };
  const click = (e) => {
    const drop = swallow && e.detail > 0; // Enter on a link is never a drag
    swallow = false;
    if (drop) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (!isFlying() || e.target.closest("a, button")) return;
    const tile = e.target.closest("[data-fly]");
    if (tile && stage.contains(tile)) flyTo(tile);
  };
  const key = (e) => {
    if (!isFlying() || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const dialog = [...document.querySelectorAll('[role="dialog"]')].some((d) => d.getClientRects().length);
    if (dialog || e.target.closest?.("input, textarea, select")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      hop(e.key === "ArrowRight" ? 1 : -1);
    }
  };
  // Only keyboard focus steers; a mouse click must not move its own target.
  const focus = (e) => {
    if (!isFlying() || !e.target.matches(":focus-visible")) return;
    const tile = e.target.closest("[data-fly]");
    if (tile) flyTo(tile);
  };

  window.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("click", click, true);
  window.addEventListener("keydown", key);
  stage.addEventListener("focusin", focus);
  return () => {
    window.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    window.removeEventListener("click", click, true);
    window.removeEventListener("keydown", key);
    stage.removeEventListener("focusin", focus);
    delete root.dataset.flyDrag;
  };
}
