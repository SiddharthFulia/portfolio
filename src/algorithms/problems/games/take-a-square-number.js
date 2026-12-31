const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const few = (xs, most = 4) => (xs.length > most ? `${xs.slice(0, most - 1).join(', ')} and so on` : spoken(xs))
const allOf = (xs) => (xs.length > 2 ? 'All of them are' : xs.length > 1 ? 'Both are' : 'That is')
const squaresTo = (n) => { const out = []; for (let side = 1; side * side <= n; side++) out.push(side * side); return out }
const winsOf = (n) => { const wins = []; for (let left = 0; left <= n; left++) wins[left] = squaresTo(left).some((s) => !wins[left - s]); return wins }
// All numbers from 0 to n in rows of five, with names for the rows and columns: 13 stands in row 10, column +3
const cell = (v) => [Math.floor(v / 5), v % 5]
const fives = (n, text) => ({ rows: upTo(Math.floor(n / 5) + 1).map((r) => upTo(5).map((c) => (5 * r + c <= n ? text(5 * r + c) : ''))), top: ['+0', '+1', '+2', '+3', '+4'], left: upTo(Math.floor(n / 5) + 1).map((r) => 5 * r) })
const colours = (wins) => ({ good: upTo(wins.length).filter((v) => wins[v]).map(cell), bad: upTo(wins.length).filter((v) => wins[v] === false).map(cell) })

