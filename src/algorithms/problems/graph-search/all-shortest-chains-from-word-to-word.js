const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const gapsOf = (word) => range(0, word.length).map((i) => `${word.slice(0, i)}_${word.slice(i + 1)}`)
const changes = (k) => (k === 1 ? '1 change' : `${k} changes`)

// The words that are one letter away from each word, in alphabetical order
function nearOf(words) {
  const groups = new Map(), near = new Map(words.map((w) => [w, []]))
  for (const w of words) for (const gap of gapsOf(w)) { if (groups.has(gap)) groups.get(gap).push(w); else groups.set(gap, [w]) }
  for (const group of groups.values()) for (const a of group) for (const b of group) if (a !== b) near.get(a).push(b)
  for (const others of near.values()) others.sort()
  return near
}
// How many changes each word is away from `last`, in the order in which the walk meets them
function farOf(last, near) {
  const far = new Map([[last, 0]])
  for (const [word, k] of far) for (const other of near.get(word)) if (!far.has(other)) far.set(other, k + 1)
  return far
}
// How many shortest chains there are, but never more than `cap`
function chainsOf(first, last, words, cap) {
  const near = nearOf(words), far = farOf(last, near), ways = new Map([[last, 1]])
  for (const [word, k] of far) if (k) ways.set(word, Math.min(cap, near.get(word).reduce((sum, w) => sum + (far.get(w) === k - 1 ? ways.get(w) : 0), 0)))
  return ways.get(first) ?? 0
}

// Builds networks of words of six letters in which only those touch each other that should
function builder(r, start) {
  const words = new Set(), covers = new Map(), letters = [...'abcdefghijklmnopqrstuvwxyz']
  const add = (w) => { words.add(w); for (const gap of gapsOf(w)) covers.set(gap, (covers.get(gap) ?? 0) + 1); return w }
  const touches = (w) => gapsOf(w).reduce((sum, gap) => sum + (covers.get(gap) ?? 0), 0)
  const change = (w, i) => `${w.slice(0, i)}${r.pick(letters.filter((c) => c !== w[i]))}${w.slice(i + 1)}`
  const step = (from) => { while (true) { const w = change(from, r.int(0, 5)); if (touches(w) === 1) return add(w) } }
  // Two ways of two changes that part at `from` and meet again
  const ring = (from) => {
    while (true) {
      const i = r.int(0, 5), j = (i + r.int(1, 5)) % 6, a = change(from, i), b = change(from, j), end = `${a.slice(0, j)}${b[j]}${a.slice(j + 1)}`
      if (touches(a) === 1 && touches(b) === 1 && touches(end) === 0) { add(a); add(b); return add(end) }
    }
  }
  const go = (from, k, one) => { let at = from; for (let t = 0; t < k; t++) at = one(at); return at }
  return { first: add(start), words, go, step, ring, done: (first, last) => ({ first, last, words: r.shuffle([...words]) }), add }
}

// Every word of up to six letters, each from a few letters of its own. From one corner to another all orders of the changes are shortest
function dense(r, n) {
  const many = Array(6).fill(1)
  for (let i = 0; many.reduce((a, b) => a * b) / many[i] * (many[i] + 1) <= n; i = (i + 1) % 6) many[i]++
  const letters = many.map((k) => r.shuffle([...'abcdefghijklmnop']).slice(0, k))
  const words = letters.reduce((all, own) => all.flatMap((w) => own.map((c) => w + c)), [''])
  return { first: letters.map((own) => own[0]).join(''), last: letters.map((own) => own.at(-1)).join(''), words: r.shuffle(words) }
}

const SAMPLE = ['time', 'line', 'tame', 'pane', 'lane', 'lime', 'pine', 'lame']
const SPOTS = { lime: [0, 1], line: [1, 0.2], lame: [1, 1.1], time: [1, 2], pine: [2, 0], lane: [2, 0.9], tame: [2, 2], pane: [3, 0.4] }
function picture(words) {
  const near = nearOf(words), at = new Map(words.map((w, i) => [w, i])), edges = words.flatMap((a, i) => near.get(a).filter((b) => at.get(b) > i).map((b) => [i, at.get(b)]))
  const places = (ws) => [...ws].map((w) => at.get(w)), lines = (chain) => range(1, chain.length).map((i) => [at.get(chain[i - 1]), at.get(chain[i])])
  return (tone = {}, paths = {}, notes) => ({
    nodes: words, edges, ...(words.every((w) => SPOTS[w]) ? { pos: words.map((w) => SPOTS[w]) } : {}), ...(notes ? { notes: Object.fromEntries(words.map((w, i) => [i, notes.get(w) ?? ''])) } : {}),
    tone: Object.fromEntries(Object.entries(tone).map(([k, ws]) => [k, places(ws)])), paths: Object.fromEntries(Object.entries(paths).map(([k, chains]) => [k, chains.flatMap(lines)])),
  })
}
const said = (chains) => chains.map((c) => c.join('-'))

