// stopAfter(ms, signal): a signal that ends a request after `ms`, or when `signal`
// does. AbortSignal.any would do the same, but Safari has it only since 17.4.
// Whether the time was up: `reason.name === 'TimeoutError'`.

export function stopAfter(ms, signal) {
  const ctl = new AbortController()
  const pass = () => ctl.abort(signal.reason)
  setTimeout(() => ctl.abort(new DOMException('No answer in time', 'TimeoutError')), ms)
  if (signal?.aborted) pass()
  else signal?.addEventListener('abort', pass, { once: true })
  return ctl.signal
}
