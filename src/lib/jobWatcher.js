// jobWatcher — shared imperative SSE-first job watcher.
//
// Replaces the setInterval polling pattern across the studio pages:
//   initial fetch of current state → subscribe SSE (/api/events/job/:jobId)
//   → on any named event, refetch the status endpoint (authoritative) and
//   push the fresh row to the caller → while there is no stream, ask in the
//   page's original polling interval.
//
// The SSE payloads are partial patches of the job row — we treat them only
// as "something changed" signals; the status GET stays the source of truth.
//
// URLs are built from VITE_BE_URL.
import { noAnswer, plain } from './plainError.js';

const BE = import.meta.env.VITE_BE_URL || '';

const SSE_EVENTS = ['progress', 'complete', 'failed', 'requeued'];
const DEBOUNCE_MS = 250;
const PATIENCE_MS = 30_000;   // this long without an answer, then it gives up
const SLOWEST_MS = 4000;      // and meanwhile it asks less and less often, down to this
const ONE_TRY_MS = 12_000;    // more than this between two misses was a sleeping computer, not the server
const FIRST_WAIT_MS = 1000;   // a stream that broke is opened anew after this,
const LONGEST_WAIT_MS = 10_000; // after twice as long each time, up to this,
const NO_STREAM_MS = 120_000; // and no more after this long without one
const STEADY_MS = 10_000;     // one that stood this long was a good one
const ONCE = { once: true };  // it asks again by itself, so each question goes out once

export const sseSupported = () =>
  typeof window !== 'undefined' && typeof window.EventSource === 'function';

/**
 * The stream of one job, kept up. While the API restarts, Nginx answers with
 * an error page, and after that an EventSource never tries again by itself.
 * So every break is mended here, with waits that grow.
 *   onEvent()    something happened, or the stream is back and has missed it
 *   onLine(up)   it stands now, or it doesn't
 * Returns stop().
 */
function keepStream(jobId, onEvent, onLine) {
  let es = null;
  let timer = null;
  let upAt = 0;        // since when it stands, 0: it doesn't
  let wait = 0;        // the last wait
  let gone = 0;        // ms without a stream so far
  let since = Date.now();
  let broke = false;

  const open = () => {
    timer = null;
    try {
      es = new EventSource(`${BE}/api/events/job/${encodeURIComponent(jobId)}`);
    } catch {
      es = null;
      onLine(false);
      return;
    }
    es.onopen = () => {
      if (upAt) return;
      upAt = Date.now();
      onLine(true);
      if (broke) onEvent();
    };
    SSE_EVENTS.forEach((type) => es.addEventListener(type, onEvent));
    es.onerror = () => {
      if (!es) return;
      try { es.close(); } catch { /* already closed */ }
      es = null;
      const now = Date.now();
      if (upAt && now - upAt >= STEADY_MS) { wait = 0; gone = 0; since = now; }
      gone += Math.min(now - since, ONE_TRY_MS);
      since = now;
      upAt = 0;
      broke = true;
      onLine(false);
      if (gone >= NO_STREAM_MS) return;
      wait = Math.min(LONGEST_WAIT_MS, wait ? wait * 2 : FIRST_WAIT_MS);
      // Not all pages at the same moment: the server has only just begun.
      timer = setTimeout(open, wait * (0.75 + Math.random() * 0.25));
    };
  };
  open();

  return () => {
    clearTimeout(timer);
    if (es) { try { es.close(); } catch { /* already closed */ } es = null; }
  };
}

/**
 * Follow the stream of one job and call `onPing` (debounced ~250ms) on every
 * named event. No fetching — the caller decides what a ping means (usually:
 * refresh a list). Returns stop(), with isLive(): does the stream stand right
 * now? null if SSE is unavailable. Without a stream the caller's interval
 * fallback keeps working regardless.
 */
export function watchJobEvents(jobId, onPing) {
  if (!jobId || !sseSupported() || typeof onPing !== 'function') return null;

  let stopped = false;
  let debounceId = null;
  let live = false;

  const ping = () => {
    if (stopped) return;
    if (debounceId) clearTimeout(debounceId);
    debounceId = setTimeout(() => {
      debounceId = null;
      if (!stopped) onPing();
    }, DEBOUNCE_MS);
  };

  const endStream = keepStream(jobId, ping, (up) => { live = up; });
  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (debounceId) { clearTimeout(debounceId); debounceId = null; }
    endStream();
  };
  stop.isLive = () => live && !stopped;
  return stop;
}

/**
 * Safety-net polling beside watchJobEvents: every slowMs while a stream is
 * really open, every fastMs when none is (it never opened, or it is broken).
 * Returns the cleanup.
 */
