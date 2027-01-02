const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
/** A row in which no three neighbours have one colour. `colours` of them are used. */
const rowOf = (r, n, colours) => {
  const row = []
  while (row.length < n) { const c = r.int(1, colours), k = row.length; row.push(k > 1 && row[k - 1] === c && row[k - 2] === c ? (c % Math.max(2, colours)) + 1 : c) }
  return row
}

/** The rail for the pictures: the marbles that lie there as [number, colour], and the marks of those that burst. */
function railOf(row) {
  const line = row.map((c, i) => [i + 1, c]), mark = new Map()
  let last = row.length
  return {
    line, mark,
    place: (m) => line.findIndex(([k]) => k === m),
    /** Shoots, and returns the new number, where it came down and over which marks it went. */
    shoot([x, colour]) {
      const way = [x]
      while (mark.has(way[way.length - 1])) way.push(mark.get(way[way.length - 1]))
      for (let at = x; mark.has(at); at = mark.get(at)) if (mark.has(mark.get(at))) mark.set(at, mark.get(mark.get(at)))
      const to = way[way.length - 1]
      last++
      line.splice(to ? line.findIndex(([k]) => k === to) + 1 : 0, 0, [last, colour])
      return { m: last, to, way }
    },
    /** The places of the marbles of one colour around a place, or around the gap before it. */
    run(at, gap) {
      const c = line[gap ? at - 1 : at]?.[1]
      let lo = at, hi = gap ? at : at + 1
      while (c && lo > 0 && line[lo - 1][1] === c) lo--
      while (c && hi < line.length && line[hi][1] === c) hi++
      return [lo, hi]
    },
    burst(lo, hi) {
      const left = lo ? line[lo - 1][0] : 0, gone = line.splice(lo, hi - lo).map(([m]) => m)
      for (const m of gone) mark.set(m, left)
      return { left, gone, right: line[lo]?.[0] ?? 0 }
    },
    draw(tone = {}) { return { rows: [line.length ? line.map(([, c]) => c) : ['–']], top: line.length ? line.map(([m]) => m) : [''], tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((m) => [0, line.findIndex(([i]) => i === m)]).filter(([, j]) => j >= 0)])) } },
  }
}
const RAIL = { type: 'grid', look: 'table', label: 'the rail: numbers above, colours below' }
const spot = (to) => (to ? `behind marble ${to}` : 'to the front')
/** How a shot at a marble that is gone finds its place. */
const over = (way) => `Marble ${way[0]} has burst. ${way.slice(1).map((m, i) => `${i ? 'left of that one lay' : 'Left of its group lay'} ${m || 'the edge'}${i < way.length - 2 ? ', gone too' : ''}`).join(', ')}.`

