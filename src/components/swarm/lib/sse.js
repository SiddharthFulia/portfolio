// Server-sent events from a byte stream. Feed it decoded text, get back the
// JSON payload of every complete frame. Partial frames wait for the next call.
export function createFrameParser() {
  let buffer = '';
  return function parse(chunk) {
    buffer += chunk;
    const events = [];
    for (;;) {
      const end = /\r?\n\r?\n/.exec(buffer);
      if (!end) return events;
      const frame = buffer.slice(0, end.index);
      buffer = buffer.slice(end.index + end[0].length);
      const data = frame.split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).replace(/^ /, ''))
        .join('\n');
      if (!data) continue;   // heartbeat comment
      try { events.push(JSON.parse(data)); } catch { /* skip a broken frame */ }
    }
  };
}
