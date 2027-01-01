// Imported first by a script that runs solutions: on Windows it starts the same script again, inside the
// job of limit.py. There neither the script nor a program it starts gets more memory than EACH.
// Wrong solutions grow without end now and then, and this machine has other work to do.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const EACH = +process.env.MEMORY_EACH || 1024 // MB for one program
const TOGETHER = EACH * ((+process.env.LANES || 4) + 2)
if (process.platform === 'win32' && !process.env.MEMORY_LIMITED) {
  const limit = fileURLToPath(new URL('./limit.py', import.meta.url))
  const ran = spawnSync('python', ['-I', limit, `${EACH}`, `${TOGETHER}`, process.execPath, ...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, MEMORY_LIMITED: '1' } })
  if (ran.error) console.error(`No program runs here without a limit for its memory, and limit.py does not start: ${ran.error.message}`)
  process.exit(ran.status ?? 1)
}
