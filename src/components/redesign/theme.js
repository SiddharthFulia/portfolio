// Theme helpers for canvas / chart / Three.js code that can't use CSS
// classes. Values re-resolve per element, so a component inside a
// data-theme="dark" island reads dark tokens even in light mode.
import { useEffect, useState } from 'react';

export const currentTheme = () =>
  document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

// Read a CSS custom property (e.g. cssVar('--accent')) resolved at `el`
// (defaults to <html>). Channel tokens come back as "R G B" strings —
// use cssRgb for a ready-to-paint colour.
export const cssVar = (name, el = document.documentElement) =>
  getComputedStyle(el).getPropertyValue(name).trim();

export const cssRgb = (channelName, alpha = 1, el = document.documentElement) => {
  const c = cssVar(channelName, el);
  return alpha >= 1 ? `rgb(${c})` : `rgb(${c} / ${alpha})`;
};

// Subscribe to theme flips. Returns an unsubscribe fn.
export const onThemeChange = (fn) => {
  const handler = (e) => fn(e.detail?.theme === 'light' ? 'light' : 'dark');
  window.addEventListener('themechange', handler);
  return () => window.removeEventListener('themechange', handler);
};

// React hook — re-renders on theme flips.
export const useSiteTheme = () => {
  const [theme, setTheme] = useState(currentTheme);
  useEffect(() => onThemeChange(setTheme), []);
  return theme;
};
