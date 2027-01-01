// How much of the processor's time a program has had so far, in ms. While others keep the
// machine busy the clock goes on without the program, and a solution that is fast enough looks slow.
//
//   await cpuOf(pid)     undefined when this machine does not tell. Exact to about 16 ms
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

let helper
const waits = []
function start() {
  helper = spawn('python', ['-I', fileURLToPath(new URL('./cpu.py', import.meta.url))], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] })
  const gone = () => { helper = null; for (const done of waits.splice(0)) done(undefined) }
  helper.on('error', gone); helper.on('close', gone); helper.stdin.on('error', () => { /* `close` follows */ })
  createInterface({ input: helper.stdout }).on('line', (l) => waits.shift()?.(l === '?' ? undefined : +l))
  // It ends with this program, and this program does not wait for it.
  helper.unref(); helper.stdin.unref?.(); helper.stdout.unref?.()
}
export async function cpuOf(pid) {
  if (process.platform === 'linux') {
    try { const f = readFileSync(`/proc/${pid}/stat`, 'utf8').replace(/^.*\) /s, '').split(' '); return (+f[11] + +f[12]) * 10 } catch { return undefined }
  }
  if (process.platform !== 'win32' || helper === null) return undefined
  if (!helper) start()
  return new Promise((done) => { waits.push(done); helper.stdin.write(`${pid}\n`) })
}
