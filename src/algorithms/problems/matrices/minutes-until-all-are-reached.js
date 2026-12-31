const AROUND = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const cell = (r, c) => `row ${r}, column ${c}`
const cellsOf = (yard, sign) => yard.flatMap((row, r) => [...row].map((x, c) => [r, c, x])).filter(([, , x]) => x === sign).map(([r, c]) => [r, c])
const minutes = (n) => (n === 1 ? '1 minute' : `${n} minutes`)
const lanterns = (n) => (n === 1 ? 'one lantern' : `${n} lanterns`)
// what is drawn: the minute in which a lantern was lit, or its sign
const shown = (yard) => { // [the rows, the minute of each lantern]
  const rows = yard.map((row) => [...row].map((x) => (x === '*' ? 0 : x))), waves = [cellsOf(yard, '*')]
  while (waves.at(-1).length) {
    const next = []
    for (const [r, c] of waves.at(-1)) for (const [dr, dc] of AROUND) if (rows[r + dr]?.[c + dc] === 'o') { rows[r + dr][c + dc] = waves.length; next.push([r + dr, c + dc]) }
    waves.push(next)
  }
  return [rows, waves.slice(0, -1)]
}

export default {
  rank: 132,
  title: 'Minutes until all are reached',
  known: ['multi-source breadth-first search'],
  also: ['rotting oranges', 'time to spread in a grid'],
  level: 'medium',
  tags: ['breadth-first search', 'matrix', 'queue', 'graph'],
  topics: ['graph-traversal', 'queues'],
  about: 'Each minute every lit lantern lights the dark ones next to it. After how many minutes do all of them burn?',

  task: [
    'Paper lanterns stand in a yard that is divided into squares. `*` is a lantern that burns, `o` is a dark one, and `.` is an empty square.',
    'Every minute, each burning lantern lights the dark ones directly above, below, left and right of it, all at the same moment. Return after how many minutes no lantern is dark any more. Return -1 if one of them is never reached, and 0 if none is dark at the start.',
  ],
  call: {
    name: 'minutesUntilLit',
    takes: { yard: { type: 'string[]', label: 'Rows of the yard', least: 1, upTo: 150, most: 7 } },
    gives: 'int',
    valid({ yard }) {
      if (!yard[0].length || yard.some((row) => row.length !== yard[0].length)) return 'Yard: all rows need the same number of squares, at least one.'
      if (yard[0].length > 150) return 'Yard: at most 150 squares in a row.'
      if (yard.some((row) => /[^*o.]/.test(row))) return 'Yard: use * for a burning lantern, o for a dark one and . for an empty square.'
    },
  },
  examples: [
    { in: { yard: ['*o.oo', '.o..o', '.ooo*'] }, out: 3, why: 'Two lanterns burn at the start, and their light comes from both ends. The dark ones farthest away are lit in minute 3: the second square from the left in the bottom row and the second from the right in the top row.' },
    { in: { yard: ['*o.o'] }, out: -1, why: 'The empty square cuts off the last lantern. Nobody ever lights it.' },
    { in: { yard: ['*.*'] }, out: 0, why: 'No lantern is dark, so there is nothing to wait for.' },
  ],
  limits: [
    { is: '1 to 150 rows and 1 to 150 columns', so: 'That is up to 22,500 squares. Along a winding row the light can travel for thousands of minutes, so do not look at every square each time.' },
    { is: 'Several lanterns can burn at the start, or none', so: 'All of them spread at the same time. If none burns and one is dark, the answer is -1.', met: ({ yard }) => !yard.some((row) => row.includes('*')) },
  ],
  hints: [
    'Play the first two minutes by hand. Which lanterns light others in the second minute?',
    'Only a lantern that was lit in the minute before can still have dark neighbours. All older ones are finished.',
    'Keep the lanterns of the last minute in a list and build the next list from it. What belongs in the very first list?',
  ],
  asks: {
    views: { yard: { type: 'grid', label: 'yard: a lit lantern shows its minute', look: 'map' } },
    *steps({ yard }) {
      const [rows, waves] = shown(yard), last = waves.length - 1, until = (m) => rows.map((row) => row.map((x) => (typeof x === 'number' && x > m ? 'o' : x)))
      yield { say: 'You get a yard with lanterns. Those with a 0 burn at the start, those with an o are dark.', yard: { rows: until(0), tone: { now: waves[0] } } }
      yield { say: 'In minute 1, both light their neighbours, at the same moment.', yard: { rows: until(1), tone: { kept: waves[0], now: waves[1] } } }
      yield { say: 'In minute 2, the new ones pass the light on. Corners do not count, and empty squares pass nothing on.', yard: { rows: until(2), tone: { kept: waves.slice(0, 2).flat(), now: waves[2] } } }
      yield { say: `In minute ${last}, the last dark ones are lit.`, yard: { rows, tone: { kept: waves.slice(0, last).flat(), now: waves[last] } } }
      yield { say: `Asked for is the number of minutes until then: ${last}. If a lantern stayed dark for ever, it would be -1.`, yard: { rows, tone: { good: waves.flat() } } }
    },
  },
  cases: [
    { name: 'Only empty squares', in: { yard: ['..', '..'] } },
    { name: 'One dark lantern, no light', in: { yard: ['o'] } },
    { name: 'Light from the middle', in: { yard: ['ooo', 'o*o', 'ooo'] } },
    { name: 'One long row', in: { yard: ['ooooo*'] } },
    { name: 'Light from both ends', in: { yard: ['*ooooo*'] } },
    { name: 'Each light has its own group', in: { yard: ['*o.oo*'] } },
    { name: 'Touching only at a corner', in: { yard: ['*.', '.o'] } },
    { name: 'A way with turns', in: { yard: ['*ooo', '...o', 'oooo', 'o...', 'oooo'] } },
    { name: 'One group has no light', in: { yard: ['*oo..', '....o', 'o*..o'] } },
    { name: 'Back up and to the left', in: { yard: ['ooo', 'o.o', 'o.*'] } },
  ],
  large: [150],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(2, 6), empty = r.pick([0.1, 0.25]), lit = n ? 0.002 : 0.12
    return { yard: r.list(rows, () => r.list(cols, () => (r.chance(empty) ? '.' : r.chance(lit) ? '*' : 'o')).join('')) }
  },
  worst: (n) => ({ yard: Array.from({ length: n }, (_, r) => {
    const row = r % 2 === 0 ? 'o'.repeat(n) : r % 4 === 1 ? '.'.repeat(n - 1) + 'o' : 'o' + '.'.repeat(n - 1)
    return r ? row : '*' + row.slice(1)
  }) }),

  approaches: [
    {
      id: 'look-everywhere-each-minute',
      name: 'Look at every square in every minute',
      time: 'O((r · c)²)', space: 'O(r · c)',
      cost: 'With r rows and c columns: each minute looks at all r · c squares, and in a winding row of lanterns there can be about half as many minutes as squares.',
      idea: [
        'Play it through. In each minute, go through the whole yard and write down every dark lantern that has a burning neighbour. Only then light all of them at once.',
        'If the list is empty, nothing will ever change again. Either all lanterns burn by then, or the rest is out of reach.',
      ],
      right: 'It does exactly what the task says, minute by minute. The list is important: whoever lights a lantern while still going through the yard lets it pass the light on in the same minute.',
      use: 'For small yards, or when the rule depends on all neighbours at once, such as “at least two of them must burn”.',
      views: { yard: { type: 'grid', label: 'yard: a lit lantern shows its minute', look: 'map' } },
      *steps({ yard }) {
        const rows = yard.map((row) => [...row].map((x) => (x === '*' ? 0 : x))), burning = cellsOf(yard, '*')
        let minute = 0
        const dark = () => rows.flat().filter((x) => x === 'o').length
        yield { at: 'begin', say: `Minute 0: ${burning.length ? `${lanterns(burning.length)} ${burning.length === 1 ? 'burns' : 'burn'}` : 'nothing burns'}, ${dark()} ${dark() === 1 ? 'is' : 'are'} dark.`, vars: { minutes: minute }, yard: { rows, tone: { now: burning } } }
        for (;;) {
          const next = []
          rows.forEach((row, r) => row.forEach((x, c) => { if (x === 'o' && AROUND.some(([dr, dc]) => typeof rows[r + dr]?.[c + dc] === 'number')) next.push([r, c]) }))
          if (!next.length) break
          yield { at: 'look', say: `Look at all squares. ${next.length === 1 ? 'One dark lantern has' : `${next.length} dark lanterns have`} a burning neighbour. Only write ${next.length === 1 ? 'it' : 'them'} down for now.`, vars: { minutes: minute }, yard: { rows, tone: { kept: [...burning], pair: next } } }
          minute++
          for (const [r, c] of next) rows[r][c] = minute
          yield { at: 'light', say: `Minute ${minute}: light ${next.length === 1 ? 'it' : next.length === 2 ? 'both at once' : `all ${next.length} at once`}. ${dark() ? `${dark()} still dark.` : 'None is dark any more.'}`, vars: { minutes: minute }, yard: { rows, tone: { kept: [...burning], now: next } } }
          burning.push(...next)
        }
        const left = dark(), out = left ? -1 : minute
        yield { at: 'end', say: left ? `No dark lantern has a burning neighbour, but ${left} ${left === 1 ? 'is' : 'are'} still dark. The answer is -1.` : `No lantern is dark any more. It took ${minutes(minute)}.`, vars: { minutes: minute }, yard: { rows, tone: left ? { kept: burning, bad: rows.flatMap((row, r) => row.map((x, c) => [r, c, x])).filter(([, , x]) => x === 'o').map(([r, c]) => [r, c]) } : { good: burning } } }
        return out
      },
      code: {
        python: `
def minutes_until_lit(yard):
    yard = [list(row) for row in yard]
    rows, cols = len(yard), len(yard[0])
    minutes = 0                                      #@ begin

    def light_near(r, c):
        return (r > 0 and yard[r - 1][c] == "*"
                or r + 1 < rows and yard[r + 1][c] == "*"
                or c > 0 and yard[r][c - 1] == "*"
                or c + 1 < cols and yard[r][c + 1] == "*")

    while True:
        to_light = [(r, c) for r in range(rows) for c in range(cols)   #@ look
                    if yard[r][c] == "o" and light_near(r, c)]         #@ look
        if not to_light:
            break
        for r, c in to_light:                        #@ light
            yard[r][c] = "*"                         #@ light
        minutes += 1                                 #@ light

    return -1 if any("o" in row for row in yard) else minutes   #@ end
`,
        js: `
function minutesUntilLit(yard) {
  const grid = yard.map((row) => [...row]);
  const rows = grid.length, cols = grid[0].length;
  let minutes = 0;                                           //@ begin

  function lightNear(r, c) {
    return (r > 0 && grid[r - 1][c] === "*") || (r + 1 < rows && grid[r + 1][c] === "*")
      || (c > 0 && grid[r][c - 1] === "*") || (c + 1 < cols && grid[r][c + 1] === "*");
  }

  while (true) {
    const toLight = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === "o" && lightNear(r, c)) toLight.push([r, c]);   //@ look
      }
    }
    if (toLight.length === 0) break;
    for (const [r, c] of toLight) grid[r][c] = "*";          //@ light
    minutes++;                                               //@ light
  }

  return grid.some((row) => row.includes("o")) ? -1 : minutes;   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean lightNear(char[][] grid, int r, int c) {
    int rows = grid.length, cols = grid[0].length;
    return (r > 0 && grid[r - 1][c] == '*') || (r + 1 < rows && grid[r + 1][c] == '*')
        || (c > 0 && grid[r][c - 1] == '*') || (c + 1 < cols && grid[r][c + 1] == '*');
  }

  static int minutesUntilLit(String[] yard) {
    int rows = yard.length, cols = yard[0].length();
    char[][] grid = new char[rows][];
    for (int r = 0; r < rows; r++) grid[r] = yard[r].toCharArray();
    int minutes = 0;                                         //@ begin

    while (true) {
      List<int[]> toLight = new ArrayList<>();
      for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
          if (grid[r][c] == 'o' && lightNear(grid, r, c)) toLight.add(new int[]{r, c});   //@ look
        }
      }
      if (toLight.isEmpty()) break;
      for (int[] at : toLight) grid[at[0]][at[1]] = '*';     //@ light
      minutes++;                                             //@ light
    }

    for (char[] row : grid) {
      for (char x : row) if (x == 'o') return -1;            //@ end
    }
    return minutes;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

bool lightNear(const vector<string>& yard, int r, int c) {
  int rows = yard.size(), cols = yard[0].size();
  return (r > 0 && yard[r - 1][c] == '*') || (r + 1 < rows && yard[r + 1][c] == '*')
      || (c > 0 && yard[r][c - 1] == '*') || (c + 1 < cols && yard[r][c + 1] == '*');
}

int minutesUntilLit(vector<string> yard) {
  int rows = yard.size(), cols = yard[0].size();
  int minutes = 0;                                           //@ begin

  while (true) {
    vector<pair<int, int>> toLight;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (yard[r][c] == 'o' && lightNear(yard, r, c)) toLight.push_back({r, c});   //@ look
      }
    }
    if (toLight.empty()) break;
    for (auto [r, c] : toLight) yard[r][c] = '*';            //@ light
    minutes++;                                               //@ light
  }

  for (const string& row : yard) {
    if (row.find('o') != string::npos) return -1;            //@ end
  }
  return minutes;                                            //@ end
}
`,
      },
    },
    {
      id: 'waves-from-all-lights',
      name: 'Send out waves from all lights at once',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'One reading of the yard to find the lights. After that each lantern is in a wave once and looks at its four neighbours once.',
      idea: [
        'Only lanterns that were lit in the last minute can have dark neighbours left. So keep just those, as a wave. The first wave holds all lanterns that burn at the start.',
        'Each minute, go through the wave, light the dark neighbours and collect them for the next wave. Count the dark lanterns down as well. Stop when none is left, or when the wave is empty.',
      ],
      right: 'The first wave holds everything at distance 0 from a light, the next everything at distance 1, and so on, because a lantern is lit by the first wave that touches it. So the number of the wave is the minute. If dark lanterns are left when a wave is empty, no way leads to them.',
      use: 'The usual choice whenever something spreads in equal steps from several places at once: the nearest exit for each cell, or how far each house is from the next shop.',
      views: {
        yard: { type: 'grid', label: 'yard: a lit lantern shows its minute', look: 'map' },
        wave: { type: 'queue', label: 'wave: row,column of the lanterns lit last' },
        next: { type: 'queue', label: 'next wave' },
      },
      *steps({ yard }) {
        const rows = yard.map((row) => [...row].map((x) => (x === '*' ? 0 : x))), lit = cellsOf(yard, '*')
        let dark = cellsOf(yard, 'o').length, wave = [...lit], next = [], minute = 0
        const names = (list) => ({ cells: list.map((p) => p.join()) })
        const draw = (at, say, tone = {}) => ({ at, say, vars: { minutes: minute, dark }, yard: { rows, tone: { kept: lit, ...tone } }, wave: names(wave), next: names(next) })
        yield draw('begin', `${wave.length ? `The first wave: ${lanterns(wave.length)} ${wave.length === 1 ? 'burns' : 'burn'} already.` : 'Nothing burns, so the first wave is empty.'} ${dark} ${dark === 1 ? 'is' : 'are'} dark.`, { now: [...wave] })
        while (dark && wave.length) {
          minute++
          next = []
          yield draw('minute', `Minute ${minute} begins. The wave of ${lanterns(wave.length)} looks for dark neighbours.`, { now: [...wave] })
          while (wave.length) {
            const [r, c] = wave.shift(), fresh = []
            for (const [dr, dc] of AROUND) {
              const y = r + dr, x = c + dc
              if (rows[y]?.[x] !== 'o') continue
              rows[y][x] = minute
              dark--
              next.push([y, x])
              fresh.push([y, x])
            }
            lit.push(...fresh)
            yield draw(fresh.length ? ['spread', 'light'] : 'spread', `The lantern in ${cell(r, c)} ${fresh.length ? `lights ${fresh.length === 1 ? 'one neighbour' : `${fresh.length} neighbours`}` : 'has no dark neighbour'}. ${dark ? `${dark} still dark.` : 'None is dark any more.'}`, { now: [[r, c]], good: fresh })
          }
          wave = next
          next = []
        }
        const out = dark ? -1 : minute
        yield draw('end', dark ? `The wave is empty, but ${dark} ${dark === 1 ? 'lantern is' : 'lanterns are'} still dark. The answer is -1.` : `All lanterns burn after ${minutes(minute)}.`, dark ? { bad: rows.flatMap((row, r) => row.map((x, c) => [r, c, x])).filter(([, , x]) => x === 'o').map(([r, c]) => [r, c]) } : { good: lit })
        return out
      },
      code: {
        python: `
def minutes_until_lit(yard):
    yard = [list(row) for row in yard]
    rows, cols = len(yard), len(yard[0])
    wave = [(r, c) for r in range(rows) for c in range(cols) if yard[r][c] == "*"]   #@ begin
    dark = sum(row.count("o") for row in yard)       #@ begin
    minutes = 0                                      #@ begin

    while dark > 0 and wave:
        minutes += 1                                 #@ minute
        next_wave = []                               #@ minute
        for r, c in wave:                            #@ spread
            for y, x in (r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1):   #@ spread
                if 0 <= y < rows and 0 <= x < cols and yard[y][x] == "o":
                    yard[y][x] = "*"                 #@ light
                    dark -= 1                        #@ light
                    next_wave.append((y, x))         #@ light
        wave = next_wave

    return -1 if dark > 0 else minutes               #@ end
`,
        js: `
function minutesUntilLit(yard) {
  const grid = yard.map((row) => [...row]);
  const rows = grid.length, cols = grid[0].length;
  let wave = [], dark = 0, minutes = 0;              //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === "*") wave.push([r, c]);     //@ begin
      if (grid[r][c] === "o") dark++;                //@ begin
    }
  }

  while (dark > 0 && wave.length > 0) {
    minutes++;                                       //@ minute
    const next = [];                                 //@ minute
    for (const [r, c] of wave) {                     //@ spread
      for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {   //@ spread
        if (y < 0 || y === rows || x < 0 || x === cols || grid[y][x] !== "o") continue;
        grid[y][x] = "*";                            //@ light
        dark--;                                      //@ light
        next.push([y, x]);                           //@ light
      }
    }
    wave = next;
  }

  return dark > 0 ? -1 : minutes;                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};

  static int minutesUntilLit(String[] yard) {
    int rows = yard.length, cols = yard[0].length();
    char[][] grid = new char[rows][];
    List<int[]> wave = new ArrayList<>();            //@ begin
    int dark = 0, minutes = 0;                       //@ begin
    for (int r = 0; r < rows; r++) {
      grid[r] = yard[r].toCharArray();
      for (int c = 0; c < cols; c++) {
        if (grid[r][c] == '*') wave.add(new int[]{r, c});   //@ begin
        if (grid[r][c] == 'o') dark++;               //@ begin
      }
    }

    while (dark > 0 && !wave.isEmpty()) {
      minutes++;                                     //@ minute
      List<int[]> next = new ArrayList<>();          //@ minute
      for (int[] at : wave) {                        //@ spread
        for (int[] step : AROUND) {                  //@ spread
          int y = at[0] + step[0], x = at[1] + step[1];
          if (y < 0 || y == rows || x < 0 || x == cols || grid[y][x] != 'o') continue;
          grid[y][x] = '*';                          //@ light
          dark--;                                    //@ light
          next.add(new int[]{y, x});                 //@ light
        }
      }
      wave = next;
    }

    return dark > 0 ? -1 : minutes;                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

int minutesUntilLit(vector<string> yard) {
  int rows = yard.size(), cols = yard[0].size();
  const vector<pair<int, int>> around{{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
  vector<pair<int, int>> wave;                       //@ begin
  int dark = 0, minutes = 0;                         //@ begin
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (yard[r][c] == '*') wave.push_back({r, c});   //@ begin
      if (yard[r][c] == 'o') dark++;                 //@ begin
    }
  }

  while (dark > 0 && !wave.empty()) {
    minutes++;                                       //@ minute
    vector<pair<int, int>> next;                     //@ minute
    for (auto [r, c] : wave) {                       //@ spread
      for (auto [dy, dx] : around) {                 //@ spread
        int y = r + dy, x = c + dx;
        if (y < 0 || y == rows || x < 0 || x == cols || yard[y][x] != 'o') continue;
        yard[y][x] = '*';                            //@ light
        dark--;                                      //@ light
        next.push_back({y, x});                      //@ light
      }
    }
    wave = next;
  }

  return dark > 0 ? -1 : minutes;                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts one wave too many',
      js: `
function minutesUntilLit(yard) {
  const grid = yard.map((row) => [...row]);
  let wave = [], minutes = 0;
  grid.forEach((row, r) => row.forEach((x, c) => { if (x === '*') wave.push([r, c]); }));
  while (wave.length) {
    const next = [];
    for (const [r, c] of wave) for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (grid[y]?.[x] === 'o') { grid[y][x] = '*'; next.push([y, x]); }
    }
    minutes++;
    wave = next;
  }
  return grid.some((row) => row.includes('o')) ? -1 : minutes;
}
`,
    },
    {
      name: 'Starts from the first light only',
      js: `
function minutesUntilLit(yard) {
  const grid = yard.map((row) => [...row]), r0 = grid.findIndex((row) => row.includes('*'));
  let dark = grid.flat().filter((x) => x === 'o').length, minutes = 0;
  let wave = r0 < 0 ? [] : [[r0, grid[r0].indexOf('*')]];
  const seen = new Set(wave.map(String));
  while (dark && wave.length) {
    minutes++;
    const next = [];
    for (const [r, c] of wave) for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      const sign = grid[y]?.[x], key = y + ',' + x;
      if (!sign || sign === '.' || seen.has(key)) continue;
      seen.add(key);
      if (sign === 'o') dark--;
      next.push([y, x]);
    }
    wave = next;
  }
  return dark ? -1 : minutes;
}
`,
    },
    {
      name: 'Lets a new light spread in the same minute',
      js: `
function minutesUntilLit(yard) {
  const grid = yard.map((row) => [...row]);
  let minutes = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[0].length; c++) {
      if (grid[r][c] !== 'o' || ![grid[r - 1]?.[c], grid[r + 1]?.[c], grid[r][c - 1], grid[r][c + 1]].includes('*')) continue;
      grid[r][c] = '*';
      changed = true;
    }
    if (changed) minutes++;
  }
  return grid.some((row) => row.includes('o')) ? -1 : minutes;
}
`,
    },
    {
      name: 'Forgets the lanterns that are never reached',
      js: `
