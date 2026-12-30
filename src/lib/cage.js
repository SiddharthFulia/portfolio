// cage: runs a visitor's code where it can reach nothing of ours. The code is in a
// worker, the worker in a frame without an origin of its own: no storage, no cookies,
// no page, and a policy that allows no address. Taking the frame away ends the code,
// whatever it is doing, and the page keeps moving meanwhile.
//
//   const end = openCage(source, data, onSay, files)
//
// `source` is the text of the worker (import it with ?raw). Its first message holds
// { port, data, files }; what it posts to the port arrives in onSay. It should keep the
// port to itself, and what arrives is to be read like any other text of a stranger.
// `files` (name → ArrayBuffer) are handed over, not copied. end.tell(message) sends
// one more message to the port, for a worker that stays between two runs.

const POLICY = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; form-action 'none'; base-uri 'none'"
const FRAME = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${POLICY}"><script>
addEventListener('message', ({ data: { source, port, data, files } }) => {
  new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))).postMessage({ port, data, files }, [port, ...Object.values(files)])
}, { once: true })
</script>`

export function openCage(source, data, onSay, files = {}) {
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = (e) => onSay(e.data)
  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-scripts')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.display = 'none'
  frame.srcdoc = FRAME
  frame.onload = () => { frame.onload = null; frame.contentWindow.postMessage({ source, port: port2, data, files }, '*', [port2, ...Object.values(files)]) }
  document.body.append(frame)
  const end = () => { port1.onmessage = null; port1.close(); frame.remove() }
  end.tell = (message) => port1.postMessage(message)
  return end
}
