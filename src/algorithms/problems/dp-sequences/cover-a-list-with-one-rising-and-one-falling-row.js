const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const CHILD = { r: 'the rising child', f: 'the falling child' }
// Does this text name a writer for each number, so that one child only rises and the other only falls?
const fits = (who, numbers) => {
  let up = -Infinity, down = Infinity
  return typeof who === 'string' && who.length === numbers.length && numbers.every((x, i) => {
    if (who[i] === 'r' && x > up) { up = x; return true }
    if (who[i] === 'f' && x < down) { down = x; return true }
    return false
  })
}
// The numbers as points: the order of writing to the right, and upwards by size. One line for each child.
// Where the numbers lie far apart, their order by size is drawn instead.
const drawn = (numbers, who = '', tone = {}) => {
  const sizes = [...new Set(numbers)].sort((a, b) => a - b), far = sizes.at(-1) - sizes[0] > 12
  const line = (letter, color) => range(0, who.length).filter((i) => who[i] === letter).map((i, k, all) => [all[k - 1], i, color]).slice(1)
  return { points: numbers.map((x, i) => [i + 1, far ? sizes.indexOf(x) + 1 : x]), lines: [...line('r', 'good'), ...line('f', 'pair')], tone }
}
const byChild = (who) => ({ good: range(0, who.length).filter((i) => who[i] === 'r'), pair: range(0, who.length).filter((i) => who[i] === 'f') })
// A text that exists: up to the middle the two rows come closer, now and then with a wide jump, and then they pass each other.
const mixed = (r, n, span) => {
  let up = -span, down = span
  const turn = n >> 1, out = []
  for (let i = 0; i < n; i++) {
    const gap = down - up, left = Math.max(1, turn - i), small = Math.max(1, Math.floor(gap / left / 2))
    if (i < turn && gap > 2 * left + 2) {
      const jump = r.chance(6 / turn) ? Math.floor(gap / 3) : r.int(1, small)
      if (r.chance(0.5)) out.push(up += jump); else out.push(down -= jump)
    } else {
      const room = Math.max(1, Math.floor(span / n))
      if (r.chance(0.5)) out.push(up = Math.max(up, down) + r.int(1, room)); else out.push(down = Math.min(up, down) - r.int(1, room))
    }
  }
  return out
}