const JS = `
function findNear(words) {
  const groups = new Map(), near = new Map(words.map((word) => [word, []]));
  for (const word of words) {
    for (let i = 0; i < word.length; i++) {
      const gap = word.slice(0, i) + '_' + word.slice(i + 1);
      if (!groups.has(gap)) groups.set(gap, []);
      groups.get(gap).push(word);
    }
  }
  for (const group of groups.values()) {
    for (const a of group) for (const b of group) if (a !== b) near.get(a).push(b);
  }
  for (const others of near.values()) others.sort();
  return near;
}
`
const PYTHON = `
def find_near(words):
    groups, near = {}, {word: [] for word in words}
    for word in words:
        for i in range(len(word)):
            groups.setdefault(word[:i] + "_" + word[i + 1:], []).append(word)
    for group in groups.values():
        for a in group:
            near[a].extend(b for b in group if b != a)
    for others in near.values():
        others.sort()
    return near
`
const JAVA = `
class Solution {
  static Map<String, List<String>> findNear(String[] words) {
    Map<String, List<String>> groups = new HashMap<>(), near = new HashMap<>();
    for (String word : words) {
      near.put(word, new ArrayList<>());
      for (int i = 0; i < word.length(); i++) {
        String gap = word.substring(0, i) + "_" + word.substring(i + 1);
        groups.computeIfAbsent(gap, key -> new ArrayList<>()).add(word);
      }
    }
    for (List<String> group : groups.values()) {
      for (String a : group) for (String b : group) if (!a.equals(b)) near.get(a).add(b);
    }
    for (List<String> others : near.values()) Collections.sort(others);
    return near;
  }

  static List<String> longer(List<String> chain, String word) {
    List<String> copy = new ArrayList<>(chain);
    copy.add(word);
    return copy;
  }

  static String[][] asTable(List<List<String>> chains) {
    String[][] table = new String[chains.size()][];
    for (int i = 0; i < table.length; i++) table[i] = chains.get(i).toArray(new String[0]);
    return table;
  }
`
const CPP = `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

using Chains = vector<vector<string>>;

unordered_map<string, vector<string>> findNear(const vector<string>& words) {
  unordered_map<string, vector<string>> groups, near;
  for (const string& word : words) {
    near[word] = {};
    for (size_t i = 0; i < word.size(); i++) {
      string gap = word;
      gap[i] = '_';
      groups[gap].push_back(word);
    }
  }
  for (const auto& entry : groups) {
    for (const string& a : entry.second) {
      for (const string& b : entry.second) if (a != b) near[a].push_back(b);
    }
  }
  for (auto& entry : near) sort(entry.second.begin(), entry.second.end());
  return near;
}
`

// The right way with one place that is different, for the wrong answers
const almost = ({ before = '', next = 'far.get(word) === left', each = '', order = true, end = 'return chains;' }) => `
function allChains(first, last, words) {
  const groups = new Map(), near = new Map(words.map((word) => [word, []])), far = new Map([[last, 0]]);
  for (const word of words) for (let i = 0; i < word.length; i++) {
    const gap = word.slice(0, i) + '_' + word.slice(i + 1);
    if (groups.has(gap)) groups.get(gap).push(word); else groups.set(gap, [word]);
  }
  for (const group of groups.values()) for (const a of group) for (const b of group) if (a !== b) near.get(a).push(b);
  for (const others of near.values()) others.sort(${order ? '' : '(a, b) => words.indexOf(a) - words.indexOf(b)'});
  for (const [word, k] of far) for (const other of near.get(word)) if (!far.has(other)) far.set(other, k + 1);
  ${before}
  if (!far.has(first)) return [];
  let chains = [[first]];
  for (let left = far.get(first) - 1; left >= 0; left--) {
    const longer = [], used = new Set();
    for (const chain of chains) for (const word of near.get(chain[chain.length - 1])) {
      if (!(${next})) continue;
      ${each}
      longer.push([...chain, word]);
    }
    chains = longer;
  }
  ${end}
}
`

