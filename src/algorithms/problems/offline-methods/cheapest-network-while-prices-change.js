const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const sum = (list) => list.reduce((a, b) => a + b, 0)
const isle = (i) => 'ABCDEFGHIJ'[i] ?? String(i)
const nameOf = ([a, b]) => [a, b].sort((x, y) => x - y).map(isle).join('')
const linesSaid = (lines, ids) => `${ids.length === 1 ? 'line' : 'lines'} ${words(ids.map((i) => nameOf(lines[i])))}`
// The six islands of the first sample in two rows, all others in a ring
const spots = (n) => range(0, n).map((i) => (n === 6 ? [(i % 3) * 1.3, i > 2 ? 1 : 0] : [1.5 * Math.sin((2 * Math.PI * i) / n), -0.8 * Math.cos((2 * Math.PI * i) / n)]))
const topOf = (top, x) => { while (top[x] !== x) { top[x] = top[top[x]]; x = top[x] } return x }
// Goes through the lines `ids` in this order and keeps those that join something new. `before` are joined first
function keep(islands, lines, ids, before = []) {
  const top = range(0, islands), taken = []
  for (const i of before) top[topOf(top, lines[i][0])] = topOf(top, lines[i][1])
  for (const i of ids) { const a = topOf(top, lines[i][0]), b = topOf(top, lines[i][1]); if (a !== b) { top[a] = b; taken.push(i) } }
  return taken
}
const cheapFirst = (ids, price) => [...ids].sort((i, j) => price[i] - price[j] || i - j)
const network = (islands, lines, price) => keep(islands, lines, cheapFirst(range(0, lines.length), price))
function townsOf(islands, lines, ids) {
  const top = range(0, islands), towns = new Map()
  for (const i of ids) top[topOf(top, lines[i][0])] = topOf(top, lines[i][1])
  for (let x = 0; x < islands; x++) { const t = topOf(top, x); towns.set(t, [...(towns.get(t) ?? []), x]) }
  return [...towns.values()]
}
const TONES = ['pair', 'good', 'kept', 'now']
// The map. `open` are lines whose price is not known yet, `out` those that are not drawn any more
function sea(islands, lines, price, { paths = {}, towns = [], open = [], out = [] } = {}) {
  const shown = range(0, lines.length).filter((i) => !out.includes(i)), tone = {}
  towns.filter((t) => t.length > 1).slice(0, 4).forEach((t, k) => { tone[TONES[k]] = t })
  return { nodes: range(0, islands).map(isle), pos: spots(islands), edges: shown.map((i) => [lines[i][0], lines[i][1], open.includes(i) ? '?' : price[i]]), tone, paths: Object.fromEntries(Object.entries(paths).map(([t, ids]) => [t, ids.filter((i) => !out.includes(i)).map((i) => [lines[i][0], lines[i][1]])]).filter(([, l]) => l.length)) }
}
const post = (lines, letters, tone = {}, span) => ({ cells: letters.map(([i, p]) => `${nameOf(lines[i])} ${p}`), tone, ...(span ? { span: { part: span } } : {}) })

// The halving way once more, with one slip in it: what people hand in who know the method and miss a detail
const slip = ({ free = 'open', rest = 'left', settledPrice = 'price[i]', last = 'answers.push(paid);', learn = 'price[i] = now;' }) => `
function cheapestAfterEach(islands, lines, letters) {
  const price = lines.map((line) => line[2]), answers = [];
  const find = (top, x) => { while (top[x] !== x) x = top[x] = top[top[x]]; return x; };
  const melt = (count, ends) => {
    const top = Array.from({ length: count }, (_, i) => i);
    for (const [, a, b] of ends) top[find(top, a)] = find(top, b);
    return top;
  };
  const pick = (top, fixed) => {
    const taken = [], left = [];
    for (const line of fixed) {
      const a = find(top, line[1]), b = find(top, line[2]);
      if (a === b) left.push(line);
      else { top[a] = b; taken.push(line); }
    }
    return [taken, left];
  };
  const split = (low, high, count, fixed, open, paid) => {
    const [sure, left] = pick(melt(count, ${free}), fixed);
    for (const line of sure) paid += line[0];
    const top = melt(count, sure), name = new Array(count).fill(-1);
    let towns = 0;
    for (let i = 0; i < count; i++) {
      const t = find(top, i);
      if (name[t] < 0) name[t] = towns++;
      name[i] = name[t];
    }
    const renamed = (list) => list.map(([x, a, b]) => [x, name[a], name[b]]);
    const needed = pick(melt(towns, []), renamed(${rest}))[0], ends = renamed(open);
    if (high - low === 1) {
      const [i, now] = letters[low], [, a, b] = ends[0];
      ${learn}
      if (a !== b) paid += needed.length ? Math.min(now, needed[0][0]) : now;
      ${last}
      return;
    }
    const mid = (low + high) >> 1;
    for (const [from, to] of [[low, mid], [mid, high]]) {
      const touched = new Set(letters.slice(from, to).map((letter) => letter[0]));
      const still = ends.filter(([i]) => touched.has(i));
      const settled = ends.filter(([i]) => !touched.has(i)).map(([i, a, b]) => [${settledPrice}, a, b]);
      split(from, to, towns, [...needed, ...settled].sort((x, y) => x[0] - y[0]), still, paid);
    }
  };
  const changed = new Set(letters.map((letter) => letter[0]));
  const open = [...changed].map((i) => [i, lines[i][0], lines[i][1]]);
  const fixed = lines.filter((_, i) => !changed.has(i)).map(([a, b, p]) => [p, a, b]).sort((x, y) => x[0] - y[0]);
  split(0, letters.length, islands, fixed, open, 0);
  return answers;
}
`
// Mending the network, with one of its two halves left out
const mend = ({ dearer = 'true', cheaper = 'true' }) => `
function cheapestAfterEach(islands, lines, letters) {
  const price = lines.map((line) => line[2]), used = lines.map(() => false), near = Array.from({ length: islands }, () => []), answers = [];
  const top = near.map((_, i) => i), find = (x) => { while (top[x] !== x) x = top[x] = top[top[x]]; return x; };
  let total = 0;
  const use = (i) => { used[i] = true; total += price[i]; for (const x of lines[i].slice(0, 2)) near[x].push(i); };
  const drop = (i) => { used[i] = false; total -= price[i]; for (const x of lines[i].slice(0, 2)) near[x] = near[x].filter((k) => k !== i); };
  const other = (i, x) => (lines[i][0] === x ? lines[i][1] : lines[i][0]);
  for (const i of lines.map((_, i) => i).sort((i, j) => price[i] - price[j])) {
    const a = find(lines[i][0]), b = find(lines[i][1]);
    if (a !== b) { top[a] = b; use(i); }
  }
  const walk = (start, cut) => {
    const via = new Array(islands).fill(-1), way = [start];
    via[start] = cut;
    for (const x of way) for (const i of near[x]) if (i !== cut && via[other(i, x)] < 0) { via[other(i, x)] = i; way.push(other(i, x)); }
    return via;
  };
  for (const [i, now] of letters) {
    const up = now > price[i], [a, b] = lines[i];
    let best = i;
    if (used[i]) total += now - price[i];
    price[i] = now;
    if (used[i] && up && ${dearer}) {
      const via = walk(a, i);
      lines.forEach(([x, y], k) => { if ((via[x] < 0) !== (via[y] < 0) && price[k] < price[best]) best = k; });
      if (best !== i) { drop(i); use(best); }
    } else if (!used[i] && !up && ${cheaper}) {
      const via = walk(a, i);
      for (let x = b; x !== a; x = other(via[x], x)) if (price[via[x]] > price[best]) best = via[x];
      if (best !== i) { drop(best); use(i); }
    }
    answers.push(total);
  }
  return answers;
}
`
// With letters about one line only: either it is booked at today's price, or the network does without it
function oneLineOnly({ islands, lines, letters }) {
  const price = lines.map((l) => l[2]), it = letters[0][0], others = cheapFirst(range(0, lines.length).filter((i) => i !== it), price), cost = (ids) => sum(ids.map((i) => price[i]))
  const withIt = cost(keep(islands, lines, others, [it])), alone = keep(islands, lines, others), without = alone.length === islands - 1 ? cost(alone) : Infinity
  return letters.map(([, p]) => Math.min(withIt + p, without))
}
// Many lines beside each other in a chain of islands. Each letter makes the cheapest one of a bundle the dearest of all
function bundles(r, n) {
  const islands = Math.max(2, Math.floor(n / 5)), gaps = islands - 1, isles = r.shuffle(range(0, islands)), count = Math.max(1, Math.floor(n / 10)), bundle = range(0, gaps).map(() => [])
  const lines = r.shuffle(range(0, n)).map((k) => { const g = k % gaps, far = g < gaps / 2; return [isles[far ? g + 1 : g], isles[far ? g : g + 1], r.int(1, 900000000), g] })
  lines.forEach(([, , p, g], i) => bundle[g].push([p, i]))
  bundle.forEach((b) => b.sort((x, y) => x[0] - y[0]))
  const letters = range(0, count).map((t) => { const b = bundle[r.int(0, gaps - 1)], first = b.shift(), p = 1000000000 - count + 1 + t; b.push([p, first[1]]); return [first[1], p] })
  return { islands, lines: lines.map((l) => l.slice(0, 3)), letters }
}
// In such a chain each bundle needs its cheapest line, so the answer is a sum of smallest prices
function cheapestBundles({ lines, letters }) {
  const key = ([a, b]) => Math.min(a, b) * 100000 + Math.max(a, b), price = lines.map((l) => l[2]), bundle = new Map(), least = (b) => b.reduce((m, i) => Math.min(m, price[i]), Infinity)
  lines.forEach((l, i) => { const k = key(l); if (bundle.has(k)) bundle.get(k).push(i); else bundle.set(k, [i]) })
  let total = 0
  for (const b of bundle.values()) total += least(b)
  return letters.map(([i, p]) => { const b = bundle.get(key(lines[i])); total -= least(b); price[i] = p; total += least(b); return total })
}
// A connected map by chance: a tree first, then lines anywhere
function anyMap(r, islands, count, top) {
  const isles = r.shuffle(range(0, islands)), lines = range(1, islands).map((i) => r.shuffle([isles[i], isles[r.int(0, i - 1)]]))
  while (lines.length < count) { const a = r.int(0, islands - 1); lines.push([a, (a + r.int(1, islands - 1)) % islands]) }
  return r.shuffle(lines).map(([a, b]) => [a, b, r.int(1, top)])
}

