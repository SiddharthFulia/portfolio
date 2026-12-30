// node scripts/test-sokoban.mjs: the rules of Sokoban without a picture.
import { TURN, WAYS, boxAt, decode, encode, fault, isPlace, isWall, move, parse, solved, starsFor, turned, walkTo } from '../src/pages/arcade/sokoban/engine.js'
import { LEVELS, PAR } from '../src/pages/arcade/sokoban/levels.js'
import nextStep, { MOST } from '../src/pages/arcade/sokoban/solver.js'
import makeThinker from '../src/components/arcade/thinker.js'

let good = 0, bad = 0
const ok = (what, yes, more = '') => { if (yes) good++; else { bad++; console.log('WRONG', what, more) } }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const wayTo = (level, to) => Object.keys(WAYS).find((w) => level.player[0] + WAYS[w][0] === to[0] && level.player[1] + WAYS[w][1] === to[1])
const walk = (level, ways) => ways.reduce((l, w) => move(l, w)?.level ?? l, level)

ok('twenty levels with a par each', LEVELS.length === 20 && PAR.length === 20)
ok('no two names are the same', new Set(LEVELS.map(([n]) => n)).size === 20)
for (const [i, [name, text]] of LEVELS.entries()) {
  const level = parse(text)
  ok(`${i + 1} has a worker and enough places`, level.player && level.boxes.length && level.grid.flat().filter((c) => c === '.').length >= level.boxes.length, name)
  ok(`${i + 1} is not solved from the start`, !solved(level), name)
  // Closed all round: the floor the worker can reach never touches the edge.
  const seen = new Set([level.player.join()]), todo = [level.player]
  let open = false
  for (const [x, y] of todo) for (const [dx, dy] of Object.values(WAYS)) { const p = [x + dx, y + dy]; if (level.grid[p[1]]?.[p[0]] === undefined) open = true; else if (!isWall(level, ...p) && !seen.has(p.join())) { seen.add(p.join()); todo.push(p) } }
  ok(`${i + 1} is closed all round`, !open, name)
  ok(`${i + 1} comes back from a link`, decode(encode(text)) === text, name)
}

const room = parse('#######\n#@ $ .#\n#  $  #\n#     #\n#######')
ok('a step on free floor', same(walk(room, ['right']).player, [2, 1]))
ok('a wall stops', move(room, 'left') === null && move(room, 'up') === null)
const pushed = move(walk(room, ['right']), 'right')
ok('a push moves the crate and the worker', pushed.box === 0 && same(pushed.level.boxes[0], [4, 1]) && same(pushed.level.player, [3, 1]) && !pushed.home)
const home = move(pushed.level, 'right')
ok('a crate comes home', home.home && isPlace(home.level, 5, 1))
ok('one crate home is not all', !solved(home.level))
ok('a crate against the wall stays', move(home.level, 'right') === null)
ok('two crates in a row stay', move(parse('######\n#@$$ #\n######'), 'right') === null)
ok('nobody pulls', same(walk(pushed.level, ['left']).boxes[0], [4, 1]))
ok('the level before is not touched by a move', same(room.boxes[0], [3, 1]) && same(room.player, [1, 1]))
ok('outside the drawing is wall', isWall(room, -1, 0) && isWall(room, 0, 99) && move(parse('@ $.'), 'left') === null)
ok('solved with a crate on a place from the start', solved(parse('#####\n#@* #\n#####')))
ok('a worker on a place', same(parse('+').player, [0, 0]) && isPlace(parse('+'), 0, 0))

ok('the way to a spot goes round the crates', same(walkTo(room, [5, 1])?.length, 8) && walkTo(room, [5, 1]).every((w, i, all) => move(walk(room, all.slice(0, i)), w)?.box === -1))
ok('no way through crates and walls', walkTo(parse('#####\n#@$ #\n#####'), [3, 1]) === null && walkTo(room, [0, 0]) === null)
ok('no steps to where the worker stands', same(walkTo(room, [1, 1]), []))

// Lying on its side a room plays the same.
let seed = 5
const any = () => (seed = (seed * 48271) % 2147483647) / 2147483647
let differs = 0
for (const [, text] of LEVELS) {
  let a = parse(text), b = turned(a)
  if (!same(turned(b), a)) differs++
  for (let n = 0; n < 200; n++) { const way = Object.keys(WAYS)[Math.floor(any() * 4)], x = move(a, way), y = move(b, TURN[way]); if (!x !== !y || (x && !same(turned(x.level), y.level))) differs++; if (x) { a = x.level; b = y.level } }
}
ok('a room on its side plays the same', differs === 0, differs)

ok('stars', starsFor(30, 40) === 3 && starsFor(31, 40) === 2 && starsFor(44, 40) === 2 && starsFor(45, 40) === 1)
ok('what is wrong with a level', /worker/.test(fault(parse('#$.#'))) && /crate/.test(fault(parse('#@ #'))) && /1 place, 2 crates/.test(fault(parse('#@$$.#'))) && fault(parse('#@$.#')) === null)
ok('a broken link is no level', decode('%%%') === null)

// The hint: a shortest way, step by step, on the levels that can be searched to the end.
for (const i of [0, 1, 2, 6, 16]) {
  let level = parse(LEVELS[i][1]), n = 0
  while (!solved(level) && n < 200) { const to = nextStep(level); if (!to) break; level = move(level, wayTo(level, to)).level; n++ }
  ok(`the hints solve level ${i + 1}`, solved(level))
  ok(`three stars are within reach in level ${i + 1}`, starsFor(n, PAR[i]) === 3, `${n} moves, par ${PAR[i]}`)
}
const corner = parse('#####\n#$ .#\n# @ #\n#####')
ok('no hint where there is no way', nextStep(corner) === null)
// Asked as the page asks: the thinker hands over one argument more than the question has.
const asked = await makeThinker(() => { throw new Error('no worker here') }, nextStep).ask([parse(LEVELS[2][1]), MOST])
ok('the hint comes through the thinker', same(asked, nextStep(parse(LEVELS[2][1]))) && asked)
ok('no hint on a solved level', nextStep(parse('#####\n#@* #\n#####')) === null)
ok('the search gives up in time', nextStep(parse(LEVELS[19][1]), 500) === null)
ok('crates count one by one', boxAt(room, 3, 2) === 1 && boxAt(room, 1, 1) === -1)

console.log(`${good} checks good, ${bad} wrong`)
process.exit(bad ? 1 : 0)
