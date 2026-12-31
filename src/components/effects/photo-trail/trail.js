// Drops pictures along the pointer's way. Each picture is one element that is
// used again once it has faded; the browser's compositor moves them, so nothing
// runs while nobody moves.
const LIFE = 1700;       // ms from falling to gone
const ROOM = 150;        // px under the words for a picture to sink into
const LANDING = 420;     // ms after the pictures are there: the trail draws itself once
const BEAT = 115;        // ms between two pictures of that trail

// Falls in turned too far, springs flat, lies there, sinks and fades.
const pose = (turn, scale, dx = 0, dy = 0) => `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${turn}deg) scale(${scale})`;
const frames = (turn, dx, dy) => [
  { offset: 0, opacity: 0, transform: pose(turn * 2.4, 1.32, dx, dy - 22), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
  { offset: 0.05, opacity: 1 },
  { offset: 0.14, transform: pose(turn * 0.7, 0.93), easing: 'ease-in-out' },
  { offset: 0.22, transform: pose(turn * 1.12, 1.035), easing: 'ease-in-out' },
  { offset: 0.3, transform: pose(turn, 1) },
  { offset: 0.62, opacity: 1, transform: pose(turn, 1), easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
  { offset: 1, opacity: 0, transform: pose(turn * 1.7, 0.82, 0, 74) },
];

/** sheet holds the <img>s, words is what they fall behind. Returns a stop function. */
export function layTrail(sheet, words) {
  const page = sheet.offsetParent, quit = new AbortController(), { signal } = quit;
  const text = document.createRange(), ready = [], free = new WeakMap(); // picture -> when it can fall again
  let box = { left: 0, top: 0, width: 0, high: 0, low: 0, end: 0, clear: 0 }, size = 0, count = 0, from = null, timer = 0, shown = false, loaded = false, drawn = false;

  // high and low: how far up and down the middle of a picture may land, so that
  // it is not cut off above and leaves the controls below alone.
  const measure = () => {
    const a = page.getBoundingClientRect(), b = words.getBoundingClientRect(), end = b.bottom - a.top;
    size = sheet.firstElementChild.offsetWidth;
    const high = Math.max(size * 0.5, b.top - a.top + size * 0.2);
    text.selectNodeContents(words);
    const said = Math.max(...[...text.getClientRects()].filter((r) => r.width && r.width < b.width - 1).map((r) => r.right), b.left) - a.left;
    box = { left: a.left + window.scrollX, top: a.top + window.scrollY, width: a.width, high, low: Math.max(high, end - size * 0.2), end, clear: Math.min(said + size * 0.55, a.width - size * 1.9) };
    sheet.style.height = `${end + ROOM}px`;
  };

  const drop = (x, y, dx = 0, dy = 0) => {
    const el = ready[count % ready.length], now = performance.now();
    if (!el || free.get(el) > now) return;
    free.set(el, now + LIFE);
    const turn = (4 + Math.random() * 9) * (count++ % 2 ? 1 : -1);
    el.style.zIndex = count;
    el.style.translate = `${x}px ${Math.max(box.high, Math.min(box.low, y))}px`;
    el.animate(frames(turn, dx, dy), LIFE);
  };

  const inside = (e) => page.contains(e.target) && e.pageY - box.top < box.end + 16;
  const move = (e) => {
    if (!inside(e)) { from = null; return; }
    const x = e.pageX - box.left, y = e.pageY - box.top;
    if (!from) { from = { x, y }; return; }
    const dx = x - from.x, dy = y - from.y, way = Math.hypot(dx, dy);
    if (way < size * 0.58) return;
    from = { x, y };
    clearTimeout(timer); // the visitor draws it now
    drop(x, y, (-dx / way) * 34, (-dy / way) * 34);
  };
  window.addEventListener('pointermove', move, { passive: true, signal });
  const tap = (e) => {
    if (e.pointerType !== 'touch' || !inside(e)) return;
    from = { x: e.pageX - box.left, y: e.pageY - box.top };
    drop(from.x, from.y);
  };
  window.addEventListener('pointerdown', tap, { passive: true, signal });

  // Once by itself, in a wave beside the words, so that they can be read at once:
  // on landing, and on touch, where no pointer passes by, whenever the visitor
  // scrolls back up.
  const draw = (step = 0) => {
    const way = box.width * 0.92 - box.clear, total = Math.min(10, ready.length, Math.max(5, Math.round(way / (size * 0.36)))), t = step / (total - 1);
    if (!shown || document.hidden || step >= total) return;
    drop(box.clear + way * t, box.high + (box.low - box.high) * (0.5 + 0.5 * Math.sin(t * 7.2 + 2.6)), -30);
    timer = setTimeout(draw, BEAT, step + 1);
  };
  const start = () => {
    clearTimeout(timer);
    if (shown && loaded && !drawn) { drawn = true; timer = setTimeout(draw, LANDING); }
  };
  const eyes = new IntersectionObserver((entries) => {
    shown = entries.at(-1).isIntersecting;
    if (!shown && window.matchMedia('(hover: none)').matches) drawn = false;
    start();
  });
  eyes.observe(words);
  const sizes = new ResizeObserver(measure);
  sizes.observe(words); sizes.observe(page);
  Promise.allSettled([...sheet.children].map((img) => img.decode().then(() => ready.push(img)))).then(() => { loaded = true; if (!signal.aborted) start(); });

  return () => {
    quit.abort(); eyes.disconnect(); sizes.disconnect(); clearTimeout(timer);
    for (const img of sheet.children) img.getAnimations().forEach((a) => a.cancel());
  };
}