/** A right answer as a text, and the wrong ones are this text with one place changed. */
const LINKS = `
function afterTheShots(row, shots) {
  const n = row.length, colour = [0, ...row], before = [], behind = [], mark = [];
  for (let m = 0; m <= n; m++) { before.push(m ? m - 1 : n); behind.push(m < n ? m + 1 : 0); mark.push(m); }
  for (let [x, c] of shots) {
    const marble = colour.length;
    while (mark[x] !== x) { mark[x] = mark[mark[x]]; x = mark[x]; }
    let left = x, right = behind[x], now = c, count = 1;
    colour.push(c); before.push(left); behind.push(right); mark.push(marble);
    behind[left] = marble; before[right] = marble;
    while (now) {
      while (colour[left] === now) { left = before[left]; count++; }
      while (colour[right] === now) { right = behind[right]; count++; }
      if (count < 3) break;
      for (let m = behind[left]; m !== right; m = behind[m]) mark[m] = left;
      behind[left] = right; before[right] = left;
      now = colour[left]; count = 0;
    }
  }
  const out = [];
  for (let m = behind[0]; m && out.length < colour.length; m = behind[m]) out.push(colour[m]);
  return out;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), LINKS)
const FOLLOW = 'while (mark[x] !== x) { mark[x] = mark[mark[x]]; x = mark[x]; }'

export default {
  rank: 9027,
  title: 'Row of marbles that burst in threes',
  known: ['doubly linked list', 'path compression', 'chain reaction'],
  also: ['simulate a marble shooter game', 'insert and remove runs of three in a linked list', 'nearest living predecessor after deletions'],
  level: 'hard',
  sections: ['stacks-and-queues'],
  parts: { 'linked-lists': 'neighbours-that-change', 'stacks-and-queues': 'collisions-and-removals' },
  tags: ['linked list', 'union-find', 'simulation'],
  topics: ['linked-lists', 'dsu'],
  about: 'Marbles are shot into a row, and three of one colour burst. Later shots still aim at marbles that have burst long ago.',

  task: [
    'Marbles lie on a rail. `row` holds their colours from left to right, 1 to 9, never three of one colour side by side. The marbles are numbered 1, 2, 3 and so on from the left.',
    'Then more marbles are shot onto the rail. `[x, c]` in `shots` is a marble of colour `c` that comes directly behind the marble with the **number** `x`, or to the very front if `x` is 0. Each shot marble gets the next free number.',
    'If a shot makes three or more neighbours of one colour, they all burst and the gap closes. If there are again three or more of one colour **where it closed**, they burst too, and so on.',
    'If marble `x` has burst already, the shot counts as if it named the marble that lay directly left of the group in which `x` burst, or 0 if there was none. If that one has burst later, the same holds for it. Return the colours on the rail at the end, from left to right.',
  ],
  call: {
    name: 'afterTheShots',
    takes: {
      row: { type: 'int[]', label: 'Colours on the rail', min: 1, max: 9, least: 0, upTo: 200000, most: 8 },
      shots: { type: 'int[][]', label: 'Shots (marble, colour)', min: 0, max: 399999, least: 0, upTo: 200000, most: 6 },
    },
    gives: 'int[]',
    valid({ row, shots }) {
      if (row.some((c, i) => i > 1 && row[i - 1] === c && row[i - 2] === c)) return 'The row may not begin with three of one colour side by side.'
      if (shots.some((s) => s.length !== 2)) return 'Each shot has two numbers: the marble it comes behind, and the colour.'
      if (shots.some(([, c]) => c < 1 || c > 9)) return 'The colours are 1 to 9.'
      const early = shots.findIndex(([x], i) => x > row.length + i)
      if (early >= 0) return `Shot ${early + 1} names marble ${shots[early][0]}, which has not come yet.`
    },
  },
  examples: [
    { in: { row: [1, 2, 3, 3, 2, 2], shots: [[3, 3], [3, 2], [1, 4]] }, out: [1, 4, 2], why: 'Three of colour 3 burst. Then 2 meets 2 2, and these burst as well. The second shot names marble 3. Left of its group lay marble 2, which is gone too, and left of that one lay marble 1. So it comes behind marble 1. The last shot comes in between.' },
    { in: { row: [5, 5], shots: [[1, 3], [1, 5], [3, 3], [5, 3]] }, out: [], why: 'After three shots the row is 5 5 3 3 5. The last one makes three of colour 3. They burst, 5 5 meets 5, and nothing is left.' },
    { in: { row: [], shots: [[0, 7], [0, 7], [2, 4]] }, out: [7, 4, 7], why: 'The rail is empty at first. Both marbles of colour 7 go to the front, so marble 2 lies left of marble 1. The last shot comes between them.' },
  ],
  limits: [
    { is: '0 to 200,000 marbles at first', so: 'Searching for a marble from the left for each shot costs up to 400,000 steps each time.' },
    { is: '0 to 200,000 shots', so: 'One shot can set off tens of thousands of bursts, and after that all others can aim at the marble in the middle of them.' },
  ],
  hints: [
    'A shot names a marble by its number, not by its place. How could you get to that marble without searching for it?',
    'If each marble knows the one before and the one behind it, how many notes change when a marble comes in? And when a whole stretch bursts?',
    'What should a marble remember when it bursts, so that a later shot finds its place? And if that leads over thousands of marbles that are gone, must the next shot go the same long way?',
  ],
  asks: {
    views: { rail: RAIL },
    *steps({ row, shots }) {
      const rail = railOf(row)
      yield { say: row.length ? `${row.length} marbles with the numbers 1 to ${row.length}. Below each number stands the colour.` : 'The rail is empty.', rail: rail.draw() }
      for (const shot of shots) {
        const { m, to, way } = rail.shoot(shot)
        let [lo, hi] = rail.run(rail.place(m), false), names = rail.line.slice(lo, hi).map(([k]) => k)
        yield { say: `${way.length > 1 ? `${over(way)} So marble` : 'Marble'} ${m} of colour ${shot[1]} comes ${spot(to)}.${hi - lo > 2 ? ` That makes ${hi - lo} of one colour.` : ''}`, rail: rail.draw(hi - lo > 2 ? { bad: names } : { now: [m] }) }
        while (hi - lo > 2) {
          rail.burst(lo, hi);
          [lo, hi] = rail.run(lo, true)
          names = rail.line.slice(lo, hi).map(([k]) => k)
          yield { say: hi - lo > 2 ? `They burst, and the gap closes. Again ${hi - lo} of one colour meet.` : 'They burst, and the gap closes. No three of one colour meet.', rail: rail.draw(hi - lo > 2 ? { bad: names } : {}) }
        }
      }
      yield { say: rail.line.length ? `Return the colours that are left: ${rail.line.map(([, c]) => c).join(', ')}.` : 'Nothing is left. Return an empty list.', rail: rail.draw({ good: rail.line.map(([m]) => m) }) }
    },
  },
  hidden: [
    { name: 'Nothing there, nothing shot', in: { row: [], shots: [] }, breaks: 'Looking at the first marble of an empty rail.' },
    { name: 'Everything to the front', in: { row: [6], shots: [[0, 2], [0, 6]] }, breaks: 'Taking 0 for a marble that is not there. It means the front of the rail.' },
    { name: 'The number is not the place', in: { row: [1, 2, 3, 4], shots: [[1, 5], [4, 6]] }, breaks: 'Counting to the fourth place. Marble 4 lies in the fifth place by then, and the 6 has to come last.', catches: ['Takes the number for the place'] },
    { name: 'Two meet and stay', in: { row: [1, 5, 5, 1, 2], shots: [[2, 5]] }, breaks: 'Bursting two marbles of one colour because they have just met. It still takes three.', catches: ['Lets two burst when a gap closes'] },
    { name: 'Two and two meet', in: { row: [8, 8, 3, 3, 8, 8, 1], shots: [[4, 3]] }, breaks: 'Taking away exactly three. When the gap closes, four of colour 8 lie there, and all four burst.', catches: ['Takes away three and never more', 'Stops after the first burst'] },
    { name: 'Behind one that has burst', in: { row: [6, 2, 2, 3], shots: [[2, 2], [3, 9], [5, 4]] }, breaks: 'Tying a marble to one that is gone, or leaving the shot out. Both shots come directly behind marble 1.', catches: ['Ties a shot to the marble that has burst', 'Loses the shots at marbles that have burst'] },
    { name: 'The one left of it bursts later', in: { row: [3, 8, 5, 5, 8], shots: [[4, 5], [2, 8], [3, 1], [6, 2]] }, breaks: 'Asking only once what lay left of the group. Marble 3 leads to 2, which has burst as well, and from there to 1.', catches: ['Asks only once what lay left'] },
    { name: 'Nothing lay left of it', in: { row: [4, 4, 7], shots: [[2, 4], [1, 9], [4, 2]] }, breaks: 'A group at the very front. Shots at its marbles go to the front, and not behind the 7.', catches: ['Shoots behind the one on the right instead'] },
    { name: 'A thousand marbles by chance', size: 1000, make: 'random', breaks: 'Any slip in a long game with bursts and shots at marbles that are gone.', catches: ['Stops after the first burst', 'Takes the number for the place'] },
    { name: 'Largest size, always at the end', size: 200000, make: 'worst', want: ({ row, shots }) => [...row, ...shots.map(([, c]) => c)], breaks: 'Searching the marble from the left. It is always the last one, and nothing ever bursts, so the row grows to 400,000.', catches: ['search-and-push'] },
    { name: 'Largest size, all at one burst marble', size: 200000, make(r, n) {
      const m = Math.floor((n + 1) / 3), left = range(0, m).flatMap((i) => [1 + (i % 9), 1 + (i % 9)]), right = range(0, m - 1).map((i) => 1 + (i % 9)).reverse()
      return { row: [...left, ...right], shots: [[2 * m, 1 + ((m - 1) % 9)], ...range(1, n).map((i) => [2 * m, 1 + (i % 2)])] }
    }, want: ({ shots }) => shots.slice(1).map(([, c]) => c).reverse(), breaks: 'Following all marks for each shot. The first one sets off 66,000 bursts, and the others aim at the marble that lay in the middle.', catches: ['search-and-push', 'Stops after the first burst'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Moving the rest of the row for each shot and each burst. 200,000 shots come down at any place.', catches: ['search-and-push', 'Shoots behind the one on the right instead'] },
  ],
  random(r, n = r.int(0, 7)) {
    const many = n > 8, colours = many ? 4 : r.int(2, 3), row = rowOf(r, n, colours)
    return { row, shots: r.list(many ? n : r.int(0, 6), (i) => [!many && r.chance(0.3) ? Math.max(0, n + i - r.int(0, 2)) : r.int(0, n + i), r.int(1, colours)]) }
  },
  worst: (n) => ({ row: range(0, n).map((i) => 1 + (i % 2)), shots: range(0, n).map((i) => [n + i, 1 + ((n + i) % 2)]) }),

  approaches: [
    {
      id: 'search-and-push',
      name: 'Keep the row in order and search for the marble',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each shot the marble is searched from the left, and everything behind it moves by one place. With 200,000 shots into up to 400,000 marbles that is about 80 billion steps.',
      idea: [
        'Keep two arrays side by side: the numbers and the colours of the marbles, in the order in which they lie on the rail. Put a 0 in front, so that the front is a marble like the others.',
        'For a shot find `x` among the numbers and push the new marble in behind it. Then go from there to both sides as long as the colour stays the same. Three or more are cut out, and the same look is taken at the place where the row has closed.',
        'Each marble that is cut out notes which one lay left of its group. A shot at it goes on from there.',
      ],
      right: 'The arrays hold the rail as it is at every moment. Before a shot no three of one colour lie side by side, so a new group of three has to contain the new marble. After a burst it has to reach over the place that closed, because on either side nothing has changed.',
      use: 'For a short row, or to check the faster way. It is also easy to draw.',
      views: { rail: RAIL },
      *steps({ row, shots }) {
        const rail = railOf(row)
        yield { at: 'begin', say: `Write down the numbers and the colours in the order of the rail${row.length ? '' : '. It is empty'}.`, rail: rail.draw() }
        for (const shot of shots) {
          const { m, to, way } = rail.shoot(shot)
          let [lo, hi] = rail.run(rail.place(m), false)
          const moved = rail.line.slice(rail.place(m) + 1).map(([k]) => k), many = moved.length
          yield { at: [...(way.length > 1 ? ['mark'] : []), 'find', 'push'], say: `${way.length > 1 ? `${over(way)} ` : ''}Push marble ${m} of colour ${shot[1]} in ${to ? `behind marble ${to}` : 'at the front'}. ${many ? `${many === 1 ? 'One marble has' : `${many} marbles have`} to move for it.` : 'It is the last one.'}`, rail: rail.draw({ now: [m], pair: moved }) }
          while (hi - lo > 2) {
            const names = rail.line.slice(lo, hi)
            yield { at: 'look', say: `${hi - lo} neighbours have colour ${names[0][1]}: marbles ${and(names.map(([k]) => k))}. They burst.`, rail: rail.draw({ bad: names.map(([k]) => k) }) }
            const { left, right } = rail.burst(lo, hi);
            [lo, hi] = rail.run(lo, true)
            yield { at: 'burst', say: `Cut them out. ${left ? `They note marble ${left}, which lay left of them` : 'Nothing lay left of them, so they note 0'}.${left && right ? ` Now ${left} and ${right} meet.` : ''}`, rail: rail.draw({ now: [left, right] }) }
          }
        }
        yield { at: 'end', say: rail.line.length ? `All shots are done. The colours are ${rail.line.map(([, c]) => c).join(', ')}.` : 'All shots are done, and nothing is left.', rail: rail.draw({ good: rail.line.map(([m]) => m) }) }
        return rail.line.map(([, c]) => c)
      },
      code: {
        python: `
