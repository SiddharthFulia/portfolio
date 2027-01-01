const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const up = (xs) => [...xs].sort((a, b) => a - b)
const who = (xs) => `${xs.length === 1 ? 'whale' : 'whales'} ${list(up(xs))}`
const Who = (xs) => who(xs).replace('w', 'W')
const inWords = (k) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][k] ?? k
const times = (k) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${inWords(k)} times`)
const songsSay = (k) => (k === 1 ? 'one song' : `${inWords(k)} songs`)
// In the first sample the whales swim so that the lines of the ice can be told apart
const SEA = { '7;1,0;4,2;3,1;0,4;5,1;1,2;4,5;6,1;3,4;4,6;0,5;2,6;2,3': [[3.5, 1.2], [4, 0.4], [0.9, 0.8], [0.9, 1.7], [0.1, 2.6], [4, 1.9], [0.2, 0]] }
const ring = (n) => upTo(n).map((i) => { const a = Math.PI * ((2 * i) / n - (n % 2 ? 0.5 : 1)); return [2.6 * Math.cos(a), Math.sin(a)] })
const listsOf = (n, ice) => { const out = upTo(n).map(() => []); for (const [a, b] of ice) { out[a].push(b); out[b].push(a) } return out }
function sea(n, ice) {
  const pos = SEA[[n, ...ice].join(';')] ?? ring(n), iceTo = listsOf(n, ice)
  // The lines of one whale: red to those behind the ice, green to those who hear it now, violet for the way of the song so far
  const of = (whale, heard = [], songs = [], tone = {}, notes) => {
    const bad = whale === null ? [] : iceTo[whale].map((x) => [whale, x]), good = heard.map((x) => [whale, x])
    return { nodes: upTo(n), pos, edges: [...songs, ...good, ...bad], tone, paths: { kept: songs, good, bad }, notes }
  }
  return { iceTo, pos, of }
}

export default {
  rank: 788,
  title: 'Groups in the network of missing links',
  known: ['components of the complement graph'],
  also: ['connected components of the complement', 'inverse graph', 'graph given by its missing edges', 'complement of a graph'],
  level: 'hard',
  sections: ['graph-search'],
  tags: ['graph', 'breadth-first search', 'queue', 'counting'],
  topics: ['graph-traversal', 'graphs', 'queues'],
  about: 'Every whale hears every other one, except where ice lies between two of them. All who hear a song sing it on. How many different songs are there?',

  task: [
    'The song of a whale carries through half the ocean, and only ice holds it back. The whales are numbered from 0 to `whales - 1`. The list `ice` names each pair with ice between the two. **All other pairs hear each other.**',
    'A whale that hears a song sings it on. So a song can also get to a whale behind the ice, if there is a way round over others. If a song can get from one whale to another, both sing the same one. If not, they sing different songs.',
    'Return how many songs there are. No pair is on the list twice.',
  ],
  call: {
    name: 'countSongs',
    takes: {
      whales: { type: 'int', label: 'Whales', min: 1, max: 100000, most: 7 },
      ice: { type: 'int[][]', label: 'Pairs with ice between', min: 0, max: 99999, least: 0, upTo: 100000, most: 15 },
    },
    gives: 'int',
    valid({ whales, ice }) {
      if (ice.some((pair) => pair.length !== 2)) return 'Each entry needs two whales, such as [0, 3].'
      const far = ice.flat().find((x) => x >= whales)
      if (far !== undefined) return `There is no whale ${far}. With ${whales} ${whales === 1 ? 'whale' : 'whales'} the last one is ${whales - 1}.`
      if (ice.some(([a, b]) => a === b)) return 'A pair needs two different whales.'
      if (new Set(ice.map(([a, b]) => Math.min(a, b) * whales + Math.max(a, b))).size < ice.length) return 'Name each pair only once.'
    },
  },
  examples: [
    { in: { whales: 7, ice: [[1, 0], [4, 2], [3, 1], [0, 4], [5, 1], [1, 2], [4, 5], [6, 1], [3, 4], [4, 6], [0, 5], [2, 6], [2, 3]] }, out: 2, why: 'Whales 1 and 4 hear each other, but there is ice between them and all the rest. The other five sing one song: 0 and 5, for example, reach each other over 3.' },
    { in: { whales: 4, ice: [[2, 0], [2, 1], [3, 2]] }, out: 2, why: 'There is ice all around whale 2. The others hear each other.' },
    { in: { whales: 5, ice: [[1, 0], [2, 1], [3, 2], [4, 3]] }, out: 1, why: 'Each whale hears at least two others, and in the end the song gets to everybody.' },
    { in: { whales: 3, ice: [[2, 1], [0, 2], [1, 0]] }, out: 3, why: 'There is ice between any two, so everybody sings a song of their own.' },
  ],
  limits: [
    { is: '1 to 100,000 whales', so: 'That makes up to 5 billion pairs, and most of them hear each other. You cannot even write all of these links down.' },
    { is: '0 to 100,000 pairs with ice', so: 'This list is short. So work with what is missing, not with what is there.' },
  ],
  hints: [
    'Without any ice the first whale reaches everybody at once. What do you know about the whales that it does not reach?',
    'A whale that knows the song never has to be asked again. How do you skip all of these without looking at them one by one?',
    'Keep a list of those that nobody has reached yet. When a whale sings, some leave this list and the others stay. How often can one stay, all in all?',
  ],
  asks: {
    views: { sea: { type: 'graph', label: 'red line: ice, green: they hear each other' } },
    *steps({ whales, ice }) {
      const { pos } = sea(whales, ice)
      const draw = (tone = {}, good = [], kept = []) => ({ nodes: upTo(whales), pos, edges: [...ice, ...good, ...kept], tone, paths: { bad: ice, good, kept } })
      yield { say: 'Seven whales in the polar sea. A red line is no way here, it is ice: these two cannot hear each other.', sea: draw() }
      yield { say: 'There is no line between 0 and 3. So nothing is in the way, and they hear each other.', sea: draw({ good: [0, 3] }, [[0, 3]]) }
      yield { say: 'Between 0 and 5 there is ice. But 5 hears 3 as well, and 3 sings on what it hears from 0. So all three sing the same song.', sea: draw({ good: [0, 3, 5] }, [[0, 3], [3, 5]]) }
      yield { say: 'Whales 1 and 4 hear each other, but both have ice to all of the others. Their song never gets out, so it is another one.', sea: draw({ now: [1, 4] }, [[1, 4]]) }
      yield { say: 'Two songs are sung: one by 1 and 4, one by 0, 2, 3, 5 and 6. Return 2.', sea: draw({ pair: [1, 4], good: [0, 2, 3, 5, 6] }) }
    },
  },
  hidden: [
    { name: 'One whale', in: { whales: 1, ice: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'No ice at all', in: { whales: 6, ice: [] }, breaks: 'Code that counts the groups that are joined by the pairs on the list.', catches: ['Counts the groups that are joined by the pairs on the list'] },
    { name: 'Two whales with ice between', in: { whales: 2, ice: [[1, 0]] }, breaks: 'Code that counts the groups that are joined by the pairs on the list.', catches: ['Counts the groups that are joined by the pairs on the list'] },
    { name: 'A wall of ice through the middle', in: { whales: 6, ice: [[0, 1], [0, 3], [0, 5], [2, 1], [2, 3], [2, 5], [4, 1], [4, 3], [4, 5]] }, breaks: 'Code that counts only whales that have ice to everybody else.', catches: ['Counts the groups that are joined by the pairs on the list', 'Counts only whales that have ice to everybody else'] },
    { name: 'A song that goes from one to the next', in: { whales: 5, ice: [[0, 2], [0, 3], [0, 4], [1, 3], [1, 4], [2, 4]] }, breaks: 'Code that forgets that whoever hears a song sings it on.', catches: ['Forgets that whoever hears a song sings it on'] },
    { name: 'Two whales alone, each for itself', in: { whales: 5, ice: [[0, 1], [0, 2], [0, 3], [0, 4], [3, 1], [3, 2], [3, 4]] }, breaks: 'Code that counts the groups that are joined by the pairs on the list.', catches: ['Counts the groups that are joined by the pairs on the list'] },
    { name: 'Only one whale hears both others', in: { whales: 3, ice: [[0, 1]] }, breaks: 'Code that takes whales out of the list while going through it.', catches: ['Counts the groups that are joined by the pairs on the list', 'Takes whales out of the list while going through it'] },
    { name: 'Three that hear only the fourth', in: { whales: 4, ice: [[0, 1], [0, 2], [1, 2]] }, breaks: 'Code that takes whales out of the list while going through it, or that counts the groups that are joined by the pairs on the list.', catches: ['Counts the groups that are joined by the pairs on the list', 'Takes whales out of the list while going through it'] },
    { name: 'Five that hear only the last one', in: { whales: 6, ice: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]] }, breaks: 'Code that takes whales out of the list while going through it, or that counts the groups that are joined by the pairs on the list.', catches: ['Counts the groups that are joined by the pairs on the list', 'Takes whales out of the list while going through it'] },
    { name: 'Three groups of two', in: { whales: 6, ice: [[0, 1], [0, 2], [0, 4], [0, 5], [3, 1], [3, 2], [3, 4], [3, 5], [1, 4], [1, 5], [2, 4], [2, 5]] }, breaks: 'Code that counts only whales that have ice to everybody else, or that counts the groups that are joined by the pairs on the list.', catches: ['Counts the groups that are joined by the pairs on the list', 'Counts only whales that have ice to everybody else'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Let each whale ask all others” runs out of time here.', catches: ['ask-everybody', 'Forgets that whoever hears a song sings it on'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Let each whale ask all others” runs out of time here.', catches: ['ask-everybody'] },
  ],
  random(r, n) {
    const size = n || r.int(2, 7), ice = [], seen = new Set(), most = n ? 100000 : 15
    const add = (a, b) => { const key = Math.min(a, b) * size + Math.max(a, b); if (a !== b && !seen.has(key) && ice.length < most) { seen.add(key); ice.push(r.chance(0.5) ? [a, b] : [b, a]) } }
    // Walls of ice between whole groups, as long as the list takes them, and some ice inside
    const mix = r.shuffle(upTo(size)), group = Array(size).fill(0)
    let left = most * (n ? 0.8 : 1), at = 0
    for (let k = 1; at < size; k++) {
      const many = n > 1000 ? 1 : r.int(1, Math.max(1, Math.ceil(size / 3))), walls = many * (size - at - many)
      if (walls > left || !walls || (!n && r.chance(0.3))) break
      for (const x of mix.slice(at, at + many)) group[x] = k
      left -= walls
      at += many
    }
    if (at) for (const a of mix.slice(0, at)) for (let b = 0; b < size; b++) if (group[a] !== group[b]) add(a, b)
    for (let k = n || r.int(0, size); k > 0; k--) add(r.int(0, size - 1), r.int(0, size - 1))
    return { whales: size, ice: r.shuffle(ice) }
  },
  // Whale 0 has ice all around it, and the others are split by a little more
  worst: (n) => ({ whales: n, ice: [...upTo(n - 1).map((i) => [0, i + 1]), ...(n > 2 ? [[1, 2]] : [])] }),

  approaches: [
    {
      id: 'ask-everybody',
      name: 'Let each whale ask all others',
      time: 'O(n² + m)', space: 'O(n + m)',
      growth: false,
      cost: 'n is the number of whales and m the number of pairs with ice. Each whale asks all n − 1 others whether they hear it. For 100,000 whales that is ten billion questions.',
      idea: [
        'Follow the song. A whale begins, and everybody who hears it sings it on. These whales wait in a `line` for their turn. When the line is empty, the song has got as far as it can. If there is a whale that does not know it, that one begins the next song.',
        'When a whale sings, go through all the others. To see quickly who has ice in between, mark those first: `blocked[x]` holds the number of the latest singer that x cannot hear.',
      ],
      right: 'A song goes on over every pair without ice, and every whale that hears it gets its turn. So it reaches exactly the whales that can be reached at all. Each new song begins with a whale that none of the songs before could reach, so it is really another one.',
      use: 'For up to a few thousand whales, or if there is ice between most of them.',
      views: { sea: { type: 'graph', label: 'red: ice, green: hears it for the first time' }, line: { type: 'queue', label: 'line: know the song, sing next' } },
      *steps({ whales: n, ice }) {
        const { iceTo, of } = sea(n, ice), reached = Array(n).fill(false), way = [], old = []
        let songs = 0, asked = 0
        yield { at: 'begin', say: `Follow the song from whale to whale. ${n === 1 ? 'There is only one.' : `Whoever sings asks all ${inWords(n - 1)} others.`}`, vars: { songs, asked }, sea: of(null), line: { cells: [] } }
        for (let start = 0; start < n; start++) {
          if (reached[start]) continue
          reached[start] = true
          songs++
          const line = [start]
          yield { at: 'start', say: `${songs === 1 ? 'Whale 0 begins the first song.' : `Whale ${start} does not know ${songs === 2 ? 'the song' : 'any of the songs'} yet. So it sings another one: song ${songs}.`}`, vars: { songs, asked }, sea: of(null, [], way, { now: [start], kept: old }), line: { cells: [...line] } }
          for (let i = 0; i < line.length; i++) {
            const whale = line[i], fresh = upTo(n).filter((x) => !reached[x] && !iceTo[whale].includes(x))
            asked += n - 1
            for (const x of fresh) { reached[x] = true; line.push(x) }
            const known = upTo(n).filter((x) => x !== whale && !fresh.includes(x) && !iceTo[whale].includes(x))
            yield {
              at: 'ask', vars: { songs, asked },
              say: `Whale ${whale} asks ${n === 2 ? 'the other one' : `all ${inWords(n - 1)} others`}. ${fresh.length ? `${Who(fresh)} ${fresh.length === 1 ? 'hears' : 'hear'} the song for the first time.` : 'Nobody new hears the song.'}${known.length ? ` ${list(known)} ${known.length === 1 ? 'knows' : 'know'} it already.` : ''}`,
              sea: of(whale, fresh, way, { now: [whale], good: fresh, bad: iceTo[whale], kept: upTo(n).filter((x) => reached[x] && !fresh.includes(x) && x !== whale && !iceTo[whale].includes(x)) }),
              line: { cells: line.slice(i + 1), tone: { good: upTo(fresh.length).map((k) => line.length - i - 2 - k) } },
            }
            way.push(...fresh.map((x) => [whale, x]))
          }
          old.push(...line)
        }
        yield { at: 'end', say: `Every whale knows a song, so there ${songs === 1 ? 'is' : 'are'} ${songsSay(songs)}.${n > 2 ? ` It took ${n} · ${n - 1} = ${asked} questions, and most of the answers were known before.` : ''}`, vars: { songs, asked }, sea: of(null, [], way, { good: upTo(n) }), line: { cells: [] } }
        return songs
      },
      code: {
        python: `
