import { useEffect, useState } from 'react';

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

const apply = (t) => {
  document.documentElement.setAttribute('data-theme', t);
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t } }));
};

export function useTheme() {
  const [theme, setThemeState] = useState(read);

  useEffect(() => { apply(theme); }, [theme]);

  useEffect(() => {
    const onStorage = (e) => { if (e.key === KEY) setThemeState(read()); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setTheme = (t) => {
    try { localStorage.setItem(KEY, t); } catch {}
    setThemeState(t);
  };

  return { theme, setTheme, toggle: () => setTheme(theme === 'light' ? 'dark' : 'light') };
}
