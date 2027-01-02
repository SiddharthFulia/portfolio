const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const many = (k, one, more) => `${k} ${k === 1 ? one : more}`
const net = (computers, cables) => (tone = {}, paths = {}, notes) => ({ nodes: upTo(computers), edges: cables, tone, paths, ...(notes ? { notes } : {}) })
const NET = { type: 'graph', label: 'computers and cables' }
const SAYS = { line: 'So it is a line.', ring: 'So it is a ring.', star: 'So it is a star.', none: 'So it is none of the three.' }

export default {
  rank: 17011,
  title: 'Line, ring or star',
  known: ['recognise the topology of a network'],
  also: ['bus, ring and star topology', 'is the graph a path, a cycle or a star', 'degree count and connectivity'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'build-a-network', 'graph-search': 'union-find' },
  tags: ['graph', 'counting', 'union-find'],
  topics: ['graphs', 'dsu'],
  about: 'An old computer game runs only if the computers are joined in a line, a ring or a star. Look at the cables and say which shape it is.',

  task: [
    'For an evening with old games, `computers` computers stand in the cellar, numbered from 0. An entry `[a, b]` of `cables` is a cable from `a` to `b`. The game knows three shapes. Return which one it is, as a word:',
    '- `"line"`: one after the other, each joined to the next by one cable. A single computer is a line too.\n- `"ring"`: a line of at least three, with one more cable from the last to the first.\n- `"star"`: one in the middle, joined to each of the others by one cable.\n- `"none"`: anything else.',
    'There must be no other cables. Two between the same computers or one that ends where it begins make it `"none"`. Two or three in a row are a line and a star at once: then return `"line"`.',
  ],
  call: {
    name: 'shapeOf',
    takes: {
      computers: { type: 'int', label: 'Computers', min: 1, max: 100000, most: 8 },
      cables: { type: 'int[][]', label: 'Cables', min: 0, max: 99999, least: 0, upTo: 100000, most: 10 },
    },
    gives: 'string',
    valid({ computers, cables }) {
      if (cables.some((c) => c.length !== 2)) return 'Each cable needs two ends, such as [0, 3].'
      for (const [a, b] of cables) if (a >= computers || b >= computers) return `There is no computer ${Math.max(a, b)}. The last one is ${computers - 1}.`
    },
  },
  examples: [
    { in: { computers: 6, cables: [[3, 0], [5, 2], [1, 3], [2, 1], [0, 4], [4, 5]] }, out: 'ring', why: 'From 0 over 3, 1, 2, 5 and 4 you come back to 0. You have passed each computer and used each cable once.' },
    { in: { computers: 6, cables: [[4, 0], [5, 2], [1, 4], [3, 5], [0, 1]] }, out: 'none', why: '0, 1 and 4 are a ring, and 2, 5 and 3 are a line. Both alone would be fine, but they do not hang together.' },
    { in: { computers: 5, cables: [[2, 4], [3, 2], [2, 0], [1, 2]] }, out: 'star', why: 'Computer 2 is in the middle and has a cable to each of the other four.' },
    { in: { computers: 3, cables: [[0, 2], [1, 0]] }, out: 'line', why: 'The row is 2, 0, 1. It would be a star around 0 as well, but the line comes first.' },
  ],
  limits: [
    { is: '1 to 100,000 computers', so: 'You can visit each of them once. A walk that calls itself from one to the next would be 100,000 calls deep in a line.' },
    { is: '0 to 100,000 cables', so: 'If you search the whole list for the next cable, a long line takes billions of looks.' },
  ],
  hints: [
    'Count how many cable ends are plugged into each computer. Which numbers do you get in a line, in a ring and in a star?',
    'Now think of a ring of three with a line of two next to it. What do your numbers say, and what is wrong with it?',
    'The second thing you need is that all hangs together. If it does, and there is one cable fewer than computers, then no cable can be a double one or lead round in a circle.',
  ],
  asks: {
    views: { net: NET },
    *steps({ computers, cables }) {
      const draw = net(computers, cables)
      yield { say: 'Six computers and six cables. Is it a line, a ring, a star or none of them?', net: draw() }
      yield { say: 'Each computer has two cables. So it is no star, and nobody is at the end of a line.', net: draw({ pair: upTo(computers) }, {}, Object.fromEntries(upTo(computers).map((x) => [x, '2']))) }
      yield { say: 'But two rings of three would look just like that. So follow the cables, for example from 0 over 3 and 1 to 2.', net: draw({ now: [0], good: [3, 1, 2] }, { good: [[3, 0], [1, 3], [2, 1]] }) }
      yield { say: 'On over 5 and 4 you come back to 0 and have seen everybody. It is one ring.', net: draw({ good: upTo(computers) }, { good: cables }) }
    },
  },
  hidden: [
    { name: 'One computer alone', in: { computers: 1, cables: [] }, breaks: 'Looking for an end with one cable. A single computer has none, and it is a line all the same.', catches: ['Asks for the star before the line'] },
    { name: 'Two cables for two', in: { computers: 2, cables: [[0, 1], [1, 0]] }, breaks: 'Calling this a ring because each has two cables. A ring needs three computers.', catches: ['Takes two computers for a ring', 'Lays double cables together'] },
    { name: 'A cable that ends where it begins', in: { computers: 1, cables: [[0, 0]] }, breaks: 'Counting two ends at one computer and calling it a ring.', catches: ['Takes two computers for a ring'] },
    { name: 'Two rings', in: { computers: 7, cables: [[0, 3], [3, 5], [5, 0], [1, 2], [2, 6], [6, 4], [4, 1]] }, breaks: 'Counting only the cables at each computer. They all have two, and yet there are two rings.', catches: ['Counts only the cables at each computer'] },
    { name: 'A ring and somebody alone', in: { computers: 5, cables: [[4, 1], [1, 3], [3, 0], [0, 4]] }, breaks: 'Comparing only the number of cables. It is one less than the number of computers, as in a line, but 2 stands apart.', catches: ['Counts only the cables at each computer'] },
    { name: 'A ring with a tail', in: { computers: 5, cables: [[2, 0], [0, 4], [4, 2], [4, 3], [3, 1]] }, breaks: 'Being content that there are as many cables as computers. One of them has three, one only one.', catches: ['Takes a ring with a tail for a ring'] },
    { name: 'Three arms', in: { computers: 5, cables: [[1, 0], [1, 4], [3, 1], [2, 3]] }, breaks: 'Taking every middle with many cables for a star. Computer 2 hangs on 3 and not on the middle.', catches: ['Takes every network with a branch for a star'] },
    { name: 'A star with one longer arm', in: { computers: 6, cables: [[0, 4], [4, 1], [5, 4], [2, 4], [5, 3]] }, breaks: 'Being content with a middle that has many cables. It reaches four of the other five, and 3 hangs on 5.', catches: ['Takes every network with a branch for a star'] },
    { name: 'A star with one cable more', in: { computers: 5, cables: [[3, 1], [0, 3], [3, 4], [2, 3], [4, 0]] }, breaks: 'Looking only for somebody who is joined to all others. Here two of the others are joined too.', catches: ['Is content with a middle joined to all'] },
    { name: 'A line with a double cable', in: { computers: 4, cables: [[0, 2], [2, 1], [1, 2], [1, 3]] }, breaks: 'Laying the two cables between 1 and 2 together. The game does not start then.', catches: ['Lays double cables together'] },
    { name: 'Three that look like a line', in: { computers: 3, cables: [[1, 1], [0, 2]] }, breaks: 'Counting ends. One computer has two and the others have one, as in a line. But the two ends are those of one cable.', catches: ['Counts only the cables at each computer'] },
    { name: 'Largest size, one line', size: 100000, make: (r, n) => mixed(r, n, upTo(n - 1).map((i) => [i, i + 1])), want: () => 'line', breaks: 'Searching the whole list for the next cable. That makes billions of looks. And a walk that calls itself goes 100,000 calls deep.', catches: ['follow-the-cables'] },
    { name: 'Largest size, a star with one cable more', size: 99999, make: (r, n) => mixed(r, n, [...upTo(n - 1).map((i) => [0, i + 1]), [1, 2]]), want: () => 'none', breaks: 'Looking only for somebody who is joined to all others. Two of the others are joined as well.', catches: ['Is content with a middle joined to all'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => mixed(r, n, upTo(n - 1).map((i) => [r.int(0, i), i + 1])), want: () => 'none', breaks: 'Taking everything that hangs together and has no circle for a star. Here there are branches everywhere.', catches: ['Takes every network with a branch for a star'] },
    { name: 'Largest size, two rings', size: 100000, make: (r, n) => mixed(r, n, upTo(n).map((i) => (i < n - 3 ? [i, (i + 1) % (n - 3)] : [i, i < n - 1 ? i + 1 : n - 3]))), want: () => 'none', breaks: 'Counting only the cables at each computer. Three of 100,000 computers have a ring of their own.', catches: ['Counts only the cables at each computer', 'follow-the-cables'] },
  ],
  random(r, n) {
    const size = n ?? r.int(1, 7), cut = r.int(1, size), last = upTo(size - 1)
    const cables = [
      () => last.map((i) => [i, i + 1]),
      () => last.map((i) => [0, i + 1]),
      () => last.map((i) => [r.int(0, i), i + 1]),
      () => last.map((i) => [r.int(i >> 1, i), i + 1]),
      () => upTo(size).map((i) => [i, (i + 1) % size]),
      () => upTo(size).map((i) => (i < cut ? [i, (i + 1) % cut] : [i, i + 1 < size ? i + 1 : cut])),
    ][r.int(0, 5)]()
    // Small ones often get one cable too many, anywhere
    if (!n && r.chance(0.5)) cables.push(cables.length && r.chance(0.5) ? r.pick(cables) : [r.int(0, size - 1), r.int(0, size - 1)])
    return mixed(r, size, cables)
  },
  worst: (n) => ({ computers: n, cables: upTo(n - 1).map((i) => [n - 2 - i, n - 1 - i]) }),

  approaches: [
    {
      id: 'follow-the-cables',
      name: 'Follow the cables with a finger',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'For every step the list of cables is searched for one that is plugged in here and has not been used. In a line of 100,000 computers that makes 100,000 searches through up to 100,000 cables.',
      idea: [
        'Count the cables at each computer and put your finger on one that has a single cable, the end of a line. If there is none, begin at 0.',
        'Look for a cable that is plugged in here and that you have not used yet, and move your finger to its other end. Go on until there is none left, or until you come to a computer you have been at.',
        'If you have seen all computers and used all cables, it is a line, or a ring if you are back where you began. Otherwise it can still be a star: one cable fewer than computers, all of them plugged in at the same computer, and everybody else with just one.',
      ],
      right: 'If the finger visits everybody and every cable is used, the walk itself is the row that the task asks for. It is open, or it closes at the beginning. And in a line or a ring the finger never has a choice, so it finds this row in any case.',
      use: 'When you stand in the cellar and see only the cables in front of you.',
      views: { net: NET },
      *steps({ computers, cables }) {
        const draw = net(computers, cables), ends = Array(computers).fill(0)
        for (const [a, b] of cables) { ends[a]++; ends[b]++ }
        const start = Math.max(0, ends.indexOf(1)), seen = new Set([start]), used = new Set(), walked = () => [...used].map((i) => cables[i])
        let x = start
        yield { at: 'begin', say: ends.includes(1) ? `Computer ${start} has a single cable. If it is a line, it begins here.` : `Nobody has exactly one cable. So begin at 0.`, vars: {}, net: draw({ now: [start] }, {}, Object.fromEntries(ends.map((e, i) => [i, `${e}`]))) }
        for (;;) {
          const i = cables.findIndex(([a, b], j) => !used.has(j) && (a === x || b === x))
          if (i < 0) { yield { at: 'stop', say: `No unused cable is plugged in at ${x}. The walk ends here.`, vars: { x, steps: used.size }, net: draw({ now: [x], good: [...seen].filter((y) => y !== x) }, { good: walked() }) }; break }
          const before = x, old = walked()
          used.add(i)
          x = cables[i][0] + cables[i][1] - x
          const again = seen.has(x)
          seen.add(x)
          yield { at: again ? ['go', 'again'] : 'go', say: before === x ? `A cable leads from ${x} to ${x} itself. Stop here.` : again ? `From ${before} a cable leads to ${x}. There you have been before, so stop.` : `From ${before} a cable leads to ${x}.`, vars: { x, steps: used.size }, net: draw({ now: [x], good: [...seen].filter((y) => y !== x) }, { now: [cables[i]], good: old.filter(([a, b]) => Math.min(a, b) !== Math.min(...cables[i]) || Math.max(a, b) !== Math.max(...cables[i])) }) }
          if (again) break
        }
        const all = seen.size === computers && used.size === cables.length, steps = used.size
        if (all && steps === computers - 1) { yield { at: 'line', say: `All ${many(computers, 'computer was', 'computers were')} visited and all cables used, and the walk did not close. ${SAYS.line}`, vars: {}, net: draw({ good: [...seen] }, { good: cables }) }; return 'line' }
        if (all && x === start && computers > 2) { yield { at: 'ring', say: `All ${computers} computers were visited, all cables were used, and you are back at ${start}. ${SAYS.ring}`, vars: {}, net: draw({ good: [...seen] }, { good: cables }) }; return 'ring' }
        const middle = ends.indexOf(Math.max(...ends)), star = cables.length === computers - 1 && cables.every((c) => c.includes(middle)) && ends.filter((e) => e === 1).length === computers - 1
        yield { at: 'star', say: star ? `The walk did not see everybody. But ${middle} has ${computers - 1} cables and everybody else has one. ${SAYS.star}` : `${all ? 'That closes no ring of three or more.' : 'The walk has missed something.'} And nobody is joined to all others as in a star. ${SAYS.none}`, vars: {}, net: draw(star ? { good: [middle], pair: upTo(computers).filter((y) => y !== middle) } : { bad: upTo(computers).filter((y) => !seen.has(y)) }, star ? { good: cables } : { bad: cables.filter((_, i) => !used.has(i)) }) }
        return star ? 'star' : 'none'
      },
      code: {
        python: `
def shape_of(computers, cables):
    ends = [0] * computers
    for a, b in cables:
        ends[a] += 1
        ends[b] += 1
    start = ends.index(1) if 1 in ends else 0      #@ begin
    seen, used = [False] * computers, [False] * len(cables)
    seen[start] = True
    x, visited, steps = start, 1, 0
    while True:
        found = -1
        for i, (a, b) in enumerate(cables):
            if not used[i] and (a == x or b == x):
                found = i
                break
        if found < 0:
            break                                  #@ stop
        used[found] = True
        x = cables[found][0] + cables[found][1] - x   #@ go
        steps += 1
        if seen[x]:
            break                                  #@ again
        seen[x] = True
        visited += 1
    if visited == computers and steps == len(cables):
        if steps == computers - 1:
            return "line"                          #@ line
        if x == start and computers >= 3:
            return "ring"                          #@ ring
    middle = ends.index(max(ends))
    star = len(cables) == computers - 1 and all(middle in cable for cable in cables)
    return "star" if star and ends.count(1) == computers - 1 else "none"   #@ star
`,
        js: `
function shapeOf(computers, cables) {
  const ends = Array(computers).fill(0);
  for (const [a, b] of cables) {
    ends[a]++;
    ends[b]++;
  }
  const start = Math.max(0, ends.indexOf(1));      //@ begin
  const seen = Array(computers).fill(false), used = Array(cables.length).fill(false);
  seen[start] = true;
  let x = start, visited = 1, steps = 0;
  while (true) {
    let found = 0;
    while (found < cables.length) {
      if (!used[found] && (cables[found][0] === x || cables[found][1] === x)) break;
      found++;
    }
    if (found === cables.length) break;            //@ stop
    used[found] = true;
    x = cables[found][0] + cables[found][1] - x;   //@ go
    steps++;
    if (seen[x]) break;                            //@ again
    seen[x] = true;
    visited++;
  }
  if (visited === computers && steps === cables.length) {
    if (steps === computers - 1) return 'line';    //@ line
    if (x === start && computers >= 3) return 'ring';   //@ ring
  }
  let middle = 0, ones = 0;
  for (let c = 0; c < computers; c++) {
    if (ends[c] > ends[middle]) middle = c;
    if (ends[c] === 1) ones++;
  }
  let star = cables.length === computers - 1;
  for (const [a, b] of cables) if (a !== middle && b !== middle) star = false;
  return star && ones === computers - 1 ? 'star' : 'none';   //@ star
}
`,
        java: `
class Solution {
  static String shapeOf(int computers, int[][] cables) {
    int[] ends = new int[computers];
    for (int[] cable : cables) {
      ends[cable[0]]++;
      ends[cable[1]]++;
    }
    int start = 0, ones = 0, middle = 0;
    for (int c = computers - 1; c >= 0; c--) {
      if (ends[c] == 1) start = c;                 //@ begin
      if (ends[c] == 1) ones++;
      if (ends[c] > ends[middle]) middle = c;
    }
    boolean[] seen = new boolean[computers], used = new boolean[cables.length];
    seen[start] = true;
    int x = start, visited = 1, steps = 0;
    while (true) {
      int found = 0;
      while (found < cables.length) {
        if (!used[found] && (cables[found][0] == x || cables[found][1] == x)) break;
        found++;
      }
      if (found == cables.length) break;           //@ stop
      used[found] = true;
      x = cables[found][0] + cables[found][1] - x;   //@ go
      steps++;
      if (seen[x]) break;                          //@ again
      seen[x] = true;
      visited++;
    }
    if (visited == computers && steps == cables.length) {
      if (steps == computers - 1) return "line";   //@ line
      if (x == start && computers >= 3) return "ring";   //@ ring
    }
    boolean star = cables.length == computers - 1;
    for (int[] cable : cables) if (cable[0] != middle && cable[1] != middle) star = false;
    return star && ones == computers - 1 ? "star" : "none";   //@ star
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string shapeOf(int computers, const vector<vector<int>>& cables) {
  vector<int> ends(computers, 0);
  for (const auto& cable : cables) {
    ends[cable[0]]++;
    ends[cable[1]]++;
  }
  int start = find(ends.begin(), ends.end(), 1) - ends.begin();   //@ begin
  if (start == computers) start = 0;               //@ begin
  vector<bool> seen(computers, false), used(cables.size(), false);
  seen[start] = true;
  int x = start, visited = 1, steps = 0;
  while (true) {
    size_t found = 0;
    while (found < cables.size()) {
      if (!used[found] && (cables[found][0] == x || cables[found][1] == x)) break;
      found++;
    }
    if (found == cables.size()) break;             //@ stop
    used[found] = true;
    x = cables[found][0] + cables[found][1] - x;   //@ go
    steps++;
    if (seen[x]) break;                            //@ again
    seen[x] = true;
    visited++;
  }
  if (visited == computers && steps == (int)cables.size()) {
    if (steps == computers - 1) return "line";     //@ line
    if (x == start && computers >= 3) return "ring";   //@ ring
  }
  int ones = count(ends.begin(), ends.end(), 1);
  int middle = max_element(ends.begin(), ends.end()) - ends.begin();
  bool star = (int)cables.size() == computers - 1;
  for (const auto& c : cables) if (c[0] != middle && c[1] != middle) star = false;
  return star && ones == computers - 1 ? "star" : "none";   //@ star
}
`,
      },
    },
    {
      id: 'count-and-join',
      name: 'Count the cable ends and join groups',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Each cable is read once: two counters go up, and two groups may become one. Finding the leader of a group takes a few looks, however many computers there are. So 100,000 cables need well under a million looks.',
      idea: [
        'At first each computer is a group of its own. Read the cables once. Count the ends at both computers, and if they are in different groups, join the two. At the end there must be one group only.',
        'Now the numbers are enough. With one cable fewer than computers it is a line if nobody has more than two, and a star if somebody has one to each of the others.',
        'With as many cables as computers it is a ring if nobody has more than two and there are at least three.',
      ],
      right: 'To join n computers into one group, n - 1 cables are needed, each between two groups. So with just n - 1 there is no double cable and no circle. If nobody has more than two, no branch is possible either, and it is a line. If one has n - 1, all others are used up with it: a star. With n cables that make 2 · n ends, and at most two at each computer, everybody has exactly two. So there is no end anywhere, and in one group that is a single ring.',
      use: 'To recognise any simple shape. First check that all hangs together, then let the numbers of cables decide. Without the first check the numbers can deceive you.',
      views: { net: { type: 'graph', label: 'small: cable ends, blue: one group' }, leader: { type: 'row', label: 'leader of each group' } },
      *steps({ computers, cables }) {
        const draw = net(computers, cables), ends = Array(computers).fill(0), leader = upTo(computers), read = []
        const find = (x) => { while (leader[x] !== x) x = leader[x]; return x }
        const notes = () => Object.fromEntries(ends.map((e, i) => [i, `${e}`])), row = (tone = {}) => ({ cells: upTo(computers).map(find), tone })
        let groups = computers
        yield { at: 'begin', say: `${computers === 1 ? 'There is one computer, and it is' : `Each of the ${computers} computers is`} a group of its own, and no cable is plugged in yet.`, vars: { groups }, net: draw({}, {}, notes()), leader: row() }
        for (const [a, b] of cables) {
          ends[a]++
          ends[b]++
          const apart = find(a) !== find(b), x = find(a), y = find(b)
          if (apart) { leader[x] = y; groups-- }
          const together = upTo(computers).filter((c) => find(c) === y && c !== a && c !== b)
          yield { at: apart ? ['plug', 'join'] : 'plug', say: a === b ? `This cable leads from ${a} to itself. That makes two ends, but no group is joined.` : apart ? `Cable from ${a} to ${b}. Their groups become one, ${many(groups, 'is', 'are')} left.` : `Cable from ${a} to ${b}. They are in one group already, so it stays at ${groups}.`, vars: { groups }, net: draw({ now: a === b ? [a] : [a, b], pair: together }, { now: [[a, b]], kept: read.filter(([c, d]) => Math.min(c, d) !== Math.min(a, b) || Math.max(c, d) !== Math.max(a, b)) }, notes()), leader: row({ now: a === b ? [a] : [a, b] }) }
          read.push([a, b])
        }
        if (groups > 1) { yield { at: 'apart', say: `There are still ${groups} groups, so the computers do not hang together. ${SAYS.none}`, vars: { groups }, net: draw({}, { kept: cables }, notes()), leader: row() }; return 'none' }
        const most = Math.max(...ends), m = cables.length
        const shape = m === computers - 1 && most <= 2 ? 'line' : m === computers - 1 && most === computers - 1 ? 'star' : m === computers && most === 2 && computers > 2 ? 'ring' : 'none'
        yield { at: shape, say: `One group, ${many(m, 'cable', 'cables')}, and nobody has more than ${most}. ${SAYS[shape]}`, vars: { groups, most }, net: draw({ [shape === 'none' ? 'bad' : 'good']: shape === 'none' ? ends.flatMap((e, i) => (e === most ? [i] : [])) : upTo(computers) }, { [shape === 'none' ? 'kept' : 'good']: cables }, notes()), leader: row() }
        return shape
      },
      code: {
        python: `
def shape_of(computers, cables):
    ends, leader = [0] * computers, list(range(computers))

    def find(x):
        while leader[x] != x:
            leader[x] = leader[leader[x]]
            x = leader[x]
        return x

    groups = computers                             #@ begin
    for a, b in cables:
        ends[a] += 1                               #@ plug
        ends[b] += 1                               #@ plug
        if find(a) != find(b):
            leader[find(a)] = find(b)              #@ join
            groups -= 1                            #@ join
    if groups > 1:
        return "none"                              #@ apart
    most = max(ends)
    if len(cables) == computers - 1 and most <= 2:
        return "line"                              #@ line
    if len(cables) == computers - 1 and most == computers - 1:
        return "star"                              #@ star
    if len(cables) == computers and most == 2 and computers >= 3:
        return "ring"                              #@ ring
    return "none"                                  #@ none
`,
        js: `
function shapeOf(computers, cables) {
  const ends = Array(computers).fill(0);
  const leader = Array.from({ length: computers }, (_, x) => x);
  const find = (x) => {
    while (leader[x] !== x) x = leader[x] = leader[leader[x]];
    return x;
  };

  let groups = computers;                          //@ begin
  for (const [a, b] of cables) {
    ends[a]++;                                     //@ plug
    ends[b]++;                                     //@ plug
    if (find(a) !== find(b)) {
      leader[find(a)] = find(b);                   //@ join
      groups--;                                    //@ join
    }
  }
  if (groups > 1) return 'none';                   //@ apart
  let most = 0;
  for (const e of ends) most = Math.max(most, e);
  if (cables.length === computers - 1 && most <= 2) return 'line';   //@ line
  if (cables.length === computers - 1 && most === computers - 1) return 'star';   //@ star
  if (cables.length === computers && most === 2 && computers >= 3) return 'ring';   //@ ring
  return 'none';                                   //@ none
}
`,
        java: `
class Solution {
  static int[] leader;

  static int find(int x) {
    while (leader[x] != x) x = leader[x] = leader[leader[x]];
    return x;
  }

  static String shapeOf(int computers, int[][] cables) {
    int[] ends = new int[computers];
    leader = new int[computers];
    for (int x = 0; x < computers; x++) leader[x] = x;

    int groups = computers;                        //@ begin
    for (int[] cable : cables) {
      int a = cable[0], b = cable[1];
      ends[a]++;                                   //@ plug
      ends[b]++;                                   //@ plug
      if (find(a) != find(b)) {
        leader[find(a)] = find(b);                 //@ join
        groups--;                                  //@ join
      }
    }
    if (groups > 1) return "none";                 //@ apart
    int most = 0, m = cables.length;
    for (int e : ends) most = Math.max(most, e);
    if (m == computers - 1 && most <= 2) return "line";   //@ line
    if (m == computers - 1 && most == computers - 1) return "star";   //@ star
    if (m == computers && most == 2 && computers >= 3) return "ring";   //@ ring
    return "none";                                 //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

string shapeOf(int computers, const vector<vector<int>>& cables) {
  vector<int> ends(computers, 0), leader(computers);
  iota(leader.begin(), leader.end(), 0);
  auto find = [&](int x) {
    while (leader[x] != x) x = leader[x] = leader[leader[x]];
    return x;
  };

  int groups = computers;                          //@ begin
  for (const auto& cable : cables) {
    int a = cable[0], b = cable[1];
    ends[a]++;                                     //@ plug
    ends[b]++;                                     //@ plug
    if (find(a) != find(b)) {
      leader[find(a)] = find(b);                   //@ join
      groups--;                                    //@ join
    }
  }
  if (groups > 1) return "none";                   //@ apart
  int most = *max_element(ends.begin(), ends.end()), m = cables.size();
  if (m == computers - 1 && most <= 2) return "line";   //@ line
  if (m == computers - 1 && most == computers - 1) return "star";   //@ star
  if (m == computers && most == 2 && computers >= 3) return "ring";   //@ ring
  return "none";                                   //@ none
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts only the cables at each computer', js: shapeWith({ apart: '' }) },
    { name: 'Asks for the star before the line', js: shapeWith({ first: "if (m === computers - 1 && most === computers - 1) return 'star';" }) },
    { name: 'Takes two computers for a ring', js: shapeWith({ ring: 'm === computers && most === 2' }) },
    { name: 'Takes a ring with a tail for a ring', js: shapeWith({ ring: 'm === computers && computers >= 3' }) },
    { name: 'Is content with a middle joined to all', js: shapeWith({ star: 'ends.filter((e) => e === computers - 1).length === 1' }) },
    { name: 'Takes every network with a branch for a star', js: shapeWith({ star: 'm === computers - 1' }) },
    { name: 'Lays double cables together', js: shapeWith({ list: '[...new Map(cables.map(([a, b]) => [Math.min(a, b) * computers + Math.max(a, b), [a, b]])).values()]' }) },
  ],
  mistakes: [
    { title: 'Counting alone', text: 'Two cables at every computer: that is a ring, or two rings, or ten. And a ring with somebody apart has as many cables as a line. Only together with “all hangs together” do the numbers tell the truth.', wrong: 'Counts only the cables at each computer', shows: { computers: 6, cables: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]] } },
    { title: 'The order of the questions', text: 'Two and three computers in a row are a star as well. The task wants the line then, so ask for the line first.', wrong: 'Asks for the star before the line', shows: { computers: 3, cables: [[0, 1], [1, 2]] } },
    { title: 'A ring of two', text: 'Two computers with two cables have all the numbers of a ring: as many cables as computers, two at each. The same is true for one computer with a cable to itself. Ask for at least three.', wrong: 'Takes two computers for a ring', shows: { computers: 2, cables: [[0, 1], [0, 1]] } },
    { title: 'Double cables in a set', text: 'If you keep the neighbours in a set, a second cable between the same two disappears without a trace. But the task calls that “none”. Count cables, not neighbours.', wrong: 'Lays double cables together', shows: { computers: 3, cables: [[0, 1], [1, 2], [2, 1]] } },
  ],
  questions: [
    { q: 'What is this check good for?', a: 'The three shapes behave very differently. In a line every cable holds the rest together, in a ring one may break, and in a star all depends on the middle. And for many tasks there is a quick way that only works on a line or a ring.' },
    { q: 'Is there a way without groups?', a: 'Yes. Walk once from any computer to all it can reach, and compare how many you have met with the number of computers. That is as fast.' },
    { q: 'Why is one cable fewer than computers so special?', a: 'Each cable can make two groups into one, and there are n groups at the start. So n - 1 is the smallest number that joins all. Then none of them is spare, and such a network is called a tree.' },
    { q: 'How do I find the order of the line?', a: 'Write down for each computer whom its cables lead to. Then begin at one with a single cable and always go on to the neighbour you do not come from.' },
  ],
  related: ['centre-of-a-star', 'is-it-a-spanning-tree', 'network-from-the-number-of-links', 'does-everybody-know-everybody'],
}

// New numbers for the computers, and the cables in any order and direction
function mixed(r, computers, cables) {
  const name = r.shuffle(upTo(computers)), seen = {}
  let loops = 0
  // Small networks are drawn: two cables between the same two at most, and one that leads to itself
  const few = cables.filter(([a, b]) => { const key = Math.min(a, b) * computers + Math.max(a, b); seen[key] = (seen[key] ?? 0) + 1; return a === b ? ++loops < 2 : seen[key] < 3 })
  return { computers, cables: r.shuffle(few).map(([a, b]) => (r.int(0, 1) ? [name[a], name[b]] : [name[b], name[a]])) }
}
// The quick way with one thing changed, for the answers that are wrong
function shapeWith({ list: cables = 'cables', apart = "if (groups > 1) return 'none';", first = '', star = 'm === computers - 1 && most === computers - 1', ring = 'm === computers && most === 2 && computers >= 3' }) {
  return `
function shapeOf(computers, cables) {
  const ends = Array(computers).fill(0), leader = Array.from({ length: computers }, (_, x) => x), list = ${cables}, m = list.length;
  const find = (x) => { while (leader[x] !== x) x = leader[x] = leader[leader[x]]; return x; };
  let groups = computers, most = 0;
  for (const [a, b] of list) {
    ends[a]++;
    ends[b]++;
    if (find(a) !== find(b)) { leader[find(a)] = find(b); groups--; }
  }
  for (const e of ends) most = Math.max(most, e);
  ${first}
  ${apart}
  if (m === computers - 1 && most <= 2) return 'line';
  if (${star}) return 'star';
  if (${ring}) return 'ring';
  return 'none';
}
`
}
