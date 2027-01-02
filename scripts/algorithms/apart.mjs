// One call of a wrong answer, in a process of its own with the memory a program may have. run-code.mjs starts it, when the
// first look shows that the answer takes much. In: { before: [scripts], after, text, ms }. Out: { value, ms, changed } or { error, took }.
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { inTime } from './run-code.mjs'

const { before, after, text, ms } = JSON.parse(readFileSync(0, 'utf8')), box = vm.createContext({ console: { log() {} } })
let told
try { for (const s of before) vm.runInContext(s, box, { timeout: 60000 }); told = inTime(text, box, ms, { patient: true }); told.changed = after ? vm.runInContext(after, box, { timeout: 60000 }) : false } catch (e) { told = { error: String(e?.message ?? e), took: e?.took } }
process.stdout.write(JSON.stringify(told))
