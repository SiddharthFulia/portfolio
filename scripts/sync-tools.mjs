// Writes the list the helper on the server chooses from:
//   node scripts/sync-tools.mjs ../sid-be        (or another folder of the backend)
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { TOOLS } from '../src/tools/registry.js'

const to = resolve(process.argv[2] ?? '../sid-be', 'services/toolbox/catalog.json')
writeFileSync(to, `[\n${TOOLS.map(({ slug, name, about, cat, words }) => JSON.stringify({ slug, name, about, cat, words })).join(',\n')}\n]\n`)
console.log(`${TOOLS.length} tools -> ${to}`)