export default {
  rank: 19030,
  title: 'Cover a list with one rising and one falling row',
  also: ['split a sequence into increasing and decreasing', 'skew-merged permutation', 'two shuffled sequences'],
  level: 'very hard',
  sections: ['greedy'],
  parts: { 'dp-sequences': 'variations-of-lis' },
  tags: ['dynamic programming', 'greedy'],
  topics: ['dp-lis'],
  about: 'Two children write on one board. One only goes up with the numbers, the other only down. Find out who could have written what.',

  task: [
    'Two children write numbers on the same board, one behind the other. Each number of the first child is larger than the last one this child wrote. Each number of the second child is smaller than the last one that child wrote. In between, the other one may write as often as she likes.',
    '`numbers` is what stands on the board in the end, in the order of writing. Nobody remembers who wrote what.',
    'Return a text with one letter for each number: `r` for the child whose numbers rise, `f` for the one whose numbers fall. Any text that fits is right. One child may have written nothing at all. If no text fits, return an empty one.',
  ],
  call: {
    name: 'whoWrote',
    takes: { numbers: { type: 'int[]', label: 'Numbers on the board', min: -1000000000, max: 1000000000, least: 1, upTo: 200000, most: 7 } },
    gives: 'string',
  },
  same: (got, want, { numbers }) => (got === '' ? want === '' : fits(got, numbers)),
  examples: [
    { in: { numbers: [4, 9, 6, 7, 3, 8, 1] }, out: 'rfrrfrf', why: '4, 6, 7, 8 rise and 9, 3, 1 fall. The 6 could also belong to the falling child, as in “rffrfrf”. Both texts are right.' },
    { in: { numbers: [3, 8, 8, 5, 9] }, out: 'rrffr', why: 'Nobody writes the same number twice, so each child wrote one 8. Then 3, 8, 9 rise and 8, 5 fall.' },
    { in: { numbers: [5, 2, 9, 6] }, out: '', why: 'The rising child can’t have both 5 and 2, and not both 9 and 6. So the falling one wrote a number of each pair, but the later one is larger.' },
  ],
  limits: [
    { is: 'The board has 1 to 200,000 numbers', so: 'Each number could belong to either child. Trying one and going back when it fails can take 20 billion steps, so each number has to be settled in one go.' },
    { is: 'The same number may come up again', so: 'The rows rise and fall strictly. Two equal numbers always belong to different children, and three make it impossible.', met: ({ numbers }) => new Set(numbers).size < numbers.length },
  ],
  hints: [
    'Only two numbers matter for what comes next: the last one of each child. One of them is always the newest on the board. So what is left to find out is the other one.',
    'Say the rising child wrote the newest number. There may be many ways to get there, and they differ in the last number of the falling child. Which of these leaves the most room?',
    'So keep two values for each place: the largest possible end of the falling row if the newest number rises, and the smallest possible end of the rising row if it falls.',
  ],
  asks: {
    views: { board: { type: 'plane', label: 'which number, and how high' }, numbers: { type: 'row', label: 'the board', index: false } },
    *steps({ numbers }) {
      const draw = (say, who = '', tone = null) => ({ say, board: drawn(numbers, who, tone ?? byChild(who)), numbers: { cells: numbers, tone: tone ?? byChild(who) } })
      yield draw('Seven numbers stand on the board. Each point further right was written later, and a higher one is larger.')
      yield draw('One child only goes up: 4, 6, 7, 8 can be hers. The green line never falls.', 'r.rr.r.')
      yield draw('The other one only goes down: 9, 3, 1. Now every number has a writer, and the text is rfrrfrf.', 'rfrrfrf')
      yield draw('4 and 9 both in the rising row does not work. Then 6 has to fall, and 7 is neither above 9 nor below 6.', 'rrf', { bad: [3] })
      yield draw('Several texts can be right. The 6 may fall as well, between 9 and 3.', 'rffrfrf')
    },
  },
  hidden: [
    { name: 'One number', in: { numbers: [-8] }, breaks: 'Wanting a number from each child. Here r and f are both right, and an empty text is not.' },
    { name: 'The same number twice', in: { numbers: [6, 6] }, breaks: 'Giving up at equal numbers. One belongs to each child.', catches: ['Gives up at equal numbers'] },
    { name: 'The same number three times', in: { numbers: [2, 7, 7, 7] }, breaks: 'Letting a row stay at the same number. The two children can take two of the 7s, and nobody is left for the third.', catches: ['Lets a row stand still'] },
    { name: 'A large number first', in: { numbers: [1, 20, 5, 12, 15] }, breaks: 'Giving each number to the rising child as long as it fits. After 1, 20 the 5 has to fall, and the 12 finds no place.', catches: ['Rises whenever it can'] },
    { name: 'Near, but the wrong row', in: { numbers: [0, 30, 20, 25, 22] }, breaks: 'Giving each number to the child whose last one is nearer. The 20 is nearer to the 30, but if it falls, the 25 has to rise, and the 22 fits nobody.', catches: ['Goes to the nearer row'] },
    { name: 'Two ways to the same child', in: { numbers: [40, 15, 50, 22] }, breaks: 'Keeping any way that works. The 50 can rise behind a 15 that rose or one that fell. Only the first leaves the 40 as the end of the falling row, and the 22 needs it.', catches: ['Keeps the first choice that works'] },
    { name: 'The same number a little later', in: { numbers: [4, 9, 4, 7] }, breaks: 'Comparing only neighbours for equal numbers. The first 4 rises, so the second one has to fall behind the 9.', catches: ['Lets a row stand still', 'Gives up at equal numbers'] },
    { name: 'Two falls, one above the other', in: { numbers: [10, 4, 30, 21, 2] }, breaks: 'Not noticing that it is impossible. 10 and 4 need the falling child, and so do 30 and 21.' },
    { name: 'Two rises, one below the other', in: { numbers: [50, 80, 11, 17, 90] }, breaks: 'The same the other way round. Of 50, 80 one has to rise, and of 11, 17 as well.' },
    { name: 'Largest size, only rising', size: 200000, make: (r, n) => ({ numbers: range(0, n).map((i) => 5 * i - 400000) }), breaks: 'Calling a function inside a function for each number. That goes 200,000 calls deep.' },
    { name: 'Largest size, only falling', size: 200000, make: (r, n) => ({ numbers: range(0, n).map((i) => 1000000000 - 7 * i) }), breaks: 'Forgetting that the other child may have written nothing.' },
    { name: 'Largest size, two rows that meet', size: 200000, make: (r, n) => ({ numbers: range(0, n).map((i) => (i % 2 ? 1000000 - i : i)) }), breaks: 'Rising whenever it is possible. The very first wide jump closes the rising row for all that follows.', catches: ['Rises whenever it can'] },
    { name: 'Largest size, rows that pass each other', size: 200000, make: 'random', breaks: 'Keeping only whether a choice works. How much room it leaves for the other row matters as well.', catches: ['Rises whenever it can'] },
    { name: 'Largest size, wrong at the very end', size: 200000, make: 'worst', breaks: 'Going back and trying again. Each number could be the only one of the rising child, and every try fails only at the last number.', catches: ['try-both', 'Lets a row stand still'] },
    { name: 'Largest size, equal at the very end', size: 200000, make: (r, n) => ({ numbers: [...range(0, n - 3).map((i) => 3 * i - 1000000000), 1000000000, 1000000000, 1000000000] }), want: () => '', breaks: 'The same with a rising board. Here each number could be the only falling one.', catches: ['try-both', 'Lets a row stand still'] },
  ],
  random: (r, n = null) => {
    if (n) return { numbers: mixed(r, n, 1000000000) }
    const size = r.int(3, 7)
    return { numbers: r.chance(0.6) ? mixed(r, size, 12) : r.ints(size, 0, 9) }
  },
  worst: (n) => ({ numbers: [...range(0, Math.max(0, n - 3)).map((i) => 1000000 - 2 * i), ...Array(Math.min(3, n)).fill(-5)] }),

  approaches: [
    {
      id: 'try-both',
      name: 'Try one child and go back',
      time: 'O(n²)', space: 'O(n)',
      cost: 'On a falling board each number could be the only one of the rising child. If it goes wrong at the end, 200,000 tries of up to 200,000 steps each have been made.',
      idea: [
        'Give the numbers away one by one, and remember the last number of each child. If a number fits both, try the rising child first and put the other choice on a pile.',
        'If a number fits nobody, take the newest choice from the pile and go on from there. When the last number has a writer, you are done. When the pile is empty, no text fits.',
      ],
      right: 'Each choice that is possible is either tried or waits on the pile, so no text is missed. And there are never too many: if a number fits both, it cuts the room between the two rows into an upper and a lower part. The next number lies in only one of them, so only one of the two tries can split again. That makes at most n tries.',
      use: 'For short boards, or if you want all texts that fit and not just one.',
      views: { board: { type: 'plane', label: 'green rises, blue falls: place, number' }, numbers: { type: 'row', label: 'the board', index: false } },
      *steps({ numbers }) {
        const n = numbers.length, way = Array(n).fill(''), todo = []
        const offer = (i, up, down) => { if (numbers[i] < down) todo.push([i, 'f', up, numbers[i]]); if (numbers[i] > up) todo.push([i, 'r', numbers[i], down]) }
        const draw = (at, say, upTo, tone) => { const who = way.slice(0, upTo).join(''); return { at, say, vars: {}, board: drawn(numbers, who, { ...byChild(who), ...tone }), numbers: { cells: numbers, tone: { ...byChild(who), ...tone } } } }
        offer(0, -Infinity, Infinity)
        yield draw('begin', `The first number, ${numbers[0]}, fits both children. Try the rising one first.`, 0, { now: [0] })
        let last = -1, count = 0
        while (todo.length) {
          const [i, letter, up, down] = todo.pop(), back = i <= last
          way[i] = letter
          last = i
          const ends = i === n - 1, next = numbers[i + 1], stuck = !ends && !(next < down) && !(next > up)
          if (!ends) offer(i + 1, up, down)
          const say = `${back ? `Back to the ${numbers[i]}, and now it goes` : `The ${numbers[i]} goes`} to ${CHILD[letter]}.${stuck ? ` But the ${next} is not above ${up} and not below ${down}.${todo.length ? ' Go back.' : ''}` : ''}`
          if (count++ < 60) yield draw(ends ? ['take', 'end'] : ['take', 'go'], say, i + 1, { now: [i], bad: stuck ? [i + 1] : [] })
          if (ends) return way.join('')
        }
        yield draw('none', 'The pile is empty, so every choice has failed. Return an empty text.', 0, { bad: range(0, n) })
        return ''
      },
      code: {
        python: `
def who_wrote(numbers):
    INF = float("inf")
    n = len(numbers)
    way, todo = [""] * n, []

    def offer(i, up, down):
        if numbers[i] < down:
            todo.append((i, "f", up, numbers[i]))
        if numbers[i] > up:
            todo.append((i, "r", numbers[i], down))

    offer(0, -INF, INF)                                #@ begin
    while todo:
        i, letter, up, down = todo.pop()               #@ take
        way[i] = letter                                #@ take
        if i == n - 1:
            return "".join(way)                        #@ end
        offer(i + 1, up, down)                         #@ go
    return ""                                          #@ none
`,
        js: `
function whoWrote(numbers) {
  const n = numbers.length, way = new Array(n).fill(''), todo = [];
  function offer(i, up, down) {
    if (numbers[i] < down) todo.push([i, 'f', up, numbers[i]]);
    if (numbers[i] > up) todo.push([i, 'r', numbers[i], down]);
  }
  offer(0, -Infinity, Infinity);                       //@ begin
  while (todo.length > 0) {
    const [i, letter, up, down] = todo.pop();          //@ take
    way[i] = letter;                                   //@ take
    if (i === n - 1) return way.join('');              //@ end
    offer(i + 1, up, down);                            //@ go
  }
  return '';                                           //@ none
}
`,
        java: `
import java.util.ArrayDeque;

class Solution {
  static void offer(int[] numbers, ArrayDeque<long[]> todo, int i, long up, long down) {
    if (numbers[i] < down) todo.push(new long[]{i, 'f', up, numbers[i]});
    if (numbers[i] > up) todo.push(new long[]{i, 'r', numbers[i], down});
  }

  static String whoWrote(int[] numbers) {
    int n = numbers.length;
    char[] way = new char[n];
    ArrayDeque<long[]> todo = new ArrayDeque<>();
    offer(numbers, todo, 0, Long.MIN_VALUE, Long.MAX_VALUE);  //@ begin
    while (!todo.isEmpty()) {
      long[] choice = todo.pop();                      //@ take
      int i = (int) choice[0];                         //@ take
      way[i] = (char) choice[1];                       //@ take
      if (i == n - 1) return new String(way);          //@ end
      offer(numbers, todo, i + 1, choice[2], choice[3]);  //@ go
    }
    return "";                                         //@ none
  }
}
`,
        cpp: `
#include <climits>
#include <string>
#include <vector>
using namespace std;

struct Choice { int i; char letter; long long up, down; };

void offer(const vector<int>& numbers, vector<Choice>& todo,
           int i, long long up, long long down) {
  if (numbers[i] < down) todo.push_back({i, 'f', up, numbers[i]});
  if (numbers[i] > up) todo.push_back({i, 'r', numbers[i], down});
}

string whoWrote(vector<int> numbers) {
  int n = numbers.size();
  string way(n, ' ');
  vector<Choice> todo;
  offer(numbers, todo, 0, LLONG_MIN, LLONG_MAX);       //@ begin
  while (!todo.empty()) {
    Choice choice = todo.back();                       //@ take
    todo.pop_back();                                   //@ take
    way[choice.i] = choice.letter;                     //@ take
    if (choice.i == n - 1) return way;                 //@ end
    offer(numbers, todo, choice.i + 1, choice.up, choice.down);  //@ go
  }
  return "";                                           //@ none
}
`,
      },
    },
    {
      id: 'best-end-of-the-other',
      name: 'Keep the best end of the other row',
      time: 'O(n)', space: 'O(n)',
      cost: 'Four comparisons for each number. The space is for the way back: two letters for each place.',
      idea: [
        'Look at the newest number and ask two questions. If the rising child wrote it, how large can the last number of the falling child be at best? Larger is better, because it leaves more room below. If the falling child wrote it, how small can the last number of the rising child be?',
        'Both answers come from the number in front of it. Either the same child wrote that one too, then the other row still ends where it did. Or the other child did, then the other row ends exactly there. Take the better of the two, if they are allowed.',
        'Write down for each answer who wrote the number in front. From the last number these letters lead back to the start.',
      ],
      right: 'What can follow depends on the two ends only. One of them is the newest number, which is the same for all texts that give it to this child. So among these texts the one with the roomiest other end can be continued by everything that continues any other. To keep only this one loses nothing. If none is left for either child, no text reaches this place.',
      use: 'When two things grow side by side and one of them is always the newest. It also answers other questions, such as how few numbers have to be wiped off until a text fits.',
      views: { numbers: { type: 'row', label: 'the board', index: false }, ends: { type: 'grid', look: 'map', label: 'if this child wrote it: end of the other row' } },
      *steps({ numbers }) {
        const n = numbers.length, rows = [Array(n).fill(''), Array(n).fill('')], from = [], name = (v, none) => (v === none ? '–' : Math.abs(v) === Infinity ? 'free' : v)
        let rise = Infinity, fall = -Infinity
        const draw = (at, say, cells = {}, arrows = [], tone = {}) => ({ at, say, vars: {}, numbers: { cells: numbers, tone }, ends: { rows: rows.map((r) => [...r]), left: ['r', 'f'], top: numbers, tone: cells, arrows } })
        rows[0][0] = rows[1][0] = 'free'
        from.push({ r: '', f: '' })
        yield draw('begin', `Whoever wrote the ${numbers[0]}, the other child has written nothing yet and is free to begin anywhere.`, { now: [[0, 0], [1, 0]] }, [], { now: [0] })
        for (let i = 1; i < n; i++) {
          const x = numbers[i], p = numbers[i - 1]
          let newRise = -Infinity, newFall = Infinity, r = '', f = ''
          if (p < x && rise > newRise) { newRise = rise; r = 'r' }
          if (fall < x && p > newRise) { newRise = p; r = 'f' }
          if (p > x && fall < newFall) { newFall = fall; f = 'f' }
          if (rise > x && p < newFall) { newFall = p; f = 'r' }
          rise = newRise; fall = newFall
          rows[0][i] = name(rise, -Infinity); rows[1][i] = name(fall, Infinity)
          from.push({ r, f })
          yield draw(
            [...(r ? [r === 'r' ? 'rr' : 'fr'] : []), ...(f ? [f === 'f' ? 'ff' : 'rf'] : []), 'keep'],
            `${x} ${r ? `rises: ${r === 'r' ? 'the one in front did too, and the falling row' : `the ${p} fell, so the falling row`} ${rise === Infinity ? 'is free' : `ends with ${rise}`}` : 'can’t rise'}. ${x} ${f ? `falls: ${f === 'f' ? 'the one in front did too, and the rising row' : `the ${p} rose, so the rising row`} ${fall === -Infinity ? 'is free' : `ends with ${fall}`}` : 'can’t fall'}.`,
            { now: r ? [[0, i]] : [], pair: f ? [[1, i]] : [], bad: [...(r ? [] : [[0, i]]), ...(f ? [] : [[1, i]])] },
            [...(r ? [[[r === 'r' ? 0 : 1, i - 1], [0, i]]] : []), ...(f ? [[[f === 'f' ? 1 : 0, i - 1], [1, i]]] : [])], { now: [i] },
          )
          if (!r && !f) break
        }
        let who = rise > -Infinity ? 'r' : fall < Infinity ? 'f' : ''
        if (!who) { yield draw('none', 'Both fields of a place are closed. From here on nothing can follow, so return an empty text.', { bad: range(0, n).filter((i) => rows[0][i] === '–' && rows[1][i] === '–').flatMap((i) => [[0, i], [1, i]]) }); return '' }
        const way = []
        for (let i = n - 1; i >= 0; i--) { way.unshift(who); who = from[i][who] }
        yield draw('end', `The last number can ${way[n - 1] === 'r' ? 'rise' : 'fall'}. Follow the arrows back from there: ${way.join('')}.`, { good: way.map((w, i) => [w === 'r' ? 0 : 1, i]) }, range(1, n).map((i) => [[way[i - 1] === 'r' ? 0 : 1, i - 1], [way[i] === 'r' ? 0 : 1, i]]), byChild(way.join('')))
        return way.join('')
      },
      code: {
        python: `
def who_wrote(numbers):
    INF = float("inf")
    rise, fall = INF, -INF                             #@ begin
    before = [("", "")]                                #@ begin
    for i in range(1, len(numbers)):
        x, p = numbers[i], numbers[i - 1]
        new_rise, new_fall, r, f = -INF, INF, "", ""
        if p < x and rise > new_rise:
            new_rise, r = rise, "r"                    #@ rr
        if fall < x and p > new_rise:
            new_rise, r = p, "f"                       #@ fr
        if p > x and fall < new_fall:
            new_fall, f = fall, "f"                    #@ ff
        if rise > x and p < new_fall:
            new_fall, f = p, "r"                       #@ rf
        rise, fall = new_rise, new_fall                #@ keep
        before.append((r, f))                          #@ keep
    if rise == -INF and fall == INF:
        return ""                                      #@ none
    who, way = "r" if rise > -INF else "f", []         #@ end
    for r, f in reversed(before):
        way.append(who)                                #@ end
        who = r if who == "r" else f                   #@ end
    return "".join(reversed(way))                      #@ end
`,
        js: `
function whoWrote(numbers) {
  const n = numbers.length, way = new Array(n);
  let rise = Infinity, fall = -Infinity;               //@ begin
  const before = [['', '']];                           //@ begin
  for (let i = 1; i < n; i++) {
    const x = numbers[i], p = numbers[i - 1];
    let newRise = -Infinity, newFall = Infinity, r = '', f = '';
    if (p < x && rise > newRise) {
      newRise = rise; r = 'r';                         //@ rr
    }
    if (fall < x && p > newRise) {
      newRise = p; r = 'f';                            //@ fr
    }
    if (p > x && fall < newFall) {
      newFall = fall; f = 'f';                         //@ ff
    }
    if (rise > x && p < newFall) {
      newFall = p; f = 'r';                            //@ rf
    }
    rise = newRise; fall = newFall;                    //@ keep
    before.push([r, f]);                               //@ keep
  }
  if (rise === -Infinity && fall === Infinity) return '';  //@ none
  let who = rise > -Infinity ? 'r' : 'f';              //@ end
  for (let i = n - 1; i >= 0; i--) {
    way[i] = who;                                      //@ end
    who = before[i][who === 'r' ? 0 : 1];              //@ end
  }
  return way.join('');                                 //@ end
}
`,
        java: `
class Solution {
  static String whoWrote(int[] numbers) {
    final long INF = Long.MAX_VALUE;
    int n = numbers.length;
    char[][] before = new char[n][2];                  //@ begin
    long rise = INF, fall = -INF;                      //@ begin
    for (int i = 1; i < n; i++) {
      long x = numbers[i], p = numbers[i - 1], newRise = -INF, newFall = INF;
      if (p < x && rise > newRise) {
        newRise = rise; before[i][0] = 'r';            //@ rr
      }
      if (fall < x && p > newRise) {
        newRise = p; before[i][0] = 'f';               //@ fr
      }
      if (p > x && fall < newFall) {
        newFall = fall; before[i][1] = 'f';            //@ ff
      }
      if (rise > x && p < newFall) {
        newFall = p; before[i][1] = 'r';               //@ rf
      }
      rise = newRise;                                  //@ keep
      fall = newFall;                                  //@ keep
    }
    if (rise == -INF && fall == INF) return "";        //@ none
    char who = rise > -INF ? 'r' : 'f';                //@ end
    char[] way = new char[n];
    for (int i = n - 1; i >= 0; i--) {
      way[i] = who;                                    //@ end
      who = before[i][who == 'r' ? 0 : 1];             //@ end
    }
    return new String(way);                            //@ end
  }
}
`,
        cpp: `
#include <array>
#include <climits>
#include <string>
#include <vector>
using namespace std;

string whoWrote(vector<int> numbers) {
  const long long INF = LLONG_MAX;
  int n = numbers.size();
  vector<array<char, 2>> before(n);                    //@ begin
  long long rise = INF, fall = -INF;                   //@ begin
  for (int i = 1; i < n; i++) {
    long long x = numbers[i], p = numbers[i - 1], newRise = -INF, newFall = INF;
    if (p < x && rise > newRise) {
      newRise = rise; before[i][0] = 'r';              //@ rr
    }
    if (fall < x && p > newRise) {
      newRise = p; before[i][0] = 'f';                 //@ fr
    }
    if (p > x && fall < newFall) {
      newFall = fall; before[i][1] = 'f';              //@ ff
    }
    if (rise > x && p < newFall) {
      newFall = p; before[i][1] = 'r';                 //@ rf
    }
    rise = newRise;                                    //@ keep
    fall = newFall;                                    //@ keep
  }
  if (rise == -INF && fall == INF) return "";          //@ none
  char who = rise > -INF ? 'r' : 'f';                  //@ end
  string way(n, ' ');
  for (int i = n - 1; i >= 0; i--) {
    way[i] = who;                                      //@ end
    who = before[i][who == 'r' ? 0 : 1];               //@ end
  }
  return way;                                          //@ end
}
`,
      },
    },
    {
      id: 'ask-the-next-one',
      name: 'Ask the next number',
      time: 'O(n)', space: 'O(n)',
      cost: 'One look at each number and at the one behind it. Besides the text only the two ends are kept.',
      idea: [
        'Keep the last number of each child. Most numbers fit only one of them, and then there is nothing to decide.',
        'If a number fits both, look at the one behind it. If that one is larger, give the number at hand to the rising child. If it is smaller, give it to the falling child.',
        'If nobody can take a number, no text fits.',
      ],
      right: 'Say x fits both, and a larger y comes next. If x falls, y can’t fall behind it, so y has to rise, and the rows end with y and x. If x rises, y can rise behind it too, and the rows end with y and the old end of the falling row, which is larger than x. That leaves more room, so rising is never the worse choice. With a smaller y it is the same upside down. If y equals x, each child takes one of them, in either order.',
      use: 'Here, when any single text is enough. With other costs or rules the look ahead may fail, and then the way with the best ends is the safe one.',
      views: { board: { type: 'plane', label: 'green rises, blue falls: place, number' }, numbers: { type: 'row', label: 'the board', index: false } },
      *steps({ numbers }) {
        const n = numbers.length
        let up = -Infinity, down = Infinity, who = ''
        const draw = (at, say, tone = {}) => ({ at, say, vars: { up: up === -Infinity ? 'none' : up, down: down === Infinity ? 'none' : down }, board: drawn(numbers, who, { ...byChild(who), ...tone }), numbers: { cells: numbers, tone: { ...byChild(who), ...tone } } })
        yield draw('begin', 'Nobody has written yet. `up` will be the last number of the rising child, `down` the last one of the falling child.')
        for (let i = 0; i < n; i++) {
          const x = numbers[i], next = numbers[i + 1], canRise = x > up, canFall = x < down
          if (!canRise && !canFall) { yield draw('none', `${x} is not above ${up} and not below ${down}. Nobody can have written it, so return an empty text.`, { bad: [i] }); return '' }
          const rising = canRise && (!canFall || next > x)
          const why = canRise && canFall ? `fits both. ${i === n - 1 ? 'Nothing follows, so it does not matter' : next > x ? `The ${next} behind it is larger, so let it rise` : next < x ? `The ${next} behind it is smaller, so let it fall` : `Another ${next} follows, so each child gets one`}` : canRise ? `is not below ${down}, so it can only rise` : `is not above ${up}, so it can only fall`
          who += rising ? 'r' : 'f'
          if (rising) up = x; else down = x
          yield draw(['ask', rising ? 'rise' : 'fall'], `${x} ${why}.`, { now: [i] })
        }
        yield draw('end', `Every number has a writer. Return ${who}.`)
        return who
      },
      code: {
        python: `
def who_wrote(numbers):
    INF = float("inf")
    up, down = -INF, INF                               #@ begin
    way = []
    for i, x in enumerate(numbers):
        if x <= up and x >= down:
            return ""                                  #@ none
        larger_next = i + 1 < len(numbers) and numbers[i + 1] > x  #@ ask
        if x > up and (x >= down or larger_next):      #@ ask
            up = x                                     #@ rise
            way.append("r")                            #@ rise
        else:
            down = x                                   #@ fall
            way.append("f")                            #@ fall
    return "".join(way)                                #@ end
`,
        js: `
function whoWrote(numbers) {
  let up = -Infinity, down = Infinity;                 //@ begin
  const way = [];
  for (let i = 0; i < numbers.length; i++) {
    const x = numbers[i];
    if (x <= up && x >= down) return '';               //@ none
    const largerNext = i + 1 < numbers.length && numbers[i + 1] > x;  //@ ask
    if (x > up && (x >= down || largerNext)) {         //@ ask
      up = x;                                          //@ rise
      way.push('r');                                   //@ rise
    } else {
      down = x;                                        //@ fall
      way.push('f');                                   //@ fall
    }
  }
  return way.join('');                                 //@ end
}
`,
        java: `
class Solution {
  static String whoWrote(int[] numbers) {
    long up = Long.MIN_VALUE, down = Long.MAX_VALUE;   //@ begin
    StringBuilder way = new StringBuilder();
    for (int i = 0; i < numbers.length; i++) {
      int x = numbers[i];
      if (x <= up && x >= down) return "";             //@ none
      boolean largerNext = i + 1 < numbers.length && numbers[i + 1] > x;  //@ ask
      if (x > up && (x >= down || largerNext)) {       //@ ask
        up = x;                                        //@ rise
        way.append('r');                               //@ rise
      } else {
        down = x;                                      //@ fall
        way.append('f');                               //@ fall
      }
    }
    return way.toString();                             //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <string>
#include <vector>
using namespace std;

string whoWrote(vector<int> numbers) {
  long long up = LLONG_MIN, down = LLONG_MAX;          //@ begin
  string way;
  for (int i = 0; i < (int)numbers.size(); i++) {
    int x = numbers[i];
    if (x <= up && x >= down) return "";               //@ none
    bool largerNext = i + 1 < (int)numbers.size() && numbers[i + 1] > x;  //@ ask
    if (x > up && (x >= down || largerNext)) {         //@ ask
      up = x;                                          //@ rise
      way += 'r';                                      //@ rise
    } else {
      down = x;                                        //@ fall
      way += 'f';                                      //@ fall
    }
  }
  return way;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Rises whenever it can',
      js: `
function whoWrote(numbers) {
  let up = -Infinity, down = Infinity, way = '';
  for (const x of numbers) {
    if (x > up) { up = x; way += 'r'; } else if (x < down) { down = x; way += 'f'; } else return '';
  }
  return way;
}
`,
    },
    {
      name: 'Goes to the nearer row',
      js: `
function whoWrote(numbers) {
  let up = -Infinity, down = Infinity, way = '';
  for (const x of numbers) {
    if (x <= up && x >= down) return '';
    const toUp = up === -Infinity ? 0 : x - up, toDown = down === Infinity ? 0 : down - x;
    if (x > up && (x >= down || toUp <= toDown)) { up = x; way += 'r'; } else { down = x; way += 'f'; }
  }
  return way;
}
`,
    },
    {
      name: 'Lets a row stand still',
      js: `
function whoWrote(numbers) {
  let up = -Infinity, down = Infinity, way = '';
  for (let i = 0; i < numbers.length; i++) {
    const x = numbers[i];
    if (x < up && x > down) return '';
    if (x >= up && (x > down || numbers[i + 1] >= x)) { up = x; way += 'r'; } else { down = x; way += 'f'; }
  }
  return way;
}
`,
    },
    {
      name: 'Gives up at equal numbers',
      js: `
function whoWrote(numbers) {
  if (new Set(numbers).size < numbers.length) return '';
  let up = -Infinity, down = Infinity, way = '';
  for (let i = 0; i < numbers.length; i++) {
    const x = numbers[i];
    if (x <= up && x >= down) return '';
    if (x > up && (x >= down || numbers[i + 1] > x)) { up = x; way += 'r'; } else { down = x; way += 'f'; }
  }
  return way;
}
`,
    },
    {
      name: 'Keeps the first choice that works',
      js: `
function whoWrote(numbers) {
  const n = numbers.length, before = [['', '']];
  let rise = Infinity, fall = -Infinity;
  for (let i = 1; i < n; i++) {
    const x = numbers[i], p = numbers[i - 1];
    let newRise = -Infinity, newFall = Infinity, r = '', f = '';
    if (fall < x) { newRise = p; r = 'f'; } else if (p < x) { newRise = rise; r = 'r'; }
    if (rise > x) { newFall = p; f = 'r'; } else if (p > x) { newFall = fall; f = 'f'; }
    rise = newRise; fall = newFall;
    before.push([r, f]);
  }
  if (rise === -Infinity && fall === Infinity) return '';
  let who = rise > -Infinity ? 'r' : 'f', way = '';
  for (let i = n - 1; i >= 0; i--) { way = who + way; who = before[i][who === 'r' ? 0 : 1]; }
  return way;
}
`,
    },
  ],
  mistakes: [
    { title: 'Rising whenever it is possible', text: 'One wide jump uses up the room of the rising row. Everything below it must fall from then on, one below the other.', wrong: 'Rises whenever it can', shows: { numbers: [1, 20, 5, 12, 15] } },
    { title: 'Choosing the nearer end', text: 'The distance says nothing about what comes next. What counts is whether the next number lies above or below the one at hand.', wrong: 'Goes to the nearer row', shows: { numbers: [2, 12, 9, 11, 10] } },
    { title: 'Equal numbers in one row', text: 'Strictly rising means larger each time. With `>=` instead of `>` three equal numbers seem to fit, although only two children are there.', wrong: 'Lets a row stand still', shows: { numbers: [2, 7, 7, 7] } },
    { title: 'Any choice instead of the best one', text: 'For the newest number two ways can lead to the same child. Compare the ends they leave for the other row, and keep the roomier one. The first that works can lead into a dead end.', wrong: 'Keeps the first choice that works', shows: { numbers: [7, 3, 9, 4] } },
  ],
  questions: [
    { q: 'Why not a table over the last numbers of both children?', a: 'With 200,000 numbers it would have up to 40 billion fields. But one of the two is always the newest number, and for the other one only the best value counts. So two values for each place are left.' },
    { q: 'How do I see at once that it is impossible?', a: 'If all numbers differ, there are only two reasons: a falling pair and later another falling pair that lies above it, as in 5, 2, 9, 6. Or the same upside down, like 6, 9, 2, 5. If you find neither, a text exists.' },
    { q: 'What if both children count upwards?', a: 'Then two rising rows have to cover the list. Give each number to the child with the larger last number that is still smaller. It fails exactly when there are three numbers, with others in between or not, of which none is larger than the one before. So 5, 5, 5 fails as well.' },
    { q: 'How many texts can fit?', a: 'On a board that only falls there are n + 1: nobody rises, or exactly one of the numbers belongs to the rising child. A number that fits both splits the room, and only one side can split again, so there are never more than that.' },
  ],
  related: ['longest-up-and-down-selection', 'two-production-lines', 'most-bridges-without-crossing', 'swap-between-two-rows-so-both-rise'],
}