export default {
  rank: 15017,
  title: 'All shortest chains from word to word',
  known: ['word ladder', 'breadth-first search', 'all shortest paths'],
  also: ['word ladder II', 'all shortest transformation sequences', 'list every shortest path'],
  level: 'hard',
  sections: ['strings', 'backtracking'],
  parts: { 'graph-search': 'fewest-steps' },
  tags: ['breadth-first search', 'backtracking', 'hash map', 'graph'],
  topics: ['graph-traversal', 'queues', 'hash-tables'],
  about: 'A word puzzle has more than one best solution. List every chain that leads from the first word to the last with the fewest changes.',

  task: [
    'A puzzle magazine prints two words of the same length, `first` and `last`. Whoever solves the puzzle changes one letter at a time, and every word that comes up has to be in the list `words`. The two printed words are in the list as well.',
    'The page with the solutions shall show all chains that need the fewest changes. Return each of them as a list of words that begins with `first` and ends with `last`.',
    'The chains stand in alphabetical order: where two of them differ for the first time, the one with the smaller word comes first. If there is no chain, return an empty list. If `first` and `last` are the same word, there is one chain, and it holds only this word.',
  ],
  call: {
    name: 'allChains',
    takes: {
      first: { type: 'string', label: 'First word', least: 1, upTo: 6, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      last: { type: 'string', label: 'Last word', least: 1, upTo: 6, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      words: { type: 'string[]', label: 'Listed words', least: 1, upTo: 2000, most: 8 },
    },
    gives: 'string[][]',
    valid({ first, last, words }) {
      const odd = [last, ...words].find((w) => w.length !== first.length)
      if (odd !== undefined) return `All words need the same length. “${first}” has ${first.length}, “${odd}” has ${odd.length}.`
      const other = words.find((w) => !/^[a-z]+$/.test(w))
      if (other !== undefined) return `“${other}”: only small letters from a to z.`
      if (new Set(words).size < words.length) return 'Each word may be in the list once.'
      for (const w of [first, last]) if (!words.includes(w)) return `“${w}” has to be in the list too.`
      if (chainsOf(first, last, words, 1001) > 1000) return 'There are more than 1,000 shortest chains between these two words.'
    },
  },
  examples: [
    { in: { first: 'lime', last: 'pane', words: SAMPLE }, out: [['lime', 'lame', 'lane', 'pane'], ['lime', 'line', 'lane', 'pane'], ['lime', 'line', 'pine', 'pane']], why: 'Three letters are different, and there are three chains with three changes. Two of them use lane, and two of them use line.' },
    { in: { first: 'tea', last: 'mug', words: ['mug', 'ten', 'mud', 'tea', 'men'] }, out: [], why: 'From tea you get to ten and men. From mug you only get to mud. The two parts are not connected.' },
    { in: { first: 'plum', last: 'plum', words: ['slum', 'plum'] }, out: [['plum']], why: 'Nothing has to be changed. That is one chain, and it holds one word.' },
  ],
  limits: [
    { is: '1 to 2,000 words, each only once', so: 'Trying out every possible chain is hopeless, because their number can double with every second word.' },
    { is: '1 to 6 letters in each word', so: 'A word has few places where it can change. Cover one letter, and the words that look the same now are neighbours.' },
    { is: 'Never more than 1,000 shortest chains', met: ({ first, last, words }) => chainsOf(first, last, words, 1001) > 500, so: 'The answer itself is short enough. What takes time are chains that are begun and never get to the end.' },
  ],
  hints: [
    'First find only the length of the shortest chains. Go outward in rings: all words after one change, then all after two. In which ring does the last word lie?',
    'A word can be reached from several words of the ring before. What do you lose if you keep only the first of them?',
    'Chains that are begun at the front may end nowhere. What would you have to know about each word, so that you never begin such a chain?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'a line joins words that differ in one letter' }, chains: { type: 'set', label: 'chains for the page' } },
    *steps({ words }) {
      const net = picture(words), one = ['lime', 'line', 'pine', 'pane'], two = ['lime', 'line', 'lane', 'pane'], three = ['lime', 'lame', 'lane', 'pane'], long = ['lime', 'time', 'tame', 'lame', 'lane', 'pane']
      const draw = (say, tone, paths, chains) => ({ say, net: net(tone, paths), chains: { cells: said(chains), tone: {} } })
      yield draw('Wanted are chains from lime to pane. Every word on the way has to be one of these eight.', { now: ['lime'], good: ['pane'] }, {}, [])
      yield draw('One letter changes at a time. So after lime comes line, lame or time.', { now: ['lime'], pair: ['line', 'lame', 'time'] }, { pair: [['lime', 'line'], ['lime', 'lame'], ['lime', 'time']] }, [])
      yield draw('lime, line, pine, pane: three changes. With fewer it can\'t be done, as three letters are different.', { good: one }, { good: [one] }, [one])
      yield draw('This chain arrives too, but with five changes. It does not go onto the page.', { bad: long }, { bad: [long] }, [one])
      yield draw('There are two more with three changes. Both use lane, and that is allowed: every chain counts for itself.', { good: [...two, 'lame'] }, { good: [two, three] }, [one, two, three])
      yield draw('In alphabetical order lame comes before line, and lane before pine. That is the answer.', { good: [...new Set([...one, ...three])] }, { good: [one, two, three] }, [three, two, one])
    },
  },
  hidden: [
    { name: 'One word and nothing to do', in: { first: 'moon', last: 'moon', words: ['moon'] }, breaks: 'Looking for changes although none is needed. The answer is one chain with one word, not an empty list.', catches: ['Finds no chain if both words are the same'] },
    { name: 'Two ways into one word', in: { first: 'on', last: 'it', words: ['it', 'in', 'on', 'ot'] }, breaks: 'Crossing off a word as soon as the first chain has found it. The second chain needs the last word as well.', catches: ['Crosses off a word as soon as it is found'] },
    { name: 'A letter changes twice', in: { first: 'cap', last: 'dog', words: ['dog', 'cot', 'cap', 'cop', 'dot'] }, breaks: 'Putting one letter right with each change. Here the last letter becomes a t first, and only then a g.', catches: ['Puts one letter right with each change'] },
    { name: 'A longer chain as well', in: { first: 'bat', last: 'bar', words: ['cat', 'bar', 'bat', 'car'] }, breaks: 'Listing every chain that arrives. One change is enough, so the one with three changes does not count.', catches: ['Takes longer chains as well'] },
    { name: 'Words of one letter', in: { first: 'q', last: 'b', words: ['z', 'b', 'q', 'a'] }, breaks: 'Going over a or z although every word is one change away from every other. Only q, b is left.', catches: ['Takes longer chains as well', 'Writes the chains from the last word on'] },
    { name: 'The list has another order', in: { first: 'aa', last: 'bb', words: ['bb', 'bc', 'ba', 'aa', 'ca', 'cb', 'ab', 'ac'] }, breaks: 'Returning the chains as the order of the list makes them. ab comes before ba in the alphabet, whatever stands first in the list.', catches: ['Leaves the chains as they were found'] },
    { name: 'Nobody gets to the last word', in: { first: 'sun', last: 'fog', words: ['fog', 'sun', 'son', 'run', 'ton'] }, breaks: 'Searching on for a word that can\'t be reached. ton and fog differ in two letters.' },
    { name: 'Largest size, by chance', size: 2000, make: 'random', breaks: 'Keeping one way into each word. In such a dense network most words can be entered from several sides.', catches: ['Crosses off a word as soon as it is found', 'Takes longer chains as well'] },
    { name: 'Largest size, every order is right', size: 2000, make: (r, n) => dense(r, n), breaks: 'Stopping at the first chain, or at the first few. Six letters are wrong and may be changed in any order, which makes 720 chains.', catches: ['Crosses off a word as soon as it is found', 'Leaves the chains as they were found'] },
    { name: 'Largest size, one long chain', size: 2000, make: (r, n) => { const b = builder(r, 'aaaaaa'), last = b.go(b.first, n - 1, b.step); return b.done(b.first, last) }, breaks: 'Reading the chain off with a function that calls itself. The only way leads through all 2,000 words, which is too deep in some languages.', catches: ['Puts one letter right with each change'] },
    { name: 'Largest size, ways into a dead end', size: 2000, make: (r, n) => { const b = builder(r, 'aaaaaa'); b.go(b.first, n >> 3, b.ring); const last = b.go(b.first, n - b.words.size, b.step); return b.done(b.first, last) }, breaks: 'Growing every chain that can be begun. On one side the ways part and meet 250 times, and none of them gets to the last word.', catches: ['grow-every-chain'] },
    { name: 'Largest size, hundreds of chains', size: 2000, make: (r, n) => { const b = builder(r, 'aaaaaa'), dead = b.go(b.first, n >> 3, b.ring), last = b.go(b.go(b.first, Math.min(300, n >> 2), b.step), Math.min(9, n >> 4), b.ring); b.go(dead, n - b.words.size, b.step); return b.done(b.first, last) }, breaks: 'Keeping one chain for each word. 512 chains share 300 words at the beginning, and then they part nine times.', catches: ['grow-every-chain', 'Crosses off a word as soon as it is found'] },
    { name: 'Largest size, no chain at all', size: 2000, make: (r, n) => { const b = builder(r, 'aaaaaa'), dead = b.go(b.first, n >> 3, b.ring); b.go(dead, n - 1 - b.words.size, b.step); let last; do last = r.word(6, 'nopqrstuvwxyz'); while (b.words.has(last) || gapsOf(last).some((gap) => [...b.words].some((w) => gapsOf(w).includes(gap)))); b.add(last); return b.done(b.first, last) }, want: () => [], breaks: 'Growing chains before it is clear that there is one. No other word touches the last one.', catches: ['grow-every-chain'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n > 8) { const words = new Set(); while (words.size < n) words.add(r.word(4, 'abcdefgh')); const [first, last] = words; return { first, last, words: r.shuffle([...words]) } }
    const words = new Set(), size = r.int(2, 3)
    for (let i = 0; i < n + 2; i++) if (words.size < n) words.add(r.word(size, 'abc'))
    const all = [...words]
    return { first: r.pick(all), last: r.pick(all), words: r.shuffle(all) }
  },
  worst: (n) => { const words = range(0, n).map((i) => [i, i >> 3, i >> 6, i >> 9].map((k) => 'abcdefgh'[k % 8]).join('')); return { first: words[0], last: words[n - 1], words } },

  approaches: [
    {
      id: 'grow-every-chain',
      name: 'Grow all chains at the same time',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)',
      growth: false,
      cost: 'Each time two ways part and meet again, the number of chains doubles, and that takes only three words. Whether any of these chains gets to the last word turns out at the very end.',
      idea: [
        'Two words are **neighbours** when they differ in one letter. To find them, cover one letter of each word and put the words that look the same now into one group.',
        'Begin with a chain that holds only the first word. In each round every chain is copied once for each neighbour of its last word, and the neighbour is added.',
        'A word that came up in an earlier round would be a detour, so it is left out. But words are crossed off only **after** the round. Within one round several chains may use the same word.',
        'After the first round in which a chain ends with the last word, the chains that do so are the answer.',
      ],
      right: 'After round k there is a chain for every way of k changes that visits each word as early as possible. A shortest chain always does that. So in the round in which the last word turns up for the first time, all shortest chains are there. The neighbours are sorted, so the chains stay in alphabetical order from round to round.',
      use: 'When all ways go in the right direction, or the network is small. It shows well why words may be crossed off only after the round.',
      views: { net: { type: 'graph', label: 'grey: crossed off' }, chains: { type: 'set', label: 'chains' } },
      *steps({ first, last, words }) {
        const net = picture(words), near = nearOf(words), used = new Set([first])
        let chains = [[first]], told = false
        const draw = (at, say, tone, paths, cells = said(chains), lit = {}) => ({ at, say, vars: {}, net: net({ gone: [...used].filter((w) => !Object.values(tone).flat().includes(w)), ...tone }, paths), chains: { cells, tone: lit } })
        yield draw('begin', `One chain with one word, ${first}. This word is crossed off from the start.`, { now: [first] }, {})
        while (chains.length) {
          const done = chains.filter((c) => c.at(-1) === last)
          if (done.length) {
            yield draw('done', `${done.length === 1 ? 'One chain has' : `${done.length} chains have`} arrived at ${last}, with ${changes(done[0].length - 1)}. Longer ones don't count, so that is the answer.`, { good: [...new Set(done.flat())] }, { good: done }, said(done), { good: said(done) })
            return done
          }
          const longer = [], seen = new Set()
          for (const [i, chain] of chains.entries()) {
            const fresh = near.get(chain.at(-1)).filter((w) => !used.has(w)), again = fresh.filter((w) => seen.has(w))
            for (const w of fresh) { longer.push([...chain, w]); seen.add(w) }
            const over = i === chains.length - 1
            const say = `${chain.join('-')} ${fresh.length ? `goes on with ${list(fresh)}.` : 'finds no new word and ends here.'}${again.length && !told ? ` ${list(again)} came up in this round before, and may be used again.` : ''}${over && seen.size ? ' The round is over, and its words are crossed off.' : ''}`
            if (again.length) told = true
            const cells = [...said(longer), ...said(chains.slice(i + 1))]
            yield draw(over ? ['grow', 'close'] : 'grow', say, { now: chain, pair: fresh }, { now: [chain], pair: fresh.map((w) => [chain.at(-1), w]) }, cells, { pair: said(longer.slice(longer.length - fresh.length)) })
          }
          for (const w of seen) used.add(w)
          chains = longer
        }
        yield draw('none', `No chain is left, and none has arrived at ${last}. The list is empty.`, { bad: [last] }, {})
        return []
      },
      code: {
        python: `
${PYTHON.trim()}

def all_chains(first, last, words):
    near = find_near(words)
    chains, used = [[first]], {first}                  #@ begin
    while chains:
        done = [chain for chain in chains if chain[-1] == last]
        if done:
            return done                                #@ done
        longer = []
        for chain in chains:
            for word in near[chain[-1]]:               #@ grow
                if word not in used:                   #@ grow
                    longer.append(chain + [word])
        used.update(chain[-1] for chain in longer)     #@ close
        chains = longer                                #@ close
    return []                                          #@ none
`,
        js: `
${JS.trim()}

function allChains(first, last, words) {
  const near = findNear(words), used = new Set([first]);    //@ begin
  let chains = [[first]];                              //@ begin
  while (chains.length > 0) {
    const done = chains.filter((chain) => chain.at(-1) === last);
    if (done.length > 0) return done;                  //@ done
    const longer = [];
    for (const chain of chains) {
      for (const word of near.get(chain.at(-1))) {     //@ grow
        if (!used.has(word)) longer.push([...chain, word]);
      }
    }
    for (const chain of longer) used.add(chain.at(-1));
    chains = longer;                                   //@ close
  }
  return [];                                           //@ none
}
`,
        java: `
import java.util.*;

${JAVA.trim()}

  static String[][] allChains(String first, String last, String[] words) {
    Map<String, List<String>> near = findNear(words);
    Set<String> used = new HashSet<>(List.of(first));  //@ begin
    List<List<String>> chains = List.of(List.of(first));    //@ begin
    while (!chains.isEmpty()) {
      List<List<String>> done = new ArrayList<>(), next = new ArrayList<>();
      for (List<String> chain : chains) {
        if (chain.get(chain.size() - 1).equals(last)) done.add(chain);
      }
      if (!done.isEmpty()) return asTable(done);       //@ done
      for (List<String> chain : chains) {
        for (String word : near.get(chain.get(chain.size() - 1))) {    //@ grow
          if (!used.contains(word)) next.add(longer(chain, word));
        }
      }
      for (List<String> chain : next) used.add(chain.get(chain.size() - 1));
      chains = next;                                   //@ close
    }
    return new String[0][];                            //@ none
  }
}
`,
        cpp: `
${CPP.trim()}

Chains allChains(const string& first, const string& last, const vector<string>& words) {
  auto near = findNear(words);
  unordered_set<string> used = {first};                //@ begin
  Chains chains = {{first}};                           //@ begin
  while (!chains.empty()) {
    Chains done, longer;
    for (const auto& chain : chains) if (chain.back() == last) done.push_back(chain);
    if (!done.empty()) return done;                    //@ done
    for (const auto& chain : chains) {
      for (const string& word : near[chain.back()]) {  //@ grow
        if (used.count(word)) continue;                //@ grow
        longer.push_back(chain);
        longer.back().push_back(word);
      }
    }
    for (const auto& chain : longer) used.insert(chain.back());
    chains = longer;                                   //@ close
  }
  return {};                                           //@ none
}
`,
      },
    },
    {
      id: 'measure-from-the-end',
      name: 'Measure from the last word, then read forwards',
      time: 'O(n · k² + a)', space: 'O(n · k + a)',
      growth: false,
      cost: 'k is the length of a word, and a stands for the letters of the answer. The walk looks at each word once. After that no chain is begun in vain, so the rest is as long as the answer itself.',
      idea: [
        'Turn the walk around. Begin at the **last** word and go outward in rings. Write down for each word how many changes are still to go from there.',
        'If the first word gets no number, there is no chain.',
        'Now build the chains from the front. From a word with 3 to go, continue only with neighbours that have 2 to go, then with those that have 1, then 0. All such neighbours are taken, not only one.',
        'With the neighbours in alphabetical order, the chains come out in order as well.',
      ],
      right: 'A chain is shortest exactly when the number goes down by one with every change. So no shortest chain is missing, and no other one gets in. And every word with a number above 0 has a neighbour whose number is smaller by one. So each chain that is begun does arrive, and there are never more chains at work than the answer has.',
      use: 'Whenever all shortest ways are wanted, in any network. One walk from the end separates the useful links from the others.',
      views: { net: { type: 'graph', label: 'beside each word: changes still to go' }, chains: { type: 'set', label: 'chains' } },
      *steps({ first, last, words }) {
        const net = picture(words), near = nearOf(words), all = farOf(last, near), far = new Map([[last, 0]])
        let chains = []
        const draw = (at, say, tone, paths = {}, lit = {}) => ({ at, say, vars: {}, net: net(tone, paths, far), chains: { cells: said(chains), tone: lit } })
        yield draw('begin', `The walk begins at ${last}, the last word. From there 0 changes are to go.`, { now: [last] })
        for (let k = 1; k <= Math.max(...all.values()); k++) {
          const ring = [...all.keys()].filter((w) => all.get(w) === k), before = [...all.keys()].filter((w) => all.get(w) === k - 1)
          for (const w of ring) far.set(w, k)
          yield draw('walk', `${changes(k)} to go: ${list(ring)}.${ring.includes(first) ? ` There is the first word, so a shortest chain has ${changes(k)}.` : ''}`, { now: ring, kept: [...far.keys()].filter((w) => !ring.includes(w)) }, { now: ring.flatMap((w) => near.get(w).filter((x) => before.includes(x)).map((x) => [w, x])) })
        }
        if (!far.has(first)) { yield draw('none', `The walk never met ${first}. So no chain leads from there to ${last}.`, { bad: [first] }); return [] }
        chains = [[first]]
        for (let left = far.get(first) - 1; left >= 0; left--) {
          const from = [...new Set(chains.map((c) => c.at(-1)))], out = [...new Set(from.flatMap((w) => near.get(w)).filter((w) => far.get(w) > left + 1))], many = chains.length
          chains = chains.flatMap((chain) => near.get(chain.at(-1)).filter((w) => far.get(w) === left).map((w) => [...chain, w]))
          const now = [...new Set(chains.map((c) => c.at(-1)))]
          yield draw('read', `${left + 1 === far.get(first) ? `Now forwards. From ${first} only to words with ${left} to go` : `Then on to words with ${left} to go`}: ${list(now)}.${out.length ? ` ${list(out)} ${out.length > 1 ? 'lead' : 'leads'} away from the goal and ${out.length > 1 ? 'are' : 'is'} left out.` : ''}${chains.length > many ? ` That makes ${chains.length} chains.` : ''}`, { now, kept: [...new Set(chains.flat())].filter((w) => !now.includes(w)), bad: out.filter((w) => !chains.flat().includes(w)) }, { now: chains })
        }
        yield draw('end', `${chains.length === 1 ? 'The chain has' : `All ${chains.length} chains have`} arrived at ${last}${chains.length > 1 ? ', and they stand in order already' : ''}.`, { good: [...new Set(chains.flat())] }, { good: chains }, { good: said(chains) })
        return chains
      },
      code: {
        python: `
${PYTHON.trim()}

def all_chains(first, last, words):
    near = find_near(words)
    far, waiting = {last: 0}, [last]                   #@ begin
    for word in waiting:
        for other in near[word]:
            if other not in far:
                far[other] = far[word] + 1             #@ walk
                waiting.append(other)                  #@ walk
    if first not in far:
        return []                                      #@ none
    chains = [[first]]
    for left in range(far[first] - 1, -1, -1):
        longer = []
        for chain in chains:
            for word in near[chain[-1]]:
                if far[word] == left:
                    longer.append(chain + [word])      #@ read
        chains = longer                                #@ read
    return chains                                      #@ end
`,
        js: `
${JS.trim()}

function allChains(first, last, words) {
  const near = findNear(words);
  const far = new Map([[last, 0]]), waiting = [last];  //@ begin
  for (const word of waiting) {
    for (const other of near.get(word)) {
      if (far.has(other)) continue;
      far.set(other, far.get(word) + 1);               //@ walk
      waiting.push(other);                             //@ walk
    }
  }
  if (!far.has(first)) return [];                      //@ none
  let chains = [[first]];
  for (let left = far.get(first) - 1; left >= 0; left--) {
    const longer = [];
    for (const chain of chains) {
      for (const word of near.get(chain.at(-1))) {
        if (far.get(word) === left) longer.push([...chain, word]);    //@ read
      }
    }
    chains = longer;                                   //@ read
  }
  return chains;                                       //@ end
}
`,
        java: `
import java.util.*;

${JAVA.trim()}

  static String[][] allChains(String first, String last, String[] words) {
    Map<String, List<String>> near = findNear(words);
    Map<String, Integer> far = new HashMap<>();
    Deque<String> waiting = new ArrayDeque<>();
    far.put(last, 0);                                  //@ begin
    waiting.add(last);                                 //@ begin
    while (!waiting.isEmpty()) {
      String word = waiting.poll();
      for (String other : near.get(word)) {
        if (far.containsKey(other)) continue;
        far.put(other, far.get(word) + 1);             //@ walk
        waiting.add(other);                            //@ walk
      }
    }
    if (!far.containsKey(first)) return new String[0][];    //@ none
    List<List<String>> chains = List.of(List.of(first));
    for (int left = far.get(first) - 1; left >= 0; left--) {
      List<List<String>> next = new ArrayList<>();
      for (List<String> chain : chains) {
        for (String word : near.get(chain.get(chain.size() - 1))) {
          if (far.get(word) == left) next.add(longer(chain, word));    //@ read
        }
      }
      chains = next;                                   //@ read
    }
    return asTable(chains);                            //@ end
  }
}
`,
        cpp: `
${CPP.trim()}

Chains allChains(const string& first, const string& last, const vector<string>& words) {
  auto near = findNear(words);
  unordered_map<string, int> far = {{last, 0}};        //@ begin
  vector<string> waiting = {last};                     //@ begin
  for (size_t i = 0; i < waiting.size(); i++) {
    const string word = waiting[i];
    for (const string& other : near[word]) {
      if (far.count(other)) continue;
      far[other] = far[word] + 1;                      //@ walk
      waiting.push_back(other);                        //@ walk
    }
  }
  if (!far.count(first)) return {};                    //@ none
  Chains chains = {{first}};
  for (int left = far[first] - 1; left >= 0; left--) {
    Chains longer;
    for (const auto& chain : chains) {
      for (const string& word : near[chain.back()]) {
        if (far[word] != left) continue;
        longer.push_back(chain);                       //@ read
        longer.back().push_back(word);                 //@ read
      }
    }
    chains = longer;                                   //@ read
  }
  return chains;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Crosses off a word as soon as it is found', js: almost({ each: 'if (used.has(word)) continue;\n      used.add(word);' }) },
    { name: 'Leaves the chains as they were found', js: almost({ order: false }) },
    { name: 'Finds no chain if both words are the same', js: almost({ before: 'if (first === last) return [];' }) },
    { name: 'Writes the chains from the last word on', js: almost({ end: 'return chains.map((chain) => chain.reverse());' }) },
    {
      name: 'Puts one letter right with each change',
      js: almost({ before: "const off = (word) => [...word].filter((c, i) => c !== last[i]).length;\n  for (const word of words) far.set(word, off(word));" }),
    },
    {
      name: 'Takes longer chains as well',
      js: almost({
        end: `const most = chains[0].length + 2, found = [], way = [first];
  const go = (word) => {
    if (found.length > 2000) return;
    if (word === last) { found.push([...way]); return; }
    for (const other of near.get(word)) {
      if (way.includes(other) || way.length + 1 + far.get(other) > most) continue;
      way.push(other);
      go(other);
      way.pop();
    }
  };
  if (most > 400) return chains;
  go(first);
  return found;`,
      }),
    },
  ],
  mistakes: [
    { title: 'Crossing off words too early', text: 'For the length of a chain it is enough to enter each word once. But if you want all chains, every word of the ring before counts as a way in. Cross off the words of a ring only when the whole ring is done.', wrong: 'Crosses off a word as soon as it is found', shows: { first: 'big', last: 'hat', words: ['big', 'bag', 'hag', 'bat', 'hat', 'hig'] } },
    { title: 'Expecting each change to bring a letter home', text: 'The number of different letters is only the least that is needed. Often a letter has to take another shape in between, because the direct words are not in the list.', wrong: 'Puts one letter right with each change', shows: { first: 'ink', last: 'ask', words: ['irk', 'ask', 'ink', 'ark'] } },
    { title: 'The order of the chains', text: 'The chains come out in the order in which you look at the neighbours. Groups made from the list keep the order of the list, and that need not be the alphabet. Sort the neighbours, or sort the chains at the end.', wrong: 'Leaves the chains as they were found', shows: { first: 'nut', last: 'hat', words: ['nat', 'hat', 'nut', 'hut'] } },
    { title: 'No chain, or a chain of one word', text: 'An empty list says that there is no way. If both words are the same, there is a way without any change, so the answer holds one chain with one word.', wrong: 'Finds no chain if both words are the same', shows: { first: 'tree', last: 'tree', words: ['free', 'tree'] } },
  ],
  questions: [
    { q: 'Could the walk begin at the first word?', a: 'Yes. Then remember for each word all neighbours from the ring before, and read the chains off backwards from the last word. That begins no chain in vain either. But the chains come out from behind, so they have to be turned around and sorted.' },
    { q: 'Why not walk from the first word and then build forwards with those numbers?', a: 'Because a word with a good number may still lead nowhere. Its number says how far it is from the beginning, not whether the last word can be reached from it. Only the numbers from the end tell that.' },
    { q: 'How can the number of chains be so large with few words?', a: 'Two ways that part and meet again need three new words and double the number of chains. With 30 such places, 90 words, there are more than a thousand million chains.' },
    { q: 'Is comparing all pairs of words fast enough to find the neighbours?', a: 'With 2,000 words that is two million pairs, which is no problem in most languages. The groups with a covered letter need only six entries for each word, so they also do for a hundred times as many words.' },
    { q: 'What changes if only the number of chains is asked for?', a: 'Then nothing has to be listed. Each word gets the sum of the numbers of its neighbours that are one nearer to the end. That works even if there are far more chains than could ever be written down.' },
  ],
  related: ['word-ladder', 'fewest-links-between-two-points', 'all-ways-through-arrows-without-circles', 'count-the-ways-through-arrows'],
}
