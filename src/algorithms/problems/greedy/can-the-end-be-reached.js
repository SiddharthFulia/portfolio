const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const stones = (xs) => (xs.length === 1 ? `stone ${xs[0]}` : `the stones ${spoken(xs)}`)

export default {
  rank: 356,
  title: 'Can the end be reached by jumps',
  also: ['jump game', 'farthest reach'],
  level: 'medium',
  sections: ['arrays'],
  tags: ['greedy', 'dynamic programming', 'recursion'],
  topics: [],
  about: 'Each stone in a row says how far you may jump from it at most. Find out whether there is a way to the last one.',

  task: [
    'Stones lie in a row across a brook, and a grasshopper sits on the first one. `leaps[i]` says how many stones it can jump forward from stone `i` at most. A shorter jump is always allowed too, a jump back is not. On a stone with a 0 it is stuck.',
    'Return `true` if the grasshopper can get to the last stone, and `false` if it cannot. If there is only one stone, it is there already.',
  ],
  call: {
    name: 'reachesTheEnd',
    takes: { leaps: { type: 'int[]', label: 'Longest leap from each stone', min: 0, max: 100000, least: 1, upTo: 30000, most: 8 } },
    gives: 'bool',
  },
  examples: [
    { in: { leaps: [2, 3, 1, 0, 2, 0, 1] }, out: true, why: 'From stone 0 to 1, from there three stones on to 4, and then to 6. Jumping to stone 2 first would end on the 0 of stone 3.' },
    { in: { leaps: [2, 1, 1, 0, 3, 1] }, out: false, why: 'Every way ends on stone 3, and there it is stuck. Stone 4 has a long leap, but nobody gets there.' },
    { in: { leaps: [0] }, out: true, why: 'The first stone is also the last one, so no jump is needed.' },
  ],
  limits: [
    { is: '1 to 30,000 stones', so: 'If each stone reaches all that follow, there are about 450 million pairs of a stone and a jump.' },
    { is: 'A longest leap of 0 to 100,000', so: 'It may lead far past the last stone. A list of marks must not be written to there.' },
  ],
  hints: [
    'Suppose the grasshopper can get to stone 7. Can it also get to stone 6, 5 and 4? Remember that every jump may be shorter.',
    'So the stones that can be reached stand side by side, from stone 0 up to some last one. What has to happen for this last one to move further?',
    'Walk over the stones from left to right and carry one number along. When is it certain that no way leads any further?',
  ],
  asks: {
    views: { leaps: { type: 'row', label: 'leaps: longest jump from each stone' } },
    *steps({ leaps }) {
      const draw = (say, tone = {}) => ({ say, leaps: { cells: leaps, tone } })
      yield draw('Seven stones in a row. The number on a stone says how many stones a jump from it can go forward at most.', { now: [0] })
      yield draw('Stone 0 has a 2. So the first jump may lead to stone 1 or to stone 2.', { now: [0], pair: [1, 2] })
      yield draw('From stone 0 straight to stone 4 is not allowed. That is too far for a 2.', { now: [0], bad: [4] })
      yield draw('Stone 3 has a 0. Whoever lands there cannot get away any more.', { bad: [3] })
      yield draw('0, 1, 4, 6 is a way. The jumps are 1, 3 and 2 stones long, and none is longer than allowed.', { good: [0, 1, 4, 6] })
      yield draw('One way is enough. Return true, not the way and not the number of jumps.', { good: [0, 1, 4, 6] })
    },
  },
  cases: [
    { name: 'Stuck on the first stone', in: { leaps: [0, 3] } },
    { name: 'One jump is enough', in: { leaps: [3, 0, 0, 0] } },
    { name: 'One stone short', in: { leaps: [2, 0, 0, 5] } },
    { name: 'Only steps of one', in: { leaps: [1, 1, 1, 1, 0] } },
    { name: 'The long leap leads into a trap', in: { leaps: [3, 4, 0, 0, 0, 1] } },
    { name: 'A strong stone behind the gap', in: { leaps: [1, 1, 0, 9, 1] } },
    { name: 'Leaps far past the end', in: { leaps: [100000, 0] } },
    { name: 'Exactly to the last stone', in: { leaps: [1, 2, 0, 1, 0] } },
    { name: 'The last jump may be shorter', in: { leaps: [1, 5, 0, 0] } },
    { name: 'Only a leap past the end helps', in: { leaps: [2, 0, 9, 0] } },
  ],
  large: [1000, 30000],
  random(r, n = null) {
    if (n) return { leaps: range(0, n).map((i) => (r.chance(0.3) ? 0 : r.int(1, Math.min(100000, i < n / 2 ? n : 9)))) }
    const size = r.int(1, 8), most = r.pick([2, 2, 3])
    return { leaps: range(0, size).map(() => (r.chance(0.35) ? 0 : r.int(1, most))) }
  },
  worst: (n) => ({ leaps: range(0, n).map((i) => Math.max(0, n - 2 - i)) }),

  approaches: [
    {
      id: 'try-every-jump',
      name: 'Try every jump',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Before a gap that nobody can cross, each further stone doubles the number of ways. For 30 stones there are more than 500 million of them. The space is for the way back.',
      idea: [
        'Stand on a stone and ask: can I get to the end from here? Try one jump after the other, and ask the same question on the stone where it lands.',
        'If one of the jumps leads to the end, the answer is yes. If none does, go back to the stone before and try its next jump.',
      ],
      right: 'A way to the end begins with one of the jumps that are tried, and what follows is a way from the next stone. So if there is a way, one of the calls finds it. Every jump leads forward, so no attempt can run in a circle.',
      use: 'To understand the question. The same stones are asked about again and again, and this is what the next way does away with.',
      views: { leaps: { type: 'row', label: 'leaps' }, visits: { type: 'row', label: 'how often each stone was asked about', index: false } },
      *steps({ leaps }) {
        const last = leaps.length - 1, visits = leaps.map(() => 0)
        const draw = (at, say, way, tone = {}, twice = {}) => ({ at, say, vars: way.length ? { i: way.at(-1), last } : { last }, leaps: { cells: leaps, tone: { pair: way, ...tone } }, visits: { cells: visits, tone: twice } })
        function* getsThere(i, before) {
          const way = [...before, i], end = Math.min(last, i + leaps[i]), again = visits[i]++ > 0, count = { [again ? 'bad' : 'now']: [i] }
          if (i === last) {
            yield draw('there', before.length ? `Stone ${i} is the last one. The way was ${way.join(', ')}.` : 'There is only one stone, so the grasshopper is at the end already.', way, { good: way }, count)
            return true
          }
          if (end === i) {
            yield draw('stuck', `Stone ${i} has a 0, so there is no way on.${again ? ' That was found out before, but nobody wrote it down.' : ''}${before.length ? ` Back to stone ${before.at(-1)}.` : ''}`, way, { bad: [i] }, count)
            return false
          }
          yield draw('jump', `${again ? `Stone ${i} again, and all of it once more.` : before.length ? `On stone ${i}.` : 'Can the last stone be reached from stone 0?'} From here ${stones(range(i + 1, end + 1))} can be reached. Try ${end > i + 1 ? `${i + 1} first` : 'it'}.`, way, { now: [i] }, count)
          for (let next = i + 1; next <= end; next++) if (yield* getsThere(next, way)) return true
          yield draw('stuck', `No jump from stone ${i} leads to the end.${before.length ? ` Back to stone ${before.at(-1)}.` : ''}`, way, { bad: [i] })
          return false
        }
        const answer = yield* getsThere(0, []), calls = visits.reduce((a, b) => a + b, 0), most = Math.max(...visits)
        yield draw('end', `The answer is ${answer}, after ${calls} ${calls === 1 ? 'question' : 'questions'}.${most > 1 ? ` Stone ${visits.indexOf(most)} was asked about ${most === 2 ? 'twice' : `${most} times`}, always with the same result.` : ''}`, [], {}, most > 1 ? { bad: range(0, last + 1).filter((i) => visits[i] > 1) } : {})
        return answer
      },
      code: {
        python: `
def reaches_the_end(leaps):
    last = len(leaps) - 1

    def gets_there(i):
        if i == last:
            return True                               #@ there
        for next in range(i + 1, min(last, i + leaps[i]) + 1):   #@ jump
            if gets_there(next):                      #@ jump
                return True
        return False                                  #@ stuck

    return gets_there(0)                              #@ end
`,
        js: `
function reachesTheEnd(leaps) {
  const last = leaps.length - 1;

  function getsThere(i) {
    if (i === last) return true;                      //@ there
    const end = Math.min(last, i + leaps[i]);
    for (let next = i + 1; next <= end; next++) {     //@ jump
      if (getsThere(next)) return true;               //@ jump
    }
    return false;                                     //@ stuck
  }

  return getsThere(0);                                //@ end
}
`,
        java: `
class Solution {
  static boolean reachesTheEnd(int[] leaps) {
    return getsThere(leaps, 0);                       //@ end
  }

  static boolean getsThere(int[] leaps, int i) {
    int last = leaps.length - 1;
    if (i == last) return true;                       //@ there
    int end = Math.min(last, i + leaps[i]);
    for (int next = i + 1; next <= end; next++) {     //@ jump
      if (getsThere(leaps, next)) return true;        //@ jump
    }
    return false;                                     //@ stuck
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool getsThere(const vector<int>& leaps, int i) {
  int last = (int)leaps.size() - 1;
  if (i == last) return true;                         //@ there
  int end = min(last, i + leaps[i]);
  for (int next = i + 1; next <= end; next++) {       //@ jump
    if (getsThere(leaps, next)) return true;          //@ jump
  }
  return false;                                       //@ stuck
}

bool reachesTheEnd(const vector<int>& leaps) {
  return getsThere(leaps, 0);                         //@ end
}
`,
      },
    },
    {
      id: 'mark-reached-stones',
      name: 'Mark every stone that can be reached',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each stone marks all stones in its reach. If the leaps are long, most of these marks are set already, and are set again all the same.',
      idea: [
        'Whether a stone can be reached does not depend on the way there. So write it down once: `reached[i]` is true if some way leads to stone `i`.',
        'At first only stone 0 has a mark. Go through the stones from left to right. If a stone has a mark, mark everything that one jump from it can reach.',
      ],
      right: 'All jumps go forward. So when the walk comes to a stone, every stone from which it could be reached has had its turn, and its mark is final. A mark is only set by a stone that has one itself, so there is a real way behind each of them.',
      use: 'When a stone offers a few fixed lengths, for example 2 or 5 and nothing in between. The stones that can be reached may then have gaps. Marks can show gaps, one number cannot.',
      views: { leaps: { type: 'row', label: 'leaps' }, reached: { type: 'row', label: 'reached: can the grasshopper get here?', index: false } },
      *steps({ leaps }) {
        const last = leaps.length - 1, reached = leaps.map((_, i) => i === 0), cells = () => reached.map((x) => (x ? 'yes' : ''))
        const kept = () => range(0, last + 1).filter((i) => reached[i])
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, leaps: { cells: leaps, tone }, reached: { cells: cells(), tone: { kept: kept(), ...marks } } })
        yield draw('begin', 'The grasshopper sits on stone 0, so this one is marked. All others are still open.', { last }, { now: [0] }, { good: [0] })
        for (let i = 0; i <= last; i++) {
          if (!reached[i]) { yield draw('skip', `Stone ${i} has no mark: nobody gets here, so its ${leaps[i]} is of no use.`, { i }, { gone: range(0, i), bad: [i] }, { bad: [i] }); continue }
          const end = Math.min(last, i + leaps[i]), all = range(i + 1, end + 1), fresh = all.filter((k) => !reached[k])
          for (const k of all) reached[k] = true
          yield draw(fresh.length ? ['mark', 'new'] : 'mark', !all.length ? (i === last ? `Stone ${i} is the last one. There is nothing left to mark.` : `Stone ${i} has a mark, but its leap is 0. It marks nothing.`) : fresh.length ? `Stone ${i} has a ${leaps[i]}, so it reaches ${stones(all)}. ${fresh.length === all.length ? `Mark ${all.length > 1 ? 'them' : 'it'}.` : `New ${fresh.length > 1 ? 'are' : 'is'} ${spoken(fresh)}.`}` : `Stone ${i} has a ${leaps[i]} and reaches ${stones(all)}. ${all.length > 1 ? 'All of these have a mark already' : 'It has a mark already'}.`, { i }, { gone: range(0, i), now: [i], pair: all }, { pair: all, good: fresh })
        }
        const far = reached.lastIndexOf(true)
        yield draw('end', `${reached[last] ? `Stone ${last} has a mark: true.` : `Stone ${last} has no mark: false.`}${last ? ' Look at the marks: they stand side by side, without a gap. One number would say as much.' : ''}`, { far }, {}, { [reached[last] ? 'good' : 'bad']: [last] })
        return reached[last]
      },
      code: {
        python: `
def reaches_the_end(leaps):
    last = len(leaps) - 1
    reached = [False] * len(leaps)                    #@ begin
    reached[0] = True                                 #@ begin
    for i in range(len(leaps)):
        if not reached[i]:                            #@ skip
            continue                                  #@ skip
        for next in range(i + 1, min(last, i + leaps[i]) + 1):   #@ mark
            reached[next] = True                      #@ new
    return reached[last]                              #@ end
`,
        js: `
function reachesTheEnd(leaps) {
  const last = leaps.length - 1;
  const reached = new Array(leaps.length).fill(false);   //@ begin
  reached[0] = true;                                  //@ begin
  for (let i = 0; i <= last; i++) {
    if (!reached[i]) continue;                        //@ skip
    const end = Math.min(last, i + leaps[i]);
    for (let next = i + 1; next <= end; next++) {     //@ mark
      reached[next] = true;                           //@ new
    }
  }
  return reached[last];                               //@ end
}
`,
        java: `
class Solution {
  static boolean reachesTheEnd(int[] leaps) {
    int last = leaps.length - 1;
    boolean[] reached = new boolean[leaps.length];    //@ begin
    reached[0] = true;                                //@ begin
    for (int i = 0; i <= last; i++) {
      if (!reached[i]) continue;                      //@ skip
      int end = Math.min(last, i + leaps[i]);
      for (int next = i + 1; next <= end; next++) {   //@ mark
        reached[next] = true;                         //@ new
      }
    }
    return reached[last];                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool reachesTheEnd(const vector<int>& leaps) {
  int last = (int)leaps.size() - 1;
  vector<bool> reached(leaps.size(), false);          //@ begin
  reached[0] = true;                                  //@ begin
  for (int i = 0; i <= last; i++) {
    if (!reached[i]) continue;                        //@ skip
    int end = min(last, i + leaps[i]);
    for (int next = i + 1; next <= end; next++) {     //@ mark
      reached[next] = true;                           //@ new
    }
  }
  return reached[last];                               //@ end
}
`,
      },
    },
    {
      id: 'farthest-reach',
      name: 'Carry the farthest reach along',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one comparison for each stone, and a single number in memory.',
      idea: [
        'A jump may always be shorter. So whoever can jump to stone 7 can also stop on every stone in between. All stones that can be reached stand side by side, and it is enough to know the last of them. Call it `reach`.',
        'Walk from left to right, but only as far as `reach`. Each stone on the way may push it further: from stone `i` one gets to `i + leaps[i]`. When `reach` arrives at the last stone, the answer is yes. When the walk has passed all stones within reach and the end is still not among them, it is no.',
      ],
      right: 'No jump is ever chosen here, so no choice can be wrong. `reach` is the largest `i + leaps[i]` of all stones within reach, and any way to a stone behind it would need a jump from one of these stones that is longer than allowed. Compare that with a rule that does choose, such as always taking the longest jump: with 2, 3, 1, 0, 2 it goes to stone 2, then to stone 3, and is stuck, although stone 1 leads straight to the end.',
      use: 'Whenever all shorter jumps are allowed too. The same number is the heart of the question for the fewest jumps.',
      views: { leaps: { type: 'row', label: 'leaps' }, bars: { type: 'intervals', label: 'from each stone: as far as one jump can go' } },
      *steps({ leaps }) {
        const last = leaps.length - 1, bars = []
        let reach = 0
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, leaps: { cells: leaps, tone, span: { 'in reach': [0, Math.min(reach, last), 'kept'] } }, bars: { bars, tone: look, at: bars.length ? { reach: Math.min(reach, last) } : {} } })
        yield draw('begin', 'How far can the grasshopper get at all? `reach` is the last stone it can get to. At first that is stone 0, where it sits.', { reach }, { now: [0] })
        for (let i = 0; i <= reach; i++) {
          const to = i + leaps[i], old = reach
          bars.push([i, Math.min(to, last), `from ${i}`])
          reach = Math.max(reach, to)
          const more = to > old
          yield draw('farther', more ? `Stone ${i} is in reach, and a jump from it goes up to ${i} + ${leaps[i]} = ${to}. So all stones up to ${Math.min(to, last)} are in reach now.` : leaps[i] ? `Stone ${i} goes up to ${i} + ${leaps[i]} = ${to}. That is no farther than ${old}, so nothing changes.` : i === last ? `Stone ${i} is where it sits, and there is no other.` : `Stone ${i} has a 0. No harm done: nobody has to land on it as long as \`reach\` lies behind it.`, { i, reach }, { gone: range(0, i), now: [i] }, { [more ? 'good' : 'gone']: [i] })
          if (reach >= last) {
            yield draw('there', `${last} is the last stone, and it is in reach. The answer is true${i < last - 1 ? ', without looking at the other stones' : ''}.`, { i, reach }, { gone: range(0, i + 1), good: [last] }, { good: [i] })
            return true
          }
        }
        yield draw('stuck', `All stones up to ${reach} had their turn, and none leads past ${reach}. Stone ${reach + 1} cannot be reached, nor anything behind it: false.`, { reach }, { gone: range(0, reach + 1), bad: range(reach + 1, last + 1) })
        return false
      },
      code: {
        python: `
def reaches_the_end(leaps):
    last = len(leaps) - 1
    reach = 0                                    #@ begin
    i = 0
    while i <= reach:
        reach = max(reach, i + leaps[i])         #@ farther
        if reach >= last:                        #@ there
            return True                          #@ there
        i += 1
    return False                                 #@ stuck
`,
        js: `
function reachesTheEnd(leaps) {
  const last = leaps.length - 1;
  let reach = 0;                                 //@ begin
  for (let i = 0; i <= reach; i++) {
    reach = Math.max(reach, i + leaps[i]);       //@ farther
    if (reach >= last) return true;              //@ there
  }
  return false;                                  //@ stuck
}
`,
        java: `
class Solution {
  static boolean reachesTheEnd(int[] leaps) {
    int last = leaps.length - 1;
    int reach = 0;                               //@ begin
    for (int i = 0; i <= reach; i++) {
      reach = Math.max(reach, i + leaps[i]);     //@ farther
      if (reach >= last) return true;            //@ there
    }
    return false;                                //@ stuck
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool reachesTheEnd(const vector<int>& leaps) {
  int last = (int)leaps.size() - 1;
  int reach = 0;                                 //@ begin
  for (int i = 0; i <= reach; i++) {
    reach = max(reach, i + leaps[i]);            //@ farther
    if (reach >= last) return true;              //@ there
  }
  return false;                                  //@ stuck
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the longest jump',
      js: `
function reachesTheEnd(leaps) {
  let i = 0;
  while (i < leaps.length - 1 && leaps[i] > 0) i += leaps[i];
  return i >= leaps.length - 1;
}
`,
    },
    {
      name: 'Also counts leaps from stones that nobody reaches',
      js: `
function reachesTheEnd(leaps) {
  let reach = 0;
  leaps.forEach((leap, i) => { reach = Math.max(reach, i + leap); });
  return reach >= leaps.length - 1;
}
`,
    },
    {
      name: 'Says no as soon as there is a 0 on the way',
      js: `
function reachesTheEnd(leaps) {
  return !leaps.slice(0, -1).includes(0);
}
`,
    },
    {
      name: 'Leaves out leaps that go past the last stone',
      js: `
function reachesTheEnd(leaps) {
  let reach = 0;
  for (let i = 0; i <= reach; i++) if (i + leaps[i] < leaps.length) reach = Math.max(reach, i + leaps[i]);
  return reach === leaps.length - 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Always jumping as far as possible', text: 'The longest jump can end on a bad stone, while a shorter one lands on a stone with a long leap. Do not choose a jump at all, only keep how far it could go.', wrong: 'Always takes the longest jump', shows: { leaps: [2, 2, 0, 1] } },
    { title: 'Letting unreachable stones help', text: 'A stone counts only if it lies within `reach` itself. Without this check a strong stone behind a gap seems to save the day.', wrong: 'Also counts leaps from stones that nobody reaches', shows: { leaps: [0, 5, 1] } },
    { title: 'Being afraid of every 0', text: 'A 0 only matters if it cannot be jumped over. In 2, 0, 1 the first jump goes over it.', wrong: 'Says no as soon as there is a 0 on the way', shows: { leaps: [2, 0, 1] } },
    { title: 'Not allowing a leap that is too long', text: 'A stone says how far a jump can go at most, so a leap past the end is no fault: just jump less. For marks take the smaller one of `i + leaps[i]` and the last stone, or the program writes where there is no list any more.', wrong: 'Leaves out leaps that go past the last stone', shows: { leaps: [5, 0] } },
    { title: 'Forgetting the row with one stone', text: 'With a single stone the end is where you begin, even if its number is 0. Test for the end before you test whether a jump is possible.' },
  ],
  questions: [
    { q: 'Why is this called greedy if nothing is chosen?', a: 'Because it keeps only the best reach and forgets how it came about. That is allowed here since a larger reach includes everything a smaller one offers. A stone that can be reached with a small reach can be reached with a large one too.' },
    { q: 'How do I get the way and not only yes or no?', a: 'Whenever `reach` grows, note at which stone that happened, together with the new reach. At the end go back from the last stone: take the earliest stone whose leap covers it, then the earliest one that covers this stone, and so on to stone 0.' },
    { q: 'Can I also walk from the end to the front?', a: 'Yes. Keep a `goal`, at first the last stone. Go left, and whenever a stone reaches the goal, it becomes the new goal, because getting there is enough. The answer is true if the goal ends on stone 0. That takes one walk as well.' },
    { q: 'What if every jump must have exactly the given length?', a: 'Then there is no choice, just follow the numbers. If a stone offers several fixed lengths, the reached stones can have gaps, and a single number is not enough any more. Then set marks for each stone.' },
    { q: 'What if jumps back are allowed?', a: 'Then walking once from left to right does not work, since a later stone may help an earlier one. See the stones as points of a graph with an edge for each jump, and search from stone 0.' },
  ],
}
