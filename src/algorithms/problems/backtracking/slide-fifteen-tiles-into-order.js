const CELLS = Array.from({ length: 16 }, (_, c) => c)
const DONE = [...CELLS.slice(1), 0]
const far = (tile, cell) => Math.abs((cell >> 2) - ((tile - 1) >> 2)) + Math.abs((cell % 4) - ((tile - 1) % 4))
const NEAR = CELLS.map((gap) => CELLS.filter((c) => Math.abs((c >> 2) - (gap >> 2)) + Math.abs((c % 4) - (gap % 4)) === 1))
const sumOf = (tiles) => tiles.reduce((sum, tile, cell) => sum + (tile ? far(tile, cell) : 0), 0)
// Each slide up or down changes both the row of the gap and the number of crossed pairs from even to odd or back
function possible(tiles) {
  let crossed = tiles.indexOf(0) >> 2
  for (const i of CELLS) for (let j = i + 1; j < 16; j++) if (tiles[j] && tiles[j] < tiles[i]) crossed++
  return crossed % 2 === 1
}
// The fewest moves of a board that can be solved, or null when it needs more than `most`
function fewest(tiles, most) {
  const board = [...tiles], sum = sumOf(tiles)
  let limit = sum
  function search(gap, came, moves, guess) {
    if (guess === 0) return true
    for (const cell of NEAR[gap]) {
      if (cell === came) continue
      const tile = board[cell], after = guess + far(tile, gap) - far(tile, cell)
      if (moves + 1 + after > limit) continue
      board[gap] = tile
      if (search(cell, gap, moves + 1, after)) return true
      board[cell] = tile
    }
    return false
  }
  for (; limit <= most; limit += 2) if (search(tiles.indexOf(0), -1, 0, sum)) return limit
  return null
}
function mixed(r, moves) {
  const tiles = [...DONE]
  let gap = 15, came = -1
  for (let i = 0; i < moves; i++) {
    const cell = r.pick(NEAR[gap].filter((c) => c !== came))
    tiles[gap] = tiles[cell]
    tiles[cell] = 0
    came = gap
    gap = cell
  }
  return tiles
}
const rowsOf = (tiles) => [0, 4, 8, 12].map((i) => tiles.slice(i, i + 4).map((tile) => tile || ''))
const placeOf = (cell) => [cell >> 2, cell % 4]
const many = (n, what) => `${n.toLocaleString('en')} ${what}${n === 1 ? '' : 's'}`
const BOARD = { type: 'grid', look: 'table', label: 'the board' }
const WAYS = { type: 'grid', look: 'table', label: 'way home of each tile' }
const HEAD = 26
// A solution for the wrong answers below, with one thing changed in each
const SOLVER = `
function fewestSlides(tiles) {
  let crossed = 1 + Math.floor(tiles.indexOf(0) / 4);
  for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) if (tiles[j] > 0 && tiles[j] < tiles[i]) crossed++;
  if (crossed % 2 === 1) return -1;
  const row = (cell) => Math.floor(cell / 4);
  const way = (tile, cell) => {
    if (tile === 0) return 0;
    const home = (tile + 15) % 16;
    return Math.abs(row(cell) - row(home)) + Math.abs(cell % 4 - home % 4);
  };
  const near = (a, b) => Math.abs(a - b) === 4 || (Math.abs(a - b) === 1 && row(a) === row(b));
  const board = [...tiles], finished = () => board.every((tile, cell) => tile === (cell + 1) % 16);
  const sum = tiles.reduce((total, tile, cell) => total + way(tile, cell), 0);
  let limit = sum;
  function search(gap, came, moves, guess) {
    if (finished()) return true;
    for (let cell = 0; cell < 16; cell++) {
      if (!near(cell, gap) || cell === came) continue;
      const tile = board[cell], after = guess + way(tile, gap) - way(tile, cell);
      if (moves + 1 + after > limit) continue;
      board[gap] = tile;
      board[cell] = 0;
      if (search(cell, gap, moves + 1, after)) return true;
      board[cell] = tile;
      board[gap] = 0;
    }
    return false;
  }
  while (!search(tiles.indexOf(0), -1, 0, sum)) { limit += 2; if (limit > 34) return -1; }
  return limit;
}
`

