// Runs JavaScript somebody typed, without giving it your page. Two walls: a frame
// without an origin of its own (no cookies, no storage, no address it may load), and in
// it a worker, so that an endless loop holds up nothing. Needs a browser, no packages.
const LIMIT = 2 // seconds, then it is stopped

const POLICY = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:"

// The worker: everything the code says goes out through one port.
const WORKER = `
  self.onmessage = async ({ data: code, ports: [port] }) => {
    const text = (value) => {
      if (typeof value === 'string' || value instanceof Error) return String(value)
      try { return JSON.stringify(value) ?? String(value) } catch { return String(value) }
    }
    const say = (kind) => (...all) => port.postMessage({ kind, text: all.map(text).join(' ') })
    for (const kind of ['log', 'info', 'warn', 'error']) console[kind] = say(kind)
    const AsyncFunction = (async () => {}).constructor
    try { await new AsyncFunction(code)() } catch (error) { console.error(error) }
    port.postMessage({ kind: 'end' })
  }`

// The frame: all it does is start the worker and hand it the port.
const FRAME = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${POLICY}"><script>
  onmessage = ({ data: { worker, code }, ports }) => {
    const url = URL.createObjectURL(new Blob([worker], { type: 'text/javascript' }))
    new Worker(url).postMessage(code, ports)
  }
</script>`

type Line = { kind: 'log' | 'info' | 'warn' | 'error'; text: string }
type Result = { lines: Line[]; stopped: boolean }

/** Gives { lines: [{ kind, text }], stopped }. Show the text as text and never as HTML. */
export function runCode(code: string, limit = LIMIT): Promise<Result> {
  return new Promise((resolve) => {
    const lines: Line[] = []
    const { port1, port2 } = new MessageChannel()
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts') // never add allow-same-origin: that opens the first wall
    frame.hidden = true
    frame.srcdoc = FRAME

    const end = (stopped: boolean) => {
      clearTimeout(timer)
      port1.close()
      frame.remove() // the worker ends with its frame, whatever it is doing
      resolve({ lines, stopped })
    }
    const timer = setTimeout(end, limit * 1000, true)
    port1.onmessage = ({ data }) => (data.kind === 'end' ? end(false) : lines.push(data))
    frame.onload = () => frame.contentWindow!.postMessage({ worker: WORKER, code }, '*', [port2])
    document.body.append(frame)
  })
}

const { lines, stopped } = await runCode('for (let i = 1; i < 4; i++) console.log(i, i * i)')
for (const { kind, text } of lines) console.log(`${kind}: ${text}`)
if (stopped) console.log(`Stopped after ${LIMIT} seconds`)
