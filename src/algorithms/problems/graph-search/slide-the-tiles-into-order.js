const GOAL = '12345678.'
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const at = (place) => [Math.floor(place / 3), place % 3]
const NEXT = [[1, 3], [0, 2, 4], [1, 5], [0, 4, 6], [1, 3, 5, 7], [2, 4, 8], [3, 7], [4, 6, 8], [5, 7]]
function after(board) {
  const gap = board.indexOf('.'), boards = []
  for (const p of NEXT[gap]) boards.push(p < gap ? `${board.slice(0, p)}.${board.slice(p + 1, gap)}${board[p]}${board.slice(gap + 1)}` : `${board.slice(0, gap)}${board[p]}${board.slice(gap + 1, p)}.${board.slice(p + 1)}`)
  return boards
}
const pairsOf = (board) => { const tiles = board.replace('.', ''); return range(0, 8).flatMap((i) => range(i + 1, 8).filter((j) => tiles[i] > tiles[j]).map((j) => [tiles[i], tiles[j]])) }
const grid = (board, tone = {}, arrows = []) => ({ rows: range(0, 3).map((r) => [...board.slice(3 * r, 3 * r + 3)].map((c) => (c === '.' ? '' : Number(c)))), tone, arrows })
// The tile that has just moved lies where the gap was before, and the gap where the tile came from
const moved = (before, board) => grid(board, { now: [at(before.indexOf('.'))] }, [[at(board.indexOf('.')), at(before.indexOf('.'))]])
const count = (n) => n.toLocaleString('en-US')

// All boards with their distance from a beginning, in rings, until `end` turns up
function walk(from, end) {
  const far = new Map([[from, 0]]), rings = [1]
  for (const [board, moves] of far) {
    if (far.has(end) && moves >= far.get(end)) break
    for (const other of after(board)) if (!far.has(other)) { far.set(other, moves + 1); rings[moves + 1] = (rings[moves + 1] ?? 0) + 1 }
  }
  return { far, rings }
}
let whole
const fromGoal = () => (whole ??= walk(GOAL))
// From the board down to the order, one slide each
const wayFrom = (board) => { const { far } = fromGoal(), way = [board]; while (far.get(way.at(-1))) way.push(after(way.at(-1)).find((b) => far.get(b) === far.get(way.at(-1)) - 1)); return way }

const FAR = ['64785.321', '8672543.1']
const mixed = (r) => r.shuffle([...GOAL]).join('')
// Two tiles of the board change hands, so that the number of pairs in the wrong order becomes even or odd
const swapped = (board) => { const [a, b] = board.replace('.', ''); return [...board].map((c) => (c === a ? b : c === b ? a : c)).join('') }
const odd = (r) => { const board = mixed(r); return pairsOf(board).length % 2 ? board : swapped(board) }
const even = (r) => { const board = mixed(r); return pairsOf(board).length % 2 ? swapped(board) : board }

