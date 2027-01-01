import { startTransition, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

const KEY = 'sid-theme';

const read = () => {
  try {
    const t = localStorage.getItem(KEY);
    if (t === 'light' || t === 'dark') return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
};

// chosen: what the visitor picked. held: what the page asks for at the moment.
// After a press on a theme button the visitor's word counts until the page lets go.
let chosen = read(), held = null, pressed = false;

export const chosenTheme = () => chosen;
const shownTheme = () => (held && !pressed ? held : chosen);

const show = (unasked) => {
  const t = shownTheme();
  document.documentElement.setAttribute('data-theme', t);
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t, unasked } }));
};

// A page can show a theme of its own for a while: at the end of /chernobyl it
// is night. The visitor's choice stays stored; holdTheme(null) gives it back.
export const holdTheme = (t) => {
  if (t === held) return;
  held = t;
  pressed = false;
  show(true);
};

const choose = (t) => {
  chosen = t;
  pressed = Boolean(held);
  show();
};

// Chosen in another tab.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  chosen = read();
  show();
});

let running = null; // the wipe that runs now: pressed again before its end, html.theme-vt belongs to the next one

const reducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

// `theme` is the one on the screen, and toggle() changes to the other one.
export function useTheme() {
  const [theme, setShown] = useState(shownTheme);

  useEffect(() => {
    const follow = (e) => {
      const change = () => setShown(e.detail.theme);
      if (e.detail.unasked) startTransition(change); else change();
    };
    setShown(shownTheme());
    window.addEventListener('themechange', follow);
    return () => window.removeEventListener('themechange', follow);
  }, []);

  // origin = {x, y} viewport coords of the toggle button → circular
  // clip-path reveal of the NEW theme expanding from the button (450ms).
  // html.theme-vt zeroes the per-element view-transition-names so the
  // wipe is one root snapshot (see tokens.css). Falls back to the
  // instant swap without startViewTransition or with reduced motion.
  const setTheme = (t, origin) => {
    try { localStorage.setItem(KEY, t); } catch {}

    if (!origin || !document.startViewTransition || reducedMotion()) {
      choose(t);
      return;
    }

    const { x, y } = origin;
    document.documentElement.classList.add('theme-vt');
    const vt = running = document.startViewTransition(() => flushSync(() => choose(t)));
    vt.ready
      .then(() => {
        const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {});
    vt.finished.finally(() => { if (running === vt) document.documentElement.classList.remove('theme-vt'); });
  };

  return {
    theme,
    setTheme,
    toggle: (e) => {
      let origin;
      const el = e && e.currentTarget instanceof Element ? e.currentTarget : null;
      if (el) {
        const r = el.getBoundingClientRect();
        origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
      setTheme(shownTheme() === 'light' ? 'dark' : 'light', origin);
    },
  };
}
