const letter = (p) => String.fromCharCode(65 + p)
const cellsOf = (piece) => piece.split('/').flatMap((row, r) => [...row].flatMap((x, c) => (x === '#' ? [[r, c]] : [])))
const textOf = (cells) => {
  const top = Math.min(...cells.map(([r]) => r)), left = Math.min(...cells.map(([, c]) => c)), rows = []
  for (const [r, c] of cells) (rows[r - top] ??= [])[c - left] = '#'
  const width = Math.max(...rows.map((row) => row.length))
  return rows.map((row) => Array.from({ length: width }, (_, c) => row[c] ?? '.').join('')).join('/')
}
// Every place of a piece in the box, as a list of cell numbers
function spotsOf(piece, height, width) {
  const found = new Map()
  let cells = cellsOf(piece)
  for (let turn = 0; turn < 8; turn++) {
    cells = cells.map(([r, c]) => [c, -r])
    if (turn === 4) cells = cells.map(([r, c]) => [r, -c])
    const top = Math.min(...cells.map(([r]) => r)), left = Math.min(...cells.map(([, c]) => c))
    for (let down = 0; down < height; down++) for (let right = 0; right < width; right++) {
      const spot = cells.map(([r, c]) => [r - top + down, c - left + right])
      if (spot.some(([r, c]) => r >= height || c >= width)) continue
      const numbers = spot.map(([r, c]) => r * width + c).sort((a, b) => a - b)
      found.set(numbers.join(), numbers)
    }
  }
  return [...found.values()]
}
const connected = (piece) => {
  const cells = cellsOf(piece), seen = new Set([0]), queue = [0]
  for (const i of queue) cells.forEach(([r, c], k) => { if (!seen.has(k) && Math.abs(r - cells[i][0]) + Math.abs(c - cells[i][1]) === 1) { seen.add(k); queue.push(k) } })
  return seen.size === cells.length
}
const sizeOf = (pieces) => pieces.reduce((sum, piece) => sum + cellsOf(piece).length, 0)
function packed(rows, { height, width, pieces }) {
  if (!Array.isArray(rows) || rows.length !== height || rows.some((row) => typeof row !== 'string' || row.length !== width)) return false
  const all = rows.join('')
  return sizeOf(pieces) === height * width && pieces.every((piece, p) => {
    const mine = [...all].flatMap((x, i) => (x === letter(p) ? [i] : [])).join()
    return spotsOf(piece, height, width).some((spot) => spot.join() === mine)
  })
}
// Cuts a box into pieces that hang together
function cut(r, height, width, big) {
  const owner = Array(height * width).fill(-1), pieces = []
  for (let i = 0; i < owner.length; i++) {
    if (owner[i] >= 0) continue
    const mine = [i], size = r.int(2, big)
    owner[i] = pieces.length
    while (mine.length < size) {
      const free = mine.flatMap((c) => [[c - width, true], [c + width, true], [c - 1, c % width > 0], [c + 1, c % width < width - 1]]).filter(([c, ok]) => ok && owner[c] === -1).map(([c]) => c)
      if (!free.length) break
      const c = r.pick(free)
      owner[c] = pieces.length
      mine.push(c)
    }
    pieces.push(mine.map((c) => [Math.floor(c / width), c % width]))
  }
  return pieces.map((cells) => {
    let turned = cells
    for (let k = r.int(0, 3); k > 0; k--) turned = turned.map(([a, b]) => [b, -a])
    return textOf(r.chance(0.5) ? turned.map(([a, b]) => [a, -b]) : turned)
  })
}
function small(r) {
  for (;;) {
    const height = r.int(1, 4), width = r.int(2, 4), pieces = r.shuffle(cut(r, height, width, 5))
    if (pieces.length > 6) continue
    const dice = r.int(1, 10)
    if (dice === 1 && pieces.length > 1) pieces.pop()
    if (dice === 2 && pieces.length < 6) pieces.push(r.pick(['#', '##', '#./##']))
    if (dice === 3 || dice === 4) pieces[0] = r.pick(['#', '##', '###', '##/#.', '##/##', '##./.##', '####', '###/.#.'].filter((p) => cellsOf(p).length === cellsOf(pieces[0]).length).concat(pieces[0]))
    return { height, width, pieces }
  }
}
// A solution for the wrong answers below, with one thing changed in each
const SOLVER = `
function packBox(height, width, pieces) {
  const area = height * width, board = Array(area).fill('.'), used = pieces.map(() => false);
  if (pieces.join('').split('#').length - 1 !== area) return [];
  const forms = pieces.map((piece) => {
    const all = [];
    let cells = piece.split('/').flatMap((row, r) => [...row].flatMap((x, c) => (x === '#' ? [[r, c]] : [])));
    for (let turn = 0; turn < 8; turn++) {
      const top = Math.min(...cells.map((x) => x[0])), left = Math.min(...cells.map((x) => x[1]));
      cells = cells.map(([r, c]) => [r - top, c - left]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      all.push(cells);
      cells = cells.map(([r, c]) => (turn === 3 ? [r, -c] : [c, -r]));
    }
    return all;
  });
  function fill(from) {
    const cell = board.indexOf('.', from), row = Math.floor(cell / width), column = cell % width;
    if (cell < 0) return true;
    for (let p = 0; p < pieces.length; p++) {
      if (used[p]) continue;
      for (const form of forms[p]) {
        const shift = column - form[0][1];
        const spot = form.map(([r, c]) => [row + r, shift + c]);
        if (spot.some(([r, c]) => r >= height || c < 0 || c >= width || board[r * width + c] !== '.')) continue;
        for (const [r, c] of spot) board[r * width + c] = String.fromCharCode(65 + p);
        used[p] = true;
        if (fill(0)) return true;
        for (const [r, c] of spot) board[r * width + c] = '.';
        used[p] = false;
      }
    }
    return false;
  }
  if (!fill(0)) return [];
  return Array.from({ length: height }, (_, r) => board.slice(r * width, (r + 1) * width).join(''));
}
`
const BOX = { type: 'grid', look: 'map', label: 'the box' }
const PIECES = { type: 'grid', look: 'map', label: 'the pieces as they came' }
const boxRows = (height, width, board) => Array.from({ length: height }, (_, r) => Array.from({ length: width }, (__, c) => board[r * width + c] || '.'))
// The pieces side by side, three in a line
function shelf(pieces, now, used) {
  const rows = [], tone = { now: [], kept: [], gone: [] }
  for (let i = 0; i < pieces.length; i += 3) {
    const group = pieces.slice(i, i + 3).map((piece) => piece.split('/')), high = Math.max(...group.map((p) => p.length)), top = rows.length
    for (let r = 0; r < high; r++) rows.push([])
    group.forEach((piece, k) => {
      for (let r = 0; r < high; r++) {
        if (k) { tone.gone.push([top + r, rows[top + r].length]); rows[top + r].push('.') }
        for (let c = 0; c < piece[0].length; c++) {
          const mine = piece[r]?.[c] === '#', p = i + k, at = [top + r, rows[top + r].length]
          rows[top + r].push(mine ? letter(p) : '.')
          if (!mine) tone.gone.push(at)
          else if (now.includes(p)) tone.now.push(at)
          else if (used.includes(p)) tone.kept.push(at)
        }
      }
    })
  }
  return { rows, tone }
}
const HEAD = 15
// Long searches are shown from the beginning and then from the end on.
function* shortened(events, draw) {
  const last = events.length - 1, cutAt = events.length > HEAD + 6 ? HEAD : events.length
  for (let i = 0; i < cutAt; i++) yield draw(events[i])
  if (cutAt < events.length) yield draw({ ...events[last], skipped: last - cutAt })
}
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

