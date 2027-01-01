// Imported first by a script that runs solutions: on Windows it starts the same script again, inside the
// job of limit.py. There neither the script nor a program it starts gets more memory than EACH.
// Wrong solutions grow without end now and then, and this machine has other work to do.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// MB for one program. A script that looks at more than a few questions holds all their tests itself and needs more.
const names = process.argv.slice(2).filter((a) => !a.startsWith('--')), few = names.length > 0 && names.length < 9 && names.every((n) => n.includes('-') && !existsSync(new URL(`../../src/algorithms/problems/${n}`, import.meta.url)))
export const EACH = +process.env.MEMORY_EACH || (few ? 1024 : 2560)
const TOGETHER = Math.max(EACH * 2, 1024 * ((+process.env.LANES || 4) + 2))
if (process.platform === 'win32' && !process.env.MEMORY_LIMITED) {
  const limit = fileURLToPath(new URL('./limit.py', import.meta.url))
  const ran = spawnSync('python', ['-I', limit, `${EACH}`, `${TOGETHER}`, process.execPath, ...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, MEMORY_LIMITED: '1' } })
  if (ran.error) console.error(`No program runs here without a limit for its memory, and limit.py does not start: ${ran.error.message}`)
  process.exit(ran.status ?? 1)
}
