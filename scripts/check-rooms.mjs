// The rules of the games for several people are the server's: src/components/play/shared
// is a copy of sid-be/services/rooms/shared. Says no when somebody changed the copy,
// or when a game that has a view has no small model.
//   node scripts/check-rooms.mjs
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const DIR = 'src/components/play/shared'
const filesIn = (dir, under = '') => fs.readdirSync(path.join(dir, under), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? filesIn(dir, `${under}${e.name}/`) : e.name.endsWith('.js') ? [`${under}${e.name}`] : []))
const hash = (file) => crypto.createHash('sha256').update(fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n')).digest('hex').slice(0, 16)

const kept = JSON.parse(fs.readFileSync(path.join(DIR, 'shared.json'), 'utf8'))
const files = filesIn(DIR)
const wrong = [...files.filter((f) => kept[f] !== hash(path.join(DIR, f))), ...Object.keys(kept).filter((f) => !files.includes(f))]
if (wrong.length) {
  console.error(`${DIR} is a copy, change it in the server's folder: ${wrong.join(', ')}`)
  process.exit(1)
}

// Every game that has a view stands on the shelf. Without a small model its place there, in the dialog and on the table stays empty.
const GAMES = 'src/components/play/games', shown = fs.readdirSync(GAMES).filter((id) => fs.existsSync(path.join(GAMES, id, 'View.jsx')))
const models = fs.readFileSync('src/components/play/stage/minis.js', 'utf8').split('const MINIS = {')[1].split(/\r?\n}/)[0]
const made = [...models.matchAll(/^  '?([a-z-]+)'?\(\) \{/gm)].map((m) => m[1]), bare = shown.filter((id) => !made.includes(id))
if (bare.length) {
  console.error(`no small model in stage/minis.js: ${bare.join(', ')}`)
  process.exit(1)
}
console.log(`rooms: ${files.length} shared files are the server's, ${shown.length} games have their view and their model`)
