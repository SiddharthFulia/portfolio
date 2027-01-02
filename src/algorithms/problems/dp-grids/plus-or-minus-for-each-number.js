const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
const num = (x) => (x < 0 ? `−${-x}` : `${x}`)
const signed = (x, forwards) => `${forwards ? '+' : '−'}${x}`
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
// In how many ways the numbers from place i on lead from a field to the goal
const waysFrom = (steps, i, field, goal) => (i === steps.length ? Number(field === goal) : waysFrom(steps, i + 1, field + steps[i], goal) + waysFrom(steps, i + 1, field - steps[i], goal))
// All ways to the goal, each as a list of true (forwards) and false
const allWays = (steps, goal) => upTo(2 ** steps.length).map((m) => steps.map((_, i) => !(m >> i & 1))).filter((way) => sumOf(way.map((f, i) => (f ? steps[i] : -steps[i]))) === goal)
const written = (steps, way) => way.map((f, i) => signed(steps[i], f)).join(' ')

export default {
  rank: 347,
  title: 'Plus or minus for each number',
  also: ['target sum', 'signs for a sum'],
  level: 'medium',
  tags: ['dynamic programming', 'counting', 'recursion', 'hash map'],
  topics: ['dp-knapsack', 'hash-tables'],
  about: 'Every number in a list gets a plus or a minus. In how many ways can the signs be chosen so that a given total comes out?',

  task: [
    'A counter stands on field 0 of a long row of fields. To the right come 1, 2, 3 and so on, to the left −1, −2, −3. A wheel has given you the numbers in `steps`. You use them all, one after the other in this order, and for each one you decide whether the counter goes that far forwards or backwards.',
    'Return in how many ways the counter can end on the field `goal`. Two ways are different as soon as one number goes in another direction. That also counts for a 0, although the counter does not move.',
  ],
  call: {
    name: 'waysToEnd',
    takes: {
      steps: { type: 'int[]', label: 'Numbers from the wheel', min: 0, max: 100, least: 1, upTo: 50, most: 6 },
      goal: { type: 'int', label: 'Field to end on', min: -5000, max: 5000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { steps: [1, 1, 2, 2], goal: 2 }, out: 3, why: 'The three ways are +1 +1 +2 −2, +1 +1 −2 +2 and −1 −1 +2 +2. The first two differ in which of the 2s goes forwards.' },
    { in: { steps: [2, 1], goal: 2 }, out: 0, why: 'The counter can end on 3, 1, −1 or −3, but never on 2.' },
    { in: { steps: [0, 3, 0], goal: 3 }, out: 4, why: 'The 3 has to go forwards. Each 0 can go in both directions, and that makes 2 · 2 ways.' },
  ],
  limits: [
    { is: '1 to 50 numbers', so: 'With 50 numbers there are 2⁵⁰ ways to choose the directions, more than a million billion. All of them together still fit into 64 bits.' },
    { is: 'Each number is from 0 to 100', so: 'The counter never gets further than 5,000 fields away, so there are at most 10,001 fields it can stand on.' },
    { is: 'The goal is from −5,000 to 5,000', so: 'It may be further away than all numbers together. Then the answer is 0.', met: ({ steps, goal }) => Math.abs(goal) > sumOf(steps) },
  ],
  hints: [
    'After the first few numbers, what do you have to know to go on? The way the counter took, or only where it stands?',
    'Many ways meet on the same field. Count them there instead of following each of them alone.',
    'Put all numbers that go forwards into one group and the others into a second one. What do you know about the sum of the two groups, and what about their difference?',
  ],
  asks: {
    views: { signs: { type: 'row', label: 'numbers with their direction', index: false }, fields: { type: 'row', label: 'fields the counter stands on', index: false } },
    *steps({ steps, goal }) {
      const draw = (say, way, tone) => {
        const fields = [0]
        way.forEach((f, i) => fields.push(fields.at(-1) + (f ? steps[i] : -steps[i])))
        return { say, signs: { cells: steps.map((x, i) => (i < way.length ? signed(x, way[i]) : x)), tone: { pair: upTo(way.length).filter((i) => way[i]) } }, fields: { cells: fields.map(num), tone: way.length ? { [tone]: [way.length] } : { now: [0] } } }
      }
      yield draw(`The counter stands on 0. The numbers are ${spoken(steps)}, and it should end on ${goal}.`, [])
      yield draw('All forwards: the counter ends on 6. That is too far.', [true, true, true, true], 'bad')
      yield draw('The last 2 backwards, all others forwards: 1, 2, 4 and back to 2. That is the first way.', [true, true, true, false], 'good')
      yield draw('Now the first 2 goes backwards and the second one forwards. That is a way of its own, although both are a 2.', [true, true, false, true], 'good')
      yield draw('Both 1s backwards, both 2s forwards. On the way the counter may stand on fields below 0.', [false, false, true, true], 'good')
      yield draw('No other choice ends on 2, so return 3.', [false, false, true, true], 'good')
    },
  },
  hidden: [
    { name: 'One number, forwards', in: { steps: [5], goal: 5 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Odd sum, so no way', in: { steps: [1, 2, 1], goal: 1 }, breaks: 'Code that rounds the half when the sum is odd.', catches: ['Rounds the half when the sum is odd'] },
    { name: 'Only a zero', in: { steps: [0], goal: 0 }, breaks: 'Code that counts a zero forwards and backwards as one way.', catches: ['Counts a zero forwards and backwards as one way'] },
    { name: 'A zero among others', in: { steps: [2, 0, 1, 1], goal: 2 }, breaks: 'Code that goes from left to right and picks a number twice, or that counts a zero forwards and backwards as one way.', catches: ['Counts a zero forwards and backwards as one way', 'Goes from left to right and picks a number twice'] },
    { name: 'Further than all together', in: { steps: [2, 3], goal: 9 }, breaks: 'A table that reaches as far as all steps together, and is read at a place beyond its end.' },
    { name: 'Just as far below 0', in: { steps: [2, 3], goal: -9 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Missed by one', in: { steps: [2, 2, 3], goal: 2 }, breaks: 'Code that rounds the half when the sum is odd.', catches: ['Rounds the half when the sum is odd'] },
    { name: 'Six times the same', in: { steps: [1, 1, 1, 1, 1, 1], goal: 2 }, breaks: 'Code that drops all ways that go below field 0.', catches: ['Goes from left to right and picks a number twice', 'Drops all ways that go below field 0'] },
    { name: 'Back to the start', in: { steps: [3, 1, 2, 4], goal: 0 }, breaks: 'Code that drops all ways that go below field 0, or that goes from left to right and picks a number twice.', catches: ['Goes from left to right and picks a number twice', 'Drops all ways that go below field 0'] },
    { name: 'The large one must go backwards', in: { steps: [2, 7, 3, 1], goal: -1 }, breaks: 'Code that drops all ways that go below field 0, or that goes from left to right and picks a number twice.', catches: ['Goes from left to right and picks a number twice', 'Drops all ways that go below field 0'] },
    { name: 'Random, size 50', size: 50, make: 'random', breaks: 'Ways that are right but too slow. “Try both directions for each number” runs out of time here.', catches: ['both-directions-each-time', 'Goes from left to right and picks a number twice', 'Drops all ways that go below field 0'] },
    { name: 'Hardest, size 50', size: 50, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try both directions for each number” runs out of time here.', catches: ['both-directions-each-time', 'Goes from left to right and picks a number twice', 'Drops all ways that go below field 0'] },
    { name: 'Largest size, all forwards', size: 50, make: (r, n) => ({ steps: Array(n).fill(100), goal: 100 * n }), breaks: 'A table that is one place too short. Only one way leads to the last field, and it leads forwards all the time.', catches: ['both-directions-each-time'] },
    { name: 'Largest size, all backwards', size: 50, make: (r, n) => ({ steps: Array(n).fill(100), goal: -100 * n }), breaks: 'A table without room for the fields below 0, or one that begins a place too late.', catches: ['both-directions-each-time'] },
  ],
  random: (r, n) => {
    const steps = r.ints(n ?? r.int(1, 5), 0, n ? 100 : r.pick([2, 4])), end = sumOf(steps.map((x) => (r.chance(0.6) ? x : -x)))
    return { steps, goal: n || r.chance(0.7) ? end : end + r.int(1, 2) }
  },
  worst: (n) => { const steps = upTo(n).map((i) => 100 - i); return { steps, goal: sumOf(steps) % 2 } },

  approaches: [
    {
      id: 'both-directions-each-time',
      name: 'Try both directions for each number',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each number doubles the calls. 20 numbers make two million, 50 numbers more than two million billion. But there are only some 10,000 fields on which all these ways can stand.',
      idea: [
        'Stand on a field with some numbers still to come. The next number goes forwards or backwards, and from both new fields the same question is asked again: in how many ways do the remaining numbers lead to the goal? Add the two answers.',
        'If no number is left, look where the counter stands. On the goal this is one way, anywhere else it is none.',
      ],
      right: 'Every way does one of two things with the next number, and never both. So the ways fall into two groups that have no way in common, and their numbers can be added. Following this down to the last number visits each choice of directions exactly once.',
      use: 'For about 20 numbers, or if the ways themselves are to be listed. The tree shows what is wasted: two ways that meet on the same field with the same numbers to come go on in the same manner.',
      views: { row: { type: 'row', label: 'numbers', index: false }, calls: { type: 'tree', label: 'field in each call, ways to the goal below' } },
      *steps({ steps, goal }) {
        const n = steps.length, deep = Math.min(n - 1, 3), size = 2 ** (deep + 1) - 1
        const cells = upTo(size).map(() => ''), kids = upTo(size).map((k) => (2 * k + 2 < size ? [2 * k + 1, 2 * k + 2] : [])), notes = {}, done = [], again = [], asked = new Map()
        const draw = (at, say, i, tone = {}) => ({ at, say, vars: {}, row: { cells: steps, tone: { now: i < n ? [i] : [], gone: upTo(Math.min(i, n)) } }, calls: { cells, kids, notes, tone: { kept: [...done], ...tone } } })
        const close = (id, count) => { notes[id] = count; done.push(id); return count }
        // The words that say what the two halves of a call add up to
        const total = (field, a, b) => `From ${num(field)} that makes ${a} + ${b} = ${a + b}.`
        function* ask(id, i, field, before) {
          const key = `${i},${field}`, twin = asked.get(key), x = steps[i]
          cells[id] = num(field)
          if (twin === undefined) asked.set(key, id); else again.push(twin, id)
          const mark = twin === undefined ? {} : { pair: [twin] }, same = twin === undefined ? '' : ' The marked call asked the same.'
          if (!kids[id].length) {
            const count = waysFrom(steps, i, field, goal), ends = [field + x, field - x].map(num)
            close(id, count)
            const found = i < n - 1 ? `On ${num(field)} with ${n - i} numbers left. The calls below are not drawn, they find ${ways(count)}.`
              : x ? `On ${num(field)}, only the ${x} is left: it leads to ${ends[0]} or ${ends[1]}. ${count ? 'One of them is the goal: 1 way.' : 'Neither is the goal: 0 ways.'}`
                : `On ${num(field)}, only a 0 is left. ${count ? 'This is the goal, and both directions count: 2 ways.' : 'This is not the goal: 0 ways.'}`
            if (before) close(before.id, before.count + count)
            yield draw('last', `${found}${same}${before ? ` ${total(before.field, before.count, count)}` : ''}`, i, { now: [id], good: before ? [before.id] : [], ...mark })
            return count
          }
          yield draw(['forwards', 'backwards'], `On ${num(field)} the next number is ${x}: forwards to ${num(field + x)} or backwards to ${num(field - x)}.${same || ' Ask from both.'}`, i, { now: [id], ...mark })
          const a = yield* ask(kids[id][0], i + 1, field + x), low = !kids[kids[id][1]].length
          const b = yield* ask(kids[id][1], i + 1, field - x, low ? { id, field, count: a } : undefined)
          if (!low) { close(id, a + b); yield draw('add', `Both answers for ${num(field)} are there: ${a} + ${b} = ${a + b}.`, i, { now: kids[id], good: [id] }) }
          return a + b
        }
        const count = yield* ask(0, 0, 0)
        const fields = new Set([0]), all = upTo(n).reduce((s, i) => { const old = [...fields]; fields.clear(); for (const f of old) fields.add(f + steps[i]).add(f - steps[i]); return s + (i < n - 1 ? fields.size : 0) }, 1)
        yield draw('end', `${ways(count)[0].toUpperCase()}${ways(count).slice(1)} to ${num(goal)}.${again.length ? ` ${2 ** n - 1} calls had a number to place, but there are only ${all} different questions. The blue ones were asked more than once.` : ` ${2 ** n} different choices were looked at, one after the other.`}`, n, { pair: [...new Set(again)], good: [0] })
        return count
      },
      code: {
        python: `
def ways_to_end(steps, goal):
    def ways(i, field):
        if i == len(steps):
            return 1 if field == goal else 0             #@ last
        forwards = ways(i + 1, field + steps[i])         #@ forwards
        backwards = ways(i + 1, field - steps[i])        #@ backwards
        return forwards + backwards                      #@ add

    return ways(0, 0)                                    #@ end
`,
        js: `
function waysToEnd(steps, goal) {
  function ways(i, field) {
    if (i === steps.length) return field === goal ? 1 : 0;   //@ last
    const forwards = ways(i + 1, field + steps[i]);      //@ forwards
    const backwards = ways(i + 1, field - steps[i]);     //@ backwards
    return forwards + backwards;                         //@ add
  }
  return ways(0, 0);                                     //@ end
}
`,
        java: `
class Solution {
  static long waysToEnd(int[] steps, int goal) {
    return ways(steps, goal, 0, 0);                      //@ end
  }

  static long ways(int[] steps, int goal, int i, int field) {
    if (i == steps.length) return field == goal ? 1 : 0;   //@ last
    long forwards = ways(steps, goal, i + 1, field + steps[i]);    //@ forwards
    long backwards = ways(steps, goal, i + 1, field - steps[i]);   //@ backwards
    return forwards + backwards;                         //@ add
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long ways(const vector<int>& steps, int goal, size_t i, int field) {
  if (i == steps.size()) return field == goal ? 1 : 0;   //@ last
  long long forwards = ways(steps, goal, i + 1, field + steps[i]);    //@ forwards
  long long backwards = ways(steps, goal, i + 1, field - steps[i]);   //@ backwards
  return forwards + backwards;                           //@ add
}

long long waysToEnd(const vector<int>& steps, int goal) {
  return ways(steps, goal, 0, 0);                        //@ end
}
`,
      },
    },
    {
      id: 'count-the-ways-to-each-field',
      name: 'Count the ways to each field',
      time: 'O(n · S)', space: 'O(S)', growth: false,
      cost: 'n is how many numbers there are and S is their sum. The counter always stands between −S and S, so a map has at most 2 · S + 1 entries, and each number goes through it once.',
      idea: [
        'Let all ways walk at the same time. An entry of the map says in how many ways the numbers so far lead to this field. Before the first number there is one entry: field 0, one way.',
        'For the next number begin a new map. Each field of the old one sends its ways to two fields, one forwards and one backwards. If two fields send to the same one, their ways are added there.',
      ],
      right: 'A way that stands on a field after this number stood one number earlier either this far to the left of it and went forwards, or this far to the right and went backwards. No other field can lead there with this number. So the new entry is the sum of those two old ones, and an old entry that does not exist counts as 0.',
      use: 'When the fields are few compared to the ways, also if the numbers are negative or not whole. Only fields that are really reached take up room.',
      views: { before: { type: 'map', label: 'before: field and number of ways' }, after: { type: 'map', label: 'after this number' } },
      *steps({ steps, goal }) {
        const n = steps.length, list = (map) => [...map].map(([f, c]) => [num(f), c])
        let old = new Map([[0, 1]])
        const draw = (at, say, vars, from, to, a = {}, b = {}) => ({ at, say, vars, before: { pairs: list(from), tone: a }, after: { pairs: list(to), tone: b } })
        yield draw('begin', 'An entry says in how many ways the numbers used so far lead to this field. Without any number the counter stands on 0, in one way.', {}, old, new Map(), { good: ['0'] })
        for (const [i, x] of steps.entries()) {
          const after = new Map(), add = (to, c) => after.set(to, (after.get(to) ?? 0) + c), one = (i < n - 1 || n === 1) && old.size < 5
          for (const [f, c] of old) {
            const met = [f + x, f - x].filter((to) => after.has(to)), had = after.get(met[0])
            add(f + x, c); add(f - x, c)
            if (one) yield draw('go', x ? `Number ${x}, from ${num(f)} with ${ways(c)}: forwards to ${num(f + x)}, backwards to ${num(f - x)}.${met.length ? ` ${met.length === 1 ? `${num(met[0])} was reached before: ${had} + ${c} = ${after.get(met[0])}.` : 'Both were reached before, so add.'}` : ''}`
              : `A 0 from ${num(f)} with ${ways(c)}: both directions stay there. That is ${c} + ${c} = ${after.get(f)}.`, { step: x }, old, after, { pair: [num(f)] }, { [met.length ? 'good' : 'now']: [...new Set([f + x, f - x])].map(num) })
          }
          if (!one) {
            const twice = [...after.keys()].filter((f) => x && old.has(f - x) && old.has(f + x))
            yield draw('go', `Number ${x}: ${old.size === 1 ? 'the one field sends' : `each of the ${old.size} fields sends`} its ways to two others in the same manner.${twice.length ? ` The coloured ${twice.length === 1 ? 'one gets' : 'ones get'} ways from both sides.` : ''}`, { step: x }, old, after, { pair: list(old).map(([f]) => f) }, { now: twice.map(num) })
          }
          if (i === n - 1) {
            const from = x ? [goal - x, goal + x].filter((f) => old.has(f)) : [], count = after.get(goal) ?? 0
            if (count && x) yield draw('go', `Look at the goal ${num(goal)}. ${from.map((f) => `${num(f)} is ${x} ${f < goal ? 'before' : 'behind'} it and holds ${ways(old.get(f))}`).join(', ')}.${from.length > 1 ? ` Together ${from.map((f) => old.get(f)).join(' + ')} = ${count}.` : ''} No other field is ${x} away.`, { step: x }, old, after, { pair: from.map(num) }, { good: [num(goal)] })
            yield draw('end', count ? `All numbers are used, and ${num(goal)} holds ${count}. Return ${count}.` : `All numbers are used, and no way ended on ${num(goal)}. Return 0.`, {}, old, after, {}, count ? { good: [num(goal)] } : {})
            return count
          }
          old = after
        }
      },
      code: {
        python: `
def ways_to_end(steps, goal):
    ways = {0: 1}                                        #@ begin
    for step in steps:
        after = {}
        for field, count in ways.items():
            after[field + step] = after.get(field + step, 0) + count   #@ go
            after[field - step] = after.get(field - step, 0) + count   #@ go
        ways = after
    return ways.get(goal, 0)                             #@ end
`,
        js: `
function waysToEnd(steps, goal) {
  let ways = new Map([[0, 1]]);                          //@ begin
  for (const step of steps) {
    const after = new Map();
    for (const [field, count] of ways) {
      after.set(field + step, (after.get(field + step) ?? 0) + count);   //@ go
      after.set(field - step, (after.get(field - step) ?? 0) + count);   //@ go
    }
    ways = after;
  }
  return ways.get(goal) ?? 0;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long waysToEnd(int[] steps, int goal) {
    Map<Integer, Long> ways = new HashMap<>();
    ways.put(0, 1L);                                     //@ begin
    for (int step : steps) {
      Map<Integer, Long> after = new HashMap<>();
      for (var entry : ways.entrySet()) {
        after.merge(entry.getKey() + step, entry.getValue(), Long::sum);   //@ go
        after.merge(entry.getKey() - step, entry.getValue(), Long::sum);   //@ go
      }
      ways = after;
    }
    return ways.getOrDefault(goal, 0L);                  //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long waysToEnd(const vector<int>& steps, int goal) {
  unordered_map<int, long long> ways = {{0, 1}};         //@ begin
  for (int step : steps) {
    unordered_map<int, long long> after;
    for (const auto& [field, count] : ways) {
      after[field + step] += count;                      //@ go
      after[field - step] += count;                      //@ go
    }
    ways = after;
  }
  return ways.count(goal) ? ways[goal] : 0;              //@ end
}
`,
      },
    },
    {
      id: 'choose-the-ones-forwards',
      name: 'Choose only the numbers that go forwards',
      time: 'O(n · S)', space: 'O(S)', growth: false,
      cost: 'n is how many numbers there are and S is their sum. The row has at most S + 1 entries and is gone through once for each number. It is a plain array without any keys, so each step is short.',
      idea: [
        'Say the numbers that go forwards add up to F and the others to B. Together they are the sum of all, F + B = S. The counter ends on F − B, and that must be the goal. Add both lines: 2 · F = S + goal. So F is known before anything is tried.',
        'What remains is a simpler question: in how many ways can some of the numbers be picked so that they add up to F? One entry of the row says how many choices of the numbers so far have this sum. A new number is left out, then the entry stays, or it is picked, then the choices for the sum without it are added.',
      ],
      right: 'Each way belongs to exactly one choice of forward numbers, and it ends on the goal exactly if they add up to F. So both questions have the same answer. The row goes from right to left, because then the entry further left has not seen this number yet, and no number is picked twice.',
      use: 'The shortest and fastest way here. If S + goal is odd or below 0, there is nothing to count at all.',
      views: { row: { type: 'row', label: 'numbers', index: false }, picks: { type: 'row', label: 'ways: how many choices have this sum' } },
      *steps({ steps, goal }) {
        const S = sumOf(steps), n = steps.length, F = (S + goal) / 2
        let row = []
        const draw = (at, say, vars, i, tone = {}, nums = {}) => ({ at, say, vars, row: { cells: steps, tone: { gone: upTo(i), now: i >= 0 && i < n ? [i] : [], ...nums } }, picks: { cells: row, tone } })
        if (F < 0 || goal > S || (S + goal) % 2) {
          yield draw('none', (S + goal) % 2 ? `All numbers add up to ${S}, and ${S} ${goal < 0 ? '−' : '+'} ${Math.abs(goal)} = ${num(S + goal)} is odd. Half of it is no whole number, so there is no way.` : `All numbers together reach from ${num(-S)} to ${S}. The goal ${num(goal)} is further away, so there is no way.`, { sum: S }, -1)
          return 0
        }
        yield draw('half', `The sum of all is ${S}. Forwards plus backwards is ${S}, forwards minus backwards has to be ${num(goal)}. So forwards is half of ${S} ${goal < 0 ? '−' : '+'} ${Math.abs(goal)}, that is ${F}.`, { sum: S, F }, -1)
        row = upTo(F + 1).map((s) => (s ? 0 : 1))
        yield draw('begin', `An entry says how many choices of the numbers so far add up to this sum. Only one choice so far: pick nothing, sum 0. Wanted is the entry at ${F}.`, { F }, -1, { good: [0], now: F ? [F] : [] })
        for (const [i, x] of steps.entries()) {
          const all = upTo(F + 1), hit = all.filter((s) => s >= x && row[s - x]).reverse()
          if (!x) {
            row = row.map((c) => 2 * c)
            yield draw('add', 'A 0 changes no sum, but it can be picked or left out. So every entry counts twice.', { step: 0 }, i, { good: all.filter((s) => row[s]) })
            continue
          }
          if (!hit.length) { yield draw('add', `Number ${x} is larger than ${F}. It cannot go forwards, so every entry stays.`, { step: x }, i, { kept: all }); continue }
          if (hit.length > 5) {
            row = row.map((c, s) => c + (s >= x ? row[s - x] : 0))
            yield draw('add', `Number ${x}, from the right to the left: each entry gets the one ${x} further left added.`, { step: x }, i, { good: hit })
            continue
          }
          for (const [k, s] of hit.entries()) {
            const had = row[s], more = row[s - x]
            row[s] = had + more
            const why = k ? '' : i ? '' : ' Go from the right to the left, so that no number is picked twice.'
            yield draw('add', `Number ${x}, sum ${s}: ${had} without it. With it ${s - x} ${s - x === 1 ? 'is' : 'are'} needed from the others, ${ways(more)}. ${had} + ${more} = ${had + more}.${why}`, { step: x, s }, i, { pair: [s - x], good: [s], kept: all.filter((t) => t > s) })
          }
        }
        yield draw('end', `The entry at ${F} holds ${row[F]}: so many choices add up to ${F}. Return ${row[F]}.`, {}, n, { good: [F] })
        if (row[F] && row[F] < 4 && n < 7) {
          const found = allWays(steps, goal)
          yield draw('end', `${found.length === 1 ? 'This is the only way' : 'These are the ways'}: ${spoken(found.map((w) => written(steps, w)))}. In each of them the numbers with a plus add up to ${F}.`, {}, -1, { good: [F] }, { pair: upTo(n).filter((i) => found[0][i]) })
        }
        return row[F]
      },
      code: {
        python: `
def ways_to_end(steps, goal):
    total = sum(steps)
    if abs(goal) > total or (total + goal) % 2 == 1:
        return 0                                 #@ none
    forwards = (total + goal) // 2               #@ half
    ways = [1] + [0] * forwards                  #@ begin
    for step in steps:
        for s in range(forwards, step - 1, -1):
            ways[s] += ways[s - step]            #@ add
    return ways[forwards]                        #@ end
`,
        js: `
function waysToEnd(steps, goal) {
  const total = steps.reduce((sum, step) => sum + step, 0);
  if (Math.abs(goal) > total || (total + goal) % 2 === 1) return 0;   //@ none
  const forwards = (total + goal) / 2;           //@ half
  const ways = new Array(forwards + 1).fill(0);
  ways[0] = 1;                                   //@ begin
  for (const step of steps) {
    for (let s = forwards; s >= step; s--) {
      ways[s] += ways[s - step];                 //@ add
    }
  }
  return ways[forwards];                         //@ end
}
`,
        java: `
class Solution {
  static long waysToEnd(int[] steps, int goal) {
    int total = 0;
    for (int step : steps) total += step;
    if (Math.abs(goal) > total || (total + goal) % 2 == 1) return 0;   //@ none
    int forwards = (total + goal) / 2;           //@ half
    long[] ways = new long[forwards + 1];
    ways[0] = 1;                                 //@ begin
    for (int step : steps) {
      for (int s = forwards; s >= step; s--) {
        ways[s] += ways[s - step];               //@ add
      }
    }
    return ways[forwards];                       //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

long long waysToEnd(const vector<int>& steps, int goal) {
  int total = 0;
  for (int step : steps) total += step;
  if (abs(goal) > total || (total + goal) % 2 == 1) return 0;   //@ none
  int forwards = (total + goal) / 2;             //@ half
  vector<long long> ways(forwards + 1, 0);
  ways[0] = 1;                                   //@ begin
  for (int step : steps) {
    for (int s = forwards; s >= step; s--) {
      ways[s] += ways[s - step];                 //@ add
    }
  }
  return ways[forwards];                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a zero forwards and backwards as one way',
      js: `
function waysToEnd(steps, goal) {
  let ways = new Map([[0, 1]]);
  for (const step of steps) {
    const after = new Map();
    for (const [field, count] of ways) {
      for (const to of new Set([field + step, field - step])) after.set(to, (after.get(to) ?? 0) + count);
    }
    ways = after;
  }
  return ways.get(goal) ?? 0;
}
`,
    },
    {
      name: 'Goes from left to right and picks a number twice',
      js: `
function waysToEnd(steps, goal) {
  const total = steps.reduce((sum, step) => sum + step, 0);
  if (Math.abs(goal) > total || (total + goal) % 2 === 1) return 0;
  const forwards = (total + goal) / 2;
  const ways = new Array(forwards + 1).fill(0);
  ways[0] = 1;
  for (const step of steps) {
    for (let s = step; s <= forwards; s++) ways[s] += ways[s - step];
  }
  return ways[forwards];
}
`,
    },
    {
      name: 'Rounds the half when the sum is odd',
      js: `
function waysToEnd(steps, goal) {
  const total = steps.reduce((sum, step) => sum + step, 0);
  if (Math.abs(goal) > total) return 0;
  const forwards = Math.floor((total + goal) / 2);
  const ways = new Array(forwards + 1).fill(0);
  ways[0] = 1;
  for (const step of steps) {
    for (let s = forwards; s >= step; s--) ways[s] += ways[s - step];
  }
  return ways[forwards];
}
`,
    },
    {
      name: 'Drops all ways that go below field 0',
      js: `
function waysToEnd(steps, goal) {
  let ways = new Map([[0, 1]]);
  for (const step of steps) {
    const after = new Map();
    for (const [field, count] of ways) {
      for (const to of [field + step, field - step]) {
        if (to >= 0) after.set(to, (after.get(to) ?? 0) + count);
      }
    }
    ways = after;
  }
  return ways.get(goal) ?? 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting a zero only once', text: 'For a 0 both directions lead to the same field, but they are two ways. Who collects the new fields in a set first loses one of them, and with every 0 half of the answer.', wrong: 'Counts a zero forwards and backwards as one way', shows: { steps: [0, 1], goal: 1 } },
    { title: 'The wrong direction in the row', text: 'From left to right an entry may already contain the number that is being added. Then it is picked twice, and choices are counted that do not exist.', wrong: 'Goes from left to right and picks a number twice', shows: { steps: [1, 1, 2], goal: 0 } },
    { title: 'Forgetting the odd sum', text: 'If the sum of all numbers plus the goal is odd, no choice can fit. Whole number division rounds without a word, and then the ways to a neighbouring field are counted.', wrong: 'Rounds the half when the sum is odd', shows: { steps: [3, 1], goal: 3 } },
    { title: 'Not allowing fields below 0', text: 'An array has no places below 0, so these ways get lost. Add the sum of all numbers to each field as a shift, or use a map.', wrong: 'Drops all ways that go below field 0', shows: { steps: [2, 3], goal: 1 } },
  ],
  questions: [
    { q: 'Why may the ways on the same field be put together?', a: 'What happens later depends only on the field and on the numbers that are left. All ways that stand on the same field at the same time have the same future. So it is enough to know how many they are.' },
    { q: 'Where does the formula 2 · F = S + goal come from?', a: 'F is what goes forwards and B what goes backwards. F + B is the sum of all numbers, F − B is where the counter ends. If you add these two lines, B falls out and 2 · F is left.' },
    { q: 'Does the order of the numbers matter?', a: 'Not for the answer. The end is a sum, and a sum does not care about the order. Only the fields on the way are different.' },
    { q: 'How do I get the ways themselves?', a: 'First work out from the last number back, for each field, how many ways lead from it to the goal. Then follow both directions as in the first approach, and turn back where this number is 0. Every step then belongs to a real answer. There may be very many of them.' },
    { q: 'What if a number may also be left out?', a: 'Then each field sends its ways to three fields: forwards, backwards, and the field itself. The map can do that with one more line. The trick with the half no longer works, because the two groups do not hold all numbers any more.' },
  ],
  related: ['can-some-numbers-reach-the-sum', 'split-into-two-equal-sums', 'ways-to-pay-an-amount'],
}