const JS = `
const GOAL = '12345678.';
const NEXT = [
  [1, 3], [0, 2, 4], [1, 5], [0, 4, 6], [1, 3, 5, 7], [2, 4, 8], [3, 7], [4, 6, 8], [5, 7]
];

function slide(board, a, b) {
  const low = Math.min(a, b), high = Math.max(a, b);
  const middle = board[high] + board.slice(low + 1, high) + board[low];
  return board.slice(0, low) + middle + board.slice(high + 1);
}

function after(board) {
  const gap = board.indexOf('.');
  return NEXT[gap].map((place) => slide(board, gap, place));
}

function hasWay(board) {
  const tiles = board.replace('.', '');
  let wrong = 0;
  for (let i = 0; i < 8; i++) {
    for (let j = i + 1; j < 8; j++) if (tiles[i] > tiles[j]) wrong++;    //@ pairs
  }
  return wrong % 2 === 0;                              //@ pairs
}
`
const PYTHON = `
GOAL = "12345678."
NEXT = [[1, 3], [0, 2, 4], [1, 5], [0, 4, 6], [1, 3, 5, 7],
        [2, 4, 8], [3, 7], [4, 6, 8], [5, 7]]

def after(board):
    gap, boards = board.index("."), []
    for place in NEXT[gap]:
        low, high = min(gap, place), max(gap, place)
        middle = board[low + 1:high]
        boards.append(board[:low] + board[high] + middle + board[low] + board[high + 1:])
    return boards

def has_way(board):
    tiles = board.replace(".", "")
    wrong = sum(tiles[i] > tiles[j] for i in range(8) for j in range(i + 1, 8))    #@ pairs
    return wrong % 2 == 0                              #@ pairs
`
const JAVA = `
class Solution {
  static final String GOAL = "12345678.";
  static final int[][] NEXT = {
    {1, 3}, {0, 2, 4}, {1, 5}, {0, 4, 6}, {1, 3, 5, 7}, {2, 4, 8}, {3, 7}, {4, 6, 8}, {5, 7}
  };

  static List<String> after(String board) {
    int gap = board.indexOf('.');
    List<String> boards = new ArrayList<>();
    for (int place : NEXT[gap]) {
      char[] tiles = board.toCharArray();
      tiles[gap] = tiles[place];
      tiles[place] = '.';
      boards.add(new String(tiles));
    }
    return boards;
  }

  static boolean hasWay(String board) {
    String tiles = board.replace(".", "");
    int wrong = 0;
    for (int i = 0; i < 8; i++) {
      for (int j = i + 1; j < 8; j++) if (tiles.charAt(i) > tiles.charAt(j)) wrong++;    //@ pairs
    }
    return wrong % 2 == 0;                             //@ pairs
  }
`
const CPP = (more) => `
#include <string>
${more}
#include <vector>
using namespace std;

const string GOAL = "12345678.";
const vector<vector<int>> NEXT = {
  {1, 3}, {0, 2, 4}, {1, 5}, {0, 4, 6}, {1, 3, 5, 7}, {2, 4, 8}, {3, 7}, {4, 6, 8}, {5, 7}
};

vector<string> after(const string& board) {
  const int gap = board.find('.');
  vector<string> boards;
  for (int place : NEXT[gap]) {
    boards.push_back(board);
    swap(boards.back()[gap], boards.back()[place]);
  }
  return boards;
}

bool hasWay(const string& board) {
  string tiles = board;
  tiles.erase(tiles.find('.'), 1);
  int wrong = 0;
  for (int i = 0; i < 8; i++) {
    for (int j = i + 1; j < 8; j++) if (tiles[i] > tiles[j]) wrong++;    //@ pairs
  }
  return wrong % 2 == 0;                               //@ pairs
}
`

// The walk of the wrong answers. It ends as soon as all boards that were asked for have turned up
const walking = ({ goal = GOAL, edge = 'Math.abs(step) === 1 && Math.floor(place / 3) !== Math.floor(gap / 3)', read = 'known.get(b) ?? -1' }) => `
function pairs(tiles) {
  let found = 0;
  for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) if (tiles[i] > tiles[j]) found++;
  return found;
}

function fewestMoves(boards) {
  const known = new Map([['${goal}', 0]]), open = new Set(boards.filter((b) => pairs(b.replace('.', '')) % 2 === 0));
  open.delete('${goal}');
  for (const [board, moves] of known) {
    if (open.size === 0) break;
    const gap = board.indexOf('.');
    for (const step of [-3, -1, 1, 3]) {
      const place = gap + step;
      if (place < 0 || place > 8 || (${edge})) continue;
      const low = Math.min(gap, place), high = Math.max(gap, place);
      const other = board.slice(0, low) + board[high] + board.slice(low + 1, high) + board[low] + board.slice(high + 1);
      if (known.has(other)) continue;
      known.set(other, moves + 1);
      open.delete(other);
    }
  }
  return boards.map((b) => ${read});
}
`