export function pollBeside(subs, fn, fastMs, slowMs) {
  let last = Date.now();
  const id = setInterval(() => {
    if (subs.some((s) => s?.isLive?.()) && Date.now() - last < slowMs) return;
    last = Date.now();
    fn();
  }, fastMs);
  return () => clearInterval(id);
}

/**
 * watchJob(jobId, opts) → stop()
 *
 * opts:
 *   fetchStatus    — async (how) => job row (authoritative). Throw on error.
 *                    `how` is { once: true }: hand it on to the lookup.
 *   onUpdate(job)  — called with every fresh row (including the initial one).
 *   onError(message, kind) — kind: 'timeout' | 'fetch'. Called once, after
 *                    which the watcher is stopped.
 *   pollMs         — fallback polling interval (the page's original cadence).
 *   maxMs          — optional hard ceiling; fires onError(timeoutMessage).
 *   timeoutMessage — message for the maxMs ceiling.
 *   isTerminal(job)— stop (after delivering the final onUpdate) when true.
 *
 * Failure semantics: transient fetchStatus failures are silent (like the old
 * pollers); 30 s without an answer → onError(msg, 'fetch') and stop. Meanwhile
 * it asks less often, and at once when the stream is back.
 * stop() is idempotent; no callbacks fire after stop.
 */
export function watchJob(jobId, {
  fetchStatus,
  onUpdate,
  onError,
  pollMs = 2000,
  maxMs = null,
  timeoutMessage = null,
  isTerminal = (j) => j && (j.status === 'completed' || j.status === 'failed'),
} = {}) {
  let stopped = false;
  let endStream = null;
  let intervalId = null;
  let debounceId = null;
  let ceilingId = null;
  let silent = 0;      // ms without an answer so far
  let since = 0;       // when that was last counted
  let pause = 0;       // ms until the next try after a miss; 0 while answers come
  let retryId = null;
  let inFlight = false;
  let rerun = false;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    endStream?.();
    if (intervalId) { clearInterval(intervalId); intervalId = null; }
    if (debounceId) { clearTimeout(debounceId); debounceId = null; }
    if (retryId) { clearTimeout(retryId); retryId = null; }
    if (ceilingId) { clearTimeout(ceilingId); ceilingId = null; }
  };

  const fail = (message, kind) => {
    if (stopped) return;
    stop();
    try { onError?.(message, kind); } catch { /* caller error isn't fatal */ }
  };

  const refetch = async () => {
    if (stopped) return;
    if (inFlight) { rerun = true; return; } // coalesce — rerun when done
    if (retryId) { clearTimeout(retryId); retryId = null; }
    inFlight = true;
    if (!pause) since = Date.now();
    let job;
    try {
      job = await fetchStatus(ONCE);
    } catch (err) {
      inFlight = false;
      if (stopped) return;
      const now = Date.now();
      silent += Math.min(now - since, ONE_TRY_MS);
      since = now;
      if (silent >= PATIENCE_MS) {
        fail(plain(err?.message) || noAnswer(), 'fetch');
        return;
      }
      // transient — keep going silently like the old pollers, only slower
      rerun = false;
      pause = Math.min(Math.max(pollMs, SLOWEST_MS), pause ? pause * 1.5 : pollMs);
      retryId = setTimeout(refetch, pause);
      return;
    }
    inFlight = false;
    if (stopped) return;
    silent = 0;
    pause = 0;
    try { onUpdate?.(job); } catch { /* caller error isn't fatal */ }
    let terminal = false;
    try { terminal = !!isTerminal(job); } catch { terminal = false; }
    if (terminal) { stop(); return; }
    if (rerun) { rerun = false; refetch(); }
  };

  const startPollingFallback = () => {
    if (stopped || intervalId) return;
    intervalId = setInterval(() => { if (!pause) refetch(); }, pollMs);
  };

  const openStream = () => {
    if (!sseSupported()) { startPollingFallback(); return; }
    const onEvt = () => {
      if (stopped) return;
      if (debounceId) clearTimeout(debounceId);
      debounceId = setTimeout(() => { debounceId = null; refetch(); }, DEBOUNCE_MS);
    };
    endStream = keepStream(jobId, onEvt, (up) => {
      if (!up) { startPollingFallback(); return; }
      if (intervalId) { clearInterval(intervalId); intervalId = null; }
      if (pause) onEvt(); // the server is there after all
    });
  };

  if (maxMs != null && maxMs > 0) {
    ceilingId = setTimeout(() => {
      fail(timeoutMessage ||
        'Timed out waiting for the job — it may still be running. Refresh to check.', 'timeout');
    }, maxMs);
  }

  // Initial authoritative fetch, then live stream (or fallback polling).
  refetch();
  openStream();

  return stop;
}

export default watchJob;
