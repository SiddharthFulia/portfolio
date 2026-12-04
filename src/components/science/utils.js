/* ── Science Hub – Shared Utilities ── */
//
// NOTE: Every NASA call goes through the BE proxy at /api/nasa/* — the
// NASA API key lives in sid-be/.env, never in the browser bundle. Use the
// helpers in src/api/nasa.js (fetchAPOD, fetchNeoWs, fetchEPIC, …) for
// anything that needs the key. This file only exposes formatting +
// styling helpers now.

/* ── In-memory response cache (survives section close/reopen) ── */
const _cache = new Map();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

function getCached(url) {
  const entry = _cache.get(url);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL) { _cache.delete(url); return null; }
  return entry.data;
}

function setCache(url, data) {
  _cache.set(url, { data, ts: Date.now() });
}

/* ── Rate limit tracking (reads X-RateLimit-Remaining header) ── */
let _rateLimitHit = 0;
let _rateLimitRemaining = null;

export function isRateLimited() {
  if (!_rateLimitHit) return false;
  return Date.now() - _rateLimitHit < 10_000; // 10s cooldown — 1000/hr key recovers fast
}

export function getRateLimitWaitSec() {
  if (!_rateLimitHit) return 0;
  const remaining = 10_000 - (Date.now() - _rateLimitHit);
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

export function getRateLimitRemaining() {
  return _rateLimitRemaining;
}

/** Format large numbers with commas */
export function formatNumber(n) {
  if (n === null || n === undefined) return '—';
  return Number(n).toLocaleString('en-US');
}

/** Format a distance in km to a readable string */
export function formatDistance(km) {
  const n = parseFloat(km);
  if (isNaN(n)) return '—';
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M km`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K km`;
  return `${n.toFixed(0)} km`;
}

/** YYYY-MM-DD for today */
export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

/** YYYY-MM-DD for N days ago */
export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

/** Debounce hook helper */
export function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/** Card classes (no backdrop-blur for performance) */
export const glassCard = 'bg-surface-1 border border-gray-700/50 rounded-2xl';
export const glassCardHover = 'hover:border-cyan-500/30 transition-colors duration-200';

/** Accent text classes */
export const glowText = 'text-cyan-400';

/** Loading skeleton */
export const skeletonPulse = 'animate-pulse bg-surface-2 rounded';

/**
 * Shared error display with auto-retry countdown.
 * Usage: <ErrorWithRetry error={error} onRetry={fetchData} />
 */
export { default as ErrorWithRetry } from './ErrorWithRetry';
