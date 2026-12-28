import { useSyncExternalStore } from 'react';

// Event times come from the server's clock. Each reply to a sent message tells
// us how far this device is off, so timers never start at a strange number.
let skew = 0;
export const noteServerTime = (ms) => { if (ms) skew = Date.now() - ms; };
export const toLocalTime = (serverMs) => serverMs + skew;

// One shared one-second tick for every timer on the page.
const listeners = new Set();
let timer = null;
let now = Date.now();

function subscribe(listener) {
  listeners.add(listener);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => { now = Date.now(); listeners.forEach((l) => l()); }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) { clearInterval(timer); timer = null; }
  };
}
const idle = () => () => {};
const read = () => { if (!timer) now = Date.now() - (Date.now() % 1000); return now; };
const zero = () => 0;

export const useNow = (running = true) => useSyncExternalStore(running ? subscribe : idle, running ? read : zero);