def count_songs(whales, ice):
    ice_to = [[] for _ in range(whales)]
    for a, b in ice:
        ice_to[a].append(b)
        ice_to[b].append(a)

    blocked = [-1] * whales
    reached = [False] * whales
    songs = 0                                  #@ begin
    for start in range(whales):
        if reached[start]:
            continue
        songs += 1                             #@ start
        reached[start] = True
        line = [start]                         #@ start
        for whale in line:
            for other in ice_to[whale]:
                blocked[other] = whale
            for other in range(whales):        #@ ask
                if not reached[other] and blocked[other] != whale:   #@ ask
                    reached[other] = True
                    line.append(other)
    return songs                               #@ end
`,
        js: `
function countSongs(whales, ice) {
  const iceTo = Array.from({ length: whales }, () => []);
  for (const [a, b] of ice) {
    iceTo[a].push(b);
    iceTo[b].push(a);
  }

  const blocked = Array(whales).fill(-1);
  const reached = Array(whales).fill(false);
  let songs = 0;                               //@ begin
  for (let start = 0; start < whales; start++) {
    if (reached[start]) continue;
    songs++;                                   //@ start
    reached[start] = true;
    const line = [start];                      //@ start
    for (const whale of line) {
      for (const other of iceTo[whale]) blocked[other] = whale;
      for (let other = 0; other < whales; other++) {   //@ ask
        if (!reached[other] && blocked[other] !== whale) {   //@ ask
          reached[other] = true;
          line.push(other);
        }
      }
    }
  }
  return songs;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countSongs(int whales, int[][] ice) {
    List<List<Integer>> iceTo = new ArrayList<>();
    for (int i = 0; i < whales; i++) iceTo.add(new ArrayList<>());
    for (int[] pair : ice) {
      iceTo.get(pair[0]).add(pair[1]);
      iceTo.get(pair[1]).add(pair[0]);
    }

    int[] blocked = new int[whales];
    Arrays.fill(blocked, -1);
    boolean[] reached = new boolean[whales];
    int songs = 0;                             //@ begin
    for (int start = 0; start < whales; start++) {
      if (reached[start]) continue;
      songs++;                                 //@ start
      reached[start] = true;
      Deque<Integer> line = new ArrayDeque<>();
      line.add(start);                         //@ start
      while (!line.isEmpty()) {
        int whale = line.poll();
        for (int other : iceTo.get(whale)) blocked[other] = whale;
        for (int other = 0; other < whales; other++) {   //@ ask
          if (!reached[other] && blocked[other] != whale) {   //@ ask
            reached[other] = true;
            line.add(other);
          }
        }
      }
    }
    return songs;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countSongs(int whales, const vector<vector<int>>& ice) {
  vector<vector<int>> iceTo(whales);
  for (const auto& pair : ice) {
    iceTo[pair[0]].push_back(pair[1]);
    iceTo[pair[1]].push_back(pair[0]);
  }

  vector<int> blocked(whales, -1);
  vector<bool> reached(whales, false);
  int songs = 0;                               //@ begin
  for (int start = 0; start < whales; start++) {
    if (reached[start]) continue;
    songs++;                                   //@ start
    reached[start] = true;
    vector<int> line{start};                   //@ start
    for (size_t i = 0; i < line.size(); i++) {
      int whale = line[i];
      for (int other : iceTo[whale]) blocked[other] = whale;
      for (int other = 0; other < whales; other++) {   //@ ask
        if (!reached[other] && blocked[other] != whale) {   //@ ask
          reached[other] = true;
          line.push_back(other);
        }
      }
    }
  }
  return songs;                                //@ end
}
`,
      },
    },
    {
      id: 'begin-with-the-least-ice',
      name: 'Begin with the whale that has the least ice',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'The shortest list has k entries, so all n lists together have at least n · k. They name each pair twice, so that is at most 2m. The k whales left over ask each other about k · k questions, fewer than n · k. With 100,000 whales and pairs k is 2 at most.',
      idea: [
        'Every whale has a list of those behind the ice. Take the whale with the shortest list. **It hears everybody who is not on it.** So all of these sing one song, and you know it at once, without asking any of them.',
        'Left over are only the few on its list. One of them belongs to the large group if it hears at least one whale there. That is so when its own list does not name the whole group.',
        'Now count the large group as one single whale. That leaves the same question for very few whales, and `askEverybody` answers it in the first way.',
        'In the code `least` is the whale with the shortest list and `size` how many are in the large group. `walls` counts the ice from one whale to this group. `number` holds the new numbers, with 0 for the whole group, and `few` is the ice between them.',
      ],
      right: 'All whales that hear the first one sing the same song as it does, so they may be counted as one. Somebody else hears this large whale if there is no ice to at least one of its members. So no way for a song is lost and none is added, and the small question has the same answer.',
      use: 'When you have a solution for few whales already and want to use it for many. It also shows at a glance that there can hardly be many songs.',
      views: { sea: { type: 'graph', label: 'red: ice, green: they hear each other' }, left: { type: 'set', label: 'on the shortest list, still to be checked' } },
      *steps({ whales: n, ice }) {
        const { iceTo, of } = sea(n, ice), notes = Object.fromEntries(iceTo.map((x, i) => [i, `${x.length} ice`]))
        const draw = (whale, heard, way, tone, vars, at, say, left) => ({ at, say, vars, sea: of(whale, heard, way, tone, notes), left })
        let least = 0
        for (let x = 1; x < n; x++) if (iceTo[x].length < iceTo[least].length) least = x
        const left = up(iceTo[least]), large = upTo(n).filter((x) => !left.includes(x)), size = large.length
        yield draw(null, [], [], {}, {}, 'least', 'Below each whale stands how many others are behind the ice for it. Whose list is the shortest?', { cells: [] })
        yield draw(least, [], [], { now: [least], bad: left }, { least }, 'least', `${left.length ? `It is whale ${least} with ${inWords(left.length)}: ${list(left)}.` : `Whale ${least} has no ice around it at all.`}${upTo(n).some((x) => x !== least && iceTo[x].length === left.length) ? ' Others may have as few, any of them will do.' : ''}`, { cells: left })
        const way = large.filter((x) => x !== least).map((x) => [least, x])
        yield draw(least, large.filter((x) => x !== least), [], { good: large, bad: left }, { least, size }, 'size', size === 1 ? `Whale ${least} hears nobody, so the large group is this whale alone.` : `${left.length ? 'So it hears all the others' : 'It hears everybody'}: ${list(large.filter((x) => x !== least))}. These ${inWords(size)} sing one song, and nobody else had to be asked.`, { cells: left })
        const joins = [], few = []
        for (const x of left) {
          const walls = iceTo[x].filter((y) => large.includes(y)), free = large.find((y) => !walls.includes(y))
          if (free !== undefined) joins.push(x)
          for (const y of iceTo[x]) if (y > x && left.includes(y)) few.push([x, y])
          const whom = size === 1 ? 'whale ' + least : `all ${inWords(size)} of the large group`
          yield draw(x, free === undefined ? [] : [free], way, { now: [x], good: large }, { least, size }, 'walls', free === undefined
            ? `Whale ${x} has ice to ${whom}. So it hears nobody there.`
            : `Whale ${x} has ice to ${walls.length ? inWords(walls.length) : 'none'} of the ${inWords(size)}. ${size - walls.length === 1 ? `But it hears whale ${free}` : walls.length ? `It hears the other ${inWords(size - walls.length)}` : 'It hears them all'}, so it sings with the large group.`, { cells: left, tone: { now: [x] } })
        }
        // The small question: the large group is one whale, and those left ask each other
        const hear = (x, y) => !few.some(([a, b]) => (a === x && b === y) || (a === y && b === x)), groups = [], reached = new Set()
        const spread = (first) => { const line = [...first], found = []; line.forEach((x) => reached.add(x)); for (const x of line) for (const y of left) if (!reached.has(y) && hear(x, y)) { reached.add(y); line.push(y); found.push([x, y]) } return { line, found } }
        const main = spread(joins)
        const mainWay = [...way, ...joins.map((x) => [large.find((y) => !iceTo[x].includes(y)), x])]
        for (const [x, y] of main.found) {
          mainWay.push([x, y])
          yield draw(x, [y], mainWay.slice(0, -1), { now: [y], good: [...large, ...joins] }, { least, size }, 'reach', `Whale ${y} hears ${x}, who sings with the large group. So ${y} is in it as well.`, { cells: left, tone: { now: [y] } })
        }
        const all = [...large, ...main.line]
        for (const x of left) {
          if (reached.has(x)) continue
          const { line, found } = spread([x])
          groups.push({ line, found })
          yield draw(x, found.filter((f) => f[0] === x).map((f) => f[1]), mainWay, { good: all, now: line, kept: groups.slice(0, -1).flatMap((g) => g.line) }, { least, size }, 'apart', line.length === 1 ? `Whale ${x} hears nobody of those who are left either. So it sings a song of its own.` : `The few that are left ask each other. ${Who(line)} ${line.length === 2 ? 'hear each other. They' : 'can all reach each other. They'} sing a song of their own.`, { cells: left, tone: { now: line } })
        }
        const songs = groups.length + 1
        yield draw(null, [], [...mainWay, ...groups.flatMap((g) => g.found)], { good: all, pair: groups.filter((_, i) => i % 2 === 0).flatMap((g) => g.line), kept: groups.filter((_, i) => i % 2).flatMap((g) => g.line) }, { least, size }, 'few', groups.length ? `The large group sings one song, and beside it there ${groups.length === 1 ? 'is' : 'are'} ${inWords(groups.length)} more. That makes ${songsSay(songs)}.` : 'Everybody sings with the large group, so there is one song.', { cells: left, tone: { good: left } })
        return songs
      },
      code: {
        python: `
def ask_everybody(whales, ice):
    walls = {(a, b) for a, b in ice} | {(b, a) for a, b in ice}
    reached = [False] * whales
    songs = 0
    for start in range(whales):
        if reached[start]:
            continue
        songs += 1                             #@ apart
        reached[start] = True
        line = [start]
        for whale in line:
            for other in range(whales):
                if not reached[other] and (whale, other) not in walls:
                    reached[other] = True      #@ reach
                    line.append(other)
    return songs


def count_songs(whales, ice):
    ice_to = [[] for _ in range(whales)]
    for a, b in ice:
        ice_to[a].append(b)
        ice_to[b].append(a)

    least = min(range(whales), key=lambda whale: len(ice_to[whale]))   #@ least
    size = whales - len(ice_to[least])         #@ size
    number = [0] * whales
    for i, whale in enumerate(ice_to[least]):
        number[whale] = i + 1

    few = []
    for whale in ice_to[least]:
        walls = 0
        for other in ice_to[whale]:
            if number[other] == 0:
                walls += 1                     #@ walls
            elif number[other] > number[whale]:
                few.append([number[whale], number[other]])
        if walls == size:                      #@ walls
            few.append([0, number[whale]])
    return ask_everybody(len(ice_to[least]) + 1, few)   #@ few
`,
        js: `
function askEverybody(whales, ice) {
  const walls = new Set();
  for (const [a, b] of ice) walls.add(a * whales + b).add(b * whales + a);
  const reached = Array(whales).fill(false);
  let songs = 0;
  for (let start = 0; start < whales; start++) {
    if (reached[start]) continue;
    songs++;                                   //@ apart
    reached[start] = true;
    const line = [start];
    for (const whale of line) {
      for (let other = 0; other < whales; other++) {
        if (reached[other] || walls.has(whale * whales + other)) continue;
        reached[other] = true;                 //@ reach
        line.push(other);
      }
    }
  }
  return songs;
}

function countSongs(whales, ice) {
  const iceTo = Array.from({ length: whales }, () => []);
  for (const [a, b] of ice) {
    iceTo[a].push(b);
    iceTo[b].push(a);
  }

  let least = 0;
  for (let whale = 1; whale < whales; whale++) {
    if (iceTo[whale].length < iceTo[least].length) least = whale;   //@ least
  }
  const size = whales - iceTo[least].length;   //@ size
  const number = Array(whales).fill(0);
  iceTo[least].forEach((whale, i) => { number[whale] = i + 1; });

  const few = [];
  for (const whale of iceTo[least]) {
    let walls = 0;
    for (const other of iceTo[whale]) {
      if (number[other] === 0) walls++;        //@ walls
      else if (number[other] > number[whale]) few.push([number[whale], number[other]]);
    }
    if (walls === size) few.push([0, number[whale]]);   //@ walls
  }
  return askEverybody(iceTo[least].length + 1, few);   //@ few
}
`,
        java: `
import java.util.*;

class Solution {
  static int askEverybody(int whales, List<int[]> ice) {
    boolean[][] walls = new boolean[whales][whales];
    for (int[] pair : ice) walls[pair[0]][pair[1]] = walls[pair[1]][pair[0]] = true;
    boolean[] reached = new boolean[whales];
    int songs = 0;
    for (int start = 0; start < whales; start++) {
      if (reached[start]) continue;
      songs++;                                 //@ apart
      reached[start] = true;
      Deque<Integer> line = new ArrayDeque<>();
      line.add(start);
      while (!line.isEmpty()) {
        int whale = line.poll();
        for (int other = 0; other < whales; other++) {
          if (reached[other] || walls[whale][other]) continue;
          reached[other] = true;               //@ reach
          line.add(other);
        }
      }
    }
    return songs;
  }

  static int countSongs(int whales, int[][] ice) {
    List<List<Integer>> iceTo = new ArrayList<>();
    for (int i = 0; i < whales; i++) iceTo.add(new ArrayList<>());
    for (int[] pair : ice) {
      iceTo.get(pair[0]).add(pair[1]);
      iceTo.get(pair[1]).add(pair[0]);
    }

    int least = 0;
    for (int whale = 1; whale < whales; whale++) {
      if (iceTo.get(whale).size() < iceTo.get(least).size()) least = whale;  //@ least
    }
    List<Integer> left = iceTo.get(least);
    int size = whales - left.size();           //@ size
    int[] number = new int[whales];
    for (int i = 0; i < left.size(); i++) number[left.get(i)] = i + 1;

    List<int[]> few = new ArrayList<>();
    for (int whale : left) {
      int walls = 0;
      for (int other : iceTo.get(whale)) {
        if (number[other] == 0) walls++;       //@ walls
        else if (number[other] > number[whale]) {
          few.add(new int[]{number[whale], number[other]});
        }
      }
      if (walls == size) few.add(new int[]{0, number[whale]});   //@ walls
    }
    return askEverybody(left.size() + 1, few);   //@ few
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int askEverybody(int whales, const vector<vector<int>>& ice) {
  vector<vector<bool>> walls(whales, vector<bool>(whales, false));
  for (const auto& pair : ice) walls[pair[0]][pair[1]] = walls[pair[1]][pair[0]] = true;
  vector<bool> reached(whales, false);
  int songs = 0;
  for (int start = 0; start < whales; start++) {
    if (reached[start]) continue;
    songs++;                                   //@ apart
    reached[start] = true;
    vector<int> line{start};
    for (size_t i = 0; i < line.size(); i++) {
      int whale = line[i];
      for (int other = 0; other < whales; other++) {
        if (reached[other] || walls[whale][other]) continue;
        reached[other] = true;                 //@ reach
        line.push_back(other);
      }
    }
  }
  return songs;
}

int countSongs(int whales, const vector<vector<int>>& ice) {
  vector<vector<int>> iceTo(whales);
  for (const auto& pair : ice) {
    iceTo[pair[0]].push_back(pair[1]);
    iceTo[pair[1]].push_back(pair[0]);
  }

  int least = 0;
  for (int whale = 1; whale < whales; whale++) {
    if (iceTo[whale].size() < iceTo[least].size()) least = whale;   //@ least
  }
  const vector<int>& left = iceTo[least];
  int size = whales - left.size();             //@ size
  vector<int> number(whales, 0);
  for (size_t i = 0; i < left.size(); i++) number[left[i]] = i + 1;

  vector<vector<int>> few;
  for (int whale : left) {
    int walls = 0;
    for (int other : iceTo[whale]) {
      if (number[other] == 0) walls++;         //@ walls
      else if (number[other] > number[whale]) few.push_back({number[whale], number[other]});
    }
    if (walls == size) few.push_back({0, number[whale]});   //@ walls
  }
  return askEverybody(left.size() + 1, few);   //@ few
}
`,
      },
    },
    {
      id: 'list-of-those-who-wait',
      name: 'Keep a list of those not reached yet',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each look at the list ends in one of two ways. The whale leaves it for good: n times at most. Or there is ice, and this pair never comes up again: m times at most. For 100,000 whales and 100,000 pairs that is 200,000 looks, not ten billion.',
      idea: [
        'Follow the song as in the first way, but do not ask those who know it already. Keep a list `waiting` with all whales that nobody has reached yet, and let the singer go through this list only.',
        'Whoever hears the song leaves the list and gets into the `line` of those who sing next. Whoever has ice in between stays: these are the ones in `still`, the list for the next singer. In the code `blocked[x]` is the latest singer that x cannot hear. If the whale that sings now stands there, x stays on the list.',
        '**Only ice can keep a whale on the list.** And ice is what there is little of. So the more whales hear each other, the sooner the list is empty.',
      ],
      right: 'Whoever is not on the list knows a song already, so leaving out the question loses nothing. And why can a pair with ice stop you only once? A singer has left the list itself, and it sings just once. So the two meet only one time, when the first of them sings.',
      use: 'Whenever the links that are missing are few and the others too many to write down. It also gives you the members of each group.',
      views: { sea: { type: 'graph', label: 'red: ice, green: leaves the list' }, waiting: { type: 'set', label: 'waiting: not reached yet' }, line: { type: 'queue', label: 'line: know the song, sing next' } },
      *steps({ whales: n, ice }) {
        const { iceTo, of } = sea(n, ice), way = [], old = []
        let waiting = upTo(n), songs = 0, heard = 0, met = 0
        const step = (at, say, whale, fresh, tone, line, marks = {}) => ({ at, say, vars: { songs, heard, ice: met }, sea: of(whale, fresh, way, tone), waiting: { cells: [...waiting], tone: marks }, line })
        yield step('begin', n === 1 ? 'There is only one whale, and it is on the list.' : `Nobody has been reached yet, so all ${inWords(n)} whales are on the list. Each look at one of them will count under heard or under ice.`, null, [], {}, { cells: [] })
        while (waiting.length) {
          const start = waiting.pop(), line = [start]
          songs++
          yield step('start', songs === 1 ? `Take whale ${start} off the list. It begins the first song.` : `Nobody sings any more, but the list is not empty. ${waiting.length ? `${Who([...waiting, start])} have` : `Whale ${start} has`} never heard the song. Whale ${start} begins song ${songs}.`, null, [], { now: [start], kept: old }, { cells: [...line] })
          for (let i = 0; i < line.length; i++) {
            const whale = line[i], fresh = waiting.filter((x) => !iceTo[whale].includes(x)), stay = waiting.filter((x) => iceTo[whale].includes(x)), before = waiting
            if (!before.length) {
              yield step('sing', `${i === line.length - 1 ? `Whale ${whale} sings` : `${Who(line.slice(i))} sing`}, but the list is empty. So there is nobody to look at.`, null, [], { now: line.slice(i), kept: [...old, ...line.slice(0, i)] }, { cells: [] })
              break
            }
            heard += fresh.length
            met += stay.length
            line.push(...fresh)
            const names = !fresh.length ? '' : `${Who(fresh)} ${fresh.length === 1 ? 'hears' : 'hear'} it and ${fresh.length === 1 ? 'leaves' : 'leave'} the list.`
            const others = !stay.length ? '' : `${fresh.length ? '' : 'Nobody new hears it. '}${stay.length === 1 ? `Whale ${stay[0]} stays` : `${Who(stay)} stay`} because of the ice.`
            yield {
              ...step('sing', `Whale ${whale} sings and goes through the list. ${[names, others].filter(Boolean).join(' ')}`, whale, fresh, { now: [whale], good: fresh, bad: stay, kept: [...old, ...line.slice(0, line.length - fresh.length)].filter((x) => x !== whale) }, { cells: line.slice(i + 1), tone: { good: upTo(fresh.length).map((k) => line.length - i - 2 - k) } }, { good: fresh, bad: stay }),
              // Only the ice that this look has met, not that to whales which know the song
              sea: { ...of(whale, fresh, way, { now: [whale], good: fresh, bad: stay, kept: [...old, ...line.slice(0, line.length - fresh.length)].filter((x) => x !== whale) }), edges: [...way, ...fresh.map((x) => [whale, x]), ...stay.map((x) => [whale, x])], paths: { kept: [...way], good: fresh.map((x) => [whale, x]), bad: stay.map((x) => [whale, x]) } },
            }
            waiting = stay
            way.push(...fresh.map((x) => [whale, x]))
          }
          old.push(...line)
        }
        yield step('end', `The list is empty: ${songsSay(songs)}.${n > 2 ? ` In ${heard} looks somebody heard the song, and in ${met} there was ice. That makes ${heard + met}, while ${n} · ${n - 1} = ${n * (n - 1)} were needed in the first way.` : ''}`, null, [], { good: upTo(n) }, { cells: [] })
        return songs
      },
      code: {
        python: `
def count_songs(whales, ice):
    ice_to = [[] for _ in range(whales)]
    for a, b in ice:
        ice_to[a].append(b)
        ice_to[b].append(a)

    blocked = [-1] * whales
    waiting = list(range(whales))              #@ begin
    songs = 0
    while waiting:
        songs += 1                             #@ start
        line = [waiting.pop()]                 #@ start
        for whale in line:
            for other in ice_to[whale]:
                blocked[other] = whale
            still = []
            for other in waiting:              #@ sing
                if blocked[other] == whale:    #@ sing
                    still.append(other)
                else:
                    line.append(other)
            waiting = still
    return songs                               #@ end
`,
        js: `
function countSongs(whales, ice) {
  const iceTo = Array.from({ length: whales }, () => []);
  for (const [a, b] of ice) {
    iceTo[a].push(b);
    iceTo[b].push(a);
  }

  const blocked = Array(whales).fill(-1);
  let waiting = Array.from({ length: whales }, (_, i) => i);   //@ begin
  let songs = 0;
  while (waiting.length > 0) {
    songs++;                                   //@ start
    const line = [waiting.pop()];              //@ start
    for (const whale of line) {
      for (const other of iceTo[whale]) blocked[other] = whale;
      const still = [];
      for (const other of waiting) {           //@ sing
        if (blocked[other] === whale) still.push(other);   //@ sing
        else line.push(other);
      }
      waiting = still;
    }
  }
  return songs;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countSongs(int whales, int[][] ice) {
    List<List<Integer>> iceTo = new ArrayList<>();
    for (int i = 0; i < whales; i++) iceTo.add(new ArrayList<>());
    for (int[] pair : ice) {
      iceTo.get(pair[0]).add(pair[1]);
      iceTo.get(pair[1]).add(pair[0]);
    }

    int[] blocked = new int[whales];
    Arrays.fill(blocked, -1);
    List<Integer> waiting = new ArrayList<>();
    for (int i = 0; i < whales; i++) waiting.add(i);   //@ begin
    int songs = 0;
    while (!waiting.isEmpty()) {
      songs++;                                 //@ start
      Deque<Integer> line = new ArrayDeque<>();
      line.add(waiting.remove(waiting.size() - 1));   //@ start
      while (!line.isEmpty()) {
        int whale = line.poll();
        for (int other : iceTo.get(whale)) blocked[other] = whale;
        List<Integer> still = new ArrayList<>();
        for (int other : waiting) {            //@ sing
          if (blocked[other] == whale) still.add(other);   //@ sing
          else line.add(other);
        }
        waiting = still;
      }
    }
    return songs;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countSongs(int whales, const vector<vector<int>>& ice) {
  vector<vector<int>> iceTo(whales);
  for (const auto& pair : ice) {
    iceTo[pair[0]].push_back(pair[1]);
    iceTo[pair[1]].push_back(pair[0]);
  }

  vector<int> blocked(whales, -1);
  vector<int> waiting(whales);
  for (int i = 0; i < whales; i++) waiting[i] = i;   //@ begin
  int songs = 0;
  while (!waiting.empty()) {
    songs++;                                   //@ start
    vector<int> line{waiting.back()};          //@ start
    waiting.pop_back();
    for (size_t i = 0; i < line.size(); i++) {
      int whale = line[i];
      for (int other : iceTo[whale]) blocked[other] = whale;
      vector<int> still;
      for (int other : waiting) {              //@ sing
        if (blocked[other] == whale) still.push_back(other);   //@ sing
        else line.push_back(other);
      }
      waiting = still;
    }
  }
  return songs;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the groups that are joined by the pairs on the list',
      js: `
function countSongs(whales, ice) {
  const group = Array.from({ length: whales }, (_, i) => i);
  let songs = whales;
  for (const [a, b] of ice) {
    const from = group[a], to = group[b];
    if (from === to) continue;
    songs--;
    for (let i = 0; i < whales; i++) if (group[i] === from) group[i] = to;
  }
  return songs;
}
`,
    },
    {
      name: 'Forgets that whoever hears a song sings it on',
      js: `
function countSongs(whales, ice) {
  const iceTo = Array.from({ length: whales }, () => []);
  for (const [a, b] of ice) {
    iceTo[a].push(b);
    iceTo[b].push(a);
  }
  let waiting = Array.from({ length: whales }, (_, i) => i), songs = 0;
  while (waiting.length) {
    const whale = waiting.pop();
    songs++;
    waiting = waiting.filter((other) => iceTo[whale].includes(other));
  }
  return songs;
}
`,
    },
    {
      name: 'Counts only whales that have ice to everybody else',
      js: `
function countSongs(whales, ice) {
  const many = Array(whales).fill(0);
  for (const [a, b] of ice) {
    many[a]++;
    many[b]++;
  }
  const alone = many.filter((k) => k === whales - 1).length;
  return alone === whales ? whales : alone + 1;
}
`,
    },
    {
      name: 'Takes whales out of the list while going through it',
      js: `
function countSongs(whales, ice) {
  const iceTo = Array.from({ length: whales }, () => []);
  for (const [a, b] of ice) {
    iceTo[a].push(b);
    iceTo[b].push(a);
  }
  const waiting = Array.from({ length: whales }, (_, i) => i);
  let songs = 0;
  while (waiting.length) {
    songs++;
    const line = [waiting.pop()];
    for (const whale of line) {
      for (let i = 0; i < waiting.length; i++) {
        if (iceTo[whale].includes(waiting[i])) continue;
        line.push(waiting[i]);
        waiting.splice(i, 1);
      }
    }
  }
  return songs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the ice for a way', text: 'The usual way to count groups joins the two ends of every pair on the list. Here the list says the opposite: these two have nothing to do with each other. Without any ice there is one song, not as many as there are whales.', wrong: 'Counts the groups that are joined by the pairs on the list', shows: { whales: 3, ice: [] } },
    { title: 'Stopping after the first singer', text: 'Whoever has ice to the first whale may still hear the song from a second one. Everybody who is reached has to sing as well.', wrong: 'Forgets that whoever hears a song sings it on', shows: { whales: 3, ice: [[2, 0]] } },
    { title: 'Looking only for single whales', text: 'A whale with ice all around sings alone, that is true. But a group of two or more can be cut off as well, and none of them has ice to everybody.', wrong: 'Counts only whales that have ice to everybody else', shows: { whales: 4, ice: [[0, 1], [0, 3], [2, 1], [2, 3]] } },
    { title: 'Changing a list while you walk through it', text: 'Whale 2 sings and 0 and 1 are on the list. Take out 0, and 1 moves up to the first place, while you go on with the second. So whale 2 never looks at 1, and 0 has ice to it. That is why 1 seems to be alone. Write those who stay into a new list.', wrong: 'Takes whales out of the list while going through it', shows: { whales: 3, ice: [[0, 1]] } },
  ],
  questions: [
    { q: 'How many songs can there be?', a: 'With many whales hardly any. To cut off one of 100,000 whales, there has to be ice to all 99,999 others. That uses up nearly the whole list, so there are never more than two songs. With 447 whales and 99,681 pairs each one can have its own.' },
    { q: 'Would union-find help here?', a: 'It joins the two ends of a link, and there are nearly 5 billion links. Going through them is what takes so long, not the joining. After the shortest list has made one large group, union-find would be fine for the few that are left.' },
    { q: 'Why may I throw away whoever was reached?', a: 'Because asking again could only tell you what you know. A walk needs to find each whale once. In a usual network you notice a second visit when you follow the link. Here that would be too late, there are far too many links to follow.' },
    { q: 'Do I need a queue?', a: 'No. The whales of the line may sing in any order, so a stack does as well. The queue has one advantage: it reaches those first to whom the song comes over the fewest others.' },
    { q: 'What if both lists are long?', a: 'Then n is small. With 100,000 pairs that are missing and as many that are there, you have about 633 points. For so few it does not matter which of the two lists you use.' },
  ],
  related: ['count-connected-groups', 'colours-when-no-point-has-many-neighbours', 'network-from-the-number-of-links'],
}
