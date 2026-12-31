// node scripts/test-sokoban.mjs [positions]: the rules of Sokoban without a picture,
// and that every level can be solved: by the hint alone, from its start and from
// `positions` places reached by random steps in each level (10 if not said).
import { TURN, WAYS, boxAt, decode, encode, fault, isPlace, isWall, move, parse, solved, starsFor, turned, walkTo } from '../src/pages/arcade/sokoban/engine.js'
import { LEVELS, PAR } from '../src/pages/arcade/sokoban/levels.js'
import help, { makeGuide } from '../src/pages/arcade/sokoban/hint.js'
import findWay from '../src/pages/arcade/sokoban/solver.js'
import makeThinker from '../src/components/arcade/thinker.js'

let good = 0, bad = 0
const ok = (what, yes, more = '') => { if (yes) good++; else { bad++; console.log('WRONG', what, more) } }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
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
ok('after too many hints two at most', starsFor(30, 40, true) === 2 && starsFor(44, 40, true) === 2 && starsFor(45, 40, true) === 1)
ok('what is wrong with a level', /worker/.test(fault(parse('#$.#'))) && /crate/.test(fault(parse('#@ #'))) && /1 place, 2 crates/.test(fault(parse('#@$$.#'))) && fault(parse('#@$.#')) === null)
ok('a broken link is no level', decode('%%%') === null)

// Played as the page plays it: one hint after the other, each step taken.
const follow = (level, past = []) => {
  const guide = makeGuide(move)
  let n = 0
  for (; !solved(level) && n < 400; n++) {
    let way = guide.next(level)
    if (!way) {
      const got = help(level, past)
      if (!got.steps) return { ...got, n }
      guide.learn(level, got.steps); way = got.steps[0]
    }
    past = [...past, level]; level = move(level, way).level
  }
  return { done: solved(level), n }
}
const steps = LEVELS.map(([name, text], i) => {
  const { done, n } = follow(parse(text))
  ok(`the hints alone solve level ${i + 1}`, done, name)
  ok(`three stars are within reach in level ${i + 1}`, done && starsFor(n, PAR[i]) === 3, `${n} moves, par ${PAR[i]}`)
  return n
})
console.log('moves with the hints alone, level 1 to 20:', steps.join(' '))

// From anywhere: the hints finish it, or it is lost, and then it says how many steps back it was not.
const many = Number(process.argv[2] ?? 10), sum = { solved: 0, lost: 0, open: 0 }
for (const [i, [, text]] of LEVELS.entries()) for (let k = 0; k < many; k++) {
  const past = []
  let level = parse(text)
  for (let n = [6, 15, 40, 120][k % 4]; n; n--) { const got = move(level, Object.keys(WAYS)[Math.floor(any() * 4)]); if (got && !solved(got.level)) { past.push(level); level = got.level } }
  const { done, lost, back } = follow(level, past)
  if (done) sum.solved++
  else if (lost) {
    sum.lost++
    ok(`level ${i + 1}: so many steps back it can be solved`, back && walk(past.at(-back), findWay(past.at(-back)).steps ?? []).boxes.every(([x, y]) => isPlace(level, x, y)), back)
    ok(`level ${i + 1}: and one step less is not enough`, back === 1 || !findWay(past.at(1 - back), 1).steps, back)
    // Small rooms can be searched to the end, step by step, without any clever rule.
    if (i < 3) ok(`level ${i + 1}: lost is lost`, findWay(level, 1e7).lost)
  } else { sum.open++; console.log(`     level ${i + 1}: no answer in time from ${JSON.stringify(level.boxes)}, worker ${level.player}`) }
}
console.log(`${many * LEVELS.length} positions after random steps: ${sum.solved} finished by the hints alone, ${sum.lost} lost and told so, ${sum.open} without an answer`)
ok('hardly ever without an answer', sum.open <= many * LEVELS.length / 100, sum.open)

const corner = parse('#####\n#$ .#\n# @ #\n#####')
ok('no way out of a corner', same(help(corner, []), { steps: null, lost: true }))
ok('more crates than places', findWay(parse('#######\n#@$ $.#\n#     #\n#######')).lost)
ok('a crate on its place may be stuck there', findWay(parse('#######\n#*  $.#\n#  @  #\n#######')).steps)
// Asked as the page asks: the thinker hands over one argument more than the question has.
const asked = await makeThinker(() => { throw new Error('no worker here') }, help).ask([parse(LEVELS[2][1]), []])
ok('the hint comes through the thinker', asked.steps && same(asked, help(parse(LEVELS[2][1]), [])))
ok('no steps on a solved level', same(findWay(parse('#####\n#@* #\n#####')).steps, []))
ok('crates count one by one', boxAt(room, 3, 2) === 1 && boxAt(room, 1, 1) === -1)

console.log(`${good} checks good, ${bad} wrong`)
process.exit(bad ? 1 : 0)
