const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const fields = (list) => `${list.length === 1 ? 'field' : 'fields'} ${said(list)}`
// The fields below each one, the one at the spring, and all of them in the order in which the water can come
function flow(above) {
  const below = above.map(() => []), spring = above.indexOf(-1), order = spring < 0 ? [] : [spring]
  above.forEach((p, i) => below[p]?.push(i))
  for (const v of order) for (const w of below[v]) order.push(w)
  return { below, spring, order }
}
// The minute in which the water comes to each field
function wetAt(above, minutes) {
  const { order } = flow(above), wet = above.map(() => 0)
  for (const v of order.slice(1)) wet[v] = wet[above[v]] + minutes[above[v]]
  return wet
}
const hill = (above) => { const { below, spring } = flow(above), cells = range(0, above.length); return (tone = {}, notes) => ({ cells, kids: below, root: spring, tone, ...(notes ? { notes } : {}) }) }
const table = (minutes, wet, tone = {}) => ({ rows: [minutes, wet.map((t) => (t === null || t < 0 ? '' : t))], top: range(0, minutes.length), left: ['minutes', 'wet at'], tone })
const TABLE = { type: 'grid', label: 'one column for each field' }
// n fields: on(i) says from which earlier one the i-th gets its water. The numbers are mixed with `names`.
const laidOut = (n, names, on, time) => { const above = Array(n).fill(-1), minutes = Array(n); for (let i = 0; i < n; i++) { if (i) above[names[i]] = names[on(i)]; minutes[names[i]] = time(i) } return { above, minutes } }