export default {
  rank: 597,
  title: 'Take a square number of stones',
  also: ['winner square game', 'subtract a square', 'stone game with perfect squares', 'square subtraction game'],
  level: 'medium',
  tags: ['game theory', 'dynamic programming', 'recursion'],
  topics: [],
  about: 'Two players in turn take 1, 4, 9 or another square number from one pile. Who gets the last one, and why does no short rule help?',

  task: [
    'Two tilers share a crate with `tiles` small tiles. They take turns, and in each turn one of them lays a full square on the floor: with 1 tile, with 4, with 9, with 16 and so on. The tiles for it come out of the crate, so the square cannot need more than there are.',
    'Whoever lays the last tile has won, and the other one has to sweep up. Both play as well as possible. Return true if the one who begins wins, otherwise false.',
  ],
  call: {
    name: 'firstLaysLast',
    takes: { tiles: { type: 'int', label: 'Tiles in the crate', min: 1, max: 100000, most: 34 } },
    gives: 'bool',
  },
  examples: [
    { in: { tiles: 13 }, out: true, why: 'The first lays a single tile and leaves 12. Laying 9 or 4 would be wrong: then 4 or 9 are left, and the other one lays them all in one square.' },
    { in: { tiles: 7 }, out: false, why: 'Only squares of 1 and 4 fit. They leave 6 or 3, and from both the second can go down to 2. Then each lays one tile, and the last one is from the second.' },
    { in: { tiles: 27 }, out: true, why: 'The first lays 25 tiles and leaves 2. Then the second can lay only one.' },
  ],
  limits: [
    { is: '1 to 100,000 tiles', so: 'From 100,000 tiles there are 316 different squares to choose from. Nobody can play through all games, but there are only 100,001 different crates.' },
  ],
  hints: [
    'Work out by hand who wins with 0, 1, 2, 3, 4 and 5 tiles. With 0 the one who has to move has lost already.',
    'A crate is won if one square leaves a lost crate to the other. When is it lost?',
    'It is tempting to look for a rule in the first results. Go on until 30 before you trust it.',
  ],
  asks: {
    views: { crate: { type: 'grid', label: 'tiles in the crate', look: 'map' } },
    *steps() {
      // 13 tiles as 9 + 4: a square of three rows and one of two
      const draw = (say, tone) => ({ say, crate: { rows: upTo(3).map(() => ['', '', '', '', '', '']), tone: { gone: [[2, 4], [2, 5], [0, 3], [1, 3], [2, 3]], ...tone } } })
      const nine = upTo(9).map((i) => [Math.floor(i / 3), i % 3]), four = upTo(4).map((i) => [Math.floor(i / 2), 4 + (i % 2)])
      yield draw('13 tiles are in the crate, here drawn as 9 and 4. In a turn you lay a full square: 1, 4 or 9 tiles. 16 would be too many.', { now: [...nine, ...four] })
      yield draw('A strip of 3 tiles is no square, so it is not allowed.', { now: [...nine.slice(3), ...four], bad: nine.slice(0, 3) })
      yield draw('Say the first lays 9. Then 4 are left. That is a full square again, so the second lays it and has won.', { good: nine, pair: four })
      yield draw('With 13 tiles the first can still force the win, but by a different first move. So the answer is true.', { now: [...nine, ...four] })
      yield draw('Whoever finds an empty crate has lost, because the other one has laid the last tile.', { gone: upTo(18).map((i) => [Math.floor(i / 6), i % 6]) })
    },
  },
  cases: [
    { name: 'One tile', in: { tiles: 1 } },
    { name: 'Two tiles', in: { tiles: 2 } },
    { name: 'A full square', in: { tiles: 25 } },
    { name: 'Two equal squares', in: { tiles: 8 } },
    { name: 'Odd and lost', in: { tiles: 17 } },
    { name: 'Even and won', in: { tiles: 26 } },
    { name: 'The pattern of the small ones is wrong', in: { tiles: 30 } },
    { name: 'Lost where nobody expects it', in: { tiles: 34 } },
    { name: 'Lost again', in: { tiles: 39 } },
  ],
  large: [1000, 100000],
  random: (r, n) => ({ tiles: n ? r.int(Math.ceil(n * 0.9), n) : r.int(1, 30) }),
  worst: (n) => ({ tiles: n }),

  approaches: [
    {
      id: 'try-every-square',
      name: 'Try every square to the end',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'The number of calls grows by about a third with each tile. For 13 tiles it is 62, for 30 tiles already 13,032, and for 100 tiles a number with 14 digits.',
      idea: [
        'A crate is **won** if the one who has to move can force the win, and **lost** if not. An empty crate is lost: the last tile was laid by the other one.',
        'For any other crate try the squares 1, 4, 9 and so on, as far as they fit. One square that leaves a lost crate is enough, and this crate is won. If every square leaves a won crate to the other, it is lost.',
        'Whether the smaller crate is won or lost is the same question again. So the function calls itself, until nothing is left.',
      ],
      right: 'Each square makes the crate smaller, so every game ends at 0 tiles, where the mark is certain. All squares that fit are tried. So a crate is called lost only if there really is no good one, and called won only if there is one.',
      use: 'To understand the rule and for small crates. The same crates come up again and again, and nobody remembers what was found.',
      views: { open: { type: 'set', label: 'crates that wait for an answer' }, seen: { type: 'grid', label: 'how often each crate was looked at' } },
      *steps({ tiles }) {
        const seen = Array(tiles + 1).fill(0), known = [], open = [], inside = []
        const draw = (at, say, now) => {
          const tone = colours(known)
          return { at, say, vars: { calls: seen.reduce((a, b) => a + b, 0) }, open: { cells: open.slice(-16), tone: { now: open.slice(-1) } }, seen: { ...fives(tiles, (v) => seen[v] || ''), tone: { ...tone, now: now === undefined ? [] : [cell(now)] } } }
        }
        let down = true
        function* visit(left) {
          if (known[left] !== undefined) {
            inside[left].forEach((n, v) => { seen[v] += n })
            const calls = inside[left].reduce((a, b) => a + b, 0)
            open.push(left)
            yield draw(left ? ['try', known[left] ? 'won' : 'lost'] : 'empty', calls === 1 ? '0 tiles again. That is lost, as we know.' : `${left} ${left === 1 ? 'tile comes' : 'tiles come'} up again and ${left === 1 ? 'is' : 'are'} ${known[left] ? 'won' : 'lost'}, as before. But nobody has written it down, so the program looks at ${calls} crates once more.`, left)
            open.pop()
            return known[left]
          }
          const before = [...seen]
          seen[left]++
          open.push(left)
          if (!left) {
            if (tiles && down) { down = false; yield draw('try', `To answer for ${tiles} we ask what happens after a square of 1. That leads down to 0, and all of these crates wait.${open.length > 16 ? ' Here you see the last 16.' : ''}`) }
            known[0] = false
            yield draw('empty', '0 tiles: nothing can be laid. The other one has laid the last tile, so 0 is lost for the one who has to move.', 0)
          } else {
            let good = 0
            const squares = squaresTo(left)
            for (const s of squares) if (!(yield* visit(left - s))) { good = s; break }
            known[left] = good > 0
            yield draw(good ? 'won' : 'lost', good
              ? `${left}: lay ${good}, and ${left - good} ${left - good === 1 ? 'is' : 'are'} left. That is lost for the other one, so ${left} is won.`
              : `${left}: the ${squares.length > 1 ? 'squares' : 'square'} ${few(squares)} ${squares.length > 1 ? 'leave' : 'leaves'} ${few(squares.map((s) => left - s))}. ${allOf(squares)} won for the other one, so ${left} is lost.`, left)
          }
          open.pop()
          inside[left] = seen.map((n, v) => n - before[v])
          return known[left]
        }
        yield draw('begin', `Can the one who begins win with ${tiles} ${tiles === 1 ? 'tile' : 'tiles'}? Try each square, the small ones first. In the table row ${5 * Math.floor(tiles / 5)} and column +${tiles % 5} stand for ${tiles}.`)
        yield* visit(tiles)
        yield draw('begin', `${tiles} is ${known[tiles] ? 'won' : 'lost'}, so return ${known[tiles]}. ${seen.reduce((a, b) => a + b, 0)} crates were looked at, but there are only ${tiles + 1} different ones.`)
        return known[tiles]
      },
      code: {
        python: `
def first_lays_last(tiles):
    def won(left):
        if left == 0:
            return False                               #@ empty
        side = 1
        while side * side <= left:                     #@ try
            if not won(left - side * side):
                return True                            #@ won
            side += 1
        return False                                   #@ lost

    return won(tiles)                                  #@ begin
`,
        js: `
function firstLaysLast(tiles) {
  function won(left) {
    if (left === 0) return false;                      //@ empty
    for (let side = 1; side * side <= left; side++) {  //@ try
      if (!won(left - side * side)) return true;       //@ won
    }
    return false;                                      //@ lost
  }

  return won(tiles);                                   //@ begin
}
`,
        java: `
class Solution {
  static boolean firstLaysLast(int tiles) {
    return won(tiles);                                 //@ begin
  }

  static boolean won(int left) {
    if (left == 0) return false;                       //@ empty
    for (int side = 1; side * side <= left; side++) {  //@ try
      if (!won(left - side * side)) return true;       //@ won
    }
    return false;                                      //@ lost
  }
}
`,
        cpp: `
bool won(int left) {
  if (left == 0) return false;                         //@ empty
  for (int side = 1; side * side <= left; side++) {    //@ try
    if (!won(left - side * side)) return true;         //@ won
  }
  return false;                                        //@ lost
}

bool firstLaysLast(int tiles) {
  return won(tiles);                                   //@ begin
}
`,
      },
    },
    {
      id: 'mark-every-crate',
      name: 'Mark every crate, the small ones first',
      time: 'O(n√n)', space: 'O(n)',
      cost: 'n is the number of tiles. Each crate up to n gets its mark once, and for that at most √n squares are tried.',
      idea: [
        'Write the marks into a list, from 0 upwards. A square leads to a smaller crate, so all marks that are needed stand there already.',
        'For each crate look back by 1, 4, 9 and so on. If one of these marks is lost, this crate is won. If all are won, or if there is none, it is lost.',
        'Look at the finished list in rows of five. The lost ones fill two columns, and a rule seems to be in sight. It holds up to 24. But 25 is a square itself and therefore won, and from then on nothing fits any more.',
      ],
      right: 'It is the same rule as before, applied once to each crate. Because the crates are taken in rising order, no mark is read before it is written. The columns of five play no part in the program: it works out each mark and does not trust the pattern.',
      use: 'The standard way for a game with one pile and any list of allowed moves. It also tells you which square to lay: one that leads to a lost crate.',
      views: { wins: { type: 'grid', label: 'tiles in the crate. Green: won, red: lost' } },
      *steps({ tiles }) {
        const all = winsOf(tiles), wins = [false]
        const draw = (at, say, left, look = [], arrows = []) => ({ at, say, vars: { left: left ?? tiles }, wins: { rows: fives(tiles, (v) => v).rows, tone: { ...colours(wins), pair: look.map(cell), now: left === undefined ? [] : [cell(left)] }, arrows: arrows.map(([a, b]) => [cell(a), cell(b)]) } })
        yield draw('begin', 'Each field is a crate with so many tiles. We mark it for the player who has to move. 0 is lost, because the other one has laid the last tile.', 0)
        for (let left = 1; left <= tiles; left++) {
          const squares = squaresTo(left), good = squares.find((s) => !all[left - s])
          wins[left] = all[left]
          yield draw(good ? ['look', 'won'] : 'look', good
            ? `${left}: a square of ${good} leads to ${left - good}, and that is lost for the other one. So ${left} is won.`
            : `${left}: ${squares.length > 1 ? `the squares ${few(squares)} lead` : 'a square of 1 leads'} to ${few(squares.map((s) => left - s))}. ${allOf(squares)} won for the other one. So ${left} is lost.`, left, good ? [] : squares.map((s) => left - s), good ? [[left, left - good]] : [])
        }
        const lost = upTo(tiles + 1).filter((v) => !all[v])
        yield draw('end', `${tiles} is ${all[tiles] ? 'won' : 'lost'}, so return ${all[tiles]}. ${tiles < 5 ? '' : tiles < 25 ? `Lost are ${spoken(lost)}: two columns, but only up to 24. Beyond that this is no rule.` : 'Up to 24 the lost ones fill two columns. From 25 on, a square itself, that is over.'}`.trim())
        return all[tiles]
      },
      code: {
        python: `
def first_lays_last(tiles):
    wins = [False] * (tiles + 1)                       #@ begin
    for left in range(1, tiles + 1):
        side = 1
        while side * side <= left:
            if not wins[left - side * side]:           #@ look
                wins[left] = True                      #@ won
                break
            side += 1
    return wins[tiles]                                 #@ end
`,
        js: `
function firstLaysLast(tiles) {
  const wins = Array(tiles + 1).fill(false);           //@ begin
  for (let left = 1; left <= tiles; left++) {
    for (let side = 1; side * side <= left; side++) {
      if (!wins[left - side * side]) {                 //@ look
        wins[left] = true;                             //@ won
        break;
      }
    }
  }
  return wins[tiles];                                  //@ end
}
`,
        java: `
class Solution {
  static boolean firstLaysLast(int tiles) {
    boolean[] wins = new boolean[tiles + 1];           //@ begin
    for (int left = 1; left <= tiles; left++) {
      for (int side = 1; side * side <= left; side++) {
        if (!wins[left - side * side]) {               //@ look
          wins[left] = true;                           //@ won
          break;
        }
      }
    }
    return wins[tiles];                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool firstLaysLast(int tiles) {
  vector<bool> wins(tiles + 1, false);                 //@ begin
  for (int left = 1; left <= tiles; left++) {
    for (int side = 1; side * side <= left; side++) {
      if (!wins[left - side * side]) {                 //@ look
        wins[left] = true;                             //@ won
        break;
      }
    }
  }
  return wins[tiles];                                  //@ end
}
`,
      },
    },
    {
      id: 'only-lost-crates-pass-it-on',
      name: 'Let only the lost crates pass on a mark',
      time: 'O(n + v√n)', space: 'O(n)',
      cost: 'v is the number of lost crates up to n, and only they go through the squares. There are few of them: 2,781 among the crates up to 100,000.',
      idea: [
        'Turn the question round. Do not ask each crate whether it can reach a lost one. Let each **lost** crate tell those that can reach it.',
        'Say 2 is lost. Then the crates with one square more, 3, 6, 11, 18 and so on, are won: from each of them one move leads to 2.',
        'Go up from 0. If a crate carries no mark when you come to it, no lost crate can be reached from there. So it is lost itself and passes on its marks. If it is marked won, there is nothing to do.',
      ],
      right: 'A crate is won exactly if a square leads to a lost one, and that lost one is smaller. So it was visited before and has set the mark. If no mark is there, there is no such square, and the crate is lost. That is the same rule, only written from the other end.',
      use: 'When few positions are lost, as here. Then nearly all of the work falls away, because a won crate never has to look at the squares.',
      views: { wins: { type: 'grid', label: 'tiles in the crate. Green: won, red: lost' } },
      *steps({ tiles }) {
        const wins = []
        const draw = (at, say, left, arrows = [], fresh = []) => ({ at, say, vars: { left: left ?? (wins.length ? tiles : 0) }, wins: { rows: fives(tiles, (v) => v).rows, tone: { ...colours(wins), pair: fresh.map(cell), now: left === undefined ? [] : [cell(left)] }, arrows: arrows.map(([a, b]) => [cell(a), cell(b)]) } })
        yield draw('begin', 'No crate carries a mark yet. We go up from 0. A crate without a mark when we come to it is lost, and it tells all those that can reach it.')
        let passed = []
        for (let left = 0; left <= tiles; left++) {
          if (wins[left]) { passed.push(left); continue }
          wins[left] = false
          const to = squaresTo(tiles - left).map((s) => left + s), fresh = to.filter((v) => !wins[v])
          for (const v of to) wins[v] = true
          const skipped = passed.length ? `${few(passed)} ${passed.length > 1 ? 'have' : 'has'} a mark already. ` : ''
          passed = []
          yield draw(to.length ? ['lost', 'mark'] : 'lost', left
            ? `${skipped}${left} has none: no square leads to a lost crate, so ${left} is lost. ${to.length ? `That makes ${few(to)} won, because one square leads from ${to.length > 1 ? 'them' : 'it'} to ${left}.` : 'No larger crate is left to mark.'}`
            : `0 tiles: lost, because the other one laid the last tile. One square leads there from ${few(to)}, so ${to.length > 1 ? 'these crates are' : 'this crate is'} won.`, left, to.map((v) => [left, v]), fresh)
        }
        const lost = upTo(tiles + 1).filter((v) => !wins[v])
        yield draw('end', `${tiles} is ${wins[tiles] ? 'won' : 'lost'}, so return ${wins[tiles]}. Only the ${lost.length} lost crates had to go through the squares, out of ${tiles + 1}.`)
        return wins[tiles]
      },
      code: {
        python: `
def first_lays_last(tiles):
    wins = [False] * (tiles + 1)                       #@ begin
    for left in range(tiles + 1):
        if wins[left]:
            continue
        side = 1                                       #@ lost
        while left + side * side <= tiles:
            wins[left + side * side] = True            #@ mark
            side += 1
    return wins[tiles]                                 #@ end
`,
        js: `
function firstLaysLast(tiles) {
  const wins = Array(tiles + 1).fill(false);           //@ begin
  for (let left = 0; left <= tiles; left++) {
    if (wins[left]) continue;
    let side = 1;                                      //@ lost
    while (left + side * side <= tiles) {
      wins[left + side * side] = true;                 //@ mark
      side++;
    }
  }
  return wins[tiles];                                  //@ end
}
`,
        java: `
class Solution {
  static boolean firstLaysLast(int tiles) {
    boolean[] wins = new boolean[tiles + 1];           //@ begin
    for (int left = 0; left <= tiles; left++) {
      if (wins[left]) continue;
      int side = 1;                                    //@ lost
      while (left + side * side <= tiles) {
        wins[left + side * side] = true;               //@ mark
        side++;
      }
    }
    return wins[tiles];                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool firstLaysLast(int tiles) {
  vector<bool> wins(tiles + 1, false);                 //@ begin
  for (int left = 0; left <= tiles; left++) {
    if (wins[left]) continue;
    int side = 1;                                      //@ lost
    while (left + side * side <= tiles) {
      wins[left + side * side] = true;                 //@ mark
      side++;
    }
  }
  return wins[tiles];                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets both lay the largest square every time',
      js: `
function firstLaysLast(tiles) {
  let moves = 0;
  while (tiles > 0) {
    const side = Math.floor(Math.sqrt(tiles));
    tiles -= side * side;
    moves++;
  }
  return moves % 2 === 1;
}
`,
    },
    {
      name: 'Trusts the pattern of the first 25 crates',
      js: `
function firstLaysLast(tiles) {
  return tiles % 5 !== 0 && tiles % 5 !== 2;
}
`,
    },
    {
      name: 'Looks only at whether the number of tiles is odd',
      js: `
function firstLaysLast(tiles) {
  return tiles % 2 === 1;
}
`,
    },
    {
      name: 'Thinks that only a full square wins',
      js: `
function firstLaysLast(tiles) {
  return Number.isInteger(Math.sqrt(tiles));
}
`,
    },
  ],
  mistakes: [
    { title: 'Always laying the largest square', text: 'It feels strong, but it only counts what you leave. With 13 tiles a square of 9 leaves 4, and the other one takes them all. With 8 a square of 4 leaves 4 more. In both cases a single tile is the right move.', wrong: 'Lets both lay the largest square every time', shows: { tiles: 8 } },
    { title: 'Making a rule out of a pattern', text: 'The lost crates 0, 2, 5, 7, 10, 12, 15, 17, 20, 22 look like a rule for remainders by 5. But 25 and 27 are won, 30 too, and 34 is lost. A pattern in a table is a question, not a proof. As long as nobody can say why it holds, work out every crate.', wrong: 'Trusts the pattern of the first 25 crates', shows: { tiles: 27 } },
    { title: 'Counting odd and even', text: 'If only single tiles were allowed, odd and even would decide. A square of 4 changes that: it takes away an even number in one turn, so the number of turns is no longer fixed.', wrong: 'Looks only at whether the number of tiles is odd', shows: { tiles: 5 } },
    { title: 'Looking for the win in one move only', text: 'With 3 tiles no square takes them all. Still the first wins: one tile is laid, and the other one stands before 2, where only one tile can be laid.', wrong: 'Thinks that only a full square wins', shows: { tiles: 3 } },
  ],
  questions: [
    { q: 'Is there a formula for the lost numbers?', a: 'None is known. The list 0, 2, 5, 7, 10, 12, 15, 17, 20, 22, 34, 39, 44, 52 … has been studied for a long time, and it has to be worked out number by number.' },
    { q: 'Do the lost numbers ever stop?', a: 'No. Say M were the largest one. Then look at (M + 2)² − 1, which is one below a square. The largest square that fits is (M + 1)². It leaves 2M + 2, which is more than M, and smaller squares leave even more. So no move reaches a lost number, and this one is lost as well, although it is larger than M.' },
    { q: 'Why is 25 the end of the pattern?', a: 'Because 25 is a square and a multiple of 5 at the same time. By the pattern it should be lost, but one move empties the crate. Then 27, 30 and 32 are won too, because 25 tiles lead from them to 2, 5 and 7.' },
    { q: 'How do I find the winning move?', a: 'Go through the squares that fit and take one that leaves a lost crate. With 13 tiles that is only the square of 1, because 12 is lost, while 4 and 9 are won for the other one.' },
    { q: 'What if there are several crates?', a: 'Then won and lost is not enough. Give each crate a number, the smallest one that no square leads to, and put these numbers together with XOR. If the result is 0, the one who has to move loses.' },
  ],
  related: ['take-one-to-k-stones', 'fewest-square-numbers'],
}
