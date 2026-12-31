// AbortSignal.timeout is missing on iPhones with iOS 15 and in Chrome before 103.
// Every request with a time limit would fail there before it is sent.
if (typeof AbortSignal !== 'undefined' && !AbortSignal.timeout) {
  AbortSignal.timeout = (ms) => {
    const stop = new AbortController()
    setTimeout(() => stop.abort(new DOMException('The operation timed out.', 'TimeoutError')), ms)
    return stop.signal
  }
}