export default {
  rank: 18011,
  title: 'Lay the pieces into the box',
  known: ['polyomino packing'],
  also: ['pentomino solver', 'fit shapes into a rectangle', 'tiling puzzle'],
  level: 'hard',
  sections: ['matrices'],
  parts: { backtracking: 'word-search-and-mazes', matrices: 'rotate-and-transform' },
  tags: ['backtracking', 'matrix', 'recursion'],
  topics: [],
  about: 'Wooden pieces, turned and mirrored as you like, have to fill a flat box without a gap. Find one way, or say that there is none.',

  task: [
    'A wooden puzzle comes back to the toy library with all its pieces loose. To check that nothing is missing, all of them have to go into their flat box again: `height` rows of `width` cells, filled without a gap and without one piece on top of another.',
    'A piece is given as a text with its rows from top to bottom and `/` between them. `#` is wood and `.` is a hole, so `##/#.` is a corner of three cells. Each piece hangs together, is used exactly once, and may be turned and mirrored.',
    'Return the filled box as `height` texts, with `A` for the cells of the first piece in the list, `B` for the second and so on. Every right filling is accepted. If there is none, return an empty list.',
  ],
  call: {
    name: 'packBox',
    takes: {
      height: { type: 'int', label: 'Rows of the box', min: 1, max: 6, most: 4 },
      width: { type: 'int', label: 'Columns of the box', min: 1, max: 6, most: 5 },
      pieces: { type: 'string[]', label: 'Pieces', least: 1, upTo: 9, most: 6 },
    },
    gives: 'string[]',
    valid({ pieces }) {
      for (const piece of pieces) {
        if (!/^[#./]+$/.test(piece)) return 'A piece is written with #, . and / between its rows.'
        const rows = piece.split('/')
        if (rows.some((row) => !row.length || row.length !== rows[0].length)) return `All rows of a piece have the same length, and ${piece} has rows of different lengths.`
        const size = cellsOf(piece).length
        if (size < 1 || size > 5) return 'A piece has 1 to 5 cells of wood.'
        if (!rows.every((row) => row.includes('#')) || !rows[0].split('').every((_, c) => rows.some((row) => row[c] === '#'))) return `${piece} has an empty row or column at its edge.`
        if (!connected(piece)) return `The cells of ${piece} do not hang together.`
      }
    },
  },
  same: (got, want, input) => (want.length === 0 ? Array.isArray(got) && got.length === 0 : packed(got, input)),
  examples: [
    { in: { height: 4, width: 4, pieces: ['#/#/#', '###', '.##/.#./##.', '.##/###'] }, out: ['AAAB', 'DCCB', 'DDCB', 'DDCC'], why: 'A and B are turned by a quarter, C is mirrored, D is turned. All 16 cells are covered.' },
    { in: { height: 2, width: 4, pieces: ['##./.##', '.##/##.'] }, out: [], why: 'The number of cells is right. But wherever one of the two lies, it leaves a cell in a corner that the other cannot fill alone.' },
    { in: { height: 1, width: 3, pieces: ['##'] }, out: [], why: 'The piece fits, but one cell of the box stays empty.' },
  ],
  limits: [
    { is: 'A box of up to 6 by 6 cells, up to 9 pieces', so: 'A piece of five cells can lie in well over a hundred places. Nine of them, tried one after the other, are too many combinations.' },
    { is: 'Pieces of 1 to 5 cells', so: 'Turning and mirroring gives at most eight forms. Some pieces look the same after a turn, so count each form once.', met: ({ pieces }) => pieces.some((piece) => cellsOf(piece).length === 1) && pieces.some((piece) => cellsOf(piece).length === 5) },
  ],
  hints: [
    'Write down all places a piece can have in the empty box, turned and mirrored. Then you only need to compare cells.',
    'Look at the empty cell furthest up, and there at the one furthest left. What do you know about it?',
    'Some piece has to cover that cell, and it has to do so with its own first cell. How many places are left to try now?',
  ],
  asks: {
    views: { box: BOX, pieces: PIECES },
    *steps({ height, width, pieces }) {
      const draw = (say, board, now = [], tone = {}) => ({ say, box: { rows: boxRows(height, width, [...board].map((x) => (x === '.' ? '' : x))), tone }, pieces: shelf(pieces, now, [...new Set(board)].filter((x) => x !== '.').map((x) => x.charCodeAt(0) - 65)) })
      yield draw('An empty box of 4 by 4 cells and four pieces. Together they have 3 + 3 + 5 + 5 = 16 cells, so none is missing.', '')
      yield draw('Pieces may be turned. A came upright and now lies flat.', 'AAA', [0], { now: [[0, 0], [0, 1], [0, 2]] })
      yield draw('B is the same piece as A. It can stand in the last column.', 'AAAB...B...B....', [1], { now: [[0, 3], [1, 3], [2, 3]] })
      yield draw('If D lies like this, the cell on its left is cut off. No piece has a single cell, so this gap stays.', 'AAAB.DDBDDDB....', [3], { bad: [[1, 0]] })
      yield draw('With C turned over to its other side and D turned by a quarter, everything is covered.', 'AAABDCCBDDCBDDCC', [2, 3], { good: Array.from({ length: 16 }, (_, i) => [i >> 2, i % 4]) })
      yield draw('Return the rows of the box: AAAB, DCCB, DDCB, DDCC. Another right filling is just as good.', 'AAABDCCBDDCBDDCC')
    },
  },
  hidden: [
    { name: 'One cell', in: { height: 1, width: 1, pieces: ['#'] }, breaks: 'Anything that needs a second piece or a second row. The box is full with A alone.' },
    { name: 'A long piece in a low box', in: { height: 1, width: 5, pieces: ['#/#/#/#/#'] }, breaks: 'Laying pieces down only as they are written. This one comes upright and has to be turned.', catches: ['Never turns a piece'] },
    { name: 'The other side up', in: { height: 3, width: 3, pieces: ['##/##/#.', '..#/###'] }, breaks: 'Stopping after four quarter turns. Here one of the two has to be turned over to its other side.', catches: ['Turns pieces but never mirrors them'] },
    { name: 'Turned over, three pieces', in: { height: 3, width: 4, pieces: ['##', '...#/####', '.#/##/.#/.#'] }, breaks: 'Mirroring after you have given up. The forms of both sides belong to the list from the beginning.', catches: ['Turns pieces but never mirrors them'] },
    { name: 'The first choice is wrong', in: { height: 2, width: 3, pieces: ['#', '#/#', '#./##'] }, breaks: 'Leaving a piece where it fits first. With A and B side by side in the upper row, the corner C finds no place.', catches: ['Never takes a piece back'] },
    { name: 'A hole in the corner', in: { height: 3, width: 4, pieces: ['.##/###', '.#/##/.#', '##/#.'] }, breaks: 'Laying the frame of a piece on the empty cell. A and B begin with a hole, and their wood would miss this cell.', catches: ['Puts the corner of the frame on the empty cell'] },
    { name: 'Holes in every frame', in: { height: 4, width: 4, pieces: ['.#/##', '###/.#.', '##/##/.#', '.#/##/.#'] }, breaks: 'Moving a piece down instead of to the left when its first row begins with a hole. The empty cell would stay empty.', catches: ['Puts the corner of the frame on the empty cell'] },
    { name: 'Two alike and a hook', in: { height: 4, width: 3, pieces: ['###/.#.', '.#/.#/##', '###/.#.'] }, breaks: 'Striking out both twins when one of them is used. A and C are equal, and both have to lie in the box.', catches: ['Puts the corner of the frame on the empty cell'] },
    { name: 'One cell too many', in: { height: 2, width: 3, pieces: ['##/##', '##', '#'] }, breaks: 'Stopping as soon as the box is full. Then the single cell is still on the table, but every piece has to be used.', catches: ['Forgets the pieces that are left over'] },
    { name: 'A whole piece too many', in: { height: 2, width: 4, pieces: ['####', '####', '#./##'] }, breaks: 'Returning the full box without a look at the table. C is left over, so there is no filling with all three.', catches: ['Forgets the pieces that are left over'] },
    { name: 'One cell too few', in: { height: 2, width: 3, pieces: ['##/##', '#'] }, breaks: 'Stopping as soon as all pieces lie in the box. One cell is still empty.', catches: ['Accepts a box with a gap'] },
    { name: 'One piece twice would do', in: { height: 2, width: 3, pieces: ['#./##', '###'] }, breaks: 'Not marking a piece as used. Two corners would fill this box, but there is only one of them.', catches: ['Uses a piece more than once'] },
    { name: 'Nine pieces, six by six', make: () => ({ height: 6, width: 6, pieces: ['#', '#/#', '#/#/#', '##/##/#.', '##/#./##', '.#/##/.#/.#', '.#./###/.#.', '..#/.##/##.', '#./##/##'] }), breaks: 'Losing the way in the largest box. A filling exists, but many boxes are nearly full before one of them works out.' },
    { name: 'Nine equal pieces', make: () => ({ height: 6, width: 6, pieces: Array(9).fill('##/#./#.') }), want: () => [], breaks: 'Trying equal pieces one after the other. They cannot fill the box, and every dead end comes up again with other letters.', catches: ['piece-by-piece'] },
    { name: 'Nine pieces that never fit', make: () => ({ height: 6, width: 6, pieces: ['##', '##/##', '#/#/#/#', '.#./###/.#.', '###/..#', '#./#./##', '###/..#', '###/##.', '.##/##.'] }), want: () => [], breaks: 'Noticing too late that a cell cannot be covered any more. Only when all tries have failed is it certain that there is no way.', catches: ['piece-by-piece'] },
  ],
  random: (r) => small(r),

  approaches: [
    {
      id: 'piece-by-piece',
      name: 'One piece after the other',
      time: 'O((8a)ᵖ)', space: 'O(a · p)', growth: false,
      cost: 'A box with a cells offers each of the p pieces up to 8a places. Trying them in all combinations multiplies these numbers.',
      idea: [
        'First write down where each piece can lie in the empty box: all turned and mirrored forms, all rows and columns. A place is a list of cells.',
        'Then take the pieces in their order. Lay the first one on its first place, the second one on the first place that is still free, and go on. When a piece finds no free place, the one before it has to move to its next place.',
      ],
      right: 'The search tries every free place for every piece, so each filling comes up in the end. And when all pieces lie in the box without touching the same cell, and together they have as many cells as the box, no gap can be left.',
      use: 'When there are few pieces, or when gaps are allowed. In a box that has to be full it overlooks for a long time that a cell can no longer be covered.',
      views: { box: BOX, pieces: PIECES },
      *steps({ height, width, pieces }) {
        const area = height * width, size = sizeOf(pieces), all = pieces.map((p) => spotsOf(p, height, width)), n = pieces.length
        const draw = (at, say, board, now = [], tone = {}, mine = []) => ({ at, say, vars: {}, box: { rows: boxRows(height, width, board), tone: { now: mine.map((c) => [Math.floor(c / width), c % width]), ...tone } }, pieces: shelf(pieces, now, [...new Set(board.filter(Boolean))].map((x) => x.charCodeAt(0) - 65)) })
        if (size !== area) { yield draw(['count', 'short'], `The pieces have ${size} cells and the box has ${area}. That can never fit without a gap. Return an empty list.`, []); return [] }
        yield draw(['count', 'spots'], `The pieces have ${area} cells, as many as the box. ${n === 1 ? `A can lie in ${all[0].length} ${all[0].length === 1 ? 'place' : 'places'}.` : `They can lie in ${list(all.map((x) => x.length))} places.`}`, [])
        const board = Array(area).fill(''), events = [], next = Array(n).fill(0)
        // Each event is a piece that was laid down, or one that found no place.
        const go = (p) => {
          if (p === n) return true
          let tries = 0
          for (const spot of all[p]) {
            if (spot.some((c) => board[c])) continue
            spot.forEach((c) => { board[c] = letter(p) })
            next[p]++
            events.push({ p, again: tries++ > 0, spot, board: [...board] })
            if (go(p + 1)) return true
            spot.forEach((c) => { board[c] = '' })
          }
          events.push({ p, stuck: true, board: [...board] })
          return false
        }
        const ok = go(0)
        if (!ok) events.pop()
        let told = false
        yield* shortened(events, ({ p, again, spot, board: now, stuck, skipped }) => {
          const L = letter(p)
          if (skipped !== undefined) return draw(['try', 'put', 'back', 'stuck'], ok ? `It goes on like this. ${skipped} steps later the last piece finds a free place: ${L}.` : `It goes on like this for ${skipped} more steps, until the first piece has no place left.`, now, [p], {}, spot ?? [])
          if (stuck) { const first = !told; told = true; return draw(['try', 'stuck'], p === 0 ? 'A has no place left.' : first ? `${L} finds no free place. So ${letter(p - 1)} cannot stay where it is, and it has to move on.` : `No free place for ${L}.`, now, [p]) }
          return draw(again ? ['back', 'try', 'put'] : ['try', 'put'], again ? `Take ${L} up and lay it on its next free place.` : `Lay ${L} on its first free place.`, now, [p], {}, spot)
        })
        if (!ok) { yield draw('none', 'Every combination has been tried, and none fills the box. Return an empty list.', []); return [] }
        yield draw(['full', 'end'], 'All pieces are in the box, so it is full. Return its rows.', board, [], { good: board.map((_, c) => [Math.floor(c / width), c % width]) })
        return boxRows(height, width, board).map((row) => row.join(''))
      },
      code: {
        python: `
def spots_of(piece, height, width):
    cells = [(r, c) for r, row in enumerate(piece.split("/"))
             for c, letter in enumerate(row) if letter == "#"]
    spots = {}
    for turn in range(8):
        cells = [(c, -r) for r, c in cells]           # a quarter turn
        if turn == 4:
            cells = [(r, -c) for r, c in cells]       # the other side up
        top, left = min(r for r, c in cells), min(c for r, c in cells)
        for down in range(height):
            for right in range(width):
                spot = [(r - top + down, c - left + right) for r, c in cells]
                if all(r < height and c < width for r, c in spot):
                    spots[tuple(sorted(r * width + c for r, c in spot))] = True
    return list(spots)


def pack_box(height, width, pieces):
    area = height * width
    if "".join(pieces).count("#") != area:            #@ count
        return []                                     #@ short
    spots = [spots_of(piece, height, width) for piece in pieces]   #@ spots
    taken, chosen = set(), []

    def lay(p):
        if p == len(pieces):                          #@ full
            return True                               #@ full
        for spot in spots[p]:                         #@ try
            if taken.isdisjoint(spot):                #@ try
                taken.update(spot)                    #@ put
                chosen.append(spot)                   #@ put
                if lay(p + 1):
                    return True
                chosen.pop()                          #@ back
                taken.difference_update(spot)         #@ back
        return False                                  #@ stuck

    if not lay(0):
        return []                                     #@ none
    board = [""] * area                               #@ end
    for p, spot in enumerate(chosen):                 #@ end
        for cell in spot:                             #@ end
            board[cell] = chr(65 + p)                 #@ end
    return ["".join(board[r * width:(r + 1) * width]) for r in range(height)]   #@ end
`,
        js: `
function spotsOf(piece, height, width) {
  let cells = [];
  piece.split('/').forEach((row, r) => {
    for (let c = 0; c < row.length; c++) if (row[c] === '#') cells.push([r, c]);
  });
  const spots = new Map();
  for (let turn = 0; turn < 8; turn++) {
    cells = cells.map(([r, c]) => [c, -r]);           // a quarter turn
    if (turn === 4) cells = cells.map(([r, c]) => [r, -c]);   // the other side up
    const top = Math.min(...cells.map((x) => x[0]));
    const left = Math.min(...cells.map((x) => x[1]));
    for (let down = 0; down < height; down++) {
      for (let right = 0; right < width; right++) {
        const spot = cells.map(([r, c]) => [r - top + down, c - left + right]);
        if (spot.some(([r, c]) => r >= height || c >= width)) continue;
        const numbers = spot.map(([r, c]) => r * width + c).sort((a, b) => a - b);
        spots.set(numbers.join(), numbers);
      }
    }
  }
  return [...spots.values()];
}

function packBox(height, width, pieces) {
  const area = height * width, board = Array(area).fill('');
  if (pieces.join('').split('#').length - 1 !== area) return [];   //@ count short
  const spots = pieces.map((piece) => spotsOf(piece, height, width));   //@ spots

  function lay(p) {
    if (p === pieces.length) return true;             //@ full
    for (const spot of spots[p]) {                    //@ try
      if (spot.some((cell) => board[cell])) continue; //@ try
      for (const cell of spot) board[cell] = String.fromCharCode(65 + p);   //@ put
      if (lay(p + 1)) return true;
      for (const cell of spot) board[cell] = '';      //@ back
    }
    return false;                                     //@ stuck
  }

  if (!lay(0)) return [];                             //@ none
  return board.join('').match(new RegExp('.{' + width + '}', 'g'));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static char[] board;
  static List<Set<List<Integer>>> spots;

  static Set<List<Integer>> spotsOf(String piece, int height, int width) {
    List<int[]> cells = new ArrayList<>();
    String[] rows = piece.split("/");
    for (int r = 0; r < rows.length; r++) for (int c = 0; c < rows[r].length(); c++) {
      if (rows[r].charAt(c) == '#') cells.add(new int[]{r, c});
    }
    Set<List<Integer>> spots = new LinkedHashSet<>();
    for (int turn = 0; turn < 8; turn++) {
      for (int[] x : cells) {
        int r = x[0], c = x[1];
        x[0] = c;                                     // a quarter turn
        x[1] = turn == 4 ? r : -r;                    // once with the other side up
      }
      for (int move = 0; move < 256; move++) {
        List<Integer> spot = new ArrayList<>();
        for (int[] x : cells) {
          int r = x[0] + move / 16 - 5, c = x[1] + move % 16 - 5;
          if (r >= 0 && r < height && c >= 0 && c < width) spot.add(r * width + c);
        }
        Collections.sort(spot);
        if (spot.size() == cells.size()) spots.add(spot);
      }
    }
    return spots;
  }

  static String[] packBox(int height, int width, String[] pieces) {
    int area = height * width;
    String wood = String.join("", pieces).replaceAll("[^#]", "");   //@ count
    if (wood.length() != area) return new String[0];  //@ count short
    spots = new ArrayList<>();                        //@ spots
    for (String piece : pieces) spots.add(spotsOf(piece, height, width));   //@ spots
    board = new char[area];
    if (!lay(0)) return new String[0];                //@ none
    String[] rows = new String[height];               //@ end
    for (int r = 0; r < height; r++) rows[r] = new String(board, r * width, width);   //@ end
    return rows;                                      //@ end
  }

  static boolean lay(int p) {
    if (p == spots.size()) return true;               //@ full
    for (List<Integer> spot : spots.get(p)) {         //@ try
      boolean free = true;                            //@ try
      for (int cell : spot) if (board[cell] != 0) free = false;   //@ try
      if (!free) continue;                            //@ try
      for (int cell : spot) board[cell] = (char) ('A' + p);   //@ put
      if (lay(p + 1)) return true;
      for (int cell : spot) board[cell] = 0;          //@ back
    }
    return false;                                     //@ stuck
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <string>
#include <vector>
using namespace std;

typedef set<vector<int>> Spots;

Spots spotsOf(const string& piece, int height, int width) {
  vector<pair<int, int>> cells;
  int row = 0, column = 0;
  for (char x : piece) {
    if (x == '#') cells.push_back({row, column});
    if (x == '/') { row++; column = 0; } else column++;
  }
  Spots spots;
  for (int turn = 0; turn < 8; turn++) {
    for (auto& [r, c] : cells) {
      int old = r;
      r = c;                                          // a quarter turn
      c = turn == 4 ? old : -old;                     // once with the other side up
    }
    for (int move = 0; move < 256; move++) {
      vector<int> spot;
      for (auto& [r, c] : cells) {
        int y = r + move / 16 - 5, x = c + move % 16 - 5;
        if (y >= 0 && y < height && x >= 0 && x < width) spot.push_back(y * width + x);
      }
      sort(spot.begin(), spot.end());
      if (spot.size() == cells.size()) spots.insert(spot);
    }
  }
  return spots;
}

bool isFree(const vector<int>& spot, const string& board) {
  return all_of(spot.begin(), spot.end(), [&](int cell) { return board[cell] == '.'; });
}

bool lay(int p, const vector<Spots>& spots, string& board) {
  if (p == (int)spots.size()) return true;            //@ full
  for (const auto& spot : spots[p]) {                 //@ try
    if (!isFree(spot, board)) continue;               //@ try
    for (int cell : spot) board[cell] = 'A' + p;      //@ put
    if (lay(p + 1, spots, board)) return true;
    for (int cell : spot) board[cell] = '.';          //@ back
  }
  return false;                                       //@ stuck
}

vector<string> packBox(int height, int width, const vector<string>& pieces) {
  int area = height * width, wood = 0;
  for (const string& piece : pieces) wood += count(piece.begin(), piece.end(), '#');   //@ count
  if (wood != area) return {};                        //@ count short
  vector<Spots> spots;                                //@ spots
  for (const string& piece : pieces) spots.push_back(spotsOf(piece, height, width));   //@ spots
  string board(area, '.');
  if (!lay(0, spots, board)) return {};               //@ none
  vector<string> rows;                                //@ end
  for (int r = 0; r < height; r++) rows.push_back(board.substr(r * width, width));   //@ end
  return rows;                                        //@ end
}
`,
      },
    },
    {
      id: 'first-empty-cell',
      name: 'Always cover the first empty cell',
      time: 'O(8ᵖ · p!)', space: 'O(a · p)', growth: false,
      cost: 'For the first empty cell there are at most p pieces with up to 8 forms each, for the next one p − 1, and so on. Most tries end long before that, because a corner that no piece can fill is noticed at once.',
      idea: [
        'Every cell has to be covered by some piece, so you may choose which one to look at. Take the first empty cell, going row by row from the top left.',
        'All cells before it are full. So a piece that covers it does so with its own first cell, and each form of a piece can lie there in one place only. Sort the places of each piece by their first cell, and only a handful is left to try.',
        'If no piece fits there, this cell will stay empty whatever comes later. Go back at once. And two equal pieces lead to the same boxes, so at each cell try only one of them.',
      ],
      right: 'In a full box exactly one piece covers the first empty cell, and the search tries every piece in every place that does. So no filling is missed. Skipping an equal piece loses nothing: if it led to a full box, its twin would lead to the same one with two letters swapped.',
      use: 'For everything that has to be covered completely, such as tables of classes or number puzzles. Choose the spot, then ask who can fill it, and not the other way round.',
      views: { box: BOX, pieces: PIECES },
      *steps({ height, width, pieces }) {
        const area = height * width, size = sizeOf(pieces), n = pieces.length, all = pieces.map((p) => spotsOf(p, height, width))
        const name = all.map((spots) => spots.map(String).sort().join(' ')), kind = name.map((x) => name.indexOf(x)), at2 = (c) => [Math.floor(c / width), c % width]
        const draw = (at, say, board, now = [], tone = {}) => ({ at, say, vars: {}, box: { rows: boxRows(height, width, board), tone }, pieces: shelf(pieces, now, [...new Set(board.filter(Boolean))].map((x) => x.charCodeAt(0) - 65)) })
        if (size !== area) { yield draw(['count', 'short'], `The pieces have ${size} cells and the box has ${area}. They can never fill it exactly. Return an empty list.`, []); return [] }
        yield draw(['count', 'spots'], `Both have ${area} cells. Write down the places of each piece, sorted by the first cell they cover.`, [])
        const board = Array(area).fill(''), used = Array(n).fill(false), events = []
        const fill = (cell) => {
          while (cell < area && board[cell]) cell++
          if (cell === area) return true
          const tried = new Set(), can = []
          let tries = 0
          for (let p = 0; p < n; p++) {
            if (used[p] || tried.has(kind[p])) continue
            tried.add(kind[p])
            for (const spot of all[p]) {
              if (spot[0] !== cell || spot.some((c) => board[c])) continue
              spot.forEach((c) => { board[c] = letter(p) })
              used[p] = true
              can.push(p)
              events.push({ p, cell, spot, again: tries++ > 0, before: can.at(-2), board: [...board] })
              if (fill(cell + 1)) return true
              spot.forEach((c) => { board[c] = '' })
              used[p] = false
            }
          }
          events.push({ cell, stuck: true, tries, left: pieces.map((_, p) => p).filter((p) => !used[p]), board: [...board] })
          return false
        }
        const ok = fill(0)
        if (!ok) events.pop()
        yield* shortened(events, ({ p, cell, spot, again, before, stuck, tries, left, board: now, skipped }) => {
          const where = `row ${Math.floor(cell / width)}, column ${cell % width}`
          if (skipped !== undefined) return draw(['skip', 'pick', 'try', 'put', 'back', 'stuck'], ok ? `The search goes on like this. ${skipped} steps later ${letter(p)} covers the last empty cell.` : `The search goes on like this for ${skipped} more steps, until nothing is left to try for the first cell.`, now, ok ? [p] : [], ok ? { now: spot.map(at2) } : {})
          if (stuck) return draw(tries ? ['skip', 'pick', 'try', 'back', 'stuck'] : ['skip', 'pick', 'try', 'stuck'], tries ? `Nothing else fits at ${where}. Go back one piece more.` : `${left.length === 1 ? `${letter(left[0])} does` : `${list(left.map(letter))} do`} not fit at ${where}. This cell would stay empty, so go back.`, now, left, { bad: [at2(cell)] })
          return draw(again ? ['pick', 'try', 'put', 'back'] : ['skip', 'pick', 'try', 'put'], again ? `Take ${letter(before)} away. ${before === p ? `${letter(p)} can also lie in another form` : `${letter(p)} fits too`} at ${where}.` : `The first empty cell is in ${where}. ${letter(p)} can cover it.`, now, [p], { now: spot.map(at2) })
        })
        if (!ok) { yield draw('none', 'For the first cell nothing is left to try. There is no filling, so return an empty list.', []); return [] }
        yield draw(['full', 'end'], 'No empty cell is left. Return the rows of the box.', board, [], { good: board.map((_, c) => at2(c)) })
        return boxRows(height, width, board).map((row) => row.join(''))
      },
      code: {
        python: `
def spots_of(piece, height, width):
    cells = [(r, c) for r, row in enumerate(piece.split("/"))
             for c, letter in enumerate(row) if letter == "#"]
    spots = {}
    for turn in range(8):
        cells = [(c, -r) for r, c in cells]           # a quarter turn
        if turn == 4:
            cells = [(r, -c) for r, c in cells]       # the other side up
        top, left = min(r for r, c in cells), min(c for r, c in cells)
        for down in range(height):
            for right in range(width):
                spot = [(r - top + down, c - left + right) for r, c in cells]
                if all(r < height and c < width for r, c in spot):
                    spots[tuple(sorted(r * width + c for r, c in spot))] = True
    return spots


def pack_box(height, width, pieces):
    area, n = height * width, len(pieces)
    if "".join(pieces).count("#") != area:            #@ count
        return []                                     #@ short
    spots = [spots_of(piece, height, width) for piece in pieces]   #@ spots
    kind = [spots.index(x) for x in spots]            # equal pieces get one number
    full = (1 << area) - 1                            # bit c of a number stands for cell c
    first = [{} for _ in pieces]                      #@ spots
    for p, x in enumerate(spots):                     #@ spots
        for spot in x:                                #@ spots
            bits = sum(1 << cell for cell in spot)    #@ spots
            first[p].setdefault(1 << spot[0], []).append(bits)   #@ spots
    chosen = [0] * n

    def fill(taken):
        if taken == full:                             #@ full
            return True                               #@ full
        cell = ~taken & (taken + 1)                   #@ skip
        tried = set()
        for p in range(n):                            #@ pick
            if chosen[p] or kind[p] in tried:         #@ pick
                continue
            tried.add(kind[p])
            for spot in first[p].get(cell, ()):       #@ try
                if not taken & spot:                  #@ try
                    chosen[p] = spot                  #@ put
                    if fill(taken | spot):            #@ put
                        return True
                    chosen[p] = 0                     #@ back
        return False                                  #@ stuck

    if not fill(0):
        return []                                     #@ none
    rows = []                                         #@ end
    for r in range(height):                           #@ end
        row = ""                                      #@ end
        for c in range(width):                        #@ end
            bit = 1 << r * width + c                  #@ end
            row += next(chr(65 + p) for p in range(n) if chosen[p] & bit)   #@ end
        rows.append(row)                              #@ end
    return rows                                       #@ end
`,
        js: `
function spotsOf(piece, height, width) {
  let cells = [];
  piece.split('/').forEach((row, r) => {
    for (let c = 0; c < row.length; c++) if (row[c] === '#') cells.push([r, c]);
  });
  const spots = new Map();
  for (let turn = 0; turn < 8; turn++) {
    cells = cells.map(([r, c]) => [c, -r]);           // a quarter turn
    if (turn === 4) cells = cells.map(([r, c]) => [r, -c]);   // the other side up
    const top = Math.min(...cells.map((x) => x[0]));
    const left = Math.min(...cells.map((x) => x[1]));
    for (let down = 0; down < height; down++) {
      for (let right = 0; right < width; right++) {
        const spot = cells.map(([r, c]) => [r - top + down, c - left + right]);
        if (spot.some(([r, c]) => r >= height || c >= width)) continue;
        const numbers = spot.map(([r, c]) => r * width + c).sort((a, b) => a - b);
        spots.set(numbers.join(), numbers);
      }
    }
  }
  return spots;
}

function packBox(height, width, pieces) {
  const area = height * width, board = Array(area).fill('');
  if (pieces.join('').split('#').length - 1 !== area) return [];   //@ count short
  const spots = pieces.map((piece) => spotsOf(piece, height, width));   //@ spots
  const names = spots.map((x) => [...x.keys()].sort().join(' '));
  const kind = names.map((x) => names.indexOf(x));    // equal pieces get one number
  const first = spots.map((x) => board.map((_, cell) =>   //@ spots
    [...x.values()].filter((spot) => spot[0] === cell)));   //@ spots
  const used = pieces.map(() => false);

  function fill(cell) {
    while (cell < area && board[cell]) cell++;        //@ skip
    if (cell === area) return true;                   //@ full
    const tried = new Set();
    for (let p = 0; p < pieces.length; p++) {         //@ pick
      if (used[p] || tried.has(kind[p])) continue;    //@ pick
      tried.add(kind[p]);
      for (const spot of first[p][cell]) {            //@ try
        if (spot.some((c) => board[c])) continue;     //@ try
        for (const c of spot) board[c] = String.fromCharCode(65 + p);   //@ put
        used[p] = true;                               //@ put
        if (fill(cell + 1)) return true;
        for (const c of spot) board[c] = '';          //@ back
        used[p] = false;                              //@ back
      }
    }
    return false;                                     //@ stuck
  }

  if (!fill(0)) return [];                            //@ none
  return board.join('').match(new RegExp('.{' + width + '}', 'g'));   //@ end
}
`,
        java: `
import java.util.*;
import java.util.stream.*;

class Solution {
  static int area;
  static char[] board;
  static int[] kind;
  static boolean[] used;
  static List<Map<Integer, List<List<Integer>>>> first;

  static Set<List<Integer>> spotsOf(String piece, int height, int width) {
    List<int[]> cells = new ArrayList<>();
    String[] rows = piece.split("/");
    for (int r = 0; r < rows.length; r++) for (int c = 0; c < rows[r].length(); c++) {
      if (rows[r].charAt(c) == '#') cells.add(new int[]{r, c});
    }
    Set<List<Integer>> spots = new LinkedHashSet<>();
    for (int turn = 0; turn < 8; turn++) {
      for (int[] x : cells) {
        int r = x[0], c = x[1];
        x[0] = c;                                     // a quarter turn
        x[1] = turn == 4 ? r : -r;                    // once with the other side up
      }
      for (int move = 0; move < 256; move++) {
        List<Integer> spot = new ArrayList<>();
        for (int[] x : cells) {
          int r = x[0] + move / 16 - 5, c = x[1] + move % 16 - 5;
          if (r >= 0 && r < height && c >= 0 && c < width) spot.add(r * width + c);
        }
        Collections.sort(spot);
        if (spot.size() == cells.size()) spots.add(spot);
      }
    }
    return spots;
  }

  static String[] packBox(int height, int width, String[] pieces) {
    area = height * width;
    String wood = String.join("", pieces).replaceAll("[^#]", "");   //@ count
    if (wood.length() != area) return new String[0];  //@ count short
    List<Set<List<Integer>>> spots = new ArrayList<>();   //@ spots
    for (String piece : pieces) spots.add(spotsOf(piece, height, width));   //@ spots
    kind = spots.stream().mapToInt(spots::indexOf).toArray();   // the same for equal pieces
    first = new ArrayList<>();
    for (Set<List<Integer>> all : spots) {            //@ spots
      first.add(all.stream().collect(Collectors.groupingBy(spot -> spot.get(0))));   //@ spots
    }
    board = new char[area];
    used = new boolean[pieces.length];
    if (!fill(0)) return new String[0];               //@ none
    String[] rows = new String[height];               //@ end
    for (int r = 0; r < height; r++) rows[r] = new String(board, r * width, width);   //@ end
    return rows;                                      //@ end
  }

  static boolean fill(int cell) {
    while (cell < area && board[cell] != 0) cell++;   //@ skip
    if (cell == area) return true;                    //@ full
    int tried = 0;
    for (int p = 0; p < used.length; p++) {           //@ pick
      if (used[p] || (tried >> kind[p] & 1) == 1) continue;   //@ pick
      tried |= 1 << kind[p];
      for (List<Integer> spot : first.get(p).getOrDefault(cell, List.of())) {   //@ try
        boolean free = true;                          //@ try
        for (int c : spot) if (board[c] != 0) free = false;   //@ try
        if (!free) continue;                          //@ try
        for (int c : spot) board[c] = (char) ('A' + p);   //@ put
        used[p] = true;                               //@ put
        if (fill(cell + 1)) return true;
        for (int c : spot) board[c] = 0;              //@ back
        used[p] = false;                              //@ back
      }
    }
    return false;                                     //@ stuck
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <string>
#include <vector>
using namespace std;

typedef set<vector<int>> Spots;

Spots spotsOf(const string& piece, int height, int width) {
  vector<pair<int, int>> cells;
  int row = 0, column = 0;
  for (char x : piece) {
    if (x == '#') cells.push_back({row, column});
    if (x == '/') { row++; column = 0; } else column++;
  }
  Spots spots;
  for (int turn = 0; turn < 8; turn++) {
    for (auto& [r, c] : cells) {
      int old = r;
      r = c;                                          // a quarter turn
      c = turn == 4 ? old : -old;                     // once with the other side up
    }
    for (int move = 0; move < 256; move++) {
      vector<int> spot;
      for (auto& [r, c] : cells) {
        int y = r + move / 16 - 5, x = c + move % 16 - 5;
        if (y >= 0 && y < height && x >= 0 && x < width) spot.push_back(y * width + x);
      }
      sort(spot.begin(), spot.end());
      if (spot.size() == cells.size()) spots.insert(spot);
    }
  }
  return spots;
}

vector<vector<vector<vector<int>>>> first;            // by piece and first cell
vector<int> kind, used;
string board;

bool fill(int cell) {
  while (cell < (int)board.size() && board[cell] != '.') cell++;   //@ skip
  if (cell == (int)board.size()) return true;         //@ full
  int tried = 0;
  for (int p = 0; p < (int)used.size(); p++) {        //@ pick
    if (used[p] || (tried >> kind[p] & 1)) continue;  //@ pick
    tried |= 1 << kind[p];
    for (const auto& spot : first[p][cell]) {         //@ try
      bool isFree = true;                             //@ try
      for (int c : spot) if (board[c] != '.') isFree = false;   //@ try
      if (!isFree) continue;                          //@ try
      for (int c : spot) board[c] = 'A' + p;          //@ put
      used[p] = 1;                                    //@ put
      if (fill(cell + 1)) return true;
      for (int c : spot) board[c] = '.';              //@ back
      used[p] = 0;                                    //@ back
    }
  }
  return false;                                       //@ stuck
}

vector<string> packBox(int height, int width, const vector<string>& pieces) {
  int area = height * width, n = pieces.size(), wood = 0;
  for (const string& piece : pieces) wood += count(piece.begin(), piece.end(), '#');   //@ count
  if (wood != area) return {};                        //@ count short
  vector<Spots> spots;                                //@ spots
  first.assign(n, vector<vector<vector<int>>>(area)); //@ spots
  kind.clear();
  for (int p = 0; p < n; p++) {                       //@ spots
    spots.push_back(spotsOf(pieces[p], height, width));   //@ spots
    for (const auto& spot : spots[p]) first[p][spot[0]].push_back(spot);   //@ spots
    // equal pieces get one number
    kind.push_back(find(spots.begin(), spots.end(), spots[p]) - spots.begin());
  }
  used.assign(n, 0);
  board = string(area, '.');
  if (!fill(0)) return {};                            //@ none
  vector<string> rows;                                //@ end
  for (int r = 0; r < height; r++) rows.push_back(board.substr(r * width, width));   //@ end
  return rows;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Never turns a piece', js: SOLVER.replace('turn < 8', 'turn < 1') },
    { name: 'Turns pieces but never mirrors them', js: SOLVER.replace('turn < 8', 'turn < 4') },
    { name: 'Never takes a piece back', js: SOLVER.replace('if (fill(0)) return true;', 'return fill(0);') },
    { name: 'Puts the corner of the frame on the empty cell', js: SOLVER.replace('column - form[0][1]', 'column') },
    { name: 'Forgets the pieces that are left over', js: SOLVER.replace(/\n.*!== area\) return \[\];/, '') },
    { name: 'Uses a piece more than once', js: SOLVER.replace('used[p] = true;', '') },
    {
      name: 'Accepts a box with a gap',
      js: SOLVER.replace(/\n.*!== area\) return \[\];/, '').replace(/function fill[^]*\n  \}\n  if \(!fill/, `function fill(p) {
    if (p === pieces.length) return true;
    for (const form of forms[p]) for (let row = 0; row < height; row++) for (let column = 0; column < width; column++) {
      const spot = form.map(([r, c]) => [row + r, column + c]);
      if (spot.some(([r, c]) => r >= height || c >= width || board[r * width + c] !== '.')) continue;
      for (const [r, c] of spot) board[r * width + c] = String.fromCharCode(65 + p);
      if (fill(p + 1)) return true;
      for (const [r, c] of spot) board[r * width + c] = '.';
    }
    return false;
  }
  if (!fill`),
    },
  ],
  mistakes: [
    { title: 'Asking where a piece goes', text: 'With nine pieces that question has far too many answers, and a cell that nobody can cover any more is noticed very late. Ask the other way round: who covers the first empty cell?' },
    { title: 'Laying down the frame, not the wood', text: 'The rows of a piece can begin with a hole. Its first cell of wood has to lie on the empty cell, so move the form to the left by as many cells as there are holes before it.', wrong: 'Puts the corner of the frame on the empty cell', shows: { height: 3, width: 4, pieces: ['.##/###', '.#/##/.#', '##/#.'] } },
    { title: 'Forgetting the other side', text: 'Four quarter turns are only half of the forms. Turned over, some pieces become new ones, and the way out may need exactly those.', wrong: 'Turns pieces but never mirrors them', shows: { height: 3, width: 3, pieces: ['###/##.', '#../###'] } },
    { title: 'Trying twins one after the other', text: 'When A and B are equal, a dead end with A is a dead end with B. With nine equal pieces each of them would be met up to 362,880 times. At each cell one of them is enough.' },
    { title: 'Comparing only one of two things', text: 'The box has to be full, and all pieces have to be used. Count the cells before you begin. If the numbers are equal, one follows from the other.', wrong: 'Forgets the pieces that are left over', shows: { height: 2, width: 2, pieces: ['##/##', '##'] } },
  ],
  questions: [
    { q: 'Why does the piece have to lie with its first cell there?', a: 'All cells further up and further left in the same row are taken. If another cell of the piece lay on the empty one, its first cell would have to lie on a cell that is taken.' },
    { q: 'How do I turn a piece by a quarter?', a: 'Row r and column c become row c and column -r. Then move everything so that the smallest row and column are 0 again. To mirror it, turn the sign of the columns.' },
    { q: 'Can I see earlier that there is no way?', a: 'Sometimes. Colour the cells like a chess board: if all pieces together can never cover as many dark as light cells as the box has, you can stop. Or look for empty areas that are smaller than every piece.' },
    { q: 'Is the first empty cell always the best choice?', a: 'It is the simplest good one. Better still is the cell that the fewest pieces can cover. Finding it costs time at each step, and from about 50 cells on it pays.' },
    { q: 'What changes for a box that is not a rectangle?', a: 'Hardly anything. Mark the cells that do not belong to it as taken before you begin, and everything else stays.' },
  ],
  related: ['every-column-covered-exactly-once', 'fill-a-board-with-dominoes', 'dominoes-on-a-board-with-holes', 'fill-a-number-puzzle'],
}
