const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const total = (list) => list.reduce((a, b) => a + b, 0)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const people = (x) => (x === 1 ? '1 person' : `${x} people`)
const places = (a, b) => (a === b ? `place ${a}` : b === a + 1 ? `places ${a} and ${b}` : `places ${a} to ${b}`)
const change = (more) => (more ? `${Math.abs(more)} ${more < 0 ? 'fewer' : 'more'}` : 'no difference')
// Which stations each one leads, and its group: itself and everything below
function service(above) {
  const leads = above.map(() => [])
  above.forEach((p, i) => { if (p >= 0) leads[p].push(i) })
  const group = (v) => [v, ...leads[v].flatMap(group)]
  return { leads, group, tree: (tone = {}, notes) => ({ cells: range(0, above.length), kids: leads, root: 0, tone, ...(notes ? { notes } : {}) }) }
}

export default {
  rank: 494,
  title: 'Sums below a node while values change',
  known: ['Euler tour of a tree', 'Fenwick tree'],
  also: ['subtree sum with point updates', 'subtree queries', 'flatten a tree into an array', 'binary indexed tree on a tree', 'entry and exit times'],
  level: 'hard',
  sections: ['range-queries'],
  tags: ['tree', 'fenwick tree', 'depth-first search', 'prefix sums', 'design'],
  topics: ['fenwick-trees', 'segment-trees', 'trees'],
  about: 'The nodes of a tree carry numbers that keep changing. In between comes the question for the sum of a node and everything below it.',

  task: [
    'A rescue service has stations, numbered from 0. Station 0 leads them all. Every other station `i` is led by station `above[i]`, which has a smaller number. For station 0 the list says -1. At station `i` there are `staff[i]` people on duty.',
    'A station with all stations below it, directly or over others, is called its group. Build the class `DutyRoster`, which gets both lists. `set(station, people)` says how many people are on duty at this one station from now on. `total(station)` returns how many are on duty in its whole group.',
  ],
  call: {
    kind: 'class',
    name: 'DutyRoster',
    takes: {
      above: { type: 'int[]', label: 'Each station is led by', min: -1, max: 49999, least: 1, upTo: 50000, most: 8 },
      staff: { type: 'int[]', label: 'People on duty', min: 0, max: 99, least: 1, upTo: 50000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 49999, least: 1, upTo: 50000, most: 5 },
    },
    does: { set: { takes: { station: 'int', people: 'int' } }, total: { takes: { station: 'int' }, gives: 'int' } },
    valid({ above, staff, calls }) {
      const n = above.length
      if (above[0] !== -1) return 'Station 0 is led by nobody, so its entry is -1.'
      const odd = above.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `Station ${odd} has to be led by one with a smaller number, from 0 to ${odd - 1}.`
      if (staff.length !== n) return `There are ${n} stations, so ${n} numbers of people are needed.`
      if (calls.some(([, v]) => v >= n)) return `Calls: the last station is number ${n - 1}.`
      if (calls.some(([verb, , x]) => verb === 'set' && x > 99)) return 'Calls: at most 99 people are on duty at one station.'
      return undefined
    },
  },
  examples: [
    { in: { above: [-1, 0, 0, 1, 1, 2, 3, 3], staff: [2, 3, 1, 4, 5, 6, 2, 1], calls: [['total', 1], ['set', 3, 0], ['total', 1], ['total', 2]] }, out: [15, null, 11, 7], why: 'The group of 1 is 1, 3, 4, 6 and 7 with 3 + 4 + 5 + 2 + 1 = 15 people. Then the 4 of station 3 go home and 11 are left. The group of 2 has 1 + 6.' },
    { in: { above: [-1, 0, 1, 2], staff: [5, 10, 20, 40], calls: [['total', 0], ['set', 3, 50], ['total', 0], ['total', 2]] }, out: [75, null, 85, 70], why: 'Each station leads the next one. The change at the lowest station is felt in every group above it. 50 replaces the 40, it does not come on top.' },
    { in: { above: [-1, 0, 0], staff: [7, 0, 8], calls: [['total', 1], ['set', 1, 9], ['total', 1], ['total', 2]] }, out: [0, null, 9, 8], why: 'A station that leads nobody has a group of one. Station 2 stands beside 1 and notices nothing of the change.' },
  ],
  limits: [
    { is: '1 to 50,000 stations' },
    { is: '1 to 50,000 calls', so: 'Going through the group at each question, or through all stations above at each change, can take over a billion steps.' },
    { is: '0 to 99 people at each station', so: 'All stations together have fewer than 5 million people, so 32 bits are enough.' },
    { is: 'The tree itself never changes', so: 'Only the numbers do. So the order of the stations may be prepared once for all calls.', met: () => true },
  ],
  hints: [
    'If every station kept the total of its group, a question would be answered at once. Whose totals change when one station gets more people?',
    'The numbers of a group are scattered over the list. Write the stations down in another order, so that every group stands side by side. Which walk through the tree gives such an order?',
    'Now a group is a stretch of a list, and you need the sum of a stretch while single numbers change. Which structure do you know for that?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the stations, below each its people on duty' } },
    *steps({ above, staff }) {
      const { tree, group } = service(above), after = staff.map((x, i) => (i === 3 ? 0 : x)), draw = (say, tone, notes = staff) => ({ say, tree: tree(tone, notes) })
      yield draw('Eight stations. A line leads from each station down to those it leads. Below each stands how many people are on duty.')
      yield draw('total 1 asks for the group of 1: the station itself and everything below it, also 6 and 7. That is 3 + 4 + 5 + 2 + 1 = 15.', { good: group(1) })
      yield draw('Stations 3 and 4 are led by 1 directly. They alone are not the group: 6 and 7 would be missing.', { now: [1], pair: [3, 4], bad: [6, 7] })
      yield draw('set 3 0 says that nobody is on duty at station 3 from now on. The number is replaced, and only this one.', { now: [3] }, after)
      yield draw('The same question again gives 15 − 4 = 11.', { good: group(1) }, after)
      yield draw('total 2 is 1 + 6 = 7. Questions and changes come in any order, up to 50,000 of them.', { good: group(2) }, after)
    },
  },
  cases: [
    { name: 'A single station', in: { above: [-1], staff: [4], calls: [['total', 0], ['set', 0, 6], ['total', 0]] } },
    { name: 'A change far below in one long line', in: { above: [-1, 0, 1, 2, 3], staff: [1, 1, 1, 1, 1], calls: [['set', 4, 9], ['total', 0], ['total', 1], ['total', 3], ['total', 4]] } },
    { name: 'All stations led by station 0', in: { above: [-1, 0, 0, 0, 0], staff: [1, 2, 3, 4, 5], calls: [['total', 0], ['total', 3], ['set', 3, 0], ['total', 0], ['total', 4]] } },
    { name: 'The same station set twice', in: { above: [-1, 0, 1], staff: [3, 3, 3], calls: [['set', 1, 8], ['set', 1, 5], ['total', 1], ['total', 0]] } },
    { name: 'Set to the number it had', in: { above: [-1, 0, 1, 1], staff: [6, 7, 8, 9], calls: [['set', 2, 8], ['total', 1], ['total', 0]] } },
    { name: 'Groups with scattered numbers', in: { above: [-1, 0, 0, 0, 1, 2, 3, 1, 2, 3], staff: [1, 2, 4, 8, 16, 32, 64, 3, 5, 7], calls: [['total', 1], ['total', 2], ['total', 3], ['set', 5, 0], ['total', 2], ['total', 0]] } },
    { name: 'Everybody at work, then nobody', in: { above: [-1, 0, 1, 0, 3], staff: [99, 99, 99, 99, 99], calls: [['total', 0], ...range(0, 5).map((i) => ['set', i, 0]), ['total', 0], ['total', 3]] } },
    { name: 'All groups of nine stations', in: { above: [-1, 0, 1, 1, 0, 4, 2, 5, 5], staff: [3, 1, 4, 1, 5, 9, 2, 6, 5], calls: range(0, 9).map((i) => ['total', i]) } },
    { name: 'One question and no change', in: { above: [-1], staff: [5], calls: [['total', 0]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const small = n === undefined, count = small ? r.int(1, 8) : n, near = r.chance(0.5), high = small ? 9 : 99
    return {
      above: r.list(count, (i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)),
      staff: r.list(count, () => r.int(0, high)),
      calls: r.list(small ? r.int(2, 5) : n, () => (r.chance(0.5) ? ['set', r.int(0, count - 1), r.int(0, high)] : ['total', r.int(0, count - 1)])),
    }
  },
  // Half of the stations in one long line, the others straight below station 0
  worst: (n) => ({ above: range(0, n).map((i) => (i <= n / 2 ? i - 1 : 0)), staff: range(0, n).map((i) => (i * 7) % 100), calls: range(0, n).map((i) => (i % 2 ? ['total', i % 3 && 0] : ['set', Math.floor(n / 2) - (i % 5 ? 1 : 0), i % 100])) }),

  approaches: [
    {
      id: 'walk-through-the-group',
      name: 'Walk through the group at each question',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'For q calls. A change costs one step, but a question may have to visit all n stations. Asked for station 0 again and again, everything is added up anew each time.',
      idea: [
        'Keep the numbers as they are. A change only replaces one of them.',
        'For a question begin at the station and put all stations it leads on a list of those still to visit. Take one from the list, add its people, and put the stations it leads on the list. When the list is empty, the group is complete.',
      ],
      right: 'A station gets on the list when the one that leads it is visited. So everything below the first station is reached, over any number of steps, and nothing else. Each station is led by only one other, therefore none gets on the list twice.',
      use: 'When questions are rare or groups are small. Changes cannot be cheaper than this.',
      views: { tree: { type: 'tree', label: 'below each station its people on duty' } },
      *steps({ above, staff, calls }) {
        const { leads, tree } = service(above), here = [...staff], out = []
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars, tree: tree(tone, [...here]) })
        yield draw('begin', 'Keep the people of each station, and which stations it leads. Nothing is added up before somebody asks.', {})
        for (const [verb, v, x] of calls) {
          if (verb === 'set') {
            const old = here[v]
            here[v] = x
            out.push(null)
            yield draw('set', `set ${v} ${x}: station ${v} had ${old} on duty and has ${x} now. Nothing else has to be done.`, { now: [v] }, { station: v, people: x })
            continue
          }
          const waiting = [v], seen = []
          let sum = 0
          while (waiting.length) {
            const s = waiting.pop()
            sum += here[s]
            waiting.push(...leads[s])
            yield draw('add', `${s === v ? `total ${v}: begin with station ${v} itself.` : `Then station ${s}.`} It has ${people(here[s])}, that makes ${sum}. ${leads[s].length ? `It leads ${said(leads[s])}, still to visit.` : 'It leads nobody.'}`, { kept: [...seen], pair: [...waiting], now: [s] }, { station: v, sum })
            seen.push(s)
          }
          out.push(sum)
          yield draw('answer', seen.length === 1 ? `Nobody is left to visit. The group of ${v} is only ${v} itself, the answer is ${sum}.` : `Nobody is left to visit. ${seen.length} stations were looked at, the answer is ${sum}.`, { good: seen }, { station: v, sum })
        }
        return out
      },
      code: {
        python: `
class DutyRoster:
    def __init__(self, above, staff):
        self.staff = staff[:]                      #@ begin
        self.leads = [[] for _ in above]
        for i in range(1, len(above)):
            self.leads[above[i]].append(i)

    def set(self, station, people):
        self.staff[station] = people               #@ set

    def total(self, station):
        total, waiting = 0, [station]
        while waiting:
            s = waiting.pop()
            total += self.staff[s]                 #@ add
            waiting.extend(self.leads[s])          #@ add
        return total                               #@ answer
`,
        js: `
class DutyRoster {
  constructor(above, staff) {
    this.staff = [...staff];                       //@ begin
    this.leads = above.map(() => []);
    for (let i = 1; i < above.length; i++) this.leads[above[i]].push(i);
  }
  set(station, people) {
    this.staff[station] = people;                  //@ set
  }
  total(station) {
    const waiting = [station];
    let total = 0;
    while (waiting.length) {
      const s = waiting.pop();
      total += this.staff[s];                      //@ add
      for (const next of this.leads[s]) waiting.push(next);   //@ add
    }
    return total;                                  //@ answer
  }
}
`,
        java: `
import java.util.*;

class DutyRoster {
  private final int[] staff;
  private final List<List<Integer>> leads = new ArrayList<>();

  DutyRoster(int[] above, int[] staff) {
    this.staff = staff.clone();                    //@ begin
    for (int i = 0; i < above.length; i++) leads.add(new ArrayList<>());
    for (int i = 1; i < above.length; i++) leads.get(above[i]).add(i);
  }

  void set(int station, int people) {
    staff[station] = people;                       //@ set
  }

  int total(int station) {
    int total = 0;
    ArrayDeque<Integer> waiting = new ArrayDeque<>();
    waiting.push(station);
    while (!waiting.isEmpty()) {
      int s = waiting.pop();
      total += staff[s];                           //@ add
      for (int next : leads.get(s)) waiting.push(next);   //@ add
    }
    return total;                                  //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class DutyRoster {
  vector<int> staff;
  vector<vector<int>> leads;

 public:
  DutyRoster(const vector<int>& above, const vector<int>& staff)
      : staff(staff), leads(above.size()) {        //@ begin
    for (size_t i = 1; i < above.size(); i++) leads[above[i]].push_back(i);
  }

  void set(int station, int people) {
    staff[station] = people;                       //@ set
  }

  int total(int station) {
    int total = 0;
    vector<int> waiting = {station};
    while (!waiting.empty()) {
      int s = waiting.back();
      waiting.pop_back();
      total += staff[s];                           //@ add
      for (int next : leads[s]) waiting.push_back(next);   //@ add
    }
    return total;                                  //@ answer
  }
};
`,
      },
    },
    {
      id: 'tell-everybody-above',
      name: 'Keep a total for each group, tell all above',
      time: 'O(n + q · h)', space: 'O(n)',
      growth: false,
      cost: 'h is the number of levels of the tree, q the number of calls. A question costs one step, a change one for each station above it. In one long line of stations that is again up to n.',
      idea: [
        'Prepare the total of every group once. Go from the last station to the first: each one hands its total to the station above it. Stations below have larger numbers, so their totals are finished in time.',
        'A question is now a single look. A change of one station is a change for all groups it belongs to: its own and those of all stations above it. So walk up to station 0 and correct each total by the difference between the new and the old number.',
      ],
      right: 'A station belongs exactly to the groups of those you meet on the way from it up to station 0. All of them are corrected by the same difference, and no other group has this station in it. So every total stays the true sum of its group.',
      use: 'The best choice for a flat tree, as most real ones are: with ten levels no change costs more than ten steps. It is also the shortest to write.',
      views: { tree: { type: 'tree', label: 'below each station the total of its group' }, staff: { type: 'grid', label: 'people at each station itself' } },
      *steps({ above, staff, calls }) {
        const { tree } = service(above), n = above.length, here = [...staff], sums = [...staff], out = []
        const draw = (at, say, tone, marks = {}, vars = {}) => ({ at, say, vars, tree: tree(tone, [...sums]), staff: { rows: [[...here]], top: range(0, n), left: ['own'], tone: marks } })
        yield draw('begin', 'Below each station shall stand the total of its group. To begin with, each station counts only its own people.', {})
        for (let i = n - 1; i > 0; i--) {
          const p = above[i]
          sums[p] += sums[i]
          yield draw('build', `The group of ${i} is complete with ${people(sums[i])}. All of them belong to the group of ${p} too, so ${p} counts ${sums[p]} now.`, { now: [i], pair: [p], kept: range(i + 1, n) })
        }
        for (const [verb, v, x] of calls) {
          if (verb === 'total') {
            out.push(sums[v])
            yield draw('read', `total ${v}: the number stands there already. The answer is ${sums[v]}.`, { good: [v] }, {}, { station: v })
            continue
          }
          const more = x - here[v], old = here[v], seen = []
          here[v] = x
          out.push(null)
          yield draw('change', `set ${v} ${x}: before it was ${old}, that is ${change(more)}. Every group with station ${v} in it has to hear of that.`, { now: [v] }, { now: [[0, v]] }, { station: v, more })
          for (let s = v; s >= 0; s = above[s]) {
            sums[s] += more
            yield draw('up', `${s === v ? `First its own group: ` : `${s} stands above it: `}${sums[s] - more} ${more < 0 ? '−' : '+'} ${Math.abs(more)} = ${sums[s]}.${above[s] < 0 ? ' Nobody stands above 0, so all totals are right again.' : ''}`, { kept: [...seen], now: [s] }, {}, { station: s, more })
            seen.push(s)
          }
        }
        return out
      },
      code: {
        python: `
class DutyRoster:
    def __init__(self, above, staff):
        self.above, self.staff = above, staff[:]
        self.sums = staff[:]                       #@ begin
        for i in range(len(above) - 1, 0, -1):
            self.sums[above[i]] += self.sums[i]    #@ build

    def set(self, station, people):
        more = people - self.staff[station]        #@ change
        self.staff[station] = people
        while station >= 0:
            self.sums[station] += more             #@ up
            station = self.above[station]          #@ up

    def total(self, station):
        return self.sums[station]                  #@ read
`,
        js: `
class DutyRoster {
  constructor(above, staff) {
    this.above = above;
    this.staff = [...staff];
    this.sums = [...staff];                        //@ begin
    for (let i = above.length - 1; i > 0; i--) {
      this.sums[above[i]] += this.sums[i];         //@ build
    }
  }
  set(station, people) {
    const more = people - this.staff[station];     //@ change
    this.staff[station] = people;
    for (let s = station; s >= 0; s = this.above[s]) {
      this.sums[s] += more;                        //@ up
    }
  }
  total(station) {
    return this.sums[station];                     //@ read
  }
}
`,
        java: `
class DutyRoster {
  private final int[] above, staff, sums;

  DutyRoster(int[] above, int[] staff) {
    this.above = above;
    this.staff = staff.clone();
    sums = staff.clone();                          //@ begin
    for (int i = above.length - 1; i > 0; i--) {
      sums[above[i]] += sums[i];                   //@ build
    }
  }

  void set(int station, int people) {
    int more = people - staff[station];            //@ change
    staff[station] = people;
    for (int s = station; s >= 0; s = above[s]) {
      sums[s] += more;                             //@ up
    }
  }

  int total(int station) {
    return sums[station];                          //@ read
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class DutyRoster {
  vector<int> above, staff, sums;

 public:
  DutyRoster(const vector<int>& above, const vector<int>& staff)
      : above(above), staff(staff), sums(staff) {  //@ begin
    for (int i = above.size() - 1; i > 0; i--) {
      sums[above[i]] += sums[i];                   //@ build
    }
  }

  void set(int station, int people) {
    int more = people - staff[station];            //@ change
    staff[station] = people;
    for (int s = station; s >= 0; s = above[s]) {
      sums[s] += more;                             //@ up
    }
  }

  int total(int station) {
    return sums[station];                          //@ read
  }
};
`,
      },
    },
    {
      id: 'groups-side-by-side',
      name: 'Line the stations up, group by group',
      time: 'O(n log n + q log n)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. With 50,000 stations a change touches at most 16 cells and a question, which needs two sums, at most 30, whatever the tree looks like. Filling the cells costs as much as one change for each station.',
      idea: [
        'Give each station a place in a line: first the station itself, then the whole group of the first one it leads, then the whole group of the next. So every group stands side by side. A group is known by the place of its station and its size. In the code `place` counts from 0, so it is one smaller than in the drawing.',
        'Now a question is the sum of a stretch: all people up to the end of the group, less those in front of it.',
        'For sums from the first place up to any other, keep a Fenwick tree. Its cell number `i` holds the sum of the last few places up to `i`: cell 6 of 5 and 6, cell 8 of 1 to 8, an odd one only its own. How many it covers is the largest power of two that divides `i`, in code `i & -i`. A few cells make up each sum, and a change touches only the cells that cover its place.',
      ],
      right: 'A station gets its place right behind what the station above has given away before, and as many places as its group has stations. So all below it land inside of these places and nobody else does. The sum of the stretch is therefore the sum of the group, and the cells keep that sum true, because a change goes into every cell that covers the place.',
      use: 'When the tree may be deep and both kinds of calls are frequent. The line also helps for other questions about groups, such as the largest number in one: take a segment tree instead of the cells.',
      views: { tree: { type: 'tree', label: 'the stations' }, line: { type: 'grid', label: 'the line: who stands there, people, cells' } },
      *steps({ above, staff, calls }) {
        const { tree, group } = service(above), n = above.length, here = [...staff], size = Array(n).fill(1), place = Array(n).fill(null), free = [], who = Array(n).fill(null), cells = Array(n + 1).fill(0), out = []
        let filled = false
        const draw = (at, say, tone, marks = {}, vars = {}, notes) => ({
          at, say, vars, tree: tree(tone, notes),
          line: { rows: [[...who], who.map((s) => (s === null ? null : here[s])), range(1, n + 1).map((i) => (filled ? cells[i] : null))], top: range(1, n + 1), left: ['who', 'people', 'cell'], tone: marks },
        })
        const spots = (v, row = 0) => range(place[v], place[v] + size[v]).map((c) => [row, c])
        const read = (count) => { const used = []; for (let i = count; i > 0; i -= i & -i) used.push(i); return used }
        const sumOf = (used) => total(used.map((i) => cells[i]))
        for (let i = n - 1; i > 0; i--) size[above[i]] += size[i]
        yield draw('size', 'First count for each station how many are in its group, itself included. As many places will it need in the line.', {}, {}, {}, [...size])
        place[0] = 0; free[0] = 1; who[0] = 0
        yield draw('first', n === 1 ? 'There is only station 0. It stands at place 1.' : `Station 0 comes first. Its group is everybody, so it has all ${n} places.`, { now: [0] }, { now: [[0, 0]] }, {}, [...size])
        for (let i = 1; i < n; i++) {
          const p = above[i], begin = free[p], first = begin === place[p] + 1
          place[i] = begin; free[p] += size[i]; free[i] = begin + 1; who[begin] = i
          const keeps = size[i] === 1 ? 'It leads nobody, so this place is enough.' : `Its group keeps the ${places(begin + 1, begin + size[i])}.`
          yield draw('place', `${first ? `${i} is the first below ${p}, so it stands right behind it, at place ${begin + 1}.` : `Below ${p} everything up to place ${begin} is given away. So ${i} gets place ${begin + 1}.`} ${keeps}`, { kept: [p], pair: group(i), now: [i] }, { pair: spots(i), now: [[0, begin]] }, { station: i }, [...size])
        }
        if (n > 1) yield draw('place', size[1] > 1 ? `Look at the group of 1. In the tree it is a whole branch, in the line one stretch without a gap: ${places(2, 1 + size[1])}. So it is for every station.` : 'The line is complete. Every group stands in it side by side, without a gap and without anybody else in between.', { pair: group(1), now: [1] }, { pair: spots(1), now: [[0, 1]] })
        filled = true
        for (let s = 0; s < n; s++) for (let i = place[s] + 1; i <= n; i += i & -i) cells[i] += here[s]
        const show = n >= 6 ? 6 : n >= 4 ? 4 : n >= 2 ? 2 : 1, wide = show & -show
        yield draw('cells', wide === 1 ? 'Now the cells. With a single place there is one cell, and it holds the people of that place.' : `Now the cells hold sums. Cell ${show} covers the ${places(show - wide + 1, show)}: ${range(show - wide, show).map((c) => here[who[c]]).join(' + ')} = ${cells[show]}. Odd cells cover only their own place.`, {}, { pair: range(show - wide, show).map((c) => [1, c]), now: [[2, show - 1]] })
        for (const [verb, v, x] of calls) {
          if (verb === 'set') {
            const more = x - here[v], old = here[v], hit = []
            here[v] = x
            for (let i = place[v] + 1; i <= n; i += i & -i) { cells[i] += more; hit.push(i) }
            out.push(null)
            yield draw('set', `set ${v} ${x}: before it was ${old}, that is ${change(more)}. Station ${v} stands at place ${place[v] + 1}, and only cell${hit.length > 1 ? 's' : ''} ${said(hit)} cover${hit.length > 1 ? '' : 's'} it.`, { now: [v] }, { pair: [[0, place[v]], [1, place[v]]], now: hit.map((i) => [2, i - 1]) }, { station: v, more })
            continue
          }
          const begin = place[v], end = begin + size[v], upTo = read(end), front = read(begin), sum = sumOf(upTo) - sumOf(front)
          const mine = spots(v).concat(spots(v, 1))
          yield draw('ask', begin ? `total ${v}: its group stands at ${places(begin + 1, end)}. So take all people up to place ${end}, less those up to place ${begin}.` : `total ${v}: that is the whole line, ${places(1, end)}. Nobody stands in front of it.`, { pair: group(v), now: [v] }, { pair: mine }, { begin, end })
          yield draw('read', `Up to place ${end}: cell${upTo.length > 1 ? 's' : ''} ${said(upTo)} cover${upTo.length > 1 ? '' : 's'} each of these places once. ${upTo.length > 1 ? `${upTo.map((i) => cells[i]).join(' + ')} = ` : 'That is '}${sumOf(upTo)}.`, { pair: group(v), now: [v] }, { pair: range(0, end).map((c) => [1, c]), good: upTo.map((i) => [2, i - 1]) }, { begin, end })
          out.push(sum)
          yield draw('answer', begin ? `In front of the group: cell${front.length > 1 ? 's' : ''} ${said(front)} with ${sumOf(front)}. ${sumOf(upTo)} − ${sumOf(front)} = ${sum}. That is the answer.` : `Nothing has to be taken away. The answer is ${sum}.`, { good: group(v) }, { good: mine, bad: front.map((i) => [2, i - 1]) }, { begin, end, answer: sum })
        }
        return out
      },
      code: {
        python: `
class DutyRoster:
    def __init__(self, above, staff):
        n = len(above)
        self.staff = [0] * n
        self.size = [1] * n
        for i in range(n - 1, 0, -1):
            self.size[above[i]] += self.size[i]    #@ size
        self.place, free = [0] * n, [1] * n        #@ first
        for i in range(1, n):
            p = above[i]
            self.place[i] = free[p]                #@ place
            free[p] += self.size[i]                #@ place
            free[i] = self.place[i] + 1
        self.cells = [0] * (n + 1)
        for i in range(n):
            self.set(i, staff[i])                  #@ cells

    def set(self, station, people):
        more = people - self.staff[station]        #@ set
        self.staff[station] = people
        i = self.place[station] + 1
        while i < len(self.cells):
            self.cells[i] += more                  #@ set
            i += i & -i

    def up_to(self, i):
        total = 0
        while i > 0:
            total += self.cells[i]                 #@ read
            i -= i & -i
        return total

    def total(self, station):
        begin = self.place[station]
        end = begin + self.size[station]           #@ ask
        return self.up_to(end) - self.up_to(begin)   #@ answer
`,
        js: `
class DutyRoster {
  constructor(above, staff) {
    const n = above.length, free = Array(n).fill(1);
    this.staff = Array(n).fill(0);
    this.size = Array(n).fill(1);
    for (let i = n - 1; i > 0; i--) {
      this.size[above[i]] += this.size[i];         //@ size
    }
    this.place = Array(n).fill(0);                 //@ first
    for (let i = 1; i < n; i++) {
      this.place[i] = free[above[i]];              //@ place
      free[above[i]] += this.size[i];              //@ place
      free[i] = this.place[i] + 1;
    }
    this.cells = Array(n + 1).fill(0);
    for (let i = 0; i < n; i++) this.set(i, staff[i]);   //@ cells
  }
  set(station, people) {
    const more = people - this.staff[station];     //@ set
    this.staff[station] = people;
    for (let i = this.place[station] + 1; i < this.cells.length; i += i & -i) {
      this.cells[i] += more;                       //@ set
    }
  }
  upTo(i) {
    let total = 0;
    for (; i > 0; i -= i & -i) total += this.cells[i];   //@ read
    return total;
  }
  total(station) {
    const begin = this.place[station], end = begin + this.size[station];   //@ ask
    return this.upTo(end) - this.upTo(begin);      //@ answer
  }
}
`,
        java: `
import java.util.Arrays;

class DutyRoster {
  private final int[] staff, size, place, cells;

  DutyRoster(int[] above, int[] staff) {
    int n = above.length;
    int[] free = new int[n];
    this.staff = new int[n];
    size = new int[n];
    place = new int[n];                            //@ first
    cells = new int[n + 1];
    Arrays.fill(size, 1);
    for (int i = n - 1; i > 0; i--) {
      size[above[i]] += size[i];                   //@ size
    }
    free[0] = 1;
    for (int i = 1; i < n; i++) {
      place[i] = free[above[i]];                   //@ place
      free[above[i]] += size[i];                   //@ place
      free[i] = place[i] + 1;
    }
    for (int i = 0; i < n; i++) set(i, staff[i]);  //@ cells
  }

  void set(int station, int people) {
    int more = people - staff[station];            //@ set
    staff[station] = people;
    for (int i = place[station] + 1; i < cells.length; i += i & -i) {
      cells[i] += more;                            //@ set
    }
  }

  private int upTo(int i) {
    int total = 0;
    for (; i > 0; i -= i & -i) total += cells[i];  //@ read
    return total;
  }

  int total(int station) {
    int begin = place[station], end = begin + size[station];   //@ ask
    return upTo(end) - upTo(begin);                //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class DutyRoster {
  vector<int> staff, size, place, cells;

  int upTo(int i) {
    int total = 0;
    for (; i > 0; i -= i & -i) total += cells[i];  //@ read
    return total;
  }

 public:
  DutyRoster(const vector<int>& above, const vector<int>& people) {
    int n = above.size();
    vector<int> free(n, 1);
    staff.assign(n, 0);
    size.assign(n, 1);
    place.assign(n, 0);                            //@ first
    cells.assign(n + 1, 0);
    for (int i = n - 1; i > 0; i--) {
      size[above[i]] += size[i];                   //@ size
    }
    for (int i = 1; i < n; i++) {
      place[i] = free[above[i]];                   //@ place
      free[above[i]] += size[i];                   //@ place
      free[i] = place[i] + 1;
    }
    for (int i = 0; i < n; i++) set(i, people[i]); //@ cells
  }

  void set(int station, int people) {
    int more = people - staff[station];            //@ set
    staff[station] = people;
    for (int i = place[station] + 1; i < (int)cells.size(); i += i & -i) {
      cells[i] += more;                            //@ set
    }
  }

  int total(int station) {
    int begin = place[station], end = begin + size[station];   //@ ask
    return upTo(end) - upTo(begin);                //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds only the stations that are led directly',
      js: `
class DutyRoster {
  constructor(above, staff) { this.above = above; this.staff = [...staff]; }
  set(station, people) { this.staff[station] = people; }
  total(station) {
    let sum = this.staff[station];
    this.above.forEach((p, i) => { if (p === station) sum += this.staff[i]; });
    return sum;
  }
}
`,
    },
    {
      name: 'Takes the next numbers after the station for its group',
      js: `
class DutyRoster {
  constructor(above, staff) {
    this.staff = [...staff];
    this.size = above.map(() => 1);
    for (let i = above.length - 1; i > 0; i--) this.size[above[i]] += this.size[i];
  }
  set(station, people) { this.staff[station] = people; }
  total(station) { return this.staff.slice(station, station + this.size[station]).reduce((a, b) => a + b, 0); }
}
`,
    },
    {
      name: 'Adds the new number and keeps the old one in the sums',
      js: `
class DutyRoster {
  constructor(above, staff) {
    this.above = above;
    this.sums = [...staff];
    for (let i = above.length - 1; i > 0; i--) this.sums[above[i]] += this.sums[i];
  }
  set(station, people) { for (let s = station; s >= 0; s = this.above[s]) this.sums[s] += people; }
  total(station) { return this.sums[station]; }
}
`,
    },
    {
      name: 'Tells a change only to the station right above',
      js: `
class DutyRoster {
  constructor(above, staff) {
    this.above = above;
    this.staff = [...staff];
    this.sums = [...staff];
    for (let i = above.length - 1; i > 0; i--) this.sums[above[i]] += this.sums[i];
  }
  set(station, people) {
    const more = people - this.staff[station];
    this.staff[station] = people;
    this.sums[station] += more;
    if (station) this.sums[this.above[station]] += more;
  }
  total(station) { return this.sums[station]; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the stations led directly', text: 'A group goes all the way down. Adding the people of the stations right below is enough only when those lead nobody. Below them the walk has to go on.', wrong: 'Adds only the stations that are led directly', shows: { above: [-1, 0, 1], staff: [1, 2, 4], calls: [['total', 0]] } },
    { title: 'Taking the given numbers for the line', text: 'Smaller numbers stand further up, but that alone does not put a group side by side. Two stations next to each other in the list may belong to different branches. The line has to be made first.', wrong: 'Takes the next numbers after the station for its group', shows: { above: [-1, 0, 0, 1], staff: [1, 2, 4, 8], calls: [['total', 1]] } },
    { title: 'Forgetting that a number is replaced', text: 'The prepared sums still have the old number in them. Add the difference between new and old, not the new number. For that the old one has to be kept somewhere.', wrong: 'Adds the new number and keeps the old one in the sums', shows: { above: [-1, 0], staff: [3, 5], calls: [['set', 1, 6], ['total', 0]] } },
    { title: 'Correcting only one level', text: 'The change belongs to the group of every station on the way up, not only to the nearest one. Go on until station 0 has heard of it.', wrong: 'Tells a change only to the station right above', shows: { above: [-1, 0, 1], staff: [1, 1, 1], calls: [['set', 2, 5], ['total', 0]] } },
  ],
  questions: [
    { q: 'What is the Euler tour of a tree?', a: 'A walk that goes down each branch and comes back before it takes the next one. If you write down each node when you first come to it, everything below a node stands right behind it, side by side. That turns questions about a subtree into questions about a stretch of a list.' },
    { q: 'How can the places be given without walking through the tree?', a: 'Here every station has a smaller number than those below it. So the sizes can be counted from the last number to the first, and the places handed out from the first to the last. Without that rule take a walk with a stack and note a counter at each node.' },
    { q: 'When is it better to tell everybody above?', a: 'When the tree has few levels. With h levels a change costs h steps and a question one. With 50,000 nodes the line with a Fenwick tree costs up to 16 steps for a change and up to 30 for a question, also when the tree is one long chain.' },
    { q: 'What if a whole group gets more people at once?', a: 'Then the change is a stretch of the line too. Keep a Fenwick tree of the differences between neighbours for single numbers, or a segment tree with notes on its parts if sums of groups are asked as well.' },
    { q: 'Can the same line answer questions about the way up to the root?', a: 'Yes, the other way round. A number at a node counts for all nodes below it. So add it to the whole stretch of its subtree, and the value at a single place is the sum of the way from this node up to the root.' },
    { q: 'What if stations are moved to another place in the tree?', a: 'Then the line is no longer right, since a whole stretch has to move. Structures that can cut and join lines do that in O(log n), such as a balanced tree over the line. For rare moves it is enough to prepare the line anew.' },
  ],
  related: ['range-sums-while-values-change', 'size-of-every-subtree', 'is-one-node-above-the-other', 'cells-of-a-fenwick-tree-for-a-sum'],
}
