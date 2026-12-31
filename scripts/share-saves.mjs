// The server only keeps keys that are on the list of src/lib/player/saves.js. This
// writes the list as text for it, and beside this script a copy of what it was given.
//   node scripts/share-saves.mjs <folder of sid-be>
// scripts/check-saves.mjs fails when the list has changed since.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PATTERNS } from '../src/lib/player/saves.js'

const to = process.argv[2] && join(process.argv[2], 'services/player')
if (!to || !existsSync(to)) { console.error(to ? `${to} is not there` : 'Which folder of sid-be?'); process.exit(1) }
const text = `${JSON.stringify({ about: 'Made by scripts/share-saves.mjs of the portfolio out of src/lib/player/saves.js. Change it there.', patterns: PATTERNS }, null, 1)}\n`
for (const file of [join(to, 'keys.json'), fileURLToPath(new URL('saves-shared.json', import.meta.url))]) writeFileSync(file, text)
console.log(`${PATTERNS.length} patterns written to ${join(to, 'keys.json')}`)