export default {
  rank: 14002,
  title: 'When has the water reached every field',
  also: ['time needed to inform all employees', 'longest weighted path from the root', 'time to flood a tree from the root'],
  level: 'easy',
  sections: ['graph-search', 'binary-trees'],
  parts: { 'tree-techniques': 'tree-dp' },
  tags: ['tree', 'breadth-first search', 'memoization'],
  topics: ['trees', 'graph-traversal'],
  about: 'Water runs from a spring from field to field, and each one holds it back for some minutes. When does the last field get wet?',

  task: [
    'On a terraced hill the water of a spring runs from field to field. The channels fork, but they never come together again. `above[i]` is the field from which field `i` gets its water. The one right at the spring has -1, and the numbers begin with 0.',
    'A field has to fill up first. `minutes[i]` minutes after the first drop has come to field `i`, the water runs over and is at that moment in all fields that field `i` feeds.',
    'At minute 0 the spring is opened, and its field gets wet. Return the minute in which the last field gets its first drop. How long that one takes to fill up does not matter any more.',
  ],
  call: {
    name: 'lastFieldWet',
    takes: {
      above: { type: 'int[]', label: 'Water comes from field', min: -1, max: 99999, least: 1, upTo: 100000, most: 8 },
      minutes: { type: 'int[]', label: 'Minutes until it runs over', min: 0, max: 1000, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid({ above, minutes }) {
      if (above.length !== minutes.length) return 'Both rows need the same length, one entry for each field.'
      if (above.filter((p) => p === -1).length !== 1) return 'Exactly one field is at the spring. Write -1 there.'
      if (above.some((p) => p >= above.length)) return `The fields have the numbers 0 to ${above.length - 1}.`
      if (flow(above).order.length < above.length) return 'Some fields pass the water round in a circle. All of it has to come from the spring.'
      return undefined
    },
  },
  examples: [
    { in: { above: [2, 5, -1, 0, 2, 0, 4, 5], minutes: [2, 1, 3, 8, 9, 4, 2, 5] }, out: 12, why: 'Field 2 runs over after 3 minutes, field 4 after another 9. So field 6 gets wet at minute 12. Fields 1 and 7 lie lower, but there the water comes at minute 3 + 2 + 4 = 9 already.' },
    { in: { above: [1, 2, 3, -1], minutes: [7, 0, 4, 1] }, out: 5, why: 'One after the other: 3, 2, 1, 0. Field 1 lets the water through at once. Field 0 gets it at minute 1 + 4 + 0 = 5, and its own 7 minutes do not count.' },
    { in: { above: [-1, 0, 0], minutes: [6, 20, 30] }, out: 6, why: 'Fields 1 and 2 both get wet when field 0 runs over.' },
  ],
  limits: [
    { is: '1 to 100,000 fields', so: 'They may form one long row. Climbing back to the spring from every field then takes 5 billion steps.' },
    { is: '`minutes[i]` from 0 to 1,000', so: 'The answer is 99,999,000 at most and fits into 32 bits.' },
  ],
  hints: [
    'Suppose you know when field 5 gets wet. What can you say at once about the fields that 5 feeds?',
    'The water needs its time on every way separately, because it runs on all channels at the same time. Which of all the ways counts in the end?',
    'You can begin at the spring and pass the minute on downwards. Or climb up from a field until you meet one whose minute you know. What do you have to write down so that no way is walked twice?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'below each field: minutes until it runs over' }, table: TABLE },
    *steps({ above, minutes }) {
      const tree = hill(above), wet = wetAt(above, minutes), draw = (say, t, tone, marks) => ({ say, tree: tree(tone, minutes), table: table(minutes, wet.map((w) => (w <= t ? w : null)), marks) })
      const at = (...v) => ({ now: v.map((i) => [1, i]) })
      yield draw('Eight fields. The spring is at field 2. It gets wet at minute 0 and needs 3 minutes to fill up.', 0, { now: [2] }, at(2))
      yield draw('At minute 3 the water runs over and is in fields 0 and 4, in both at the same time.', 3, { now: [0, 4], pair: [2] }, at(0, 4))
      yield draw('Field 0 needs only 2 minutes. At minute 5 fields 3 and 5 get wet.', 5, { now: [3, 5], pair: [0] }, at(3, 5))
      yield draw('Field 5 takes 4 minutes, so 1 and 7 follow at minute 9. Field 4 is still filling up.', 9, { now: [1, 7], pair: [5], bad: [4] }, at(1, 7))
      yield draw('Field 4 needs 9 minutes from minute 3 on. At minute 12 field 6 gets wet, the last one.', 12, { now: [6], pair: [4] }, at(6))
      yield draw('So the answer is 12. How long fields 1, 3, 6 and 7 take to fill up does not matter, they feed nobody.', 12, { good: [6], gone: [1, 3, 7] }, { good: [[1, 6]] })
    },
  },
  hidden: [
    { name: 'A single field', in: { above: [-1], minutes: [1000] }, breaks: 'Adding the minutes of a field that feeds nobody. It is wet at minute 0, and nothing comes after it.', catches: ['Waits until the last field is full'] },
    { name: 'The lowest field is not the last', in: { above: [-1, 0, 1, 0, 3, 4], minutes: [1, 50, 0, 1, 1, 0] }, breaks: 'Looking only at the field with the most fields above it. That is 5, wet at minute 3, but 2 waits for 51 minutes.', catches: ['Takes the field that lies lowest'] },
    { name: 'Numbers that run backwards', in: { above: [1, 2, 3, 4, -1], minutes: [9, 5, 4, 3, 2] }, breaks: 'One round from field 0 upwards. Each field stands in the list before the one that feeds it, and nothing is known there yet.', catches: ['Goes through the numbers only once'] },
    { name: 'Two long branches', in: { above: [-1, 0, 1, 0, 3, 4], minutes: [10, 40, 0, 10, 5, 0] }, breaks: 'Adding up the minutes of all fields that feed others, which gives 65. But both branches fill up at the same time, and it is 50.', catches: ['Adds up all fields that feed others', 'Takes the field that lies lowest'] },
    { name: 'A slow field beside the way', in: { above: [-1, 0, 0, 2], minutes: [5, 900, 6, 0] }, breaks: 'Adding the slowest field of each level. Field 1 takes 900 minutes, but nothing hangs on it.', catches: ['Adds the slowest field of every level', 'Waits until the last field is full'] },
    { name: 'Nobody holds the water back', in: { above: [3, 3, 0, -1], minutes: [0, 0, 0, 0] }, breaks: 'Taking 0 for a sign that a field was not seen yet. Here every field is wet at minute 0.' },
    { name: 'Largest size, many short ways', size: 100000, make: (r, n) => laidOut(n, r.shuffle(range(0, n)), (i) => (i - 1) >> 1, () => r.int(0, 1000)), breaks: 'Mistakes that only show on a wide hill. 50,000 fields feed nobody, and one of them is the last.', catches: ['Adds the slowest field of every level', 'Waits until the last field is full'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => laidOut(n, range(0, n).reverse(), (i) => i - 1, () => 1000), want: ({ above: { length: n } }) => (n - 1) * 1000, breaks: 'Climbing back to the spring from each field, 5 billion steps. And a recursion that goes 100,000 fields deep.', catches: ['climb-from-every-field', 'Goes through the numbers only once'] },
    { name: 'Largest size, a row with side fields', size: 100000, make: (r, n) => laidOut(n, r.shuffle(range(0, n)), (i) => Math.max(0, i - (i % 2 ? 2 : 1)), (i) => (i % 2 ? r.int(0, 9) : 1000)), breaks: 'Long ways again, now with a side field at every step. The list is mixed, so no order of the numbers helps.', catches: ['climb-from-every-field'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), most = n <= 8 ? 9 : 1000
    return laidOut(n, r.shuffle(range(0, n)), (i) => r.int(near ? Math.max(0, i - 3) : 0, i - 1), () => r.int(0, most))
  },
  worst: (n) => laidOut(n, range(0, n).reverse(), (i) => i - 1, (i) => i % 10),

  approaches: [
    {
      id: 'climb-from-every-field',
      name: 'Climb to the spring from every field',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each field costs as many steps as fields lie above it. In a row of 100,000 fields that is 50,000 on average, 5 billion in all.',
      idea: [
        'The water comes to a field on a single way, over all the fields above it. Each of them holds it back for its own minutes. So climb from the field to the spring and add up the minutes of everybody you meet, without the field itself.',
        'Do that for every field. The largest of these sums is the answer.',
      ],
      right: 'A field gets its first drop when the one above it runs over, and that one filled up after it got wet itself. Followed back to the spring, the minutes of all fields above are added one behind the other, and nothing else holds the water back. All fields are tried, so the latest one is among them.',
      use: 'When the hill is flat, so that no field has more than a few others above it. It needs no list of its own.',
      views: { tree: { type: 'tree', label: 'below each field: minutes until it runs over' }, table: TABLE },
      *steps({ above, minutes }) {
        const tree = hill(above), wet = above.map(() => null)
        let last = 0
        yield { at: 'begin', say: 'Take one field after the other. Climb to the spring and add the minutes of all fields above it.', vars: { last }, tree: tree({}, minutes), table: table(minutes, wet) }
        for (let i = 0; i < above.length; i++) {
          const way = []
          for (let v = above[i]; v >= 0; v = above[v]) way.push(v)
          wet[i] = way.reduce((s, v) => s + minutes[v], 0)
          const later = wet[i] > last
          last = Math.max(last, wet[i])
          yield { at: way.length ? ['up', 'last'] : 'last', say: way.length ? `Above field ${i} ${way.length === 1 ? `lies ${fields(way)}` : `lie ${fields(way)}`}: ${way.length > 1 ? `${way.map((v) => minutes[v]).join(' + ')} = ` : ''}${wet[i]}. ${later ? 'That is the latest so far.' : `${last} stays the latest.`}` : `Field ${i} is at the spring. Nothing lies above it, so it is wet at minute 0.`, vars: { field: i, last }, tree: tree({ now: [i], pair: way }, minutes), table: table(minutes, wet, { now: [[1, i]], pair: way.map((v) => [0, v]) }) }
        }
        yield { at: 'end', say: `All fields are wet after ${last} ${last === 1 ? 'minute' : 'minutes'}. Fields near the spring were passed again and again.`, vars: { last }, tree: tree({ good: wet.flatMap((t, i) => (t === last ? [i] : [])) }, minutes), table: table(minutes, wet, { good: wet.flatMap((t, i) => (t === last ? [[1, i]] : [])) }) }
        return last
      },
      code: {
        python: `
def last_field_wet(above, minutes):
    last = 0                                      #@ begin
    for field in range(len(above)):
        wet, v = 0, above[field]
        while v >= 0:
            wet += minutes[v]                     #@ up
            v = above[v]                          #@ up
        last = max(last, wet)                     #@ last
    return last                                   #@ end
`,
        js: `
function lastFieldWet(above, minutes) {
  let last = 0;                                   //@ begin
  for (let field = 0; field < above.length; field++) {
    let wet = 0, v = above[field];
    while (v >= 0) {
      wet += minutes[v];                          //@ up
      v = above[v];                               //@ up
    }
    last = Math.max(last, wet);                   //@ last
  }
  return last;                                    //@ end
}
`,
        java: `
class Solution {
  static int lastFieldWet(int[] above, int[] minutes) {
    int last = 0;                                 //@ begin
    for (int field = 0; field < above.length; field++) {
      int wet = 0, v = above[field];
      while (v >= 0) {
        wet += minutes[v];                        //@ up
        v = above[v];                             //@ up
      }
      last = Math.max(last, wet);                 //@ last
    }
    return last;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lastFieldWet(const vector<int>& above, const vector<int>& minutes) {
  int last = 0;                                   //@ begin
  for (size_t field = 0; field < above.size(); field++) {
    int wet = 0, v = above[field];
    while (v >= 0) {
      wet += minutes[v];                          //@ up
      v = above[v];                               //@ up
    }
    last = max(last, wet);                        //@ last
  }
  return last;                                    //@ end
}
`,
      },
    },
    {
      id: 'climb-and-remember',
      name: 'Climb only to a field that is known',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each field is put on a way once and gets its minute once. Two steps for each of the 100,000 fields, however the numbers lie.',
      idea: [
        'The climbs share their upper part. If you once know when field 4 gets wet, no field below it has to climb any higher.',
        'So write down the minute of each field. Climb from a field only until you come to one that has its minute already, and remember the way. Then go back down this way: each field gets the minute of the one above plus the minutes that one needs.',
      ],
      right: 'The climb ends at a field whose minute is right, or at the spring, which is wet at 0. On the way back each field takes over a right minute from above and adds exactly the time the water is held back there. So all minutes written down are right, and none is worked out twice.',
      use: 'When each field only knows the one above it, and you do not want to make lists of those below.',
      views: { tree: { type: 'tree', label: 'below each field: when it gets wet' }, table: TABLE },
      *steps({ above, minutes }) {
        const tree = hill(above), wet = above.map(() => -1), notes = () => wet.map((t) => (t < 0 ? '' : t))
        yield { at: 'begin', say: 'Nothing is known yet. Each field gets its minute once and keeps it.', vars: {}, tree: tree({}, notes()), table: table(minutes, wet) }
        for (let i = 0; i < above.length; i++) {
          if (wet[i] >= 0) { yield { at: [], say: `Field ${i} got its minute on an earlier way: ${wet[i]}. Nothing to do.`, vars: { field: i }, tree: tree({ kept: [i] }, notes()), table: table(minutes, wet, { kept: [[1, i]] }) }; continue }
          const way = []
          let v = i
          while (v >= 0 && wet[v] < 0) { way.push(v); v = above[v] }
          if (way.length === 1 && v >= 0) {
            wet[i] = wet[v] + minutes[v]
            yield { at: ['up', 'down'], say: `Straight above field ${i} lies field ${v}, and that one is known. ${wet[v]} + ${minutes[v]} = ${wet[i]}.`, vars: { field: i }, tree: tree({ good: [i], kept: [v] }, notes()), table: table(minutes, wet, { good: [[1, i]], kept: [[0, v], [1, v]] }) }
            continue
          }
          yield { at: 'up', say: `From field ${i} ${way.length > 1 ? `up over ${said(way.slice(1))}` : 'nobody else has to be asked'}${v >= 0 ? `${way.length > 1 ? '. Stop' : ''}: field ${v} is known, it is wet at ${wet[v]}.` : way.length > 1 ? '. That is the spring.' : ': it is at the spring.'}`, vars: { field: i }, tree: tree({ now: way, ...(v >= 0 ? { kept: [v] } : {}) }, notes()), table: table(minutes, wet, v >= 0 ? { kept: [[1, v]] } : {}) }
          for (const w of [...way].reverse()) wet[w] = above[w] < 0 ? 0 : wet[above[w]] + minutes[above[w]]
          const down = [...way].reverse()
          yield { at: 'down', say: `${way.length > 1 ? 'And back down the same way. ' : ''}${down.slice(0, 3).map((w) => (above[w] < 0 ? `Field ${w} is wet at 0.` : `Field ${w}: ${wet[above[w]]} + ${minutes[above[w]]} = ${wet[w]}.`)).join(' ')}${down.length > 3 ? ' And so on.' : ''}`, vars: { field: i }, tree: tree({ good: way }, notes()), table: table(minutes, wet, { good: way.map((w) => [1, w]) }) }
        }
        const last = Math.max(...wet)
        yield { at: 'end', say: `Every field has its minute. The largest is ${last}.`, vars: {}, tree: tree({ good: wet.flatMap((t, i) => (t === last ? [i] : [])) }, notes()), table: table(minutes, wet, { good: wet.flatMap((t, i) => (t === last ? [[1, i]] : [])) }) }
        return last
      },
      code: {
        python: `
def last_field_wet(above, minutes):
    wet = [-1] * len(above)                       #@ begin
    for field in range(len(above)):
        way, v = [], field
        while v >= 0 and wet[v] < 0:
            way.append(v)                         #@ up
            v = above[v]                          #@ up
        for v in reversed(way):
            up = above[v]
            wet[v] = wet[up] + minutes[up] if up >= 0 else 0      #@ down
    return max(wet)                               #@ end
`,
        js: `
function lastFieldWet(above, minutes) {
  const wet = above.map(() => -1);                //@ begin
  for (let field = 0; field < above.length; field++) {
    const way = [];
    let v = field;
    while (v >= 0 && wet[v] < 0) {
      way.push(v);                                //@ up
      v = above[v];                               //@ up
    }
    while (way.length > 0) {
      v = way.pop();
      const up = above[v];
      wet[v] = up >= 0 ? wet[up] + minutes[up] : 0;          //@ down
    }
  }
  return wet.reduce((a, b) => Math.max(a, b));    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastFieldWet(int[] above, int[] minutes) {
    int n = above.length, last = 0;
    int[] wet = new int[n], way = new int[n];
    Arrays.fill(wet, -1);                         //@ begin
    for (int field = 0; field < n; field++) {
      int v = field, size = 0;
      while (v >= 0 && wet[v] < 0) {
        way[size++] = v;                          //@ up
        v = above[v];                             //@ up
      }
      while (size > 0) {
        v = way[--size];
        int up = above[v];
        wet[v] = up >= 0 ? wet[up] + minutes[up] : 0;        //@ down
      }
      last = Math.max(last, wet[field]);
    }
    return last;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lastFieldWet(const vector<int>& above, const vector<int>& minutes) {
  vector<int> wet(above.size(), -1), way;         //@ begin
  for (int field = 0; field < (int)above.size(); field++) {
    int v = field;
    while (v >= 0 && wet[v] < 0) {
      way.push_back(v);                           //@ up
      v = above[v];                               //@ up
    }
    while (!way.empty()) {
      v = way.back();
      way.pop_back();
      int up = above[v];
      wet[v] = up >= 0 ? wet[up] + minutes[up] : 0;          //@ down
    }
  }
  return *max_element(wet.begin(), wet.end());    //@ end
}
`,
      },
    },
    {
      id: 'run-down-from-the-spring',
      name: 'Run down with the water',
      time: 'O(n)', space: 'O(n)',
      cost: 'One round makes the lists of who feeds whom, a second one comes to each field once. That is 200,000 steps for 100,000 fields.',
      idea: [
        'Do what the water does. Begin at the spring with minute 0. When a field runs over, all fields it feeds get the same minute: its own plus the time it took to fill up.',
        'For that each field has to know whom it feeds, and the list only says it the other way round. So turn it round first. Then keep a row of fields that are wet: take them one after the other and put those below at its end.',
      ],
      right: 'Each field but the first is fed by exactly one other, so it gets its minute exactly once. At that moment the minute of the field above is final, because it stood in the row before. The fields need not come in the order of the clock, since no field waits for two others. The largest minute is that of the last field.',
      use: 'The usual way for everything that is passed on from the root to the leaves of a tree: times, distances, sums, permissions.',
      views: { tree: { type: 'tree', label: 'below each field: when it gets wet' }, table: TABLE },
      *steps({ above, minutes }) {
        const tree = hill(above), { below, spring, order } = flow(above), wet = above.map(() => null), notes = () => wet.map((t) => t ?? '')
        wet[spring] = 0
        yield { at: 'spring', say: `Note for each field which ones it feeds. Then open the spring: field ${spring} is wet at minute 0.`, vars: {}, tree: tree({ now: [spring] }, notes()), table: table(minutes, wet, { now: [[1, spring]] }) }
        for (const v of order) {
          if (!below[v].length) continue
          for (const w of below[v]) wet[w] = wet[v] + minutes[v]
          yield { at: 'pass', say: `Field ${v}, wet at ${wet[v]}, needs ${minutes[v]} ${minutes[v] === 1 ? 'minute' : 'minutes'}. So the water is in ${fields(below[v])} at minute ${wet[v] + minutes[v]}.`, vars: { field: v }, tree: tree({ now: below[v], pair: [v] }, notes()), table: table(minutes, wet, { now: below[v].map((w) => [1, w]), pair: [[0, v], [1, v]] }) }
        }
        const last = Math.max(...wet), at = wet.flatMap((t, i) => (t === last ? [i] : []))
        yield { at: 'end', say: `All fields are wet. ${at.length === 1 ? `The last was field ${at[0]}` : `The last were ${fields(at)}`}, at minute ${last}.`, vars: {}, tree: tree({ good: at }, notes()), table: table(minutes, wet, { good: at.map((i) => [1, i]) }) }
        return last
      },
      code: {
        python: `
def last_field_wet(above, minutes):
    below = [[] for _ in above]
    for field, up in enumerate(above):
        if up >= 0:
            below[up].append(field)
    wet = [0] * len(above)
    fields = [above.index(-1)]                    #@ spring
    for field in fields:
        for other in below[field]:
            wet[other] = wet[field] + minutes[field]         #@ pass
            fields.append(other)                  #@ pass
    return max(wet)                               #@ end
`,
        js: `
function lastFieldWet(above, minutes) {
  const below = above.map(() => []);
  above.forEach((up, field) => { if (up >= 0) below[up].push(field); });
  const wet = above.map(() => 0);
  const fields = [above.indexOf(-1)];             //@ spring
  let last = 0;
  for (const field of fields) {
    last = Math.max(last, wet[field]);
    for (const other of below[field]) {
      wet[other] = wet[field] + minutes[field];   //@ pass
      fields.push(other);                         //@ pass
    }
  }
  return last;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastFieldWet(int[] above, int[] minutes) {
    int n = above.length, end = 1, last = 0;
    List<List<Integer>> below = new ArrayList<>();
    for (int i = 0; i < n; i++) below.add(new ArrayList<>());
    int[] wet = new int[n], fields = new int[n];
    for (int i = 0; i < n; i++) {
      if (above[i] >= 0) below.get(above[i]).add(i);
      else fields[0] = i;                         //@ spring
    }
    for (int i = 0; i < end; i++) {
      int field = fields[i];
      last = Math.max(last, wet[field]);
      for (int other : below.get(field)) {
        wet[other] = wet[field] + minutes[field]; //@ pass
        fields[end++] = other;                    //@ pass
      }
    }
    return last;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lastFieldWet(const vector<int>& above, const vector<int>& minutes) {
  vector<vector<int>> below(above.size());
  vector<int> wet(above.size()), fields;
  for (int i = 0; i < (int)above.size(); i++) {
    if (above[i] >= 0) below[above[i]].push_back(i);
    else fields.push_back(i);                     //@ spring
  }
  for (size_t i = 0; i < fields.size(); i++) {
    int field = fields[i];
    for (int other : below[field]) {
      wet[other] = wet[field] + minutes[field];   //@ pass
      fields.push_back(other);                    //@ pass
    }
  }
  return *max_element(wet.begin(), wet.end());    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Waits until the last field is full',
      js: `
function lastFieldWet(above, minutes) {
  let last = 0;
  for (let i = 0; i < above.length; i++) {
    let sum = 0;
    for (let v = i; v >= 0; v = above[v]) sum += minutes[v];
    last = Math.max(last, sum);
  }
  return last;
}
`,
    },
    {
      name: 'Takes the field that lies lowest',
      js: `
function lastFieldWet(above, minutes) {
  let most = 0, best = 0;
  for (let i = 0; i < above.length; i++) {
    let sum = 0, depth = 0;
    for (let v = above[i]; v >= 0; v = above[v]) { sum += minutes[v]; depth++; }
    if (depth > most || (depth === most && sum > best)) { most = depth; best = sum; }
  }
  return best;
}
`,
    },
    {
      name: 'Goes through the numbers only once',
      js: `
function lastFieldWet(above, minutes) {
  const wet = above.map(() => 0);
  for (let i = 0; i < above.length; i++) if (above[i] >= 0) wet[i] = wet[above[i]] + minutes[above[i]];
  return wet.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Adds up all fields that feed others',
      js: `
function lastFieldWet(above, minutes) {
  const feeds = new Set(above);
  return minutes.reduce((sum, m, i) => sum + (feeds.has(i) ? m : 0), 0);
}
`,
    },
    {
      name: 'Adds the slowest field of every level',
      js: `
function lastFieldWet(above, minutes) {
  const below = above.map(() => []);
  above.forEach((p, i) => { if (p >= 0) below[p].push(i); });
  let level = [above.indexOf(-1)], sum = 0;
  while (true) {
    const next = level.flatMap((v) => below[v]);
    if (!next.length) return sum;
    sum += level.reduce((m, v) => Math.max(m, minutes[v]), 0);
    level = next;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the time of the last field', text: 'The question is when it gets wet, not when it is full. The minutes of a field only count for those below it. So they are added when you go down from it, never for the field itself.', wrong: 'Waits until the last field is full', shows: { above: [-1, 0, 0], minutes: [6, 20, 30] } },
    { title: 'More fields above means later', text: 'Three quick fields let the water through sooner than one slow one. So do not search for the lowest field, search for the largest sum of minutes.', wrong: 'Takes the field that lies lowest', shows: { above: [-1, 0, 1, 0, 3, 4], minutes: [1, 50, 0, 1, 1, 0] } },
    { title: 'Trusting the order of the numbers', text: 'If a field has a smaller number than the one that feeds it, then in a round from 0 upwards nothing is known above it yet. Let the water set the order: a field has its turn after the one above it.', wrong: 'Goes through the numbers only once', shows: { above: [1, 2, 3, -1], minutes: [7, 0, 4, 1] } },
    { title: 'Adding branches that fill up together', text: 'The water does not wait on one channel until it has finished with another. Only what lies on the same way is added. Between two ways the longer one counts.', wrong: 'Adds up all fields that feed others', shows: { above: [-1, 0, 1, 0, 3], minutes: [10, 20, 0, 30, 0] } },
  ],
  questions: [
    { q: 'Why is a queue without priorities enough here, although the minutes differ?', a: 'Because each field can be reached on one way only. In a network with several ways you have to take the earliest field first, or a later and shorter way would correct a minute that was passed on already. In a tree there is nothing to correct.' },
    { q: 'Can I work from the leaves upwards instead?', a: 'Yes. Let each field say how long it takes from its first drop until the last field below it is wet: its own minutes plus the largest number of those it feeds, or 0 if it feeds nobody. The field at the spring then has the answer.' },
    { q: 'Would a recursion be fine?', a: 'The idea is the same, but the fields may form one row of 100,000, and so many open calls do not fit on the stack in most languages. The row of wet fields does the same without a recursion.' },
    { q: 'What if a field could get water from two others?', a: 'Then it is no tree any more. A field gets wet at the earlier of the two times, and you need the search that always takes the earliest field next.' },
  ],
  related: ['height-from-a-list-of-parents', 'when-has-everybody-heard-it', 'size-of-every-subtree'],
}
