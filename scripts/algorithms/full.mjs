// When the memory of this machine is used up, compilers and programs end with odd words. That is no
// fault of a question: wait until there is room again, then try once more.
import { freemem } from 'node:os'

export const NO_ROOM = 'This machine has no memory left. That says nothing about the question, run it again later'
// What Windows calls it: no memory to promise, no memory, not enough resources, a library that could not start.
const NUMBERS = new Set([0xc000012d, 0xc0000017, 0xc000009a, 0xc0000142])
const WORDS = /paging file is too small|insufficient memory for the Java|os::commit_memory|MapViewOfFileEx|cannot execute '[^']*cc1\w*(\.exe)?'.*CreateProcess|virtual memory exhausted|\bENOMEM\b/i
/** Did a program end because there was no room on the machine? `fault` is what its end looks like. */
export const noRoom = (exit, text, fault) => NUMBERS.has(exit >>> 0) || WORDS.test(text) || (fault === 'memory' && freemem() < 1.5e9)
export const TRIES = 6
export async function roomAgain() {
  console.error('This machine has no memory left. Waiting for room, then it goes on.')
  for (let i = 0; i < 12; i++) { await new Promise((ok) => { setTimeout(ok, 5000) }); if (i > 1 && freemem() > 3e9) return }
}
