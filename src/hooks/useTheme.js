import { useEffect, useState } from 'react';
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

let chosen = null, held = null;

const show = (unasked) => {
  const t = held || chosenTheme();
  document.documentElement.setAttribute('data-theme', t);
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t, unasked } }));
};

const apply = (t) => { chosen = t; show(); };

export const chosenTheme = () => chosen || read();

// A page can show a theme of its own for a while: at the end of /chernobyl it
// is night. The visitor's choice stays stored; holdTheme(null) gives it back.
export const holdTheme = (t) => {
  if (t === held) return;
  held = t;
  show(true);
};

const reducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

export function useTheme() {
  const [theme, setThemeState] = useState(read);

  useEffect(() => { apply(theme); }, [theme]);

  useEffect(() => {
    const onStorage = (e) => { if (e.key === KEY) setThemeState(read()); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // origin = {x, y} viewport coords of the toggle button → circular
  // clip-path reveal of the NEW theme expanding from the button (450ms).
  // html.theme-vt zeroes the per-element view-transition-names so the
  // wipe is one root snapshot (see tokens.css). Falls back to the
  // instant swap without startViewTransition or with reduced motion.
  const setTheme = (t, origin) => {
    try { localStorage.setItem(KEY, t); } catch {}

    if (!origin || !document.startViewTransition || reducedMotion()) {
      setThemeState(t);
      return;
    }

    const { x, y } = origin;
    document.documentElement.classList.add('theme-vt');
    const vt = document.startViewTransition(() => {
      flushSync(() => setThemeState(t));
      apply(t);
    });
    vt.ready
      .then(() => {
        const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {});
    vt.finished.finally(() => document.documentElement.classList.remove('theme-vt'));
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
      setTheme(theme === 'light' ? 'dark' : 'light', origin);
    },
  };
}