export default {
  rank: 18015,
  title: 'Slide fifteen tiles into order',
  known: ['15 puzzle'],
  also: ['sliding tile puzzle', 'iterative deepening A star', 'IDA star search'],
  level: 'very hard',
  sections: ['shortest-paths', 'graph-search'],
  parts: { backtracking: 'word-search-and-mazes', 'shortest-paths': 'best-place', 'graph-search': 'states-as-points' },
  tags: ['backtracking', 'shortest path', 'recursion', 'maths'],
  topics: [],
  about: 'Fifteen tiles and one gap on a board of four by four: find the fewest slides that bring all tiles into order, or see that there are none.',

  task: [
    'Fifteen tiles with the numbers 1 to 15 lie on a board with four rows of four cells. One cell is free. A tile that lies beside the gap, above it or below it can slide into it, and its old cell is the new gap. That is one move.',
    'The list `tiles` gives the board row by row, with 0 for the gap. The board is in order when it reads 1, 2, 3 and so on up to 15, with the gap in the last cell.',
    'Return the fewest moves that bring the board into order. From half of all boards there is no way at all. Return -1 then. A board that can be brought into order never needs more than 32 moves here.',
  ],
  call: {
    name: 'fewestSlides',
    takes: { tiles: { type: 'int[]', label: 'Tiles, row by row', min: 0, max: 15, least: 16, upTo: 16, most: 16 } },
    gives: 'int',
    valid({ tiles }) {
      if (new Set(tiles).size < 16) return 'Each number from 0 to 15 stands on the board once.'
      if (possible(tiles) && fewest(tiles, 32) === null) return 'This board needs more than 32 moves.'
    },
  },
  examples: [
    { in: { tiles: [1, 6, 2, 3, 5, 7, 4, 8, 9, 10, 11, 0, 13, 14, 15, 12] }, out: 9, why: 'Slide 8, 4, 7, 6, 2, 3, 4, 8 and 12, in this order. The 8 lies right from the beginning and has to leave all the same.' },
    { in: { tiles: [1, 2, 3, 4, 5, 7, 6, 8, 9, 10, 11, 12, 13, 14, 15, 0] }, out: -1, why: 'Only 6 and 7 have changed places. However long you slide, these two never come right without two others going wrong.' },
    { in: { tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0, 13, 14, 15] }, out: 3, why: 'Slide 13, 14 and 15 to the left, one after the other. The gap moves to the last cell.' },
  ],
  limits: [
    { is: 'Exactly 16 cells with the numbers 0 to 15', so: 'The board never grows. What grows is the number of boards you can reach: about twice as many with each further move.' },
    { is: 'Up to 32 moves', met: ({ tiles }) => possible(tiles) && fewest(tiles, 32) === 32, so: 'Long before that there are millions of boards, too many to remember them all in the time and the memory you have.' },
  ],
  hints: [
    'How many moves does a single tile need at least, if no other tile were in its way? Add this up for all fifteen.',
    'If you have made 9 moves and the sum says at least 12 more, the way will not be shorter than 21. When does it pay to go on?',
    'Allow a small number of moves, search in depth, and give up wherever moves and sum go beyond it. If nothing is found, allow a little more and begin again.',
  ],
  asks: {
    views: { board: BOARD },
    *steps({ tiles }) {
      const gap = tiles.indexOf(0), one = NEAR[gap][0], next = [...tiles]
      next[gap] = tiles[one]
      next[one] = 0
      yield { say: 'Fifteen tiles and a gap. Only the tiles next to the gap can move.', board: { rows: rowsOf(tiles), tone: { now: NEAR[gap].map(placeOf) } } }
      yield { say: `Slide ${tiles[one]} into the gap. That is one move, and the gap is now where ${tiles[one]} was.`, board: { rows: rowsOf(next), tone: { now: [placeOf(gap)] } } }
      yield { say: 'This is the order you want: 1 to 15 row by row, and the gap in the last cell.', board: { rows: rowsOf(DONE), tone: { good: CELLS.slice(0, 15).map(placeOf) } } }
      yield { say: 'Some boards never get there. With only 6 and 7 the wrong way round, the answer is -1.', board: { rows: rowsOf([1, 2, 3, 4, 5, 7, 6, 8, 9, 10, 11, 12, 13, 14, 15, 0]), tone: { bad: [[1, 1], [1, 2]] } } }
      yield { say: `The board from the beginning can be brought into order, and ${fewest(tiles, 32)} moves are the fewest. Return ${fewest(tiles, 32)}.`, board: { rows: rowsOf(tiles), tone: {} } }
    },
  },
  hidden: [
    { name: 'In order already', in: { tiles: DONE }, breaks: 'Sliding at least once. Nothing is to be done, so the answer is 0.' },
    { name: 'One slide up', in: { tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 13, 14, 15, 12] }, breaks: 'Calling the board impossible because three pairs are in the wrong order. The row of the gap belongs to the check.', catches: ['Leaves the row of the gap out of the check', 'Counts the gap in the sum'] },
    { name: 'The gap in front', in: { tiles: CELLS }, breaks: 'Calling the board possible because no pair is in the wrong order. With the gap in the first row there is no way.' },
    { name: 'The sum is 2 too low', in: { tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 14, 12, 13, 10, 15, 0] }, breaks: 'Raising the limit by more than 2. The ways home add up to 4, and 6 moves are right.', catches: ['Raises the limit too fast', 'Returns the sum of the ways home'] },
    { name: 'The sum is 4 too low', in: { tiles: [1, 2, 3, 4, 5, 7, 10, 8, 9, 6, 11, 12, 13, 14, 15, 0] }, breaks: 'Raising the limit only once. Again the ways home add up to 4, but this time it takes 8 moves.', catches: ['Returns the sum of the ways home'] },
    { name: 'The sum is 6 too low', in: { tiles: [1, 3, 6, 4, 5, 2, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0] }, breaks: 'Trusting a small sum. Three tiles have to change places in a ring, and that takes 10 moves.', catches: ['Returns the sum of the ways home', 'Raises the limit too fast', 'Counts tiles in the wrong place instead'] },
    { name: 'The easy way is too long', in: { tiles: [1, 6, 2, 3, 9, 0, 7, 4, 10, 5, 11, 8, 13, 14, 15, 12] }, breaks: 'Going on with the board that looks best and taking the first way that is found. It gets there, but not in 10 moves.', catches: ['Always goes on with the smallest sum'] },
    { name: 'The easy way once more', in: { tiles: [1, 2, 4, 8, 5, 6, 3, 12, 9, 10, 15, 0, 13, 14, 7, 11] }, breaks: 'The same as before, on a board whose ways home are also too short. The fewest moves are 11.', catches: ['Always goes on with the smallest sum', 'Leaves the row of the gap out of the check'] },
    { name: 'Fourteen moves', in: { tiles: [5, 1, 3, 4, 6, 7, 11, 2, 9, 10, 0, 8, 13, 14, 15, 12] }, breaks: 'Keeping an old sum after a tile was taken back. Here the search turns back at many places before it finds the way.' },
    { name: 'Hardly mixed, yet 32 moves', make: () => ({ tiles: [1, 2, 7, 4, 5, 6, 3, 8, 10, 11, 0, 9, 13, 15, 14, 12] }), want: () => 32, breaks: 'Remembering all boards. The ways home add up to 10 only, so the limit has to be raised eleven times.', catches: ['remember-every-board'] },
    { name: 'Two pairs changed, 32 moves', make: () => ({ tiles: [1, 3, 2, 4, 5, 6, 7, 12, 9, 10, 0, 8, 14, 13, 15, 11] }), want: () => 32, breaks: 'Searching in depth without a limit that is exact, or working out the whole sum anew at each of two million boards.', catches: ['remember-every-board'] },
    { name: 'Well mixed, 32 moves', make: () => ({ tiles: [3, 6, 1, 2, 10, 11, 15, 4, 5, 13, 0, 7, 14, 9, 12, 8] }), want: () => 32, breaks: 'Walking through all boards that are 31 moves away. Here the ways home add up to 26, and that cuts nearly everything.', catches: ['remember-every-board'] },
  ],
  random(r) {
    const tiles = mixed(r, r.int(0, 11))
    if (r.chance(0.2)) {
      const [a, b] = [tiles.indexOf(r.int(1, 7)), tiles.indexOf(r.int(8, 15))];
      [tiles[a], tiles[b]] = [tiles[b], tiles[a]]
    }
    return { tiles }
  },

  approaches: [
    {
      id: 'remember-every-board',
      name: 'All boards, move by move',
      time: 'O(2ᵐ)', space: 'O(2ᵐ)',
      growth: false,
      cost: 'For m moves. The gap has up to four neighbours and never goes straight back, so each move about doubles the boards. After 16 moves there are some hundred thousand, after 24 more than ten million.',
      idea: [
        'First find out whether there is a way at all. Count the pairs of tiles where the larger one comes first, and add the row of the gap, counted from 0. Only if this is odd can the board be brought into order.',
        'Then take the board you have, and from it make all boards that are one move away. From those make all that are two moves away, and so on. Keep every board you have seen, so that none is looked at twice.',
        'The number of moves after which the board in order turns up first is the answer.',
      ],
      right: 'A slide to the side changes neither the pairs nor the row. A slide up or down moves a tile past three others, so the pairs change from even to odd or back, and the row changes by one: their sum stays odd or stays even. On the board in order it is 3, so it has to be odd. After k rounds exactly the boards have been seen that need at most k moves, so the first round with the wanted board gives the fewest.',
      use: 'Good for small boards such as two rows of three, which have only 360 boards to remember.',
      views: { board: { ...BOARD, label: 'one of the newest boards' }, count: { type: 'map', label: 'new boards after each move' } },
      *steps({ tiles }) {
        const text = (board) => board.join(), key = text(DONE)
        if (!possible(tiles)) {
          yield { at: ['check', 'never'], say: 'The pairs in the wrong order and the row of the gap add up to an even number. Return -1.', vars: {}, board: { rows: rowsOf(tiles), tone: {} }, count: { pairs: [] } }
          return -1
        }
        const moves = fewest(tiles, 32), pairs = [['0', '1']]
        yield { at: ['check', 'begin'], say: 'The sum for the check is odd, so there is a way. The first board is the only one that is known.', vars: { moves: 0 }, board: { rows: rowsOf(tiles), tone: {} }, count: { pairs: [...pairs], tone: { now: ['0'] } } }
        const parent = new Map([[text(tiles), null]])
        let layer = [tiles], done = 0
        const counts = []
        while (!parent.has(key) && parent.size < 9000) {
          const fresh = []
          for (const board of layer) {
            const gap = board.indexOf(0)
            for (const cell of NEAR[gap]) {
              const after = [...board]
              after[gap] = board[cell]
              after[cell] = 0
              if (!parent.has(text(after))) { parent.set(text(after), board); fresh.push(after) }
            }
          }
          layer = fresh
          counts.push(layer)
        }
        // The boards on the way, as far as it is known, else any of the newest
        const shown = counts.map((boards) => boards[0])
        if (parent.has(key)) for (let board = DONE, k = counts.length - 1; k >= 0; k--) { shown[k] = board; board = parent.get(text(board)) }
        let known = 1
        for (const [k, boards] of counts.entries()) {
          done = k + 1
          known += boards.length
          pairs.push([`${done}`, boards.length.toLocaleString('en')])
          const gap = shown[k].indexOf(0), before = (k ? shown[k - 1] : tiles).indexOf(0), moved = NEAR[gap].includes(before)
          yield { at: ['look', 'next', 'slide', 'store'], say: k ? `Slide in every board of the last round. ${many(boards.length, 'board')} are new, ${known.toLocaleString('en')} are known now.` : `From the first board, ${many(boards.length, 'board')} can be reached. Keep them.`, vars: { moves: done }, board: { rows: rowsOf(shown[k]), tone: { now: moved ? [placeOf(before)] : [] } }, count: { pairs: pairs.slice(-6), tone: { now: [`${done}`] } } }
        }
        if (done < moves) yield { at: ['look', 'next', 'slide', 'store'], say: `It goes on like this, with more and more boards, up to move ${moves}.`, vars: { moves }, board: { rows: rowsOf(DONE), tone: {} }, count: { pairs: pairs.slice(-6) } }
        yield { at: ['end'], say: `The board in order is among the known ones. It took ${many(moves, 'move')}. Return ${moves}.`, vars: { moves }, board: { rows: rowsOf(DONE), tone: { good: CELLS.slice(0, 15).map(placeOf) } }, count: { pairs: pairs.slice(-6) } }
        return moves
      },
      code: {
        python: `
def fewest_slides(tiles):
    crossed = sum(0 < tiles[j] < tiles[i] for i in range(16) for j in range(i + 1, 16))
    if (crossed + tiles.index(0) // 4) % 2 == 0:          #@ check
        return -1                                         #@ never

    near = [[c for c in range(16) if abs(c // 4 - g // 4) + abs(c % 4 - g % 4) == 1]
            for g in range(16)]
    done = tuple(range(1, 16)) + (0,)
    seen = {tuple(tiles)}                                 #@ begin
    layer, moves = [tuple(tiles)], 0                      #@ begin
    while done not in seen:                               #@ look
        moves += 1                                        #@ next
        fresh = []
        for board in layer:
            gap = board.index(0)
            for cell in near[gap]:
                after = list(board)
                after[gap], after[cell] = board[cell], 0  #@ slide
                after = tuple(after)
                if after not in seen:                     #@ store
                    seen.add(after)                       #@ store
                    fresh.append(after)                   #@ store
        layer = fresh
    return moves                                          #@ end
`,
        js: `
function fewestSlides(tiles) {
  let sum = Math.floor(tiles.indexOf(0) / 4);
  for (let i = 0; i < 16; i++) {
    for (let j = i + 1; j < 16; j++) if (tiles[j] > 0 && tiles[j] < tiles[i]) sum++;
  }
  if (sum % 2 === 0)                                      //@ check
    return -1;                                            //@ never

  const text = (board) => board.map((tile) => tile.toString(16)).join('');
  const done = '123456789abcdef0', first = text(tiles);
  const seen = new Set([first]);                          //@ begin
  let layer = [first], moves = 0;                         //@ begin
  while (!seen.has(done)) {                               //@ look
    moves++;                                              //@ next
    const fresh = [];
    for (const board of layer) {
      const gap = board.indexOf('0');
      for (const cell of [gap - 4, gap - 1, gap + 1, gap + 4]) {
        if (cell < 0 || cell > 15) continue;
        if (Math.abs(cell - gap) === 1 && cell >> 2 !== gap >> 2) continue;
        const letters = [...board];
        letters[gap] = board[cell];                       //@ slide
        letters[cell] = '0';                              //@ slide
        const after = letters.join('');
        if (!seen.has(after)) {                           //@ store
          seen.add(after);                                //@ store
          fresh.push(after);                              //@ store
        }
      }
    }
    layer = fresh;
  }
  return moves;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestSlides(int[] tiles) {
    int sum = 0;
    StringBuilder text = new StringBuilder();
    for (int i = 0; i < 16; i++) {
      if (tiles[i] == 0) sum += i / 4;
      for (int j = i + 1; j < 16; j++) if (tiles[j] > 0 && tiles[j] < tiles[i]) sum++;
      text.append(Character.forDigit(tiles[i], 16));
    }
    if (sum % 2 == 0)                                     //@ check
      return -1;                                          //@ never

    String first = text.toString(), done = "123456789abcdef0";
    Set<String> seen = new HashSet<>(List.of(first));     //@ begin
    List<String> layer = List.of(first);                  //@ begin
    int moves = 0;                                        //@ begin
    while (!seen.contains(done)) {                        //@ look
      moves++;                                            //@ next
      List<String> fresh = new ArrayList<>();
      for (String board : layer) {
        int gap = board.indexOf('0');
        for (int step : new int[] {-4, -1, 1, 4}) {
          int cell = gap + step;
          if (cell < 0 || cell > 15) continue;
          if (Math.abs(step) == 1 && cell / 4 != gap / 4) continue;
          char[] letters = board.toCharArray();
          letters[gap] = letters[cell];                   //@ slide
          letters[cell] = '0';                            //@ slide
          String after = new String(letters);
          if (seen.add(after)) fresh.add(after);          //@ store
        }
      }
      layer = fresh;
    }
    return moves;                                         //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

int fewestSlides(const vector<int>& tiles) {
  int sum = 0;
  string first;
  for (int i = 0; i < 16; i++) {
    if (tiles[i] == 0) sum += i / 4;
    for (int j = i + 1; j < 16; j++) if (tiles[j] > 0 && tiles[j] < tiles[i]) sum++;
    first += "0123456789abcdef"[tiles[i]];
  }
  if (sum % 2 == 0)                                       //@ check
    return -1;                                            //@ never

  const string done = "123456789abcdef0";
  unordered_set<string> seen = {first};                   //@ begin
  vector<string> layer = {first};                         //@ begin
  int moves = 0;                                          //@ begin
  while (!seen.count(done)) {                             //@ look
    moves++;                                              //@ next
    vector<string> fresh;
    for (const string& board : layer) {
      int gap = board.find('0');
      for (int step : {-4, -1, 1, 4}) {
        int cell = gap + step;
        if (cell < 0 || cell > 15) continue;
        if (abs(step) == 1 && cell / 4 != gap / 4) continue;
        string after = board;
        swap(after[gap], after[cell]);                    //@ slide
        if (seen.insert(after).second) fresh.push_back(after);   //@ store
      }
    }
    layer = fresh;
  }
  return moves;                                           //@ end
}
`,
      },
    },
    {
      id: 'deeper-with-a-limit',
      name: 'In depth, with a limit that grows',
      time: 'O(2ᵐ)', space: 'O(m)',
      growth: false,
      cost: 'For m moves the worst case is still about 2ᵐ, but the sum of the ways home cuts nearly all of it: the hardest boards found with 32 moves take about three million slides instead of billions. And only one board is kept, together with the way that led to it.',
      idea: [
        'Every tile needs at least as many moves as its way home is long: rows plus columns. Each move slides one tile by one cell, so the sum of all these ways can never be more than the moves that are left. The gap is no tile and does not count.',
        'Allow as many moves as the sum says at the beginning. Slide in depth, on a single board, and turn back as soon as the moves made and the sum together are above the limit. Never slide the last tile straight back.',
        'If the board in order is not found, raise the limit by 2 and begin again. Do not add up the sum anew for each board: only one tile has moved, so only its own way has changed.',
      ],
      right: 'The sum is never higher than the moves still needed. So a way that is cut would have become longer than the limit, and a search that finds nothing proves that no way of this length exists. The first limit with a hit is therefore the fewest. A move changes the sum by exactly 1, up or down, so moves and sum together grow by 0 or 2. That is why no length between two limits is possible.',
      use: 'For puzzles with far more positions than fit into memory, as soon as you know a guess that is never too high. The better the guess, the deeper you get.',
      views: { board: BOARD, ways: WAYS, path: { type: 'row', label: 'tiles slid so far', index: false } },
      *steps({ tiles }) {
        const board = [...tiles], path = [], sum = sumOf(tiles)
        const rows = () => rowsOf(board), ways = () => [0, 4, 8, 12].map((i) => CELLS.slice(i, i + 4).map((c) => (board[c] ? far(board[c], c) : '')))
        const draw = (at, say, limit, guess, tone, home = {}) => ({ at, say, vars: limit === null ? {} : { limit, 'moves made': path.length, 'sum of ways': guess }, board: { rows: rows(), tone }, ways: { rows: ways(), tone: home }, path: { cells: [...path] } })
        if (!possible(tiles)) {
          yield draw(['check', 'never'], 'The pairs in the wrong order and the row of the gap add up to an even number. Return -1.', null, sum, {})
          return -1
        }
        let limit = sum, drawn = 0, left = 0
        const off = () => CELLS.filter((c) => board[c] && far(board[c], c)).map(placeOf)
        yield draw(['check', 'sum', 'start'], sum ? `There is a way. The ways home add up to ${sum}, so fewer than ${sum} moves are impossible. Allow ${sum}.` : 'Every tile is at home. The sum is 0, and so is the limit.', limit, sum, { pair: off() }, { pair: off() })
        function* search(gap, came, guess) {
          if (guess === 0) return true
          for (const cell of NEAR[gap]) {
            if (cell === came) continue
            const tile = board[cell], after = guess + far(tile, gap) - far(tile, cell), total = path.length + 1 + after
            if (total > limit) {
              if (drawn++ < HEAD) yield draw(['guess', 'small'], `Slide ${tile}? That makes ${path.length + 1} + ${after} = ${total}, more than ${limit}. Do not go there.`, limit, guess, { bad: [placeOf(cell)] }, { bad: [placeOf(cell)] })
              else left++
              continue
            }
            board[gap] = tile
            board[cell] = 0
            path.push(tile)
            if (drawn++ < HEAD) yield draw(['guess', 'small', 'slide'], `Slide ${tile}. ${path.length} + ${after} = ${total} is within ${limit}.`, limit, after, { now: [placeOf(gap)] }, { now: [placeOf(gap)] })
            else left++
            if (yield* search(cell, gap, after)) return true
            path.pop()
            board[cell] = tile
            board[gap] = 0
            if (drawn++ < HEAD) yield draw(['undo'], `Nothing else can slide here. Take ${tile} back.`, limit, guess, { gone: [placeOf(cell)] })
            else left++
          }
          return false
        }
        while (!(yield* search(tiles.indexOf(0), -1, sum))) {
          limit += 2
          if (drawn++ < HEAD) yield draw(['again', 'more'], `No way with ${limit - 2} moves. Allow ${limit} and begin again.`, limit, sum, {})
          else left++
        }
        if (left) yield draw(['guess', 'small', 'slide'], `It goes on like this, ${many(left, 'step')} more. With the limit ${limit} the last tile comes home.`, limit, 0, {})
        yield draw(['home', 'end'], `All tiles are at home after ${many(path.length, 'move')}. Return ${limit}.`, limit, 0, { good: CELLS.slice(0, 15).map(placeOf) })
        return limit
      },
      code: {
        python: `
def fewest_slides(tiles):
    start = tiles.index(0)
    crossed = sum(0 < tiles[j] < tiles[i] for i in range(16) for j in range(i + 1, 16))
    if (crossed + start // 4) % 2 == 0:                   #@ check
        return -1                                         #@ never

    near = [[c for c in range(16) if abs(c // 4 - g // 4) + abs(c % 4 - g % 4) == 1]
            for g in range(16)]
    far = [[abs(c // 4 - (t - 1) // 4) + abs(c % 4 - (t - 1) % 4) for c in range(16)]
           for t in range(16)]
    board = list(tiles)

    def search(gap, came, moves, guess):
        if guess == 0:                                    #@ home
            return True                                   #@ home
        for cell in near[gap]:
            if cell == came:
                continue
            tile = board[cell]
            after = guess + far[tile][gap] - far[tile][cell]   #@ guess
            if moves + 1 + after <= limit:                #@ small
                board[gap], board[cell] = tile, 0         #@ slide
                if search(cell, gap, moves + 1, after):
                    return True
                board[gap], board[cell] = 0, tile         #@ undo
        return False

    total = sum(far[tile][cell] for cell, tile in enumerate(tiles) if tile)   #@ sum
    limit = total                                         #@ start
    while not search(start, -1, 0, total):                #@ again
        limit += 2                                        #@ more
    return limit                                          #@ end
`,
        js: `
function fewestSlides(tiles) {
  const start = tiles.indexOf(0), cells = tiles.map((_, cell) => cell);
  let sum = start >> 2;
  for (const i of cells) {
    for (const j of cells) if (i < j && tiles[j] > 0 && tiles[j] < tiles[i]) sum++;
  }
  if (sum % 2 === 0)                                      //@ check
    return -1;                                            //@ never

  const steps = (a, b) => Math.abs((a >> 2) - (b >> 2)) + Math.abs(a % 4 - b % 4);
  const near = cells.map((gap) => cells.filter((cell) => steps(gap, cell) === 1));
  const far = cells.map((tile) => cells.map((cell) => (tile ? steps(tile - 1, cell) : 0)));
  const board = [...tiles];
  let limit = 0;

  function search(gap, came, moves, guess) {
    if (guess === 0) return true;                         //@ home
    for (const cell of near[gap]) {
      if (cell === came) continue;
      const tile = board[cell];
      const after = guess + far[tile][gap] - far[tile][cell];   //@ guess
      if (moves + 1 + after <= limit) {                   //@ small
        board[gap] = tile;                                //@ slide
        board[cell] = 0;                                  //@ slide
        if (search(cell, gap, moves + 1, after)) return true;
        board[gap] = 0;                                   //@ undo
        board[cell] = tile;                               //@ undo
      }
    }
    return false;
  }

  const total = cells.reduce((all, cell) => all + far[tiles[cell]][cell], 0);   //@ sum
  limit = total;                                          //@ start
  while (!search(start, -1, 0, total))                    //@ again
    limit += 2;                                           //@ more
  return limit;                                           //@ end
}
`,
        java: `
class Solution {
  static int[] board;
  static int[][] far;
  static int limit;

  static boolean search(int gap, int came, int moves, int guess) {
    if (guess == 0) return true;                          //@ home
    for (int step = 0; step < 4; step++) {
      if (step == 0 && gap < 4 || step == 1 && gap % 4 == 0) continue;
      if (step == 2 && gap % 4 == 3 || step == 3 && gap > 11) continue;
      int cell = gap + (step == 0 ? -4 : step == 1 ? -1 : step == 2 ? 1 : 4);
      if (cell == came) continue;
      int tile = board[cell];
      int after = guess + far[tile][gap] - far[tile][cell];   //@ guess
      if (moves + 1 + after <= limit) {                   //@ small
        board[gap] = tile;                                //@ slide
        board[cell] = 0;                                  //@ slide
        if (search(cell, gap, moves + 1, after)) return true;
        board[gap] = 0;                                   //@ undo
        board[cell] = tile;                               //@ undo
      }
    }
    return false;
  }

  static int fewestSlides(int[] tiles) {
    board = tiles.clone();
    far = new int[16][16];
    int start = 0, sum = 0, total = 0;
    for (int i = 0; i < 16; i++) {
      if (tiles[i] == 0) start = i;
      for (int j = i + 1; j < 16; j++) if (tiles[j] > 0 && tiles[j] < tiles[i]) sum++;
      for (int tile = 1; tile < 16; tile++) {
        far[tile][i] = Math.abs(i / 4 - (tile - 1) / 4) + Math.abs(i % 4 - (tile - 1) % 4);
      }
      total += far[tiles[i]][i];                          //@ sum
    }
    if ((sum + start / 4) % 2 == 0)                       //@ check
      return -1;                                          //@ never
    limit = total;                                        //@ start
    while (!search(start, -1, 0, total))                  //@ again
      limit += 2;                                         //@ more
    return limit;                                         //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> board;
int far[16][16], limit;

bool search(int gap, int came, int moves, int guess) {
  if (guess == 0) return true;                            //@ home
  for (int step : {-4, -1, 1, 4}) {
    int cell = gap + step;
    if (cell == came || cell < 0 || cell > 15) continue;
    if (abs(step) == 1 && cell / 4 != gap / 4) continue;
    int tile = board[cell];
    int after = guess + far[tile][gap] - far[tile][cell];   //@ guess
    if (moves + 1 + after <= limit) {                     //@ small
      board[gap] = tile;                                  //@ slide
      board[cell] = 0;                                    //@ slide
      if (search(cell, gap, moves + 1, after)) return true;
      board[gap] = 0;                                     //@ undo
      board[cell] = tile;                                 //@ undo
    }
  }
  return false;
}

int fewestSlides(const vector<int>& tiles) {
  board = tiles;
  int start = 0, sum = 0, total = 0;
  for (int i = 0; i < 16; i++) {
    if (tiles[i] == 0) start = i;
    for (int j = i + 1; j < 16; j++) if (tiles[j] > 0 && tiles[j] < tiles[i]) sum++;
    for (int tile = 1; tile < 16; tile++) {
      far[tile][i] = abs(i / 4 - (tile - 1) / 4) + abs(i % 4 - (tile - 1) % 4);
    }
    total += far[tiles[i]][i];                            //@ sum
  }
  if ((sum + start / 4) % 2 == 0)                         //@ check
    return -1;                                            //@ never
  limit = total;                                          //@ start
  while (!search(start, -1, 0, total))                    //@ again
    limit += 2;                                           //@ more
  return limit;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Returns the sum of the ways home', js: SOLVER.replace('let limit = sum;', 'return sum;\n  let limit = sum;') },
    { name: 'Counts the gap in the sum', js: SOLVER.replace('if (tile === 0) return 0;', '') },
    { name: 'Leaves the row of the gap out of the check', js: SOLVER.replace('1 + Math.floor(tiles.indexOf(0) / 4)', '0') },
    { name: 'Raises the limit too fast', js: SOLVER.replace('limit += 2', 'limit += 4') },
    { name: 'Counts tiles in the wrong place instead', js: SOLVER.replace(/return Math.abs\(row\(cell\) - .*/, 'return cell === home ? 0 : 1;') },
    { name: 'Always goes on with the smallest sum', js: SOLVER.replace(/let limit = sum;[^]*/, `
  const key = (b) => b.join(), seen = new Set([key(tiles)]), open = [{ board, moves: 0, sum }];
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].sum < open[best].sum) best = i;
    const [now] = open.splice(best, 1), gap = now.board.indexOf(0);
    if (now.sum === 0) return now.moves;
    for (let cell = 0; cell < 16; cell++) {
      if (!near(cell, gap)) continue;
      const next = [...now.board], tile = next[cell];
      next[gap] = tile;
      next[cell] = 0;
      if (seen.has(key(next))) continue;
      seen.add(key(next));
      open.push({ board: next, moves: now.moves + 1, sum: now.sum + way(tile, gap) - way(tile, cell) });
    }
  }
  return -1;
}
`) },
  ],
  mistakes: [
    { title: 'The gap is counted as a tile', text: 'The gap has a place to go to as well, but moving it costs nothing of its own: each move is already counted for the tile. With the gap the sum can be up to 6 too high, the first limit allows too much, and a way that is not the shortest counts as the answer.', wrong: 'Counts the gap in the sum', shows: { tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 12, 13, 14, 11, 15] } },
    { title: 'Only the pairs are checked', text: 'For boards with three columns it is enough to count the pairs in the wrong order. With four columns a slide up or down changes that number by an odd amount, so the row of the gap has to be added.', wrong: 'Leaves the row of the gap out of the check', shows: { tiles: [1, 2, 3, 0, 5, 6, 7, 4, 9, 10, 11, 8, 13, 14, 15, 12] } },
    { title: 'The limit grows too fast', text: 'With a limit that is too generous the search finds some way, and its length need not be the fewest. Only when the limit below has failed do you know that nothing shorter exists. So raise it by 2, the smallest step that can change anything.', wrong: 'Raises the limit too fast', shows: { tiles: [1, 2, 3, 4, 5, 6, 8, 11, 9, 10, 7, 12, 13, 14, 15, 0] } },
    { title: 'Following the best looking board', text: 'The board with the smallest sum is often a trap: to bring the last tiles home, others that lie right have to leave again. Going there first finds a way quickly, but usually one with detours.', wrong: 'Always goes on with the smallest sum', shows: { tiles: [1, 6, 2, 3, 9, 0, 7, 4, 10, 5, 11, 8, 13, 14, 15, 12] } },
  ],
  questions: [
    { q: 'Is it not a waste to begin again for each limit?', a: 'Less than it looks. Each search tries about three times as many boards as the one before, so all the earlier ones together cost about half as much as the last. In return you never have to remember a board.' },
    { q: 'Would two walks that meet in the middle do as well?', a: 'Up to 32 moves, yes. 241,707 boards can be brought into order in 16 moves or fewer, and about as many lie around the given board. That still fits into memory. Each further move on both sides nearly doubles it, while the search in depth always keeps a single board.' },
    { q: 'Why not slide the last tile back?', a: 'It would restore the board from before, with two moves wasted. No shortest way does that. Without this rule the gap has one more way to go at each step, and that makes the search many times as long.' },
    { q: 'Can the guess be better than the sum of the ways home?', a: 'Yes. Two tiles that lie in their own row, but the wrong way round, cannot pass each other there: one has to leave the row and come back, which costs 2 more. Large solvers look up whole groups of tiles in tables that were worked out before.' },
    { q: 'Do I need the check when 32 moves are always enough?', a: 'Here you could also search up to the limit 32 and then return -1. That is right, but it takes the longest time just for the boards without an answer. Without the promise of 32 moves the search would never end.' },
  ],
  related: ['knight-visits-every-field', 'fill-a-number-puzzle', 'place-n-queens'],
}