export default {
  rank: 15016,
  title: 'Slide the tiles into order',
  known: ['eight puzzle', 'breadth-first search from the goal'],
  also: ['8 puzzle', 'sliding puzzle', 'fewest moves to solve a sliding puzzle', 'solvable sliding puzzle'],
  level: 'hard',
  sections: ['shortest-paths', 'backtracking'],
  parts: { 'graph-search': 'states-as-points' },
  tags: ['breadth-first search', 'graph', 'hash map'],
  topics: ['graph-traversal', 'queues', 'hash-tables'],
  about: 'Eight tiles and a gap in a small frame. How many slides does it take at least to put them in order, and when is there no way at all?',

  task: [
    'A toymaker sells small frames of 3 rows and 3 columns. In each lie eight tiles with the numbers 1 to 8, and one place is empty. A tile that lies directly above, below, left or right of the gap can slide into it. That is one move. Tiles can\'t be lifted out.',
    'On every box he wants to print the fewest moves that bring the tiles into order: 1, 2, 3 in the first row, 4, 5, 6 in the second, 7, 8 and the gap in the third.',
    'You get the frames as a list `boards`. Each one is a text of nine letters, read row by row, with a dot for the gap. The order he wants is `12345678.`. Return a list with the fewest moves for each board. Some were filled wrongly and can never be put in order. For those the answer is -1.',
  ],
  call: {
    name: 'fewestMoves',
    takes: { boards: { type: 'string[]', label: 'Boards, row by row', least: 1, upTo: 10000, most: 5 } },
    gives: 'int[]',
    valid({ boards }) {
      const wrong = boards.find((b) => [...b].sort().join('') !== '.12345678')
      if (wrong !== undefined) return `“${wrong.slice(0, 12)}” is no board. It needs the digits 1 to 8 and one dot, such as 1234567.8.`
    },
  },
  examples: [
    { in: { boards: ['1524.3786', '1234568.7', '1235.7486'] }, out: [4, -1, 8], why: 'In the first one 5 slides down, 2 to the left, 3 up and 6 up. In the second one just 8 and 7 are swapped, and no sliding helps. The third one takes 8 moves.' },
    { in: { boards: [GOAL] }, out: [0], why: 'Everything is in order already, so nothing has to move.' },
    { in: { boards: ['123.45678'] }, out: [15], why: 'Read row by row, the numbers stand in the right order. But 6 cannot slide from the beginning of the last row to the end of the one above, so it is a long way.' },
  ],
  limits: [
    { is: '1 to 10,000 boards', so: 'A search of its own for each board may look at 181,440 orders each time. That is more than a billion.' },
    { is: 'Always 3 rows and 3 columns', met: () => true, so: 'Nine things can lie in nine places in 362,880 ways. One walk through all of them is no problem.' },
    { is: 'The same board may come more than once', met: ({ boards }) => new Set(boards).size < boards.length, so: 'Each place of the list needs its own answer.' },
  ],
  hints: [
    'Take one board. Which boards can it become with one slide, and which with two? If you go on like that, when do you meet the order for the first time?',
    'That works, but for thousands of boards it is too much. They all begin somewhere else. What do they have in common?',
    'A slide can be taken back with one slide. So how far is it from the order to a board, compared with the way from the board to the order?',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'the board', look: 'table' }, answer: { type: 'row', label: 'fewest moves for each board' } },
    *steps({ boards }) {
      const [first, second, third] = boards, way = wayFrom(first), gap = first.indexOf('.')
      yield { say: 'Three boards, and this is the first one. The gap is in the middle, so 5, 4, 3 or 8 can slide into it.', board: grid(first, { pair: NEXT[gap].map(at) }, NEXT[gap].map((p) => [at(p), at(gap)])), answer: { cells: [], tone: {} } }
      yield { say: 'The 5 slides down. That is one move, and now the gap is in the first row.', board: moved(first, way[1]), answer: { cells: [], tone: {} } }
      yield { say: '2 to the left, 3 up, 6 up: after 4 moves everything is in order. With fewer it does not work.', board: grid(GOAL, { good: range(0, 9).map(at) }), answer: { cells: [4], tone: { good: [0] } } }
      yield { say: 'The second board looks nearly done. But 8 and 7 cannot pass each other without moving others, and those never all get back. There is no way.', board: grid(second, { bad: [[2, 0], [2, 2]] }), answer: { cells: [4, -1], tone: { bad: [1] } } }
      yield { say: 'In the third one 5, 7, 4 and 6 lie wrong. Added up they are 6 places away from home. But they have to make room for each other.', board: grid(third, { now: [3, 5, 6, 8].map(at) }), answer: { cells: [4, -1], tone: {} } }
      yield { say: 'So it takes 8 moves, and the answer is [4, -1, 8].', board: grid(GOAL, { good: range(0, 9).map(at) }), answer: { cells: [4, -1, 8], tone: { good: [0, 1, 2] } } }
    },
  },
  hidden: [
    { name: 'The order itself in between', in: { boards: ['123456.78', GOAL, '123456.78'] }, breaks: 'Taking the 0 of a finished board for “not found”. And the same board comes twice, so it needs two answers.', catches: ['Takes 0 for not found'] },
    { name: 'One slide away', in: { boards: ['1234567.8', '12345.786'] }, breaks: 'Counting the gap like a tile when you look for pairs in the wrong order. Both boards are one move from the goal.', catches: ['Counts the gap like a tile'] },
    { name: 'Two swapped tiles', in: { boards: ['12345687.'] }, breaks: 'Believing that every board has a way. Just two tiles in the wrong order, and no number of slides will do.', catches: ['Puts any tile into the gap', 'Adds up the distances'] },
    { name: 'Two swapped pairs', in: { boards: ['21345687.'] }, breaks: 'Giving up because tiles are swapped. One swapped pair has no way, but with two of them there is one again.', catches: ['Adds up the distances'] },
    { name: 'The gap in front', in: { boards: ['.12345678'] }, breaks: 'Aiming at the order with the gap in the first place. It has to be in the last one, and that is 22 moves away.', catches: ['Wants the gap in front'] },
    { name: 'At the end of a row', in: { boards: ['12.345678', '12345.678'] }, breaks: 'Going one place to the left or right in the text. From the end of a row that leads into the next row, where no tile can slide.', catches: ['Slides over the edge of a row'] },
    { name: 'The two farthest boards', in: { boards: FAR }, breaks: 'Stopping the search after 20 or 30 rings. These two are the only ones that need 31 moves, and no board needs more.', catches: ['Slides over the edge of a row'] },
    { name: 'Largest size, by chance', size: 10000, make: 'random', breaks: 'Searching anew for each board. Half of them have a way, and each search looks at tens of thousands of boards.', catches: ['search-for-each', 'Adds up the distances'] },
    { name: 'Largest size, all can be solved', size: 10000, make: (r, n) => ({ boards: range(0, n).map(() => even(r)) }), breaks: 'Searching anew for each board. Knowing beforehand which ones have no way saves nothing here.', catches: ['search-for-each', 'Slides over the edge of a row'] },
    { name: 'Largest size, none can be solved', size: 10000, make: (r, n) => ({ boards: range(0, n).map(() => odd(r)) }), want: ({ boards }) => boards.map(() => -1), breaks: 'Searching until nothing new turns up, for each board anew. That is 181,440 boards every time, and the order is not among them.', catches: ['Puts any tile into the gap'] },
    { name: 'Largest size, the same two far ones', size: 10000, make: (r, n) => ({ boards: range(0, n).map(() => r.pick(FAR)) }), want: ({ boards }) => boards.map(() => 31), breaks: 'Searching anew although the same board was asked for before. Each of these searches runs through nearly all boards there are.', catches: ['search-for-each'] },
  ],
  random(r, n = r.int(1, 5)) {
    const near = () => { let board = GOAL; for (let k = r.int(0, 12); k > 0; k--) board = r.pick(after(board)); return board }
    return { boards: range(0, n).map(() => (n > 8 ? mixed(r) : r.chance(0.2) ? odd(r) : near())) }
  },
  worst: (n) => ({ boards: range(0, n).map((i) => FAR[i % 2]) }),

  approaches: [
    {
      id: 'search-for-each',
      name: 'Search in rings from each board',
      time: 'O(n · b)', space: 'O(b)',
      growth: false,
      cost: 'b stands for the 181,440 boards that can be reached by sliding. A search from a mixed board often looks at half of them or more, and there are up to 10,000 searches.',
      idea: [
        'Think of each board as a **point**. Two points are joined when one slide turns one board into the other. Now the question is for the shortest way between two points.',
        'So search in rings: first all boards after one slide, then all after two, and so on. A board that has turned up before is left out. The ring in which the order turns up is the answer.',
        'Before that, find out whether there is a way. Read the tiles row by row without the gap, and count the **pairs in the wrong order**. If their number is odd, the order can never be reached.',
      ],
      right: 'A slide to the side changes nothing in the order in which the tiles are read. A slide up or down takes a tile past exactly two others. Each of these two pairs turns from right to wrong or from wrong to right, so the number of wrong pairs changes by 2 or stays. It remains even or odd for ever, and in the finished board it is 0. All boards with an even number can be reached, and the search in rings finds the order with the fewest slides.',
      use: 'For a single board. Then it may stop early and looks only at what is near.',
      views: { board: { type: 'grid', label: 'one board of this ring', look: 'table' }, rings: { type: 'row', label: 'new boards in each ring, from ring 0 on', index: false }, answer: { type: 'row', label: 'fewest moves for each board' } },
      *steps({ boards }) {
        const answer = []
        let searched = 0
        for (const [i, board] of boards.entries()) {
          const wrong = pairsOf(board), draw = (marks, say, picture, rings = []) => ({ at: marks, say, vars: {}, board: picture, rings: { cells: rings, tone: { now: rings.length ? [rings.length - 1] : [] } }, answer: { cells: [...answer], tone: {} } })
          const named = wrong.slice(0, 4).map((x) => x.join(' before ')).join(', ') + (wrong.length > 4 ? ' and others' : '')
          if (wrong.length % 2) {
            answer.push(-1)
            yield draw(['pairs', 'odd'], `Board ${i + 1}: ${wrong.length === 1 ? `one pair is in the wrong order, ${named}.` : `${wrong.length} pairs are in the wrong order.`} That is an odd number, so there is no way.`, grid(board, { bad: wrong.length === 1 ? wrong[0].map((c) => at(board.indexOf(c))) : [] }))
            continue
          }
          const way = wayFrom(board), { rings } = walk(board, GOAL), last = way.length - 1, seen = count(rings.reduce((a, b) => a + b))
          if (searched++) {
            yield draw(['pairs', 'ring', 'found'], `Board ${i + 1} has a way, ${wrong.length} wrong pairs. ${last ? `A new search begins with nothing known. The order turns up in ring ${last}, after ${seen} boards.` : 'It is the order itself.'}`, last ? moved(way[1], board) : grid(board, { good: range(0, 9).map(at) }), last > 4 ? [...rings.slice(0, 4), '…', rings[last]] : rings)
            answer.push(last)
            continue
          }
          yield draw('pairs', `Board ${i + 1}: ${wrong.length ? `${wrong.length} pairs are in the wrong order${wrong.length < 5 ? `, ${named}` : ''}. That is an even number, so there is a way.` : 'no pair is in the wrong order, so there is a way.'}`, grid(board))
          const shown = last > 5 ? 2 : last
          for (let k = 1; k <= shown; k++) yield draw(k === last ? ['ring', 'found'] : 'ring', k === last ? `Ring ${k} has ${count(rings[k])} new ones, and the order is one of them.` : k === 1 ? `One slide leads to ${rings[1]} boards. None of them is in order.` : k === 2 ? `Two slides: ${rings[2]} new boards, not in order either.` : `Ring ${k}: ${count(rings[k])} more, and still not the right one.`, moved(way[k - 1], way[k]), rings.slice(0, k + 1))
          if (last > shown) yield draw(['ring', 'found'], `Ring after ring it goes on. The order turns up in ring ${last}, after ${seen} boards.`, moved(way[last - 1], GOAL), [...rings.slice(0, shown + 1), '…', rings[last]])
          if (!last) yield draw('found', 'It is the order itself, so no slide is needed.', grid(board, { good: range(0, 9).map(at) }), rings)
          answer.push(last)
        }
        yield { at: 'end', say: 'Every board had a search of its own, although all of them end at the same place.', vars: {}, board: grid(GOAL), rings: { cells: [], tone: {} }, answer: { cells: [...answer], tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
${PYTHON.trim()}

def search(board):
    seen, ring, moves = {board}, [board], 0
    while GOAL not in seen:
        later = []
        for old in ring:
            for new in after(old):
                if new not in seen:
                    seen.add(new)
                    later.append(new)
        ring = later                                   #@ ring
        moves += 1                                     #@ ring
    return moves                                       #@ found

def fewest_moves(boards):
    answer = []
    for board in boards:
        if has_way(board):
            answer.append(search(board))
        else:
            answer.append(-1)                          #@ odd
    return answer                                      #@ end
`,
        js: `
${JS.trim()}

function search(board) {
  const seen = new Set([board]);
  let ring = [board], moves = 0;
  while (!seen.has(GOAL)) {
    const later = [];
    for (const old of ring) {
      for (const board of after(old)) {
        if (seen.has(board)) continue;
        seen.add(board);
        later.push(board);
      }
    }
    ring = later;                                      //@ ring
    moves++;                                           //@ ring
  }
  return moves;                                        //@ found
}

function fewestMoves(boards) {
  const answer = [];
  for (const board of boards) {
    if (hasWay(board)) answer.push(search(board));
    else answer.push(-1);                              //@ odd
  }
  return answer;                                       //@ end
}
`,
        java: `
import java.util.*;

${JAVA.trim()}

  static int search(String board) {
    Set<String> seen = new HashSet<>(List.of(board));
    List<String> ring = List.of(board);
    int moves = 0;
    while (!seen.contains(GOAL)) {
      List<String> later = new ArrayList<>();
      for (String old : ring) {
        for (String next : after(old)) if (seen.add(next)) later.add(next);
      }
      ring = later;                                    //@ ring
      moves++;                                         //@ ring
    }
    return moves;                                      //@ found
  }

  static int[] fewestMoves(String[] boards) {
    int[] answer = new int[boards.length];
    for (int k = 0; k < boards.length; k++) {
      if (hasWay(boards[k])) answer[k] = search(boards[k]);
      else answer[k] = -1;                             //@ odd
    }
    return answer;                                     //@ end
  }
}
`,
        cpp: `
${CPP('#include <unordered_set>').trim()}

int search(const string& start) {
  unordered_set<string> seen = {start};
  vector<string> ring = {start};
  int moves = 0;
  while (!seen.count(GOAL)) {
    vector<string> later;
    for (const string& old : ring) {
      for (const string& next : after(old)) {
        if (seen.insert(next).second) later.push_back(next);
      }
    }
    ring = later;                                      //@ ring
    moves++;                                           //@ ring
  }
  return moves;                                        //@ found
}

vector<int> fewestMoves(const vector<string>& boards) {
  vector<int> answer;
  for (const string& board : boards) {
    if (hasWay(board)) answer.push_back(search(board));
    else answer.push_back(-1);                         //@ odd
  }
  return answer;                                       //@ end
}
`,
      },
    },
    {
      id: 'one-walk-from-the-goal',
      name: 'One walk, beginning at the order',
      time: 'O(b + n)', space: 'O(b)',
      growth: false,
      cost: 'b stands for the 181,440 boards that can be reached. Each of them is looked at once at most and has up to four neighbours. After that every question is a single look into the map.',
      idea: [
        'All questions end at the same board. And every slide can be taken back: a tile that slid to the left can slide to the right again. So the way from the order to a board is **just as long** as the way from the board to the order.',
        'So begin at the order and walk in rings. Write down for each board in which ring you met it.',
        'Before that, sort out the boards that have no way, with the **pairs in the wrong order** from above. All others will turn up some time. As soon as the last one has been met, the walk can stop.',
        'Now look up each question. A board that is missing in the map has no way, and its answer is -1.',
      ],
      right: 'Turn a shortest way around, and it is a way in the other direction with the same number of slides. So both directions have the same shortest length, and the walk in rings finds it for all boards at once. Every board with an even number of wrong pairs can be reached, so the walk meets all that it waits for and comes to an end.',
      use: 'When many questions share one goal and every move can be taken back. If moves only go one way, walk along them backwards.',
      views: { board: { type: 'grid', label: 'one board of this ring', look: 'table' }, rings: { type: 'row', label: 'new boards in each ring, from ring 0 on', index: false }, missing: { type: 'set', label: 'boards still to be met' } },
      *steps({ boards }) {
        const { far, rings } = fromGoal(), missing = new Set(boards.filter((b) => far.has(b))), last = Math.max(0, ...[...missing].map((b) => far.get(b)))
        const way = wayFrom([...missing].find((b) => far.get(b) === last) ?? GOAL).reverse(), none = range(0, boards.length).filter((i) => !far.has(boards[i])).map((i) => i + 1)
        const draw = (marks, say, board, cells) => ({ at: marks, say, vars: {}, board, rings: { cells, tone: { now: [cells.length - 1] } }, missing: { cells: [...missing], tone: {} } })
        yield draw(['pairs', 'begin'], `The walk begins with the finished board, 0 moves away. ${none.length ? `Board ${none[0]} has an odd number of wrong pairs${none.length > 1 ? ', and it is not the only one' : ''}, so nobody waits for it.` : 'All boards that were asked for have a way.'}`, grid(GOAL), rings.slice(0, 1))
        let before = -1
        for (let k = 0; k <= last && missing.size; k++) {
          const met = [...missing].filter((b) => far.get(b) === k)
          if (k > 4 && !met.length) continue
          const cells = k > 5 ? [...rings.slice(0, 5), '…', rings[k]] : rings.slice(0, k + 1)
          if (k && !met.length) yield draw('ring', ['', `Two tiles can slide into the corner, so ${rings[1]} boards are one move away.`, `From there ${rings[2]} new ones, two moves away. Sliding straight back leads to an old one.`, `Ring 3 has ${rings[3]} boards. This one is three moves away from the order.`, `Ring 4 has ${rings[4]}. None of them was asked for.`][k], moved(way[k - 1], way[k]), cells)
          for (const board of met) {
            missing.delete(board)
            yield draw(k ? ['ring', 'met'] : 'met', `${k - before > 1 && k > 4 ? 'So it goes on. ' : ''}${k ? `In ring ${k} the walk meets board ${boards.indexOf(board) + 1}: ${k} ${k === 1 ? 'move' : 'moves'}.` : `Board ${boards.indexOf(board) + 1} is the order itself.`}${missing.size ? '' : ' Nothing is missing any more, so it stops.'}`, grid(board, { good: range(0, 9).map(at) }), cells)
          }
          before = k
        }
        const answer = boards.map((b) => far.get(b) ?? -1)
        yield { at: 'look', say: `One walk was enough for all. The answer is [${answer.join(', ')}].`, vars: {}, board: grid(GOAL, { good: range(0, 9).map(at) }), rings: { cells: last > 5 ? [...rings.slice(0, 5), '…', rings[last]] : rings.slice(0, last + 1), tone: {} }, missing: { cells: [], tone: {} } }
        return answer
      },
      code: {
        python: `
from collections import deque

${PYTHON.trim()}

def fewest_moves(boards):
    known, waiting = {GOAL: 0}, deque([GOAL])          #@ begin
    missing = {board for board in boards if has_way(board)}    #@ begin
    while missing:
        board = waiting.popleft()
        missing.discard(board)                         #@ met
        for other in after(board):
            if other not in known:
                known[other] = known[board] + 1        #@ ring
                waiting.append(other)                  #@ ring
    return [known.get(board, -1) for board in boards]  #@ look
`,
        js: `
${JS.trim()}

function fewestMoves(boards) {
  const known = new Map([[GOAL, 0]]), waiting = [GOAL];    //@ begin
  const missing = new Set(boards.filter(hasWay));      //@ begin
  for (let i = 0; missing.size > 0; i++) {
    const board = waiting[i];
    missing.delete(board);                             //@ met
    for (const other of after(board)) {
      if (known.has(other)) continue;
      known.set(other, known.get(board) + 1);          //@ ring
      waiting.push(other);                             //@ ring
    }
  }
  return boards.map((board) => known.get(board) ?? -1);    //@ look
}
`,
        java: `
import java.util.*;

${JAVA.trim()}

  static int[] fewestMoves(String[] boards) {
    Map<String, Integer> known = new HashMap<>();
    Deque<String> waiting = new ArrayDeque<>();
    known.put(GOAL, 0);                                //@ begin
    waiting.add(GOAL);                                 //@ begin
    Set<String> missing = new HashSet<>();
    for (String board : boards) if (hasWay(board)) missing.add(board);    //@ begin
    while (!missing.isEmpty()) {
      String board = waiting.poll();
      missing.remove(board);                           //@ met
      int moves = known.get(board);
      for (String other : after(board)) {
        if (known.containsKey(other)) continue;
        known.put(other, moves + 1);                   //@ ring
        waiting.add(other);                            //@ ring
      }
    }
    int[] answer = new int[boards.length];
    for (int k = 0; k < boards.length; k++) {
      answer[k] = known.getOrDefault(boards[k], -1);   //@ look
    }
    return answer;
  }
}
`,
        cpp: `
${CPP('#include <unordered_map>\n#include <unordered_set>').trim()}

vector<int> fewestMoves(const vector<string>& boards) {
  unordered_map<string, int> known = {{GOAL, 0}};      //@ begin
  vector<string> waiting = {GOAL};                     //@ begin
  unordered_set<string> missing;
  for (const string& board : boards) if (hasWay(board)) missing.insert(board);    //@ begin
  for (size_t i = 0; !missing.empty(); i++) {
    const string board = waiting[i];
    missing.erase(board);                              //@ met
    const int moves = known[board];
    for (const string& other : after(board)) {
      if (known.count(other)) continue;
      known[other] = moves + 1;                        //@ ring
      waiting.push_back(other);                        //@ ring
    }
  }
  vector<int> answer;
  for (const string& board : boards) {
    answer.push_back(known.count(board) ? known[board] : -1);    //@ look
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up the distances',
      js: `
function fewestMoves(boards) {
  return boards.map((board) => {
    let sum = 0;
    [...board].forEach((tile, place) => {
      if (tile === '.') return;
      const home = tile - 1;
      sum += Math.abs(Math.floor(place / 3) - Math.floor(home / 3)) + Math.abs(place % 3 - home % 3);
    });
    return sum;
  });
}
`,
    },
    { name: 'Slides over the edge of a row', js: walking({ edge: 'false' }) },
    { name: 'Counts the gap like a tile', js: walking({ read: "pairs(b.replace('.', '9')) % 2 ? -1 : known.get(b) ?? -1" }) },
    { name: 'Takes 0 for not found', js: walking({ read: 'known.get(b) || -1' }) },
    { name: 'Wants the gap in front', js: walking({ goal: '.12345678' }) },
    {
      name: 'Puts any tile into the gap',
      js: `
function fewestMoves(boards) {
  const goal = '12345678.';
  return boards.map((board) => {
    const places = [...board];
    let moves = 0;
    while (places.join('') !== goal) {
      const gap = places.indexOf('.');
      const from = gap === 8 ? places.findIndex((tile, i) => tile !== goal[i]) : places.indexOf(goal[gap]);
      places[gap] = places[from];
      places[from] = '.';
      moves++;
    }
    return moves;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up how far each tile is from home', text: 'The sum is never too large, because a slide moves one tile by one place. But it is often too small, as tiles have to make room for each other. And it knows nothing of boards without a way.', wrong: 'Adds up the distances', shows: { boards: ['15243678.'] } },
    { title: 'One place left or right in the text', text: 'In the text the end of one row stands directly beside the beginning of the next. On the board these two places are far apart. Check that both lie in the same row, or write down the neighbours of each place once.', wrong: 'Slides over the edge of a row', shows: { boards: ['12374.586'] } },
    { title: 'The gap counted as a tile', text: 'For the test whether there is a way, only the eight tiles count. With the gap as a ninth one the number changes with nearly every slide, and good boards are thrown out.', wrong: 'Counts the gap like a tile', shows: { boards: ['123.56478'] } },
    { title: 'A distance of 0', text: 'The finished board is found, and its distance is 0. In some languages a quick “or -1” treats this 0 as if nothing had been found.', wrong: 'Takes 0 for not found', shows: { boards: ['1234567.8', GOAL] } },
  ],
  questions: [
    { q: 'Why can exactly half of all boards be solved?', a: 'Every slide keeps the number of wrong pairs even or odd. Swap any two tiles in a board, and an even number becomes odd. So the boards come in couples, one of each kind, and there are equally many of both. A walk that never stops early meets 181,440 boards, which is all of the even half.' },
    { q: 'Do you need the test with the pairs for the walk from the goal?', a: 'Not for the answer: a board without a way is never met, so it is missing in the map in any case. But without the test the walk would wait for such a board until it has seen all 181,440. With the test it can stop after a few rings when only near boards are asked for.' },
    { q: 'Could a better search for each board do as well?', a: 'A search from both ends at once looks at about 3,000 boards on average, far fewer than a search from one end. For one board that is very good. For 10,000 boards it is still more than ten million, while the single walk stays at 181,440.' },
    { q: 'Why not keep the boards as lists of numbers?', a: 'In many languages a set compares lists by where they are kept, not by what is in them. Then every board looks new and the walk never ends. A text, or a number made of the nine digits, is compared by its content.' },
    { q: 'What about a frame of 4 by 4?', a: 'There are more than ten million million boards then, so no walk through all of them is possible. One searches for each board alone, with a good guess of how far it still is.' },
  ],
  related: ['push-a-crate-to-its-place', 'board-game-with-ladders', 'search-with-a-sense-of-direction', 'fewest-swaps-between-two-texts-with-equal-letters', 'measure-with-two-jugs'],
}