function minutesUntilLit(yard) {
  const grid = yard.map((row) => [...row]);
  let wave = [], minutes = -1;
  grid.forEach((row, r) => row.forEach((x, c) => { if (x === '*') wave.push([r, c]); }));
  while (wave.length) {
    const next = [];
    for (const [r, c] of wave) for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (grid[y]?.[x] === 'o') { grid[y][x] = '*'; next.push([y, x]); }
    }
    minutes++;
    wave = next;
  }
  return Math.max(0, minutes);
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting one wave too many', text: 'The lanterns lit last form a wave too, but it lights nothing. If you count every wave, the answer is one too large. Stop as soon as no lantern is dark.', wrong: 'Counts one wave too many', shows: { yard: ['*o'] } },
    { title: 'Sending out one light after the other', text: 'All lights start at the same time, so all of them belong into the first wave. Starting from only one gives times that are too long.', wrong: 'Starts from the first light only', shows: { yard: ['*ooo*'] } },
    { title: 'Passing the light on too early', text: 'If you change the yard while reading it, a lantern lit just now lights the next one in the same minute. A whole row can burn after one reading.', wrong: 'Lets a new light spread in the same minute', shows: { yard: ['*ooo'] } },
    { title: 'Not looking for dark ones at the end', text: 'The waves also end when the rest is out of reach. Count the dark lanterns, and if some are left, return -1.', wrong: 'Forgets the lanterns that are never reached', shows: { yard: ['*.o'] } },
  ],
  questions: [
    { q: 'Why not walk from every light on its own?', a: 'It works if you keep the smallest time for each lantern. But with many lights you go over the same yard again and again. One shared start needs a single walk.' },
    { q: 'What does “multi-source” mean?', a: 'That the search begins in several places at once. Think of one extra lantern that is linked to all burning ones: from there it is an ordinary breadth-first search, only one step longer.' },
    { q: 'Would a stack do instead of the waves?', a: 'No. A stack runs far along one way first and may reach a lantern by a detour. Only going wave by wave makes sure that the first contact is the earliest.' },
    { q: 'How do I find the minute of each single lantern?', a: 'Write the number of the wave into the square instead of a sign. The drawings here do just that. The answer is then the largest number.' },
  ],
  related: ['fill-an-area-with-colour', 'count-the-islands', 'level-order-of-a-tree'],
}