def after_the_shots(row, shots):
    numbers = list(range(len(row) + 1))        #@ begin
    colours = [0] + row                        #@ begin
    lay_behind = {}
    for marble, (x, c) in enumerate(shots, len(row) + 1):
        while x in lay_behind:
            x = lay_behind[x]                  #@ mark
        at = numbers.index(x) + 1              #@ find
        numbers.insert(at, marble)             #@ push
        colours.insert(at, c)                  #@ push
        left, right = at, at
        while c != 0:
            while colours[left - 1] == c:
                left -= 1                      #@ look
            while right < len(colours) and colours[right] == c:
                right += 1                     #@ look
            if right - left < 3:
                break
            for m in numbers[left:right]:
                lay_behind[m] = numbers[left - 1]   #@ burst
            del numbers[left:right]            #@ burst
            del colours[left:right]            #@ burst
            c, right = colours[left - 1], left #@ burst
    return colours[1:]                         #@ end
`,
        js: `
function afterTheShots(row, shots) {
  const numbers = [0, ...row.map((_, i) => i + 1)], colours = [0, ...row];   //@ begin
  const layBehind = new Map();
  let marble = row.length;
  for (let [x, c] of shots) {
    marble++;
    while (layBehind.has(x)) x = layBehind.get(x);   //@ mark
    const at = numbers.indexOf(x) + 1;         //@ find
    numbers.splice(at, 0, marble);             //@ push
    colours.splice(at, 0, c);                  //@ push
    let left = at, right = at;
    while (c !== 0) {
      while (colours[left - 1] === c) left--;  //@ look
      while (colours[right] === c) right++;    //@ look
      if (right - left < 3) break;
      for (let i = left; i < right; i++) layBehind.set(numbers[i], numbers[left - 1]);   //@ burst
      numbers.splice(left, right - left);      //@ burst
      colours.splice(left, right - left);      //@ burst
      c = colours[left - 1];                   //@ burst
      right = left;                            //@ burst
    }
  }
  return colours.slice(1);                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] afterTheShots(int[] row, int[][] shots) {
    int count = row.length + 1, marble = row.length, total = count + shots.length;
    int[] numbers = new int[total], colours = new int[total], layBehind = new int[total];
    Arrays.fill(layBehind, -1);
    for (int i = 1; i < count; i++) {
      numbers[i] = i;                          //@ begin
      colours[i] = row[i - 1];                 //@ begin
    }
    for (int[] shot : shots) {
      int x = shot[0], c = shot[1], at = 0;
      marble++;
      while (layBehind[x] != -1) x = layBehind[x];   //@ mark
      while (numbers[at] != x) at++;           //@ find
      at++;
      System.arraycopy(numbers, at, numbers, at + 1, count - at);   //@ push
      System.arraycopy(colours, at, colours, at + 1, count - at);   //@ push
      numbers[at] = marble;                    //@ push
      colours[at] = c;                         //@ push
      count++;                                 //@ push
      int left = at, right = at;
      while (c != 0) {
        while (colours[left - 1] == c) left--;                    //@ look
        while (right < count && colours[right] == c) right++;     //@ look
        if (right - left < 3) break;
        for (int i = left; i < right; i++) layBehind[numbers[i]] = numbers[left - 1];   //@ burst
        System.arraycopy(numbers, right, numbers, left, count - right);   //@ burst
        System.arraycopy(colours, right, colours, left, count - right);   //@ burst
        count -= right - left;                 //@ burst
        c = colours[left - 1];                 //@ burst
        right = left;                          //@ burst
      }
    }
    return Arrays.copyOfRange(colours, 1, count);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> afterTheShots(vector<int>& row, vector<vector<int>>& shots) {
  vector<int> numbers(row.size() + 1), colours{0};
  iota(numbers.begin(), numbers.end(), 0);     //@ begin
  colours.insert(colours.end(), row.begin(), row.end());   //@ begin
  vector<int> layBehind(row.size() + shots.size() + 1, -1);
  int marble = row.size();
  for (auto& shot : shots) {
    int x = shot[0], c = shot[1];
    marble++;
    while (layBehind[x] != -1) x = layBehind[x];   //@ mark
    int at = find(numbers.begin(), numbers.end(), x) - numbers.begin() + 1;   //@ find
    numbers.insert(numbers.begin() + at, marble);    //@ push
    colours.insert(colours.begin() + at, c);   //@ push
    int left = at, right = at;
    while (c != 0) {
      while (colours[left - 1] == c) left--;   //@ look
      while (right < (int)colours.size() && colours[right] == c) right++;     //@ look
      if (right - left < 3) break;
      for (int i = left; i < right; i++) layBehind[numbers[i]] = numbers[left - 1];   //@ burst
      numbers.erase(numbers.begin() + left, numbers.begin() + right);   //@ burst
      colours.erase(colours.begin() + left, colours.begin() + right);   //@ burst
      c = colours[left - 1];                   //@ burst
      right = left;                            //@ burst
    }
  }
  return vector<int>(colours.begin() + 1, colours.end());   //@ end
}
`,
      },
    },
    {
      id: 'neighbours-and-short-marks',
      name: 'Note both neighbours, and shorten the marks',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'A shot changes four notes and looks at up to four marbles on both sides. Each of 400,000 marbles bursts at most once. Following the marks costs about 18 steps for a shot on average at the very worst.',
      idea: [
        'The number of a marble never changes, only its place does. So use the **number** as the address: `before[m]` and `behind[m]` are the neighbours of marble `m`. Then nobody has to move for a new one. A marble 0 that is always there closes the rail to a ring, and with colour 0 it stops every walk.',
        'From a new marble walk to both sides while the colour stays the same. If there are three or more, tie the two at the borders together and look again with the colour that lies there.',
        'Each marble that bursts gets a **mark**: the one that lay left of its group. A shot follows the marks until it comes to a marble that is there. On the way each mark is turned to the one after the next, so the way is half as long for the next shot. That is the trick of union-find.',
      ],
      right: 'No three of one colour lie side by side before a shot. So every group that can burst holds the new marble or the place that has just closed, and it is enough to look there. A mark always leads to a marble that bursts later or is still there, so the walk ends. Turning it to a later one on the same way does not change where the way ends, because a marble that has burst never comes back.',
      use: 'Whenever things in a row come and go, and somebody still asks for the place of one that is gone.',
      views: { rail: RAIL, notes: { type: 'grid', look: 'table', label: 'marble, < before, > behind, m mark' } },
      *steps({ row, shots }) {
        const rail = railOf(row), n = row.length
        let known = n + 1
        const notes = (tone = []) => {
          const all = [0, ...rail.line.map(([m]) => m)], before = Array(known).fill('·'), behind = Array(known).fill('·')
          all.forEach((m, i) => { before[m] = all[(i + all.length - 1) % all.length]; behind[m] = all[(i + 1) % all.length] })
          return { rows: [before, behind, range(0, known).map((m) => rail.mark.get(m) ?? '·')], top: range(0, known), left: ['<', '>', 'm'], tone: { now: tone } }
        }
        yield { at: 'begin', say: 'Each marble notes its two neighbours. Marble 0 is the edge: behind it lies the first one, before it the last one.', rail: rail.draw(), notes: notes() }
        for (const shot of shots) {
          const x = shot[0], far = [x]
          while (rail.mark.has(far[far.length - 1])) far.push(rail.mark.get(far[far.length - 1]))
          if (far.length > 1) {
            const tone = far.slice(0, -1).map((m) => [2, m]), at = rail.draw({ now: [far[far.length - 1]] })
            for (let m = x; rail.mark.has(m); m = rail.mark.get(m)) if (rail.mark.has(rail.mark.get(m))) rail.mark.set(m, rail.mark.get(rail.mark.get(m)))
            yield { at: 'mark', say: `Marble ${x} is gone. Its marks lead over ${and(far.slice(1))}.${far.length > 2 ? ` Turn the mark of ${x} to ${rail.mark.get(x)}, so the next shot has it shorter.` : ''}`, rail: at, notes: notes(tone) }
          }
          const { m, to } = rail.shoot(shot), next = rail.line[rail.place(m) + 1]?.[0] ?? 0
          known++
          let [lo, hi] = rail.run(rail.place(m), false)
          yield { at: 'tie', say: `Tie marble ${m} of colour ${shot[1]} in between ${to || 'the edge'} and ${next || 'the edge'}. Four notes change, and nothing moves.${hi - lo < 3 ? ' No three of one colour lie here.' : ''}`, rail: rail.draw({ now: [m] }), notes: notes([[1, to], [0, m], [1, m], [0, next]]) }
          while (hi - lo > 2) {
            const names = rail.line.slice(lo, hi)
            yield { at: 'look', say: `Walk to both sides while the colour is ${names[0][1]}: marbles ${and(names.map(([k]) => k))}. That is enough to burst.`, rail: rail.draw({ bad: names.map(([k]) => k) }), notes: notes() }
            const { left, right, gone } = rail.burst(lo, hi);
            [lo, hi] = rail.run(lo, true)
            yield { at: ['gone', 'close'], say: `They get the mark ${left}, because ${left ? `marble ${left}` : 'the edge'} lay left of them. Then tie ${left || 'the edge'} and ${right || 'the edge'} together.`, rail: rail.draw({ now: [left, right] }), notes: notes([...gone.map((k) => [2, k]), [1, left], [0, right]]) }
          }
        }
        yield { at: 'end', say: rail.line.length ? `Walk from the edge along \`behind\`: ${rail.line.map(([m]) => m).join(', ')}, with the colours ${rail.line.map(([, c]) => c).join(', ')}.` : 'Behind the edge comes the edge again. The rail is empty.', rail: rail.draw({ good: rail.line.map(([m]) => m) }), notes: notes() }
        return rail.line.map(([, c]) => c)
      },
      code: {
        python: `
def after_the_shots(row, shots):
    n = len(row)
    colour = [0] + row + [c for _, c in shots]
    before, behind = [0] * len(colour), [0] * len(colour)
    mark = list(range(len(colour)))
    for m in range(n + 1):
        before[m] = (m + n) % (n + 1)          #@ begin
        behind[m] = (m + 1) % (n + 1)          #@ begin
    for marble, (x, c) in enumerate(shots, n + 1):
        while mark[x] != x:
            mark[x] = mark[mark[x]]            #@ mark
            x = mark[x]                        #@ mark
        left, right, count = x, behind[x], 1
        before[marble], behind[marble] = left, right   #@ tie
        behind[left] = before[right] = marble  #@ tie
        while c != 0:
            while colour[left] == c:
                left = before[left]            #@ look
                count += 1                     #@ look
            while colour[right] == c:
                right = behind[right]          #@ look
                count += 1                     #@ look
            if count < 3:
                break
            m = behind[left]
            while m != right:
                mark[m] = left                 #@ gone
                m = behind[m]
            behind[left] = right               #@ close
            before[right] = left               #@ close
            c, count = colour[left], 0         #@ close
    rest, m = [], behind[0]
    while m != 0:
        rest.append(colour[m])
        m = behind[m]
    return rest                                #@ end
`,
        js: `
function afterTheShots(row, shots) {
  const n = row.length, colour = [0, ...row], total = n + 1 + shots.length;
  const before = Array(total).fill(0), behind = Array(total).fill(0);
  const mark = Array.from({ length: total }, (_, m) => m);
  for (let m = 0; m <= n; m++) {
    before[m] = (m + n) % (n + 1);             //@ begin
    behind[m] = (m + 1) % (n + 1);             //@ begin
  }
  for (let [x, c] of shots) {
    const marble = colour.length;
    colour.push(c);
    while (mark[x] !== x) {
      mark[x] = mark[mark[x]];                 //@ mark
      x = mark[x];                             //@ mark
    }
    let left = x, right = behind[x], count = 1;
    before[marble] = left;                     //@ tie
    behind[marble] = right;                    //@ tie
    behind[left] = before[right] = marble;     //@ tie
    while (c !== 0) {
      while (colour[left] === c) {
        left = before[left];                   //@ look
        count++;                               //@ look
      }
      while (colour[right] === c) {
        right = behind[right];                 //@ look
        count++;                               //@ look
      }
      if (count < 3) break;
      for (let m = behind[left]; m !== right; m = behind[m]) {
        mark[m] = left;                        //@ gone
      }
      behind[left] = right;                    //@ close
      before[right] = left;                    //@ close
      c = colour[left];                        //@ close
      count = 0;                               //@ close
    }
  }
  const rest = [];
  for (let m = behind[0]; m !== 0; m = behind[m]) rest.push(colour[m]);
  return rest;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] afterTheShots(int[] row, int[][] shots) {
    int n = row.length, total = n + 1 + shots.length, marble = n;
    int[] colour = new int[total], mark = new int[total];
    int[] before = new int[total], behind = new int[total];
    for (int m = 0; m < total; m++) mark[m] = m;
    for (int m = 0; m <= n; m++) {
      if (m > 0) colour[m] = row[m - 1];
      before[m] = (m + n) % (n + 1);           //@ begin
      behind[m] = (m + 1) % (n + 1);           //@ begin
    }
    for (int[] shot : shots) {
      int x = shot[0], c = shot[1];
      colour[++marble] = c;
      while (mark[x] != x) {
        mark[x] = mark[mark[x]];               //@ mark
        x = mark[x];                           //@ mark
      }
      int left = x, right = behind[x], count = 1;
      before[marble] = left;                   //@ tie
      behind[marble] = right;                  //@ tie
      behind[left] = before[right] = marble;   //@ tie
      while (c != 0) {
        while (colour[left] == c) {
          left = before[left];                 //@ look
          count++;                             //@ look
        }
        while (colour[right] == c) {
          right = behind[right];               //@ look
          count++;                             //@ look
        }
        if (count < 3) break;
        for (int m = behind[left]; m != right; m = behind[m]) {
          mark[m] = left;                      //@ gone
        }
        behind[left] = right;                  //@ close
        before[right] = left;                  //@ close
        c = colour[left];                      //@ close
        count = 0;                             //@ close
      }
    }
    int[] rest = new int[total];
    int size = 0;
    for (int m = behind[0]; m != 0; m = behind[m]) rest[size++] = colour[m];
    return Arrays.copyOf(rest, size);          //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> afterTheShots(vector<int>& row, vector<vector<int>>& shots) {
  int n = row.size(), total = n + 1 + shots.size(), marble = n;
  vector<int> colour(total), before(total), behind(total), mark(total);
  iota(mark.begin(), mark.end(), 0);
  for (int m = 0; m <= n; m++) {
    if (m > 0) colour[m] = row[m - 1];
    before[m] = (m + n) % (n + 1);             //@ begin
    behind[m] = (m + 1) % (n + 1);             //@ begin
  }
  for (auto& shot : shots) {
    int x = shot[0], c = shot[1];
    colour[++marble] = c;
    while (mark[x] != x) {
      mark[x] = mark[mark[x]];                 //@ mark
      x = mark[x];                             //@ mark
    }
    int left = x, right = behind[x], count = 1;
    before[marble] = left;                     //@ tie
    behind[marble] = right;                    //@ tie
    behind[left] = before[right] = marble;     //@ tie
    while (c != 0) {
      while (colour[left] == c) {
        left = before[left];                   //@ look
        count++;                               //@ look
      }
      while (colour[right] == c) {
        right = behind[right];                 //@ look
        count++;                               //@ look
      }
      if (count < 3) break;
      for (int m = behind[left]; m != right; m = behind[m]) {
        mark[m] = left;                        //@ gone
      }
      behind[left] = right;                    //@ close
      before[right] = left;                    //@ close
      c = colour[left];                        //@ close
      count = 0;                               //@ close
    }
  }
  vector<int> rest;
  for (int m = behind[0]; m != 0; m = behind[m]) rest.push_back(colour[m]);
  return rest;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Stops after the first burst', js: but(['now = colour[left]; count = 0;', 'now = 0;']) },
    { name: 'Takes the number for the place', js: `
function afterTheShots(row, shots) {
  const line = [0, ...row];
  for (const [x, c] of shots) {
    const at = Math.min(x + 1, line.length);
    line.splice(at, 0, c);
    let left = at, right = at, now = c;
    while (now) {
      while (line[left - 1] === now) left--;
      while (line[right] === now) right++;
      if (right - left < 3) break;
      line.splice(left, right - left);
      now = line[left - 1];
      right = left;
    }
  }
  return line.slice(1);
}
` },
    { name: 'Ties a shot to the marble that has burst', js: but([FOLLOW, '']) },
    { name: 'Loses the shots at marbles that have burst', js: but([FOLLOW, 'if (mark[x] !== x) { colour.push(c); before.push(0); behind.push(0); mark.push(marble); continue; }']) },
    { name: 'Asks only once what lay left', js: but([FOLLOW, 'x = mark[x];']) },
    { name: 'Shoots behind the one on the right instead', js: but(['mark[m] = left;', 'mark[m] = right;']) },
    { name: 'Lets two burst when a gap closes', js: but(['count = 0;', 'count = 1;']) },
    { name: 'Takes away three and never more', js: but(['while (colour[left] === now) {', 'while (colour[left] === now && count < 3) {'], ['while (colour[right] === now) {', 'while (colour[right] === now && count < 3) {']) },
  ],
  mistakes: [
    { title: 'Forgetting the chain', text: 'The look around the new marble is not the end. When a group bursts, two marbles meet that were not neighbours before, and they may have the same colour. Go on until a look finds fewer than three.', wrong: 'Stops after the first burst', shows: { row: [4, 6, 6, 4, 4], shots: [[2, 6]] } },
    { title: 'Number and place mixed up', text: 'At the beginning marble 4 lies in the fourth place. After the first shot that is no longer true for all marbles behind it.', wrong: 'Takes the number for the place', shows: { row: [1, 2, 3], shots: [[1, 4], [3, 5]] } },
    { title: 'Counting only as far as three', text: 'Who stops the walk as soon as three are found leaves the fourth one on the rail. Two pairs of one colour can meet, and then four have to burst.', wrong: 'Takes away three and never more', shows: { row: [7, 7, 2, 2, 7, 7], shots: [[3, 2]] } },
    { title: 'Following a mark only once', text: 'The marble that lay left of the group may burst later. Then the mark leads to one that is gone as well. Go on until you come to one that is there.', wrong: 'Asks only once what lay left', shows: { row: [9, 4, 6, 6, 4], shots: [[3, 6], [2, 4], [4, 1]] } },
    { title: 'Following the same long way each time', text: 'After a chain of 66,000 bursts the marks lead from the middle to the front in 66,000 steps. 200,000 shots at this marble would cost 13 billion steps, unless each walk makes the way shorter.' },
  ],
  questions: [
    { q: 'Why is one shot with thousands of bursts no problem?', a: 'Because each marble bursts at most once in the whole game. A long chain now means that fewer marbles are left for later. So count over all shots together and not for a single one.' },
    { q: 'Can I turn all marks at once when a marble bursts?', a: 'You would have to find all marbles that have a mark to it. In a chain from the inside to the outside these are more and more, and the work grows with the square. It is cheaper to wait until somebody asks.' },
    { q: 'What if it took k of one colour to burst?', a: 'For a small k the same code works, with a look of up to k - 1 marbles to each side. For a large k keep groups instead: one node holds a colour and how many marbles of it lie side by side. Then a marble of another colour can split a group, and that is the new difficulty.' },
    { q: 'Could I use a stack?', a: 'Two stacks, one for the marbles left of the last shot and one for those on its right, would show the meeting ends at once. But the next shot can come down far away, and then all marbles in between would have to move from one stack to the other.' },
  ],
  related: ['remove-runs-of-k-equal-letters', 'remove-equal-neighbours', 'trains-that-join-at-either-end'],
}