export default {
  rank: 29029,
  title: 'Cheapest network while prices change',
  known: ['offline dynamic minimum spanning tree', 'contraction and reduction'],
  also: ['dynamic MST', 'minimum spanning tree with edge updates', 'mst queries offline', 'divide and conquer over time', "Kruskal's algorithm"],
  level: 'very hard',
  sections: ['shortest-paths', 'advanced-graphs'],
  parts: { 'offline-methods': 'many-questions-at-once' },
  tags: ['divide and conquer', 'spanning tree', 'offline queries', 'union-find', 'sorting'],
  topics: ['mst', 'dsu', 'divide-conquer'],
  about: 'Ferry lines join a group of islands, and letter after letter changes the price of one of them. What does the cheapest network cost now?',

  task: [
    'A group of islands, numbered from 0 to `islands − 1`, is served by ferry companies. `lines[i] = [a, b, price]` offers a line between the islands `a` and `b` for this price a year. The government books just as many lines as it needs, so that everybody can get from each island to every other one, perhaps over further islands. With all lines booked that is surely possible.',
    'Then letters come in, one after the other. `letters[j] = [i, price]` says that line `i` costs `price` from now on. All other prices stay as they are, and a later letter may change the same line once more.',
    'Return after each letter the lowest yearly cost with which all islands are connected.',
  ],
  call: {
    name: 'cheapestAfterEach',
    takes: {
      islands: { type: 'int', label: 'Islands', min: 2, max: 20000, most: 7 },
      lines: { type: 'int[][]', label: 'Lines: island, island, price', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 10 },
      letters: { type: 'int[][]', label: 'Letters: line, new price', min: 0, max: 1000000000, least: 1, upTo: 10000, most: 6 },
    },
    gives: 'long[]',
    valid({ islands, lines, letters }) {
      if (lines.some((l) => l.length !== 3)) return 'Lines: each one needs two islands and a price, such as [0, 2, 5].'
      const far = lines.find(([a, b]) => a >= islands || b >= islands)
      if (far) return `Lines: there is no island ${Math.max(far[0], far[1])}. The last one is ${islands - 1}.`
      if (lines.some(([a, b]) => a === b)) return 'Lines: no line leads back to the same island.'
      if (letters.some((l) => l.length !== 2)) return 'Letters: each one needs the number of a line and a price.'
      if (letters.some(([i]) => i >= lines.length)) return `Letters: the last line has the number ${lines.length - 1}.`
      if (lines.some((l) => l[2] < 1) || letters.some((l) => l[1] < 1)) return 'Each price is at least 1.'
      if (keep(islands, lines, range(0, lines.length)).length < islands - 1) return 'Lines: even with all of them some islands cannot be reached.'
    },
  },
  examples: [
    { in: { islands: 6, lines: [[0, 1, 7], [0, 3, 3], [3, 4, 8], [1, 3, 1], [1, 2, 5], [4, 1, 4], [4, 5, 9], [2, 5, 6]], letters: [[5, 11], [7, 2], [7, 4], [6, 2]] }, out: [23, 19, 21, 15], why: 'At first the best network costs 1 + 3 + 4 + 5 + 6 = 19. Line 5 goes up from 4 to 11, so line 2 takes its place for 8, and it is 23. Line 7 falls from 6 to 2, later it rises to 4. Last, line 6 costs 2, and line 2 is not needed any more: 1 + 3 + 5 + 4 + 2 = 15.' },
    { in: { islands: 2, lines: [[0, 1, 6], [1, 0, 8]], letters: [[1, 5], [1, 7]] }, out: [5, 6], why: 'Two lines join the same two islands, and the cheaper one is enough. First line 1 falls to 5. Then it goes up to 7, and line 0 is the better one again.' },
  ],
  limits: [
    { is: '2 to 20,000 islands and 1 to 100,000 lines', so: 'Building a network once is quick. But one build for each letter looks at a billion lines in all, and sorts them as well.' },
    { is: '1 to 10,000 letters', so: 'You know all of them from the start, and the answers may be worked out in any order.' },
    { is: 'Prices from 1 to 1,000,000,000', so: 'Up to 19,999 of them are added, so use 64 bits.' },
  ],
  hints: [
    'Most lines are never named in a letter. Their prices stand still for the whole time. Can you find some of them that belong to the cheapest network after every single letter, whatever the letters say?',
    'Pretend that the named lines are free of charge. A line with a fixed price that is needed even then is needed always. Now pretend that they cannot be had at any price. What can you say about a line that is not even needed then?',
    'Both tests take most of the map away, but only if few lines are named. So cut the list of letters in the middle: for each half some of the named lines stand still as well. How large is the map that is left for a single letter?',
  ],
  asks: {
    views: { sea: { type: 'graph', label: 'islands and lines, with the prices of today' }, letters: { type: 'row', label: 'letters: line and new price' }, answers: { type: 'row', label: 'lowest cost after each letter' } },
    *steps({ islands, lines, letters }) {
      const price = lines.map((l) => l[2]), first = network(islands, lines, price), answers = []
      yield { say: `Before the first letter the cheapest network costs ${words([...first].sort((i, j) => i - j).map((i) => price[i])).replaceAll(',', ' +').replace(' and', ' +')} = ${sum(first.map((i) => price[i]))}.`, sea: sea(islands, lines, price, { paths: { good: first } }), letters: post(lines, letters), answers: { cells: [] } }
      let before = first
      for (let j = 0; j < letters.length; j++) {
        const [i, now] = letters[j], was = price[i]
        price[i] = now
        const net = network(islands, lines, price), came = net.filter((x) => !before.includes(x)), went = before.filter((x) => !net.includes(x))
        answers.push(sum(net.map((x) => price[x])))
        yield { say: `Line ${nameOf(lines[i])} costs ${now} instead of ${was}. ${came.length ? `The best network now takes ${words(came.map((x) => nameOf(lines[x])))} instead of ${words(went.map((x) => nameOf(lines[x])))}.` : net.includes(i) ? 'The network stays the same, only its price changes.' : 'It is not in the best network anyway.'} Answer: ${answers[j]}.`, sea: sea(islands, lines, price, { paths: { good: net.filter((x) => x !== i), [net.includes(i) ? 'now' : 'bad']: [i] } }), letters: post(lines, letters, { now: [j], gone: range(0, j) }), answers: { cells: [...answers], tone: { now: [j] } } }
        before = net
      }
    },
  },
  hidden: [
    { name: 'One line, one letter', in: { islands: 2, lines: [[1, 0, 3]], letters: [[0, 9]] }, breaks: 'Leaving the old price in the sum. The line is the only one, so it is booked at any price.' },
    { name: 'A booked line gets dearer', in: { islands: 3, lines: [[2, 1, 2], [0, 1, 1], [2, 0, 4]], letters: [[1, 9]] }, breaks: 'Looking for an exchange only when something gets cheaper. The line for 9 has to make room for the one that costs 4.', catches: ['Looks only for lines that got cheaper', 'Keeps the first network for good'] },
    { name: 'Two letters, two lines', in: { islands: 2, lines: [[0, 1, 5], [1, 0, 6]], letters: [[0, 9], [1, 8]] }, breaks: 'Applying each letter to the prices of the beginning. At the second letter the first line still costs 9, so the answer is 8.', catches: ['Forgets the letters before'] },
    { name: 'Needed, but only for now', in: { islands: 2, lines: [[0, 1, 7], [1, 0, 8]], letters: [[1, 2]] }, breaks: 'Calling the line for 7 certain because nothing else with a fixed price joins the islands. The letter offers the other one for 2.', catches: ['Calls a line certain without freeing the open ones'] },
    { name: 'The open line gets dear', in: { islands: 2, lines: [[0, 1, 4], [0, 1, 3]], letters: [[1, 9]] }, breaks: 'Throwing out the line for 4 because a free line beside it makes it useless. The other line is not free, it costs 9.', catches: ['Throws out what free open lines replace'] },
    { name: 'No line keeps its price', in: { islands: 4, lines: [[0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 0, 3]], letters: [[3, 1], [0, 5], [2, 3], [1, 8]] }, breaks: 'Relying on at least one line with a fixed price. Each of the four is named, one of them even with the price it has already.' },
    { name: 'No line to spare', in: { islands: 4, lines: [[3, 1, 1000000000], [1, 0, 1000000000], [2, 0, 1000000000]], letters: [[1, 999999999], [0, 1]] }, breaks: 'A sum in 32 bits. Three lines for about a billion each are too much for it, and none of them can be left out.', catches: ['Adds up in 32 bits'] },
    { name: 'Two hundred letters', size: 2000, make: 'random', breaks: 'Any slip in the choice of certain and hopeless lines. 200 letters, 400 islands and 2,000 lines give it many chances.', catches: ['Calls a line certain without freeing the open ones', 'Throws out what free open lines replace'] },
    { name: 'Largest size, always the same line', size: 100000, make: (r, n) => { const islands = Math.max(2, Math.floor(n / 5)), it = r.int(0, n - 1); return { islands, lines: anyMap(r, islands, n, 1000000), letters: range(0, Math.max(1, Math.floor(n / 10))).map((j) => [it, j % 2 ? 1 + j : 1000000000 - j]) } }, want: oneLineOnly, breaks: 'Exchanging one line at a time. The same line is cheap and dear in turn, so it comes and goes 10,000 times.', catches: ['build-it-anew', 'mend-the-network'] },
    { name: 'Largest size, each one hits the network', size: 100000, make: bundles, want: cheapestBundles, breaks: 'Exchanging one line at a time. Each letter makes a booked line the dearest, so the islands are walked and all 100,000 lines searched.', catches: ['build-it-anew', 'mend-the-network'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Building the network anew after each of the 10,000 letters.', catches: ['build-it-anew', 'mend-the-network'] },
  ],
  random(r, size) {
    if (size) { const islands = Math.max(2, Math.floor(size / 5)); return { islands, lines: anyMap(r, islands, size, 1000000000), letters: r.list(Math.max(1, Math.floor(size / 10)), () => [r.int(0, size - 1), r.int(1, 1000000000)]) } }
    const islands = r.int(2, 6), count = r.int(islands - 1, 9), top = r.pick([4, 9, 20])
    return { islands, lines: anyMap(r, islands, count, top), letters: r.list(r.int(1, 6), () => [r.int(0, count - 1), r.int(1, top)]) }
  },
  worst(size) {
    const islands = Math.max(2, size >> 1)
    return { islands, lines: range(0, size).map((i) => [i % (islands - 1), (i % (islands - 1)) + 1, 1 + ((i * 7919) % 99991)]), letters: range(0, size).map((i) => [(i * 31) % size, 1 + ((i * 104729) % 99991)]) }
  },

  approaches: [
    {
      id: 'build-it-anew',
      name: 'Build the network anew after each letter',
      time: 'O(q · m log m)', space: 'O(n + m)', growth: false,
      cost: 'For each of q letters all m lines are sorted and gone through. With 10,000 letters and 100,000 lines that is a billion looks at a line, and the sorting comes on top.',
      idea: [
        'For fixed prices the cheapest network is found by going through the lines from cheap to dear. A line is booked if its two islands are not connected yet, otherwise it would only close a ring.',
        'After each letter write down the new price, sort again and build once more from the beginning.',
      ],
      right: 'When a line is booked, it is the cheapest way out of the group of islands on one side of it. Some line has to lead out of this group, and no other one could do it for less. So each booked line belongs to a network of lowest cost.',
      use: 'For a handful of letters. And as a part of everything that follows.',
      views: { sea: { type: 'graph', label: 'the network that is booked' }, letters: { type: 'row', label: 'letters: line and new price' }, answers: { type: 'row', label: 'answers' } },
      *steps({ islands, lines, letters }) {
        const price = lines.map((l) => l[2]), answers = []
        yield { at: 'begin', say: 'Keep a list of the prices. Each letter changes one of them.', vars: {}, sea: sea(islands, lines, price), letters: post(lines, letters), answers: { cells: [] } }
        for (let j = 0; j < letters.length; j++) {
          const [i, now] = letters[j]
          price[i] = now
          const net = network(islands, lines, price)
          answers.push(sum(net.map((x) => price[x])))
          yield { at: ['change', 'sort', 'book', 'note'], say: `${nameOf(lines[i])} costs ${now}. From cheap to dear, ${words(net.map((x) => nameOf(lines[x])))} ${net.length === 1 ? 'is' : 'are'} booked: ${net.length > 1 ? `${net.map((x) => price[x]).join(' + ')} = ` : ''}${answers[j]}.`, vars: { i, now }, sea: sea(islands, lines, price, { paths: { good: net } }), letters: post(lines, letters, { now: [j], gone: range(0, j) }), answers: { cells: [...answers], tone: { now: [j] } } }
        }
        yield { at: 'end', say: `${letters.length === 1 ? 'One network was' : `${letters.length} networks were`} built, each from nothing.`, vars: {}, sea: sea(islands, lines, price), letters: post(lines, letters), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def cheapest_after_each(islands, lines, letters):
    price, answers = [line[2] for line in lines], []  #@ begin
    for i, now in letters:
        price[i] = now                                #@ change
        top, total = list(range(islands)), 0          #@ sort
        for k in sorted(range(len(lines)), key=price.__getitem__):  #@ sort
            a, b = lines[k][0], lines[k][1]           #@ book
            while top[a] != a:                        #@ book
                top[a] = a = top[top[a]]
            while top[b] != b:                        #@ book
                top[b] = b = top[top[b]]
            if a != b:                                #@ book
                top[a] = b                            #@ book
                total += price[k]                     #@ book
        answers.append(total)                         #@ note
    return answers                                    #@ end
`,
        js: `
function cheapestAfterEach(islands, lines, letters) {
  const price = lines.map((line) => line[2]), answers = [];  //@ begin
  const order = lines.map((_, k) => k);               //@ begin
  for (const [i, now] of letters) {
    price[i] = now;                                   //@ change
    order.sort((j, k) => price[j] - price[k]);        //@ sort
    const top = Array.from({ length: islands }, (_, x) => x);  //@ sort
    const find = (x) => {
      while (top[x] !== x) x = top[x] = top[top[x]];
      return x;
    };
    let total = 0;                                    //@ sort
    for (const k of order) {                          //@ book
      const a = find(lines[k][0]), b = find(lines[k][1]);  //@ book
      if (a === b) continue;                          //@ book
      top[a] = b;                                     //@ book
      total += price[k];                              //@ book
    }
    answers.push(total);                              //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int find(int[] top, int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  }

  static long[] cheapestAfterEach(int islands, int[][] lines, int[][] letters) {
    int[] price = new int[lines.length], top = new int[islands];  //@ begin
    Integer[] order = new Integer[lines.length];      //@ begin
    for (int k = 0; k < lines.length; k++) {          //@ begin
      price[k] = lines[k][2];                         //@ begin
      order[k] = k;                                   //@ begin
    }
    long[] answers = new long[letters.length];        //@ begin
    for (int j = 0; j < letters.length; j++) {
      int i = letters[j][0], now = letters[j][1];     //@ change
      price[i] = now;                                 //@ change
      Arrays.sort(order, (k, l) -> price[k] - price[l]);  //@ sort
      for (int x = 0; x < islands; x++) top[x] = x;   //@ sort
      for (int k : order) {                           //@ book
        int a = find(top, lines[k][0]), b = find(top, lines[k][1]);  //@ book
        if (a == b) continue;                         //@ book
        top[a] = b;                                   //@ book
        answers[j] += price[k];                       //@ note
      }
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> cheapestAfterEach(int islands, const vector<vector<int>>& lines,
                                    const vector<vector<int>>& letters) {
  vector<int> price, order(lines.size()), top(islands);  //@ begin
  for (const auto& line : lines) price.push_back(line[2]);  //@ begin
  iota(order.begin(), order.end(), 0);                //@ begin
  vector<long long> answers;                          //@ begin
  auto find = [&](int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  };
  for (const auto& letter : letters) {
    int i = letter[0], now = letter[1];               //@ change
    price[i] = now;                                   //@ change
    sort(order.begin(), order.end(), [&](int j, int k) { return price[j] < price[k]; });  //@ sort
    iota(top.begin(), top.end(), 0);                  //@ sort
    long long total = 0;                              //@ sort
    for (int k : order) {                             //@ book
      int a = find(lines[k][0]), b = find(lines[k][1]);  //@ book
      if (a == b) continue;                           //@ book
      top[a] = b;                                     //@ book
      total += price[k];                              //@ book
    }
    answers.push_back(total);                         //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'mend-the-network',
      name: 'Exchange one line at a time',
      time: 'O(m log m + q · (n + m))', space: 'O(n + m)', growth: false,
      cost: 'If a booked line gets dearer, a walk visits up to n islands and then all m lines are looked at for a replacement. With 10,000 such letters, 20,000 islands and 100,000 lines that is over a billion steps, all over the memory.',
      idea: [
        'Build the network once and keep it. A letter changes one price, so at most one line has to be exchanged.',
        'A booked line gets dearer: take it out. The islands fall into two parts, and the cheapest line between them goes in. That may be the same line again.',
        'A line that is not booked gets cheaper: together with the network it closes a ring. The dearest line of this ring goes out. In the other two cases nothing is exchanged.',
      ],
      right: 'A network is cheapest exactly if no single exchange makes it cheaper. If only one price changes, only exchanges with this line can have become worth it, and both cases pick the best of them. All other lines still stand where no exchange helps.',
      use: 'When the letters are not known beforehand, or when most of them leave the network as it is.',
      views: { sea: { type: 'graph', label: 'the network, and the line that changes' }, letters: { type: 'row', label: 'letters: line and new price' }, answers: { type: 'row', label: 'answers' } },
      *steps({ islands, lines, letters }) {
        const price = lines.map((l) => l[2]), answers = []
        let net = network(islands, lines, price), total = sum(net.map((i) => price[i]))
        yield { at: 'first', say: `Build the first network, from cheap to dear. It costs ${total}.`, vars: { total }, sea: sea(islands, lines, price, { paths: { good: net } }), letters: post(lines, letters), answers: { cells: [] } }
        for (let j = 0; j < letters.length; j++) {
          const [i, now] = letters[j], was = price[i], booked = net.includes(i), line = nameOf(lines[i]), others = net.filter((x) => x !== i)
          price[i] = now
          let say, best = i, at = [], towns = [], paths
          if (booked && now > was) {
            towns = townsOf(islands, lines, others)
            const side = towns.find((t) => t.includes(lines[i][0]))
            best = range(0, lines.length).filter((k) => side.includes(lines[k][0]) !== side.includes(lines[k][1])).reduce((m, k) => (price[k] < price[m] ? k : m), i)
            say = `${line} is booked and now costs ${now}. Without it there are two parts. ${best === i ? 'It is still the cheapest line between them and stays.' : `The cheapest line between them is ${nameOf(lines[best])} with ${price[best]}, so that one goes in.`}`
            at = ['change', 'cut', ...(best === i ? [] : ['swap'])]
            paths = best === i ? { good: others, now: [i] } : { good: others, now: [best], bad: [i] }
          } else if (!booked && now < was) {
            const ring = others.filter((x) => keep(islands, lines, [...others.filter((y) => y !== x), i]).length === islands - 1)
            best = ring.reduce((m, k) => (price[k] > price[m] ? k : m), i)
            say = `${line} now costs ${now} and would close a ring with ${words(ring.map((x) => nameOf(lines[x])))}. ${best === i ? 'None of them is dearer, so it stays out.' : `The dearest line of the ring is ${nameOf(lines[best])} with ${price[best]}, and that one goes out.`}`
            at = ['change', 'ring', ...(best === i ? [] : ['swap'])]
            paths = best === i ? { good: others, bad: [i] } : { good: others.filter((x) => x !== best), now: [i], bad: [best] }
          } else {
            say = booked ? `${line} is booked and ${now < was ? 'gets cheaper' : 'costs the same as before'}. It stays where it is.` : `${line} is not booked and ${now > was ? 'gets dearer' : 'costs the same as before'}. Nobody misses it.`
            at = ['change']
            paths = booked ? { good: others, now: [i] } : { good: net, bad: [i] }
          }
          if (best !== i) net = booked ? [...others, best] : [...others.filter((x) => x !== best), i]
          total = sum(net.map((x) => price[x]))
          answers.push(total)
          yield { at: [...at, 'note'], say: `${say} Cost: ${total}.`, vars: { i, now, total }, sea: sea(islands, lines, price, { paths, towns }), letters: post(lines, letters, { now: [j], gone: range(0, j) }), answers: { cells: [...answers], tone: { now: [j] } } }
        }
        yield { at: 'end', say: 'The network was built once and mended after that.', vars: {}, sea: sea(islands, lines, price, { paths: { good: net } }), letters: post(lines, letters), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def cheapest_after_each(islands, lines, letters):
    price, used = [line[2] for line in lines], [False] * len(lines)
    near, answers, total = [[] for _ in range(islands)], [], 0

    def switch(k):
        used[k] = not used[k]
        for x in lines[k][:2]:
            if used[k]:
                near[x].append(k)
            else:
                near[x].remove(k)
        return price[k] if used[k] else -price[k]

    def walk(start, cut):
        via, way = [-1] * islands, [start]
        via[start] = cut
        for x in way:
            for k in near[x]:
                y = lines[k][1] if lines[k][0] == x else lines[k][0]
                if k != cut and via[y] < 0:
                    via[y] = k
                    way.append(y)
        return via

    top = list(range(islands))                        #@ first
    for k in sorted(range(len(lines)), key=price.__getitem__):  #@ first
        a, b = lines[k][0], lines[k][1]               #@ first
        while top[a] != a:                            #@ first
            top[a] = a = top[top[a]]
        while top[b] != b:                            #@ first
            top[b] = b = top[top[b]]
        if a != b:                                    #@ first
            top[a] = b                                #@ first
            total += switch(k)                        #@ first
    for i, now in letters:
        was, price[i], best = price[i], now, i        #@ change
        if used[i]:                                   #@ change
            total += now - was
        if used[i] and now > was:                     #@ change
            via = walk(lines[i][0], i)                #@ cut
            for k, (x, y, _) in enumerate(lines):     #@ cut
                if (via[x] < 0) != (via[y] < 0) and price[k] < price[best]:  #@ cut
                    best = k
        elif not used[i] and now < was:
            via, x = walk(lines[i][0], i), lines[i][1]  #@ ring
            while x != lines[i][0]:                   #@ ring
                k = via[x]                            #@ ring
                if price[k] > price[best]:            #@ ring
                    best = k
                x = lines[k][1] if lines[k][0] == x else lines[k][0]  #@ ring
        if best != i:
            total += switch(i) + switch(best)         #@ swap
        answers.append(total)                         #@ note
    return answers                                    #@ end
`,
        js: `
function cheapestAfterEach(islands, lines, letters) {
  const price = lines.map((line) => line[2]), used = lines.map(() => false), answers = [];
  const near = Array.from({ length: islands }, () => []);
  let total = 0;
  const toggle = (k) => {
    used[k] = !used[k];
    total += used[k] ? price[k] : -price[k];
    for (const x of [lines[k][0], lines[k][1]]) {
      if (used[k]) near[x].push(k);
      else near[x].splice(near[x].indexOf(k), 1);
    }
  };
  const walk = (start, cut) => {
    const via = new Array(islands).fill(-1), way = [start];
    via[start] = cut;
    for (const x of way) {
      for (const k of near[x]) {
        const y = lines[k][0] === x ? lines[k][1] : lines[k][0];
        if (k === cut || via[y] >= 0) continue;
        via[y] = k;
        way.push(y);
      }
    }
    return via;
  };
  const top = near.map((_, x) => x);                  //@ first
  const find = (x) => {
    while (top[x] !== x) x = top[x] = top[top[x]];
    return x;
  };
  const order = lines.map((_, k) => k).sort((j, k) => price[j] - price[k]);  //@ first
  for (const k of order) {                            //@ first
    const a = find(lines[k][0]), b = find(lines[k][1]);  //@ first
    if (a === b) continue;                            //@ first
    top[a] = b;                                       //@ first
    toggle(k);                                        //@ first
  }
  for (const [i, now] of letters) {
    const was = price[i], [a, b] = lines[i];          //@ change
    let best = i;                                     //@ change
    price[i] = now;                                   //@ change
    if (used[i]) total += now - was;                  //@ change
    if (used[i] && now > was) {
      const via = walk(a, i);                         //@ cut
      for (let k = 0; k < lines.length; k++) {        //@ cut
        const apart = (via[lines[k][0]] < 0) !== (via[lines[k][1]] < 0);  //@ cut
        if (apart && price[k] < price[best]) best = k;  //@ cut
      }
    } else if (!used[i] && now < was) {
      const via = walk(a, i);                         //@ ring
      for (let x = b; x !== a;) {                     //@ ring
        const k = via[x];                             //@ ring
        if (price[k] > price[best]) best = k;         //@ ring
        x = lines[k][0] === x ? lines[k][1] : lines[k][0];  //@ ring
      }
    }
    if (best !== i) {
      toggle(i);                                      //@ swap
      toggle(best);                                   //@ swap
    }
    answers.push(total);                              //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] lines;
  static int[] price;
  static boolean[] used;
  static List<List<Integer>> near;
  static long total;

  static int find(int[] top, int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  }

  static void toggle(int k) {
    used[k] = !used[k];
    total += used[k] ? price[k] : -price[k];
    for (int x : new int[] {lines[k][0], lines[k][1]}) {
      if (used[k]) near.get(x).add(k);
      else near.get(x).remove(Integer.valueOf(k));
    }
  }

  static int[] walk(int start, int cut) {
    int[] via = new int[near.size()], way = new int[near.size()];
    Arrays.fill(via, -1);
    via[start] = cut;
    way[0] = start;
    for (int at = 0, size = 1; at < size; at++) {
      for (int k : near.get(way[at])) {
        int y = lines[k][0] == way[at] ? lines[k][1] : lines[k][0];
        if (k == cut || via[y] >= 0) continue;
        via[y] = k;
        way[size++] = y;
      }
    }
    return via;
  }

  static long[] cheapestAfterEach(int islands, int[][] offers, int[][] letters) {
    lines = offers;
    price = new int[lines.length];
    used = new boolean[lines.length];
    near = new ArrayList<>();
    total = 0;
    Integer[] order = new Integer[lines.length];
    for (int k = 0; k < lines.length; k++) {
      price[k] = lines[k][2];
      order[k] = k;
    }
    int[] top = new int[islands];                     //@ first
    Arrays.setAll(top, x -> x);                       //@ first
    for (int x = 0; x < islands; x++) near.add(new ArrayList<>());  //@ first
    Arrays.sort(order, (j, k) -> price[j] - price[k]);  //@ first
    for (int k : order) {                             //@ first
      int a = find(top, lines[k][0]), b = find(top, lines[k][1]);  //@ first
      if (a == b) continue;                           //@ first
      top[a] = b;                                     //@ first
      toggle(k);                                      //@ first
    }
    long[] answers = new long[letters.length];
    for (int j = 0; j < letters.length; j++) {
      int i = letters[j][0], now = letters[j][1], was = price[i], best = i;  //@ change
      int a = lines[i][0], b = lines[i][1];           //@ change
      price[i] = now;                                 //@ change
      if (used[i]) total += now - was;                //@ change
      if (used[i] && now > was) {
        int[] via = walk(a, i);                       //@ cut
        for (int k = 0; k < lines.length; k++) {      //@ cut
          boolean apart = (via[lines[k][0]] < 0) != (via[lines[k][1]] < 0);  //@ cut
          if (apart && price[k] < price[best]) best = k;  //@ cut
        }
      } else if (!used[i] && now < was) {
        int[] via = walk(a, i);                       //@ ring
        for (int x = b; x != a;) {                    //@ ring
          int k = via[x];                             //@ ring
          if (price[k] > price[best]) best = k;       //@ ring
          x = lines[k][0] == x ? lines[k][1] : lines[k][0];  //@ ring
        }
      }
      if (best != i) {
        toggle(i);                                    //@ swap
        toggle(best);                                 //@ swap
      }
      answers[j] = total;                             //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> cheapestAfterEach(int islands, const vector<vector<int>>& lines,
                                    const vector<vector<int>>& letters) {
  int m = lines.size();
  vector<int> price(m), order(m), top(islands);
  vector<char> used(m);
  vector<vector<int>> near(islands);
  vector<long long> answers;
  long long total = 0;
  auto find = [&](int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  };
  auto toggle = [&](int k) {
    used[k] = !used[k];
    total += used[k] ? price[k] : -price[k];
    for (int x : {lines[k][0], lines[k][1]}) {
      if (used[k]) near[x].push_back(k);
      else near[x].erase(std::find(near[x].begin(), near[x].end(), k));
    }
  };
  auto walk = [&](int start, int cut) {
    vector<int> via(islands, -1), way{start};
    via[start] = cut;
    for (int at = 0; at < (int)way.size(); at++) {
      for (int k : near[way[at]]) {
        int y = lines[k][0] == way[at] ? lines[k][1] : lines[k][0];
        if (k == cut || via[y] >= 0) continue;
        via[y] = k;
        way.push_back(y);
      }
    }
    return via;
  };
  for (int k = 0; k < m; k++) price[k] = lines[k][2];
  iota(top.begin(), top.end(), 0);                    //@ first
  iota(order.begin(), order.end(), 0);                //@ first
  sort(order.begin(), order.end(), [&](int j, int k) { return price[j] < price[k]; });  //@ first
  for (int k : order) {                               //@ first
    int a = find(lines[k][0]), b = find(lines[k][1]); //@ first
    if (a == b) continue;                             //@ first
    top[a] = b;                                       //@ first
    toggle(k);                                        //@ first
  }
  for (const auto& letter : letters) {
    int i = letter[0], now = letter[1], was = price[i], best = i;  //@ change
    int a = lines[i][0], b = lines[i][1];             //@ change
    price[i] = now;                                   //@ change
    if (used[i]) total += now - was;                  //@ change
    if (used[i] && now > was) {
      vector<int> via = walk(a, i);                   //@ cut
      for (int k = 0; k < m; k++) {                   //@ cut
        bool apart = (via[lines[k][0]] < 0) != (via[lines[k][1]] < 0);  //@ cut
        if (apart && price[k] < price[best]) best = k;  //@ cut
      }
    } else if (!used[i] && now < was) {
      vector<int> via = walk(a, i);                   //@ ring
      for (int x = b; x != a;) {                      //@ ring
        int k = via[x];                               //@ ring
        if (price[k] > price[best]) best = k;         //@ ring
        x = lines[k][0] == x ? lines[k][1] : lines[k][0];  //@ ring
      }
    }
    if (best != i) {
      toggle(i);                                      //@ swap
      toggle(best);                                   //@ swap
    }
    answers.push_back(total);                         //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'shrink-the-map-while-halving',
      name: 'Halve the letters and shrink the map',
      time: 'O(m log m + q log² q)', space: 'O(n + m)', growth: false,
      cost: 'The first look at all m lines sorts them. After that a part with k letters works on a map of at most k + 1 towns and about 3k lines, so each of the log q levels costs about q steps and a little sorting.',
      idea: [
        'Take a part of the letters, at first all of them. The lines they name are open, all others have a fixed price during this part.',
        'Pretend that the open lines are free. Whatever fixed line is needed even then is needed after every letter of the part. Pay for it once, and melt its two islands into one town. Now pretend that the open lines do not exist. A fixed line that is not needed even then is never needed in this part. Throw it out.',
        'With k open lines at most k + 1 towns and k fixed lines are left. Cut the part in the middle. In each half some open lines are not named any more, so they get the price they have at that moment and become fixed. Then shrink again.',
        'For a single letter at most two towns are left, with one fixed line between them. Take this one or the line of the letter, whichever is cheaper.',
      ],
      right: 'A line stays out of the cheapest network exactly if its ends are connected by cheaper ones. Free open lines are the best help others can get: who is still needed then is needed at every price. Without open lines there is the least help: who is not needed then has enough cheaper fixed lines round it, and these are there at every moment of the part.',
      use: 'When all changes are known beforehand and there are many of them. The same plan, first shrink and then halve the time, helps with other questions about a graph that changes.',
      views: { sea: { type: 'graph', label: 'certain lines green, open ones with ?' }, letters: { type: 'row', label: 'letters, and the part that is looked at' }, answers: { type: 'row', label: 'answers' } },
      *steps({ islands, lines, letters }) {
        const price = lines.map((l) => l[2]), answers = letters.map(() => null), all = range(0, lines.length), L = (ids) => words(ids.map((i) => nameOf(lines[i])))
        const shown = () => ({ cells: answers.filter((a) => a !== null) }), part = (low, high) => (high - low === letters.length ? 'All letters' : high - low === 1 ? `Letter ${low}` : `Letters ${low} to ${high - 1}`)
        function* split(low, high, sure, fixed, open, paid) {
          const certain = keep(islands, lines, fixed, [...sure, ...open]), now = [...sure, ...certain], left = fixed.filter((i) => !certain.includes(i)), needed = keep(islands, lines, left, now), hopeless = left.filter((i) => !needed.includes(i)), gone = all.filter((i) => ![...now, ...needed, ...open].includes(i))
          paid += sum(certain.map((i) => price[i]))
          const towns = townsOf(islands, lines, now), span = [low, high - 1]
          if (high - low === 1) {
            const [i, p] = letters[low], open2 = townsOf(islands, lines, [...now, i]).length < towns.length, other = needed[0]
            price[i] = p
            if (open2) paid += other === undefined ? p : Math.min(p, price[other])
            answers[low] = paid
            const first = certain.length ? `${L(certain)} ${certain.length === 1 ? 'is' : 'are'} certain. ` : ''
            const say = !open2 ? `${first}Only one town is left, so ${nameOf(lines[i])} is not needed at any price.` : other === undefined ? `${first}Two towns are left, and only ${nameOf(lines[i])} joins them, for ${p}.` : `${first}Two towns are left. ${nameOf(lines[i])} joins them for ${p}, the best fixed line ${nameOf(lines[other])} for ${price[other]}. Take ${p < price[other] ? nameOf(lines[i]) : p === price[other] ? 'either' : nameOf(lines[other])}.`
            const took = !open2 ? [] : other === undefined || p <= price[other] ? [i] : [other]
            yield { at: ['certain', 'hopeless', 'letter', ...(open2 ? ['take'] : []), 'note'], say: `Letter ${low}: ${say} Cost: ${paid}.`, vars: { low, high, paid }, sea: sea(islands, lines, price, { paths: { good: now, ...(took.length ? { now: took } : {}), bad: [i, ...(other === undefined ? [] : [other])].filter((x) => !took.includes(x)) }, towns, out: gone }), letters: post(lines, letters, { now: [low] }, span), answers: { ...shown(), tone: { now: [low] } } }
            return
          }
          yield { at: 'certain', say: `${part(low, high)}: ${L(open)} ${open.length === 1 ? 'is' : 'are'} open. ${certain.length ? `If ${open.length === 1 ? 'it were' : 'they were'} free, ${L(certain)} would still be needed. That is certain: pay ${sum(certain.map((i) => price[i]))} and melt the islands.` : `If ${open.length === 1 ? 'it were' : 'they were'} free, no more fixed line would be needed. Nothing new is certain.`}`, vars: { low, high, paid }, sea: sea(islands, lines, price, { paths: { good: now, now: open }, towns, open, out: all.filter((i) => ![...now, ...left, ...open].includes(i)) }), letters: post(lines, letters, {}, span), answers: shown() }
          yield { at: ['hopeless', 'halve'], say: `Without the open lines ${hopeless.length ? `${L(hopeless)} would not be needed even then, so throw ${hopeless.length === 1 ? 'it' : 'them'} out.` : 'every other line would be needed, so none can go.'} ${needed.length ? `${L(needed)} may still matter.` : 'No fixed line is left to choose.'} Halve the letters.`, vars: { low, high, paid }, sea: sea(islands, lines, price, { paths: { good: now, now: open, ...(needed.length ? { pair: needed } : {}) }, towns, open, out: gone }), letters: post(lines, letters, {}, span), answers: shown() }
          const mid = (low + high) >> 1
          for (const [start, stop] of [[low, mid], [mid, high]]) {
            const named = new Set(letters.slice(start, stop).map((l) => l[0]))
            yield* split(start, stop, now, cheapFirst([...needed, ...open.filter((i) => !named.has(i))], price), open.filter((i) => named.has(i)), paid)
          }
        }
        const named = [...new Set(letters.map((l) => l[0]))]
        yield { at: 'begin', say: `The letters name ${L(named)}. All other lines keep their price the whole time, so sort them once.`, vars: {}, sea: sea(islands, lines, price, { paths: { now: named } }), letters: post(lines, letters), answers: { cells: [] } }
        yield* split(0, letters.length, [], cheapFirst(all.filter((i) => !named.includes(i)), price), named, 0)
        yield { at: 'end', say: 'Every letter has its answer, and the map was large only once.', vars: {}, sea: sea(islands, lines, price), letters: post(lines, letters), answers: { ...shown(), tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def cheapest_after_each(islands, lines, letters):
    price, answers = [line[2] for line in lines], []  #@ begin

    def melt(count, ends):
        top = list(range(count))
        for _, a, b in ends:
            while top[a] != a:
                top[a] = a = top[top[a]]
            while top[b] != b:
                top[b] = b = top[top[b]]
            top[a] = b
        return top

    def pick(top, fixed):
        taken, left = [], []
        for line in fixed:
            _, a, b = line
            while top[a] != a:
                top[a] = a = top[top[a]]
            while top[b] != b:
                top[b] = b = top[top[b]]
            (left if a == b else taken).append(line)
            top[a] = b
        return taken, left

    def split(low, high, count, fixed, still_open, paid):
        sure, left = pick(melt(count, still_open), fixed)  #@ certain
        paid += sum(line[0] for line in sure)         #@ certain
        top, name, towns = melt(count, sure), [-1] * count, 0  #@ certain
        for x in range(count):                        #@ certain
            t = x
            while top[t] != t:
                t = top[t]
            if name[t] < 0:                           #@ certain
                name[t] = towns
                towns += 1
            name[x] = name[t]                         #@ certain
        left = [(p, name[a], name[b]) for p, a, b in left]  #@ hopeless
        needed, _ = pick(list(range(towns)), left)    #@ hopeless
        ends = [(i, name[a], name[b]) for i, a, b in still_open]  #@ hopeless
        if high - low == 1:
            i, now = letters[low]                     #@ letter
            price[i] = now                            #@ letter
            _, a, b = ends[0]                         #@ letter
            if a != b:                                #@ letter
                paid += min(now, needed[0][0]) if needed else now  #@ take
            answers.append(paid)                      #@ note
            return
        mid = (low + high) // 2                       #@ halve
        for start, stop in ((low, mid), (mid, high)): #@ halve
            named = {i for i, _ in letters[start:stop]}
            later = [end for end in ends if end[0] in named]
            settled = [(price[i], a, b) for i, a, b in ends if i not in named]
            split(start, stop, towns, sorted(needed + settled), later, paid)

    named = {i for i, _ in letters}                   #@ begin
    fixed = sorted((p, a, b) for i, (a, b, p) in enumerate(lines) if i not in named)  #@ begin
    still_open = [(i, lines[i][0], lines[i][1]) for i in named]  #@ begin
    split(0, len(letters), islands, fixed, still_open, 0)
    return answers                                    #@ end
`,
        js: `
function cheapestAfterEach(islands, lines, letters) {
  const price = lines.map((line) => line[2]), answers = [];  //@ begin
  const find = (top, x) => {
    while (top[x] !== x) x = top[x] = top[top[x]];
    return x;
  };
  const melt = (count, ends) => {
    const top = Array.from({ length: count }, (_, x) => x);
    for (const [, a, b] of ends) top[find(top, a)] = find(top, b);
    return top;
  };
  const pick = (top, fixed) => {
    const taken = [], left = [];
    for (const line of fixed) {
      const a = find(top, line[1]), b = find(top, line[2]);
      (a === b ? left : taken).push(line);
      top[a] = b;
    }
    return [taken, left];
  };
  const split = (low, high, count, fixed, open, paid) => {
    const [sure, left] = pick(melt(count, open), fixed);  //@ certain
    for (const line of sure) paid += line[0];         //@ certain
    const top = melt(count, sure), name = new Array(count).fill(-1);  //@ certain
    let towns = 0;                                    //@ certain
    for (let x = 0; x < count; x++) {                 //@ certain
      const t = find(top, x);                         //@ certain
      if (name[t] < 0) name[t] = towns++;             //@ certain
      name[x] = name[t];                              //@ certain
    }
    const renamed = (list) => list.map(([x, a, b]) => [x, name[a], name[b]]);
    const [needed] = pick(melt(towns, []), renamed(left));  //@ hopeless
    const ends = renamed(open);                       //@ hopeless
    if (high - low === 1) {
      const [i, now] = letters[low], [, a, b] = ends[0];  //@ letter
      price[i] = now;                                 //@ letter
      if (a !== b) paid += needed.length ? Math.min(now, needed[0][0]) : now;  //@ take
      answers.push(paid);                             //@ note
      return;
    }
    const mid = (low + high) >> 1;                    //@ halve
    for (const [start, stop] of [[low, mid], [mid, high]]) {  //@ halve
      const named = new Set(letters.slice(start, stop).map((letter) => letter[0]));
      const later = ends.filter(([i]) => named.has(i));
      const all = [...needed];
      for (const [i, a, b] of ends) if (!named.has(i)) all.push([price[i], a, b]);
      all.sort((x, y) => x[0] - y[0]);
      split(start, stop, towns, all, later, paid);
    }
  };
  const named = new Set(letters.map((letter) => letter[0]));  //@ begin
  const fixed = [], open = [];                        //@ begin
  lines.forEach(([a, b, p], i) => {                   //@ begin
    if (named.has(i)) open.push([i, a, b]);           //@ begin
    else fixed.push([p, a, b]);                       //@ begin
  });
  fixed.sort((x, y) => x[0] - y[0]);                  //@ begin
  split(0, letters.length, islands, fixed, open, 0);
  return answers;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] price;
  static int[][] letters;
  static long[] answers;

  static int find(int[] top, int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  }

  static int[] melt(int count, List<int[]> ends) {
    int[] top = new int[count];
    for (int x = 0; x < count; x++) top[x] = x;
    for (int[] end : ends) top[find(top, end[1])] = find(top, end[2]);
    return top;
  }

  static void pick(int[] top, List<int[]> fixed, List<int[]> taken, List<int[]> left) {
    for (int[] line : fixed) {
      int a = find(top, line[1]), b = find(top, line[2]);
      (a == b ? left : taken).add(line);
      top[a] = b;
    }
  }

  static List<int[]> renamed(List<int[]> list, int[] name) {
    List<int[]> out = new ArrayList<>();
    for (int[] x : list) out.add(new int[] {x[0], name[x[1]], name[x[2]]});
    return out;
  }

  static void split(int low, int high, int count, List<int[]> fixed, List<int[]> open,
                    long paid) {
    List<int[]> sure = new ArrayList<>(), left = new ArrayList<>();  //@ certain
    pick(melt(count, open), fixed, sure, left);       //@ certain
    for (int[] line : sure) paid += line[0];          //@ certain
    int[] top = melt(count, sure), name = new int[count];  //@ certain
    int towns = 0;                                    //@ certain
    Arrays.fill(name, -1);                            //@ certain
    for (int x = 0; x < count; x++) {                 //@ certain
      int t = find(top, x);                           //@ certain
      if (name[t] < 0) name[t] = towns++;             //@ certain
      name[x] = name[t];                              //@ certain
    }
    List<int[]> needed = new ArrayList<>();           //@ hopeless
    pick(melt(towns, List.of()), renamed(left, name), needed, new ArrayList<>());  //@ hopeless
    List<int[]> ends = renamed(open, name);           //@ hopeless
    if (high - low == 1) {
      int i = letters[low][0], now = letters[low][1]; //@ letter
      int a = ends.get(0)[1], b = ends.get(0)[2];     //@ letter
      price[i] = now;                                 //@ letter
      if (a != b) paid += needed.isEmpty() ? now : Math.min(now, needed.get(0)[0]);  //@ take
      answers[low] = paid;                            //@ note
      return;
    }
    int mid = (low + high) / 2;                       //@ halve
    for (int[] half : new int[][] {{low, mid}, {mid, high}}) {  //@ halve
      Set<Integer> named = new HashSet<>();
      for (int j = half[0]; j < half[1]; j++) named.add(letters[j][0]);
      List<int[]> all = new ArrayList<>(needed), later = new ArrayList<>();
      for (int[] end : ends) {
        if (named.contains(end[0])) later.add(end);
        else all.add(new int[] {price[end[0]], end[1], end[2]});
      }
      all.sort((x, y) -> x[0] - y[0]);
      split(half[0], half[1], towns, all, later, paid);
    }
  }

  static long[] cheapestAfterEach(int islands, int[][] lines, int[][] news) {
    letters = news;                                   //@ begin
    answers = new long[letters.length];               //@ begin
    price = new int[lines.length];                    //@ begin
    Set<Integer> named = new HashSet<>();             //@ begin
    for (int[] letter : letters) named.add(letter[0]);  //@ begin
    List<int[]> fixed = new ArrayList<>(), open = new ArrayList<>();  //@ begin
    for (int i = 0; i < lines.length; i++) {          //@ begin
      int a = lines[i][0], b = lines[i][1];           //@ begin
      price[i] = lines[i][2];                         //@ begin
      if (named.contains(i)) open.add(new int[] {i, a, b});  //@ begin
      else fixed.add(new int[] {price[i], a, b});     //@ begin
    }
    fixed.sort((x, y) -> x[0] - y[0]);                //@ begin
    split(0, letters.length, islands, fixed, open, 0);
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <numeric>
#include <unordered_set>
#include <vector>
using namespace std;

using Ends = vector<array<int, 3>>;

struct Ferries {
  vector<vector<int>> letters;
  vector<int> price;
  vector<long long> answers;

  int find(vector<int>& top, int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  }

  vector<int> melt(int count, const Ends& ends) {
    vector<int> top(count);
    iota(top.begin(), top.end(), 0);
    for (auto [x, a, b] : ends) top[find(top, a)] = find(top, b);
    return top;
  }

  void pick(vector<int> top, const Ends& fixed, Ends& taken, Ends& left) {
    for (const auto& line : fixed) {
      int a = find(top, line[1]), b = find(top, line[2]);
      (a == b ? left : taken).push_back(line);
      top[a] = b;
    }
  }

  void split(int low, int high, int count, const Ends& fixed, Ends open, long long paid) {
    Ends sure, left, needed, out;                     //@ certain
    pick(melt(count, open), fixed, sure, left);       //@ certain
    for (const auto& line : sure) paid += line[0];    //@ certain
    vector<int> top = melt(count, sure), name(count, -1);  //@ certain
    int towns = 0;                                    //@ certain
    for (int x = 0; x < count; x++) {                 //@ certain
      int t = find(top, x);                           //@ certain
      if (name[t] < 0) name[t] = towns++;             //@ certain
      name[x] = name[t];                              //@ certain
    }
    for (auto& [x, a, b] : left) a = name[a], b = name[b];  //@ hopeless
    for (auto& [x, a, b] : open) a = name[a], b = name[b];  //@ hopeless
    pick(melt(towns, {}), left, needed, out);         //@ hopeless
    if (high - low == 1) {
      int i = letters[low][0], now = letters[low][1]; //@ letter
      price[i] = now;                                 //@ letter
      if (open[0][1] != open[0][2]) paid += needed.empty() ? now : min(now, needed[0][0]);  //@ take
      answers.push_back(paid);                        //@ note
      return;
    }
    int mid = (low + high) / 2;                       //@ halve
    for (auto [start, stop] : {pair{low, mid}, pair{mid, high}}) {  //@ halve
      unordered_set<int> named;
      for (int j = start; j < stop; j++) named.insert(letters[j][0]);
      Ends all = needed, later;
      for (auto [i, a, b] : open) {
        if (named.count(i)) later.push_back({i, a, b});
        else all.push_back({price[i], a, b});
      }
      sort(all.begin(), all.end());
      split(start, stop, towns, all, later, paid);
    }
  }
};

vector<long long> cheapestAfterEach(int islands, const vector<vector<int>>& lines,
                                    const vector<vector<int>>& letters) {
  Ferries ferries;                                    //@ begin
  ferries.letters = letters;                          //@ begin
  unordered_set<int> named;                           //@ begin
  for (const auto& letter : letters) named.insert(letter[0]);  //@ begin
  Ends fixed, open;                                   //@ begin
  for (int i = 0; i < (int)lines.size(); i++) {       //@ begin
    int a = lines[i][0], b = lines[i][1], p = lines[i][2];  //@ begin
    ferries.price.push_back(p);                       //@ begin
    if (named.count(i)) open.push_back({i, a, b});    //@ begin
    else fixed.push_back({p, a, b});                  //@ begin
  }
  sort(fixed.begin(), fixed.end());                   //@ begin
  ferries.split(0, letters.size(), islands, fixed, open, 0);
  return ferries.answers;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Keeps the first network for good', js: mend({ dearer: 'false', cheaper: 'false' }) },
    { name: 'Looks only for lines that got cheaper', js: mend({ dearer: 'false' }) },
    { name: 'Forgets the letters before', js: slip({ learn: '', settledPrice: 'lines[i][2]' }) },
    { name: 'Calls a line certain without freeing the open ones', js: slip({ free: '[]' }) },
    { name: 'Throws out what free open lines replace', js: slip({ rest: '[]' }) },
    { name: 'Adds up in 32 bits', js: slip({ last: 'answers.push(paid | 0);' }) },
  ],
  mistakes: [
    { title: 'Certain at which price?', text: 'A fixed line is certain only if it is needed while all open lines are free. Without them on the map nearly every line looks needed, and a letter may offer something better.', wrong: 'Calls a line certain without freeing the open ones', shows: { islands: 3, lines: [[0, 1, 6], [1, 2, 5], [2, 0, 7]], letters: [[2, 1]] } },
    { title: 'Left over is not hopeless', text: 'What is not needed beside free lines may well be needed beside dear ones. So two passes are necessary: one with the open lines free, and one without them. Only the second one throws lines out.', wrong: 'Throws out what free open lines replace', shows: { islands: 3, lines: [[1, 2, 2], [0, 2, 3], [0, 1, 1]], letters: [[2, 8]] } },
    { title: 'Which price a line gets when it settles', text: 'The right half begins after all letters of the left half. A line that is no longer named there has the price of its last letter, and not the one from the beginning. So write down each new price when its letter is answered, and go left before you go right.', wrong: 'Forgets the letters before', shows: { islands: 2, lines: [[1, 0, 3], [0, 1, 2]], letters: [[1, 7], [0, 5]] } },
    { title: 'Mending only in one direction', text: 'A line that gets cheaper may push another one out. But a booked line that gets dearer may have to go as well, and then somebody has to look for the best replacement.', wrong: 'Looks only for lines that got cheaper', shows: { islands: 2, lines: [[0, 1, 2], [0, 1, 6]], letters: [[0, 10]] } },
    { title: 'Halving without shrinking', text: 'If every part keeps all lines, each single letter still goes through 100,000 of them, and nothing is won. Halving pays only because the map of a part is as small as the number of its letters.' },
  ],
  questions: [
    { q: 'Why are at most k + 1 towns left for k open lines?', a: 'With the open lines free, the network is complete once the certain lines are booked. So open and certain lines together connect everything. Melt the certain ones, and the k open lines alone connect the towns that are left. k lines connect at most k + 1 towns.' },
    { q: 'What if the letters are not known beforehand?', a: 'Then the network has to be mended letter by letter. For lines that get cheaper a tree that can be cut and joined finds the dearest line of a ring in about log n steps. Replacing a line that got dearer is the hard part. Structures with several levels do it in about log⁴ n steps, but they are long and seldom written by hand.' },
    { q: 'Can lines be added or closed as well?', a: 'Yes. Treat a line that does not exist as one with a huge price, higher than all others together. Opening it is a letter that lowers the price, closing it one that raises it again.' },
    { q: 'Does it matter in which order lines of equal price are taken?', a: 'No. Different orders may give different networks, but all of them cost the same. So a line that is called certain in one order belongs to one of the cheapest networks, and that is enough here.' },
    { q: 'How do I get the booked lines and not only the cost?', a: 'Keep the number of each line beside its price, and carry the list of certain ones along. At a single letter this list, together with the last line chosen, is the network. Writing it down for each letter costs n numbers, though, so do it only for the letters you need.' },
  ],
  related: ['cheapest-network-that-connects-all', 'links-that-come-and-go', 'groups-with-an-undo-key', 'after-which-delivery-has-everybody-enough'],
}
