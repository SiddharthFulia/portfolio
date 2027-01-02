const MOVES = [['R', 0, 1], ['D', 1, 0], ['L', 0, -1], ['U', -1, 0]]
const NAME = { R: 'right', D: 'down', L: 'left', U: 'up' }
const either = (xs, word = 'or') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`)
const cellsOf = (n) => (n === 1 ? '1 cell' : `${n} cells`)
const waysOf = (n) => (n === 1 ? '1 way' : `${n} ways`)
const has = (list, [r, c]) => list.some(([y, x]) => y === r && x === c)
const spell = (text) => text || 'no step'

// The cells of a way that is given as letters
const trail = (text) => [...text].reduce((list, l) => { const [, a, b] = MOVES.find((m) => m[0] === l), [r, c] = list.at(-1); return [...list, [r + a, c + b]] }, [[0, 0]])
// The maze with a number on each cell of the way
const floor = (maze, way = [], tone = {}) => ({
  rows: maze.map((row, r) => [...row].map((x, c) => { const n = way.findIndex(([y, z]) => y === r && z === c); return n < 0 ? x : n })),
  left: maze.map((_, r) => r), top: [...maze[0]].map((_, c) => c), tone,
})
const around = (maze, way, [r, c]) => MOVES.map(([l, a, b]) => [l, r + a, c + b]).filter(([, y, x]) => maze[y]?.[x] === '.' && !has(way, [y, x]))
const isExit = (maze, [r, c]) => r === maze.length - 1 && c === maze[0].length - 1
// All free cells that hang together with the exit when the cells of the way are closed
function litFrom(maze, way) {
  const list = [[maze.length - 1, maze[0].length - 1]]
  for (const cell of list) for (const [, y, x] of around(maze, way, cell)) if (!has(list, [y, x])) list.push([y, x])
  return list
}
// How many cells the search without a look ahead enters from here on
const effort = (maze, way) => (isExit(maze, way.at(-1)) ? 1 : 1 + around(maze, way, way.at(-1)).reduce((sum, [, y, x]) => sum + effort(maze, [...way, [y, x]]), 0))

// The choices so far as a tree that grows. A red circle is a branch nobody enters, its note says how much hangs there.
function sprout() {
  const cells = [''], kids = [[]], notes = {}
  const add = (under, text, note) => { const id = cells.push(text) - 1; kids.push([]); kids[under].push(id); if (note) notes[id] = `−${note}`; return id }
  // With more than nine ends only what hangs beside the way down stays open, or a phone is too narrow
  const draw = (way, tone) => {
    const shown = kids.filter((k) => !k.length).length > 9 ? kids.map((k, id) => (way.includes(id) ? k : [])) : kids, seen = new Set([0, ...shown.flat()])
    return { cells, kids: shown, notes, tone: Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, ids.filter((id) => seen.has(id))])) }
  }
  return { add, draw }
}

export default {
  rank: 548,
  title: 'All ways through a maze',
  known: ['rat in a maze'],
  also: ['all paths in a grid with obstacles', 'print all paths of a maze', 'self-avoiding walks'],
  level: 'medium',
  tags: ['backtracking', 'depth-first search', 'matrix', 'recursion'],
  topics: ['graph-traversal', 'stacks'],
  about: 'List every way a mouse can take through a small maze to the cheese without stepping on a cell twice.',

  task: [
    'Two children have built a maze out of cardboard for their mouse. `maze` holds its rows: `.` is a free cell and `#` a wall. The mouse is put down at the upper left, the cheese lies at the lower right. Both cells are free.',
    'The mouse runs from cell to cell, right, down, left or up, and never enters a cell a second time. At the cheese it stops. Return all ways it can take, each written with the letters `R`, `D`, `L` and `U`, one for each step. If the cheese cannot be reached, return an empty list.',
  ],
  call: {
    name: 'waysThrough',
    takes: { maze: { type: 'string[]', label: 'Rows of the maze', least: 1, upTo: 5, most: 4 } },
    gives: 'string[]',
    valid({ maze }) {
      if (!maze[0].length || maze.some((row) => row.length !== maze[0].length)) return 'Maze: all rows need the same number of cells, at least one.'
      if (maze[0].length > 5) return 'Maze: at most 5 cells in a row.'
      if (maze.some((row) => /[^#.]/.test(row))) return 'Maze: use # for a wall and . for a free cell.'
      if (maze[0][0] !== '.' || maze.at(-1).at(-1) !== '.') return 'Maze: the first and the last cell have to be free.'
    },
  },
  examples: [
    { in: { maze: ['..#.', '#.#.', '#...', '....'] }, out: ['RDDRRD', 'RDDRDR', 'RDDDRR', 'RDDDRURD'], why: 'Three ways take 6 steps. The fourth goes down to the last row, one cell up again and round by the right side: 8 steps.' },
    { in: { maze: ['.....', '.###.', '.....'] }, out: ['RRRRDD', 'DDRRRR'], why: 'Round the wall on one side or on the other.' },
    { in: { maze: ['.#', '..', '#.'] }, out: ['DRD'], why: 'The mouse never has a choice.' },
    { in: { maze: ['..#.', '.#..', '#...'] }, out: [], why: 'The walls stand corner to corner, and the mouse cannot run diagonally.' },
  ],
  limits: [
    { is: '1 to 5 rows', so: 'It has to stay small, because the answer grows wildly: 5 by 5 cells without a wall have 8,512 ways.' },
    { is: '1 to 5 cells in a row', so: 'With at most 25 cells no way is longer than 24 steps.', met: ({ maze }) => maze[0].length === 5 || maze[0].length === 1 },
  ],
  hints: [
    'Let the mouse run until it stands at the cheese or cannot go on. What do you change to get the next way?',
    'A cell that is part of this way is closed for this way only. When has it to be opened again?',
    'The mouse has just closed a cell behind it. Which cells can it forget from now on, because the cheese can no longer be reached through them?',
  ],
  asks: {
    views: { maze: { type: 'grid', label: 'maze, solid cells are walls', look: 'map' }, ways: { type: 'set', label: 'ways' } },
    *steps({ maze }) {
      const all = ['RDDRRD', 'RDDDRURD', 'RDDRDR', 'RDDDRR']
      const draw = (say, text, look, n, good = []) => { const way = text === null ? [] : trail(text); return { say, maze: floor(maze, way, text === null ? { now: [[0, 0], [3, 3]] } : { [look]: way }), ways: { cells: all.slice(0, n), tone: { good } } } }
      yield draw('The mouse sits at the upper left, the cheese lies at the lower right. In between are walls.', null, 'now', 0)
      yield draw('One way: right, down, down, right, right, down. The numbers count the steps. Written down it is RDDRRD.', all[0], 'good', 1, [all[0]])
      yield draw('Detours count too. Here the mouse runs up once, and it takes 8 steps.', all[1], 'good', 2, [all[1]])
      yield draw('This way ends in a corner. Running back would mean to enter a cell twice, so it leads nowhere.', 'RDDRRUU', 'bad', 2)
      yield draw('Four ways lead to the cheese. Return all of them as rows of letters, in any order.', null, 'now', 4, all)
    },
  },
  hidden: [
    { name: 'Mouse and cheese in one cell', in: { maze: ['.'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A corridor', in: { maze: ['.....'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A shaft', in: { maze: ['.', '.', '.'] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'A square without walls', in: { maze: ['..', '..'] }, breaks: 'Code that forgets to close the first cell.', catches: ['Forgets to close the first cell'] },
    { name: 'A room of three by three', in: { maze: ['...', '...', '...'] }, breaks: 'Code that never opens a cell again.', catches: ['Never opens a cell again', 'Runs only right and down', 'Forgets to close the first cell', 'Lists only the shortest ways'] },
    { name: 'Only to the left goes on', in: { maze: ['...', '##.', '...', '.##', '...'] }, breaks: 'Code that runs only right and down.', catches: ['Runs only right and down'] },
    { name: 'The mouse is walled in', in: { maze: ['.#..', '#...', '....'] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'The cheese is walled in', in: { maze: ['....', '...#', '..#.'] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Four by five without walls', in: { maze: ['....', '....', '....', '....', '....'] }, breaks: 'Code that lists only the shortest ways.', catches: ['Never opens a cell again', 'Runs only right and down', 'Forgets to close the first cell', 'Lists only the shortest ways'] },
    { name: 'Five by five with two walls', in: { maze: ['.....', '.#...', '.....', '...#.', '.....'] }, breaks: 'Code that never opens a cell again, or that lists only the shortest ways.', catches: ['Never opens a cell again', 'Runs only right and down', 'Forgets to close the first cell', 'Lists only the shortest ways'] },
  ],
  same: 'any order',
  random: (r) => {
    const rows = r.int(1, 4), cols = r.int(2, rows === 4 ? 4 : 5), wall = rows * cols > 11 ? 0.32 : 0.2
    const maze = r.list(rows, () => r.list(cols, () => (r.chance(wall) ? '#' : '.')))
    maze[0][0] = maze[rows - 1][cols - 1] = '.'
    return { maze: maze.map((row) => row.join('')) }
  },

  approaches: [
    {
      id: 'copy-every-way',
      name: 'Extend all ways by one step at a time',
      time: 'O(k · 3ᵏ)', space: 'O(k · 3ᵏ)',
      cost: 'k is the number of free cells. From each cell but the first there are at most 3 ways on, and a way has at most k cells. Every unfinished way is stored with all it needs, its letters and its used cells.',
      idea: [
        'Begin with one way that has no step yet. Then work in rounds: take every unfinished way and make a longer copy of it for each free cell next to its end.',
        'Each way remembers for itself which cells it has used, as a number with one bit for each cell. A copy gets one bit more. Ways that stand at the cheese go to the answer, ways that cannot go on disappear.',
      ],
      right: 'After round s the list holds every way of s steps that has not reached the cheese. A way of s + 1 steps is one of those with a step added, and all steps that are possible are added. No way has more steps than there are cells, so the rounds end.',
      use: 'When the ways should come out shortest first, or when you only want the first few. For all ways it needs a lot of memory.',
      views: { maze: { type: 'grid', label: 'how many unfinished ways end in a cell', look: 'map' }, open: { type: 'set', label: 'unfinished ways' }, found: { type: 'set', label: 'ways to the cheese' } },
      *steps({ maze }) {
        const found = []
        let open = [['', [[0, 0]]]], round = 0
        const draw = (at, say, fresh = [], tone = 'now') => {
          const ends = open.map(([, way]) => way.at(-1)), rows = maze.map((row, r) => [...row].map((x, c) => ends.filter(([y, z]) => y === r && z === c).length || x))
          return { at, say, vars: { round, open: open.length }, maze: { ...floor(maze), rows, tone: { [tone]: ends } }, open: { cells: open.map(([text]) => text || '-') }, found: { cells: found.map((x) => x || '-'), tone: { good: fresh.map((x) => x || '-') } } }
        }
        yield draw('begin', 'One way to begin with: the mouse sits at the upper left and has not moved. It is the only unfinished way.')
        while (open.length) {
          const longer = [], done = [], stuck = open.filter(([, way]) => !isExit(maze, way.at(-1)) && !around(maze, way, way.at(-1)).length).length
          for (const [text, way] of open) {
            if (isExit(maze, way.at(-1))) { done.push(text); continue }
            for (const [l, y, x] of around(maze, way, way.at(-1))) longer.push([text + l, [...way, [y, x]]])
          }
          const before = open.length - done.length
          found.push(...done)
          open = longer
          round++
          const first = done.length ? `${either(done.map(spell), 'and')} ${done.length > 1 ? 'stand' : 'stands'} at the cheese and ${done.length > 1 ? 'go' : 'goes'} to the answer. ` : ''
          const rest = before ? `${stuck ? `${waysOf(stuck)} cannot go on and ${stuck > 1 ? 'disappear' : 'disappears'}. ` : ''}${longer.length ? `Longer copies: ${waysOf(longer.length)} of ${round} ${round === 1 ? 'step' : 'steps'}.` : 'Nothing is left to extend.'}` : ''
          yield draw(done.length ? ['found', ...(longer.length ? ['copy'] : [])] : longer.length ? 'copy' : ['try', 'next'], (first + rest).trim().slice(0, 170), done)
        }
        yield draw('end', `No unfinished way is left. ${found.length ? `${waysOf(found.length)} ${found.length > 1 ? 'lead' : 'leads'} to the cheese` : 'The cheese cannot be reached'}.`, found)
        return found
      },
      code: {
        python: `
def ways_through(maze):
    rows, cols = len(maze), len(maze[0])
    moves = [("R", 0, 1), ("D", 1, 0), ("L", 0, -1), ("U", -1, 0)]
    found = []
    ways = [("", 0, 0, 1)]                                    #@ begin
    while ways:
        longer = []
        for text, r, c, used in ways:
            if r == rows - 1 and c == cols - 1:
                found.append(text)                            #@ found
                continue
            for letter, down, right in moves:
                y, x = r + down, c + right
                if not (0 <= y < rows and 0 <= x < cols) or maze[y][x] == "#":
                    continue
                bit = 1 << (y * cols + x)
                if not used & bit:                            #@ try
                    longer.append((text + letter, y, x, used | bit))   #@ copy
        ways = longer                                         #@ next
    return found                                              #@ end
`,
        js: `
const MOVES = [['R', 0, 1], ['D', 1, 0], ['L', 0, -1], ['U', -1, 0]];

function waysThrough(maze) {
  const rows = maze.length, cols = maze[0].length, found = [];
  let ways = [['', 0, 0, 1]];                                 //@ begin
  while (ways.length) {
    const longer = [];
    for (const [text, r, c, used] of ways) {
      if (r === rows - 1 && c === cols - 1) {
        found.push(text);                                     //@ found
        continue;
      }
      for (const [letter, down, right] of MOVES) {
        const y = r + down, x = c + right, bit = 1 << (y * cols + x);
        if (y < 0 || y === rows || x < 0 || x === cols || maze[y][x] === '#') continue;
        if (!(used & bit)) longer.push([text + letter, y, x, used | bit]);   //@ copy try
      }
    }
    ways = longer;                                            //@ next
  }
  return found;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static class Way {
    String text;
    int r, c, used;

    Way(String text, int r, int c, int used) {
      this.text = text;
      this.r = r;
      this.c = c;
      this.used = used;
    }
  }

  static List<String> waysThrough(String[] maze) {
    int rows = maze.length, cols = maze[0].length();
    int[] down = {0, 1, 0, -1}, right = {1, 0, -1, 0};
    List<String> found = new ArrayList<>();
    List<Way> ways = new ArrayList<>();
    ways.add(new Way("", 0, 0, 1));                           //@ begin
    while (!ways.isEmpty()) {
      List<Way> longer = new ArrayList<>();
      for (Way way : ways) {
        if (way.r == rows - 1 && way.c == cols - 1) {
          found.add(way.text);                                //@ found
          continue;
        }
        for (int m = 0; m < 4; m++) {
          int y = way.r + down[m], x = way.c + right[m];
          if (y < 0 || y == rows || x < 0 || x == cols) continue;
          int bit = 1 << (y * cols + x);
          if (maze[y].charAt(x) == '#' || (way.used & bit) != 0) continue;   //@ try
          String text = way.text + "RDLU".charAt(m);
          longer.add(new Way(text, y, x, way.used | bit));    //@ copy
        }
      }
      ways = longer;                                          //@ next
    }
    return found;                                             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Way { string text; int r, c, used; };

vector<string> waysThrough(const vector<string>& maze) {
  int rows = maze.size(), cols = maze[0].size();
  int down[] = {0, 1, 0, -1}, right[] = {1, 0, -1, 0};
  vector<string> found;
  vector<Way> ways = {{"", 0, 0, 1}};                         //@ begin
  while (!ways.empty()) {
    vector<Way> longer;
    for (const Way& way : ways) {
      if (way.r == rows - 1 && way.c == cols - 1) {
        found.push_back(way.text);                            //@ found
        continue;
      }
      for (int m = 0; m < 4; m++) {
        int y = way.r + down[m], x = way.c + right[m];
        if (y < 0 || y == rows || x < 0 || x == cols || maze[y][x] == '#') continue;
        int bit = 1 << (y * cols + x);
        if (way.used & bit) continue;                         //@ try
        longer.push_back({way.text + "RDLU"[m], y, x, way.used | bit});   //@ copy
      }
    }
    ways = longer;                                            //@ next
  }
  return found;                                               //@ end
}
`,
      },
    },
    {
      id: 'mark-and-free',
      name: 'Close the cell, go on, open it again',
      time: 'O(k · 3ᵏ)', space: 'O(r · c)',
      cost: 'With k free cells, at most 3 choices at each cell and up to k letters to copy for each way found. In 5 by 5 cells without a wall it enters 90,111 cells for 8,512 ways. Only one way is stored, and a copy of the maze with r · c cells.',
      idea: [
        'One mouse, one maze, one way. When the mouse enters a cell, close it. Then try the neighbours that are free, one after the other, and for each go on in the same manner.',
        'When all neighbours have been tried, step back: take the last letter away and open the cell again. For the next way it is as free as before.',
      ],
      right: 'While the mouse stands in a cell, exactly the cells of its way are closed, because each one is closed on entering and opened on leaving. So it never crosses its own way. And since every free neighbour is tried at every cell, each possible way is walked once.',
      use: 'The usual way to walk through all paths. Without the opening it would be a plain search that finds out only whether there is a way.',
      views: { maze: { type: 'grid', label: 'the way so far, numbered', look: 'map' }, tree: { type: 'tree', label: 'one circle for each choice, faint: in vain' }, found: { type: 'set', label: 'ways to the cheese' } },
      *steps({ maze }) {
        const found = [], way = [[0, 0]], line = [0], good = [], vain = [], tree = sprout()
        let text = '', entered = 1, useless = 0
        const draw = (at, say, tone, chips = []) => ({ at, say, vars: { way: text || 'none', entered }, maze: floor(maze, way, { [tone]: [...way] }), tree: tree.draw(line, { kept: good, gone: vain, [tone]: line.slice(1) }), found: { cells: found.map((x) => x || '-'), tone: { good: chips.map((x) => x || '-') } } })
        // Goes on as long as there is just one free cell, and tells what is there at the end
        function* run(lead, marks) {
          const from = way.length, forced = []
          let next = around(maze, way, way.at(-1))
          while (!isExit(maze, way.at(-1)) && next.length === 1) { way.push(next[0].slice(1)); text += next[0][0]; forced.push(NAME[next[0][0]]); entered++; next = around(maze, way, way.at(-1)) }
          const on = forced.length ? `${lead ? 'Then only' : 'Only'} ${either(forced.length > 3 ? [`${forced.length} steps without a choice`] : forced, 'and')} ${forced.length > 1 && forced.length < 4 ? 'are' : 'is'} possible. `.replace('Only', lead ? 'only' : 'Only') : ''
          const before = found.length
          if (isExit(maze, way.at(-1))) {
            found.push(text)
            yield draw([...marks, 'found'].slice(-3), `${lead}${on}The cheese. Write down ${spell(text)}.`, 'good', [text])
          } else if (!next.length) yield draw([...marks, 'closed'].slice(-3), `${lead}${on}All cells around are walls or closed. A dead end.`, 'bad')
          else {
            yield draw([...marks, 'mark'].slice(-3), `${lead}${on}Here ${either(next.map(([l]) => NAME[l]), 'and')} are free.`, 'now')
            for (const [i, [l, y, x]] of next.entries()) {
              const id = tree.add(line.at(-1), l), sofar = text, size = way.length, had = found.length, start = entered
              line.push(id); way.push([y, x]); text += l; entered++
              yield* run(`${i ? 'Step back to the fork and open the cells again. ' : ''}Go ${NAME[l]}. `, i ? ['back', 'step'] : ['step'])
              way.length = size; text = sofar; line.pop();
              (found.length > had ? good : vain).push(id)
              if (found.length === had) useless += entered - start
            }
          }
          if (found.length === before) return
          way.length = from
        }
        yield* run('', ['begin'])
        way.length = 1; text = ''
        yield draw('end', `Every choice has been tried. ${entered === 1 ? 'One cell was' : `${entered} cells were`} entered for ${found.length ? waysOf(found.length) : 'nothing'}${useless && found.length ? `, ${useless} of them led nowhere` : ''}.`, 'now', [...found])
        return found
      },
      code: {
        python: `
def ways_through(maze):
    rows, cols = len(maze), len(maze[0])
    moves = [("R", 0, 1), ("D", 1, 0), ("L", 0, -1), ("U", -1, 0)]
    wall = [False] * (cols + 2)
    free = [wall] + [[False] + [x == "." for x in row] + [False] for row in maze] + [wall]
    found, way = [], []                              #@ begin

    def go(r, c):
        if r == rows and c == cols:
            found.append("".join(way))               #@ found
            return
        free[r][c] = False                           #@ mark
        for letter, down, right in moves:
            if not free[r + down][c + right]:        #@ closed
                continue
            way.append(letter)                       #@ step
            go(r + down, c + right)
            way.pop()
        free[r][c] = True                            #@ back

    go(1, 1)
    return found                                     #@ end
`,
        js: `
const MOVES = [['R', 0, 1], ['D', 1, 0], ['L', 0, -1], ['U', -1, 0]];

function waysThrough(maze) {
  const rows = maze.length, cols = maze[0].length, wall = '#'.repeat(cols + 2);
  const framed = [wall, ...maze.map((row) => '#' + row + '#'), wall];
  const free = framed.map((row) => [...row].map((x) => x === '.'));
  const found = [], way = [];                        //@ begin

  function go(r, c) {
    if (r === rows && c === cols) {
      found.push(way.join(''));                      //@ found
      return;
    }
    free[r][c] = false;                              //@ mark
    for (const [letter, down, right] of MOVES) {
      if (!free[r + down][c + right]) continue;      //@ closed
      way.push(letter);                              //@ step
      go(r + down, c + right);
      way.pop();
    }
    free[r][c] = true;                               //@ back
  }

  go(1, 1);
  return found;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[] DOWN = {0, 1, 0, -1}, RIGHT = {1, 0, -1, 0};
  static boolean[][] free;
  static int rows, cols;

  static List<String> waysThrough(String[] maze) {
    rows = maze.length;
    cols = maze[0].length();
    free = new boolean[rows + 2][cols + 2];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) free[r + 1][c + 1] = maze[r].charAt(c) == '.';
    }
    List<String> found = new ArrayList<>();
    go(1, 1, new StringBuilder(), found);            //@ begin
    return found;                                    //@ end
  }

  static void go(int r, int c, StringBuilder way, List<String> found) {
    if (r == rows && c == cols) {
      found.add(way.toString());                     //@ found
      return;
    }
    free[r][c] = false;                              //@ mark
    for (int m = 0; m < 4; m++) {
      if (!free[r + DOWN[m]][c + RIGHT[m]]) continue;   //@ closed
      way.append("RDLU".charAt(m));                  //@ step
      go(r + DOWN[m], c + RIGHT[m], way, found);
      way.setLength(way.length() - 1);
    }
    free[r][c] = true;                               //@ back
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Mouse {
  int rows, cols;
  vector<vector<bool>> free;
  string way = "";                                   //@ begin
  vector<string> found = {};

  void go(int r, int c) {
    if (r == rows && c == cols) {
      found.push_back(way);                          //@ found
      return;
    }
    const int down[] = {0, 1, 0, -1}, right[] = {1, 0, -1, 0};
    free[r][c] = false;                              //@ mark
    for (int m = 0; m < 4; m++) {
      if (!free[r + down[m]][c + right[m]]) continue;   //@ closed
      way += "RDLU"[m];                              //@ step
      go(r + down[m], c + right[m]);
      way.pop_back();
    }
    free[r][c] = true;                               //@ back
  }
};

vector<string> waysThrough(const vector<string>& maze) {
  int rows = maze.size(), cols = maze[0].size();
  Mouse mouse{rows, cols, vector<vector<bool>>(rows + 2, vector<bool>(cols + 2, false))};
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) mouse.free[r + 1][c + 1] = maze[r][c] == '.';
  }
  mouse.go(1, 1);
  return mouse.found;                                //@ end
}
`,
      },
    },
    {
      id: 'light-from-the-cheese',
      name: 'Enter only cells that still see the cheese',
      time: 'O(k² · W)', space: 'O(r · c)',
      growth: false,
      cost: 'W is the number of ways, k the number of free cells. Every cell the mouse enters lies on some way of the answer, so it enters at most k · W cells, and spreads the light over at most k cells each time. The copy of the maze has r · c cells.',
      idea: [
        'Each closed cell can cut the maze in two. If the cheese is on the other side, all running in here is in vain, however many cells there are.',
        'So before the mouse goes on, spread light from the cheese: over its free neighbours, their free neighbours and so on. Walls and the cells of the way let no light through. The mouse enters lit cells only.',
        'Stepping back works as before. The light is spread anew at each cell, because the closed cells are others.',
      ],
      right: 'A cell without light has no free connection to the cheese, so no way can go through it, and skipping it loses nothing. From a lit cell there is at least one way on. So the mouse never has to turn round without having found something.',
      use: 'When dead ends are large, or when you need only some of the ways and none of the search may be wasted. For small open rooms the plain search is quicker, since spreading light costs time too.',
      views: { maze: { type: 'grid', label: 'blue: light from the cheese, red: dark', look: 'map' }, tree: { type: 'tree', label: 'one circle for each choice, red: not entered' }, found: { type: 'set', label: 'ways to the cheese' } },
      *steps({ maze }) {
        const found = [], way = [[0, 0]], line = [0], done = [], cut = [], tree = sprout()
        let text = '', entered = 1, saved = 0
        const draw = (at, say, tone, light = null, chips = []) => {
          const dark = light ? maze.flatMap((row, r) => [...row].flatMap((x, c) => (x === '.' && !has(way, [r, c]) && !has(light, [r, c]) ? [[r, c]] : []))) : []
          return { at, say, vars: { way: text || 'none', entered }, maze: floor(maze, way, { ...(light && { pair: light, bad: dark }), [tone]: [...way] }), tree: tree.draw(line, { kept: done, bad: cut, [tone]: line.slice(1) }), found: { cells: found.map((x) => x || '-'), tone: { good: chips.map((x) => x || '-') } } }
        }
        function* run(lead, marks) {
          const forced = []
          let next = around(maze, way, way.at(-1)), light = litFrom(maze, way)
          while (!isExit(maze, way.at(-1)) && next.length === 1 && has(light, next[0].slice(1))) { way.push(next[0].slice(1)); text += next[0][0]; forced.push(NAME[next[0][0]]); entered++; next = around(maze, way, way.at(-1)); light = litFrom(maze, way) }
          const on = forced.length ? `${lead ? 'Then' : 'First'} ${forced.length > 3 ? `${forced.length} steps without a choice` : either(forced, 'and')}. ` : ''
          if (isExit(maze, way.at(-1))) {
            found.push(text)
            yield draw([...marks, 'found'].slice(-3), `${lead}${on}The cheese. Write down ${spell(text)}.`, 'good', null, [text])
            return
          }
          const lit = next.filter(([, y, x]) => has(light, [y, x])), dark = next.filter((q) => !lit.includes(q))
          let lost = 0
          for (const [l, y, x] of dark) { const n = effort(maze, [...way, [y, x]]); lost += n; cut.push(tree.add(line.at(-1), l, n)) }
          saved += lost
          const names = (list) => either(list.map(([l]) => NAME[l]), 'and')
          const say = !next.length ? 'There is no free cell around it.' : !lit.length ? `${names(dark)} ${dark.length > 1 ? 'are' : 'is'} dark: no light comes from the cheese.` : dark.length ? `Light falls on ${names(lit)}, but ${names(dark)} ${dark.length > 1 ? 'lie' : 'lies'} in the dark. Not entered, that saves ${cellsOf(lost)}.` : `${names(lit)} ${lit.length > 1 ? 'are lit. Both can work' : 'is lit'}.`
          yield draw([...marks, 'light', ...(dark.length || !next.length ? ['dark'] : [])].slice(-3), `${lead}${on}${say[0].toUpperCase()}${say.slice(1).replace('Both', lit.length > 2 ? 'All' : 'Both')}`, 'now', light)
          for (const [i, [l, y, x]] of lit.entries()) {
            const id = tree.add(line.at(-1), l), sofar = text, size = way.length
            line.push(id); way.push([y, x]); text += l; entered++
            yield* run(`${i ? 'Step back to the fork. ' : ''}Go ${NAME[l]}. `, i ? ['back', 'step'] : ['step'])
            way.length = size; text = sofar; line.pop(); done.push(id)
          }
        }
        yield* run('', ['begin'])
        way.length = 1; text = ''
        yield draw('end', `${found.length ? `${waysOf(found.length)}, and ${entered === 1 ? 'one cell was' : `${entered} cells were`} entered` : 'The cheese cannot be reached, and the mouse did not have to run at all'}.${saved ? ` The dark cells would have cost ${cellsOf(saved)} more.` : found.length ? ' No step was in vain.' : ''}`, 'now', null, [...found])
        return found
      },
      code: {
        python: `
def ways_through(maze):
    rows, cols = len(maze), len(maze[0])
    moves = [("R", 0, 1), ("D", 1, 0), ("L", 0, -1), ("U", -1, 0)]
    free = {(r, c) for r in range(rows) for c in range(cols) if maze[r][c] == "."}
    exit_cell = (rows - 1, cols - 1)
    found, way = [], []                              #@ begin

    def light():
        lit, todo = {exit_cell}, [exit_cell]
        for r, c in todo:
            for _, down, right in moves:
                cell = (r + down, c + right)
                if cell in free and cell not in lit:
                    lit.add(cell)
                    todo.append(cell)
        return lit

    def go(r, c):
        if (r, c) == exit_cell:
            found.append("".join(way))               #@ found
            return
        free.remove((r, c))
        lit = light()                                #@ light
        for letter, down, right in moves:
            if (r + down, c + right) not in lit:     #@ dark
                continue
            way.append(letter)                       #@ step
            go(r + down, c + right)
            way.pop()
        free.add((r, c))                             #@ back

    go(0, 0)
    return found                                     #@ end
`,
        js: `
const MOVES = [['R', 0, 1], ['D', 1, 0], ['L', 0, -1], ['U', -1, 0]];

function waysThrough(maze) {
  const rows = maze.length, cols = maze[0].length, wall = '#'.repeat(cols + 2);
  const framed = [wall, ...maze.map((row) => '#' + row + '#'), wall];
  const free = framed.map((row) => [...row].map((x) => x === '.'));
  const found = [], way = [];                        //@ begin

  function light() {
    const lit = free.map((row) => row.map(() => false)), todo = [[rows, cols]];
    lit[rows][cols] = true;
    for (const [r, c] of todo) {
      for (const [, down, right] of MOVES) {
        const y = r + down, x = c + right;
        if (free[y][x] && !lit[y][x]) { lit[y][x] = true; todo.push([y, x]); }
      }
    }
    return lit;
  }

  function go(r, c) {
    if (r === rows && c === cols) {
      found.push(way.join(''));                      //@ found
      return;
    }
    free[r][c] = false;
    const lit = light();                             //@ light
    for (const [letter, down, right] of MOVES) {
      if (!lit[r + down][c + right]) continue;       //@ dark
      way.push(letter);                              //@ step
      go(r + down, c + right);
      way.pop();
    }
    free[r][c] = true;                               //@ back
  }

  go(1, 1);
  return found;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[] DOWN = {0, 1, 0, -1}, RIGHT = {1, 0, -1, 0};
  static boolean[][] free;
  static int rows, cols;

  static List<String> waysThrough(String[] maze) {
    rows = maze.length;
    cols = maze[0].length();
    free = new boolean[rows + 2][cols + 2];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) free[r + 1][c + 1] = maze[r].charAt(c) == '.';
    }
    List<String> found = new ArrayList<>();
    go(1, 1, new StringBuilder(), found);            //@ begin
    return found;                                    //@ end
  }

  static void spread(boolean[][] lit, int r, int c) {
    lit[r][c] = true;
    for (int m = 0; m < 4; m++) {
      int y = r + DOWN[m], x = c + RIGHT[m];
      if (free[y][x] && !lit[y][x]) spread(lit, y, x);
    }
  }

  static void go(int r, int c, StringBuilder way, List<String> found) {
    if (r == rows && c == cols) {
      found.add(way.toString());                     //@ found
      return;
    }
    free[r][c] = false;
    boolean[][] lit = new boolean[rows + 2][cols + 2];
    spread(lit, rows, cols);                         //@ light
    for (int m = 0; m < 4; m++) {
      if (!lit[r + DOWN[m]][c + RIGHT[m]]) continue;   //@ dark
      way.append("RDLU".charAt(m));                  //@ step
      go(r + DOWN[m], c + RIGHT[m], way, found);
      way.setLength(way.length() - 1);
    }
    free[r][c] = true;                               //@ back
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

using Field = vector<vector<bool>>;
const int DOWN[] = {0, 1, 0, -1}, RIGHT[] = {1, 0, -1, 0};

struct Mouse {
  int rows, cols;
  Field free;
  string way = "";                                   //@ begin
  vector<string> found = {};

  void spread(Field& lit, int r, int c) {
    lit[r][c] = true;
    for (int m = 0; m < 4; m++) {
      int y = r + DOWN[m], x = c + RIGHT[m];
      if (free[y][x] && !lit[y][x]) spread(lit, y, x);
    }
  }

  void go(int r, int c) {
    if (r == rows && c == cols) {
      found.push_back(way);                          //@ found
      return;
    }
    free[r][c] = false;
    Field lit(rows + 2, vector<bool>(cols + 2, false));
    spread(lit, rows, cols);                         //@ light
    for (int m = 0; m < 4; m++) {
      if (!lit[r + DOWN[m]][c + RIGHT[m]]) continue;   //@ dark
      way += "RDLU"[m];                              //@ step
      go(r + DOWN[m], c + RIGHT[m]);
      way.pop_back();
    }
    free[r][c] = true;                               //@ back
  }
};

vector<string> waysThrough(const vector<string>& maze) {
  int rows = maze.size(), cols = maze[0].size();
  Mouse mouse{rows, cols, Field(rows + 2, vector<bool>(cols + 2, false))};
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) mouse.free[r + 1][c + 1] = maze[r][c] == '.';
  }
  mouse.go(1, 1);
  return mouse.found;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never opens a cell again',
      js: `
function waysThrough(maze) {
  const found = [], seen = maze.map((row) => [...row].map((x) => x === '#')), rows = maze.length, cols = maze[0].length;
  const go = (r, c, way) => {
    if (r < 0 || r === rows || c < 0 || c === cols || seen[r][c]) return;
    if (r === rows - 1 && c === cols - 1) { found.push(way); return; }
    seen[r][c] = true;
    go(r, c + 1, way + 'R'); go(r + 1, c, way + 'D'); go(r, c - 1, way + 'L'); go(r - 1, c, way + 'U');
  };
  go(0, 0, '');
  return found;
}
`,
    },
    {
      name: 'Runs only right and down',
      js: `
function waysThrough(maze) {
  const found = [], rows = maze.length, cols = maze[0].length;
  const go = (r, c, way) => {
    if (r === rows || c === cols || maze[r][c] === '#') return;
    if (r === rows - 1 && c === cols - 1) { found.push(way); return; }
    go(r, c + 1, way + 'R'); go(r + 1, c, way + 'D');
  };
  go(0, 0, '');
  return found;
}
`,
    },
    {
      name: 'Forgets to close the first cell',
      js: `
function waysThrough(maze) {
  const found = [], seen = maze.map((row) => [...row].map((x) => x === '#')), rows = maze.length, cols = maze[0].length;
  const go = (r, c, way) => {
    if (r === rows - 1 && c === cols - 1) { found.push(way); return; }
    for (const [l, a, b] of [['R', 0, 1], ['D', 1, 0], ['L', 0, -1], ['U', -1, 0]]) {
      const y = r + a, x = c + b;
      if (y < 0 || y === rows || x < 0 || x === cols || seen[y][x]) continue;
      seen[y][x] = true; go(y, x, way + l); seen[y][x] = false;
    }
  };
  go(0, 0, '');
  return found;
}
`,
    },
    {
      name: 'Lists only the shortest ways',
      js: `
function waysThrough(maze) {
  const rows = maze.length, cols = maze[0].length;
  let ways = [['', 0, 0, [0]]];
  while (ways.length) {
    const done = ways.filter(([, r, c]) => r === rows - 1 && c === cols - 1);
    if (done.length) return done.map(([way]) => way);
    ways = ways.flatMap(([way, r, c, used]) => [['R', 0, 1], ['D', 1, 0], ['L', 0, -1], ['U', -1, 0]].map(([l, a, b]) => [way + l, r + a, c + b]).filter(([, y, x]) => maze[y]?.[x] === '.' && !used.includes(y * cols + x)).map(([w, y, x]) => [w, y, x, [...used, y * cols + x]]));
  }
  return [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving cells closed', text: 'If the last line is missing, a cell stays closed for all later ways, also for those that come to it from another side. The first way is right, most of the others are lost.', wrong: 'Never opens a cell again', shows: { maze: ['...', '...'] } },
    { title: 'Running towards the cheese only', text: 'The cheese is down on the right, but walls can force the mouse up or to the left for a while. All four directions have to be tried at each cell.', wrong: 'Runs only right and down', shows: { maze: ['..#.', '#.#.', '#...', '....'] } },
    { title: 'Forgetting the cell under the mouse', text: 'The mouse has been in the first cell from the beginning. If that cell is not closed, the mouse can run a circle and come through it a second time.', wrong: 'Forgets to close the first cell', shows: { maze: ['..', '..', '..'] } },
    { title: 'Stopping at the shortest length', text: 'The first round that reaches the cheese gives the shortest ways. Here all ways are wanted, so the unfinished ones have to go on.', wrong: 'Lists only the shortest ways', shows: { maze: ['...', '.#.', '...', '...'] } },
  ],
  questions: [
    { q: 'Why do I have to open the cells again?', a: 'Because closed means used on this way. The next way is another one, and it may use the same cell at another moment. In a search for one single way the cells can stay closed, since a cell that led nowhere will never lead anywhere.' },
    { q: 'How many ways can a small maze have?', a: 'From corner to corner, without walls: 12 in a room of 3 by 3 cells, 184 in 4 by 4 and 8,512 in 5 by 5. With 6 by 6 cells it is more than a million, and no list can hold that comfortably.' },
    { q: 'Can I count the ways without walking them all?', a: 'If the mouse may only go right and down, yes, a table does it. With all four directions a cell alone says too little, because it matters which cells are used already. There are cleverer methods that go row by row, but they are long.' },
    { q: 'Is it worth spreading the light at every cell?', a: 'It costs up to 25 looks for each cell entered. In an open room that is more than the dark cells would cost, so the plain search is quicker. With long dead ends, or a cheese behind a wall, it saves far more than it costs.' },
  ],
  related: ['shortest-way-through-a-maze', 'trace-a-word-in-a-grid', 'all-ways-through-arrows-without-circles', 'ways-through-a-grid'],
}
