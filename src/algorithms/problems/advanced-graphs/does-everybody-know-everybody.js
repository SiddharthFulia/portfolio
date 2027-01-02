const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const name = ([a, b]) => `${a}–${b}`
const same = ([a, b], [x, y]) => (a === x && b === y) || (a === y && b === x)
const needed = (group) => (group.length * (group.length - 1)) / 2
const pairsText = (n) => (n === 1 ? '1 pair' : `${n} pairs`)
// The platform of the first sample: the group in the middle, two strangers on the right
const PLATFORM = { '4,1;0,4;1,3;3,4;1,4;5,3;1,0;2,5': [[0, 1.5], [0, 0], [3, 1.5], [1.6, 0], [1.6, 1.5], [3, 0]] }
const people3d = (people, pairs) => (tone = {}, paths = {}) => {
  const pos = PLATFORM[pairs.join(';')]
  return { nodes: upTo(people), edges: pairs, ...(pos?.length === people ? { pos } : {}), tone, paths }
}
const crowd = { type: 'graph', label: 'a line: these two know each other' }

export default {
  rank: 17001,
  title: 'Does everybody know everybody',
  known: ['checking a clique'],
  also: ['is this set a clique', 'verify a clique', 'complete subgraph check'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'graph-search': 'neighbours', 'advanced-graphs': 'colouring-and-cliques' },
  tags: ['graph', 'counting', 'hash set'],
  topics: ['graphs', 'hash-tables'],
  about: 'A night train gives a compartment only to a group in which any two people know each other. Check whether a group gets one.',

  task: [
    'A night train rents its compartments to groups. So that nobody has to sleep beside a stranger, the conductor asks that **any two people of a group know each other**.',
    'On the platform stand `people` travellers, numbered from 0 to `people - 1`. Each entry `[a, b]` of `pairs` says that `a` and `b` know each other. The list has grown over time, so the same pair can stand in it more than once, also the other way round.',
    'Return `true` if the travellers in the list `group` get a compartment together, otherwise `false`. A traveller who comes alone always gets one.',
  ],
  call: {
    name: 'allKnow',
    takes: {
      people: { type: 'int', label: 'Travellers', min: 1, max: 100000, most: 7 },
      pairs: { type: 'int[][]', label: 'Pairs who know each other', min: 0, max: 99999, least: 0, upTo: 200000, most: 12 },
      group: { type: 'int[]', label: 'The group', min: 0, max: 99999, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'bool',
    valid({ people, pairs, group }) {
      if (pairs.some((p) => p.length !== 2)) return 'Each pair needs two travellers, such as [0, 3].'
      for (const [a, b] of pairs) {
        if (a >= people || b >= people) return `There is no traveller ${Math.max(a, b)}. With ${people} on the platform the last one is ${people - 1}.`
        if (a === b) return 'A pair needs two different travellers.'
      }
      const far = group.find((x) => x >= people)
      if (far !== undefined) return `There is no traveller ${far}. With ${people} on the platform the last one is ${people - 1}.`
      if (new Set(group).size < group.length) return 'Name each traveller of the group only once.'
    },
  },
  examples: [
    { in: { people: 6, pairs: [[4, 1], [0, 4], [1, 3], [3, 4], [1, 4], [5, 3], [1, 0], [2, 5]], group: [4, 1, 3, 0] }, out: false, why: 'Four people are 6 pairs. Five of them know each other, but 3 and 0 have never met. That 4 and 1 stand in the list twice does not help.' },
    { in: { people: 5, pairs: [[2, 0], [4, 1], [3, 4], [1, 3], [0, 4]], group: [1, 4, 3] }, out: true, why: 'The pairs 1–4, 1–3 and 4–3 all stand in the list. Traveller 0 does not belong to the group.' },
    { in: { people: 3, pairs: [[0, 2]], group: [1] }, out: true, why: 'Traveller 1 knows nobody. But in a group of one there are no two people who could be strangers.' },
  ],
  limits: [
    { is: '1 to 100,000 travellers, as many in a group', so: 'A group of 100,000 has 4,999,950,000 pairs. That number does not fit into 32 bits.' },
    { is: '0 to 200,000 entries in the list of pairs', so: 'You can read the list once or twice, but not once for every pair of the group.' },
  ],
  hints: [
    'How many pairs are there in a group of 4 people, and in one of 10? Each of them has to stand in the list.',
    'Going through the whole list for each pair takes long. What could you build from the list first, so that one look answers the question?',
    'You can also turn it round: count the **different** pairs of the list that lie completely inside the group. What number has to come out?',
  ],
  asks: {
    views: { crowd, needs: { type: 'set', label: 'the pairs of the group' } },
    *steps({ people, pairs, group }) {
      const draw = people3d(people, pairs), all = group.flatMap((b, j) => group.slice(0, j).map((a) => [a, b])), set = (tone = {}) => ({ cells: all.map(name), tone })
      const gap = all.find((p) => !pairs.some((q) => same(p, q)))
      yield { say: 'Six travellers stand on the platform. A line joins two who know each other.', crowd: draw(), needs: { cells: [] } }
      yield { say: `${list(group)} want a compartment together.`, crowd: draw({ now: group }), needs: { cells: [] } }
      yield { say: `Any two of them have to know each other. In a group of four that makes ${all.length} pairs.`, crowd: draw({ now: group }), needs: set() }
      yield { say: '4 and 1 stand in the list twice, as [4, 1] and as [1, 4]. They are still only one of the six pairs.', crowd: draw({ now: group }, { pair: [[4, 1]] }), needs: set({ pair: [name(all[0])] }) }
      yield { say: `There is no line between ${gap[0]} and ${gap[1]}. One missing pair is enough: return false.`, crowd: draw({ now: group.filter((x) => !gap.includes(x)), bad: gap }), needs: set({ bad: [name(gap)], good: all.filter((p) => p !== gap).map(name) }) }
    },
  },
  hidden: [
    { name: 'One traveller alone', in: { people: 1, pairs: [], group: [0] }, breaks: 'Asking whether everybody knows everybody, oneself included. Nobody stands in the list together with himself.', catches: ['Asks everybody about himself as well'] },
    { name: 'Two old friends', in: { people: 3, pairs: [[2, 0]], group: [0, 2] }, breaks: 'Looking for the pair only in the order of the group. The list has it as [2, 0].', catches: ['Looks for each pair in one order only'] },
    { name: 'A tour guide and two guests', in: { people: 5, pairs: [[3, 0], [4, 3], [3, 1]], group: [3, 0, 1] }, breaks: 'Asking only the first one of the group. 3 knows both others, but those two are strangers.', catches: ['Asks only the first one of the group'] },
    { name: 'Everybody has enough friends', in: { people: 6, pairs: [[0, 1], [3, 0], [1, 4], [2, 5], [4, 2]], group: [0, 1, 2] }, breaks: 'Counting how many people each one knows. Two each would be enough, but some of them are not in the group.', catches: ['Counts friends outside the group too'] },
    { name: 'A list with an old entry', in: { people: 4, pairs: [[1, 2], [0, 3], [2, 3], [2, 1], [1, 0]], group: [2, 1, 3] }, breaks: 'Counting entries and not pairs. Three entries lie inside the group of three, but two of them say the same.', catches: ['Counts a pair twice when it is told twice', 'Counts friends outside the group too'] },
    { name: 'Everything told twice', in: { people: 4, pairs: [[0, 1], [1, 3], [3, 0], [1, 0], [3, 1], [0, 3]], group: [3, 1, 0] }, breaks: 'Counting entries and not pairs. Here they are twice as many as the group has pairs.', catches: ['Counts a pair twice when it is told twice'] },
    { name: 'The last pair of all', in: { people: 5, pairs: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [3, 4], [4, 2]], group: [0, 1, 2, 3] }, breaks: 'Stopping as soon as two people know all others. Only 2 and 3 are strangers, and each has a friend outside.', catches: ['Asks only the first one of the group', 'Counts friends outside the group too'] },
    { name: 'Friends in a circle', in: { people: 5, pairs: [[3, 1], [4, 1], [4, 0], [0, 3]], group: [3, 1, 4, 0] }, breaks: 'Asking only whether those who stand side by side in the group know each other. Here even the last one knows the first, but 3 and 4 are strangers.' },
    { name: 'Two pairs with one number', in: { people: 100000, pairs: [[3, 2], [2, 42951], [67299, 2], [3, 42951], [3, 67299], [42951, 67299]], group: [2, 42951, 67299, 3] }, breaks: 'Turning a pair into the number a · people + b in 32 bits. Then 2 and 3 get the same number as 42,951 and 67,299, and one pair seems to be missing.' },
    { name: 'A large party', size: 200000, make: (r, n) => party(r, n, false), want: () => true, breaks: 'Searching the list for every pair. 632 people are 199,396 pairs, and each search reads about 100,000 entries.', catches: ['search-the-list', 'Looks for each pair in one order only'] },
    { name: 'A large party with a stranger', size: 200000, make: (r, n) => party(r, n, true), want: () => false, breaks: 'Counting entries: one pair is missing and another one told twice, so their number fits. And searching the list, once more.', catches: ['search-the-list', 'Counts a pair twice when it is told twice'] },
    { name: 'Nearly the whole platform', size: 92683, make: (r, n) => crowdOf(r, n, n === 92683 ? 55607 : n), want: () => false, breaks: 'Counting the needed pairs in 32 bits. 92,683 · 92,682 / 2 comes out as 55,607 there, just as many as the list has.' },
    { name: 'Everybody at once', size: 100000, make: (r, n) => crowdOf(r, n, 2 * n), want: () => false, breaks: 'Writing down all pairs of the group before looking for the first one. There are nearly 5 billion of them.' },
  ],
  random(r, n) {
    const people = n ?? r.int(1, 7), group = r.shuffle(upTo(people)).slice(0, n ? Math.min(n, 300) : r.int(1, Math.min(4, people))), pairs = []
    for (let a = 0; a < Math.min(people, 400); a++) for (let b = 0; b < a; b++) {
      const inside = group.includes(a) && group.includes(b)
      if (r.chance(inside ? 0.85 : 0.35)) pairs.push(r.chance(0.5) ? [a, b] : [b, a])
    }
    const more = pairs.length ? Array.from({ length: n ? 3 : r.int(0, 2) }, () => r.pick(pairs)).map(([a, b]) => (r.chance(0.5) ? [a, b] : [b, a])) : []
    return { people, pairs: r.shuffle(pairs).slice(0, n ?? 10).concat(more), group }
  },
  worst(n) {
    const k = Math.floor(Math.sqrt(2 * n)), pairs = upTo(k).flatMap((a) => upTo(a).map((b) => [a, b]))
    return { people: k, pairs, group: upTo(k) }
  },

  approaches: [
    {
      id: 'search-the-list',
      name: 'Search the list for each pair',
      time: 'O(k² · m)', space: 'O(1)',
      growth: false,
      cost: 'A group of k people has k · (k − 1) / 2 pairs, and for each of them you go through up to m entries of the list. For 632 people and 200,000 entries that is about 20 billion looks.',
      idea: [
        'Do it as the conductor would with the list in his hand. Take the first two people of the group and search the list for them. Then the next two, until every pair has had its turn.',
        'An entry fits in both directions: `[4, 1]` and `[1, 4]` mean the same. As soon as one pair is not found, the answer is `false`, and nobody has to search any further.',
      ],
      right: 'The group gets its compartment exactly when no two of its people are strangers. The two loops form each pair of the group once, so if there are two strangers among them, their pair has its turn too. And the search finds a pair if it stands anywhere in the list, whichever way round.',
      use: 'For a handful of people and a short list, where building something first is not worth it.',
      views: { crowd, entries: { type: 'row', index: false, label: 'pairs' } },
      *steps({ people, pairs, group }) {
        const draw = people3d(people, pairs), row = (tone = {}) => ({ cells: pairs.map(name), tone }), done = []
        yield { at: [], say: group.length === 1 ? 'There is only one person in the group, so there is no pair to search for.' : `${pairsText(needed(group))} can be formed out of the group. Search the list for one after the other.`, vars: {}, crowd: draw({ now: group }), entries: row() }
        for (let j = 1; j < group.length; j++) for (let i = 0; i < j; i++) {
          const a = group[i], b = group[j], k = pairs.findIndex((p) => same(p, [a, b])), rest = group.filter((x) => x !== a && x !== b)
          if (k < 0) {
            yield { at: ['ask', 'missing'], say: `${a} and ${b}: read all ${pairs.length} entries, and they are not among them. The group gets no compartment.`, vars: { a, b }, crowd: draw({ bad: [a, b], kept: rest }, { good: done }), entries: row({ gone: upTo(pairs.length) }) }
            return false
          }
          done.push(pairs[k])
          yield { at: 'ask', say: `${a} and ${b}: ${k ? `entry number ${k + 1} is the first that fits` : 'the very first entry fits'}.`, vars: { a, b }, crowd: draw({ now: [a, b], kept: rest }, { good: done }), entries: row({ gone: upTo(k), good: [k] }) }
        }
        yield { at: 'end', say: group.length === 1 ? 'No pair, no strangers. Return true.' : 'Every pair was found. Return true.', vars: {}, crowd: draw({ good: group }, { good: done }), entries: row() }
        return true
      },
      code: {
        python: `
def all_know(people, pairs, group):
    for j in range(len(group)):
        for i in range(j):
            a, b = group[i], group[j]                         #@ ask
            if [a, b] not in pairs and [b, a] not in pairs:   #@ ask
                return False                                  #@ missing
    return True                                               #@ end
`,
        js: `
function allKnow(people, pairs, group) {
  for (let j = 0; j < group.length; j++) {
    for (let i = 0; i < j; i++) {
      const a = group[i], b = group[j];                                         //@ ask
      const known = pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));   //@ ask
      if (!known) return false;                                                 //@ ask missing
    }
  }
  return true;                                                                  //@ end
}
`,
        java: `
class Solution {
  static boolean inList(int[][] pairs, int a, int b) {
    for (int[] p : pairs) {
      if ((p[0] == a && p[1] == b) || (p[0] == b && p[1] == a)) return true;
    }
    return false;
  }

  static boolean allKnow(int people, int[][] pairs, int[] group) {
    for (int j = 0; j < group.length; j++) {
      for (int i = 0; i < j; i++) {
        int a = group[i], b = group[j];              //@ ask
        if (!inList(pairs, a, b)) return false;      //@ ask missing
      }
    }
    return true;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool inList(const vector<vector<int>>& pairs, int a, int b) {
  for (const auto& p : pairs) {
    if ((p[0] == a && p[1] == b) || (p[0] == b && p[1] == a)) return true;
  }
  return false;
}

bool allKnow(int people, const vector<vector<int>>& pairs, const vector<int>& group) {
  for (int j = 0; j < (int)group.size(); j++) {
    for (int i = 0; i < j; i++) {
      int a = group[i], b = group[j];              //@ ask
      if (!inList(pairs, a, b)) return false;      //@ ask missing
    }
  }
  return true;                                     //@ end
}
`,
      },
    },
    {
      id: 'set-of-pairs',
      name: 'Put the pairs into a set, then ask',
      time: 'O(m)', space: 'O(m)',
      cost: 'Filling the set takes one turn for each of the m entries. After that each question is one look, and there are never more than m + 1 of them: as soon as a pair is missing you stop.',
      idea: [
        'The slow part was the search, always through the same list. So read it once and put every pair into a set, in both directions. A set answers with one look whether something is in it.',
        'Then ask for each pair of the group. The first answer “no” ends everything.',
      ],
      right: 'The set holds `(a, b)` exactly when the list names a and b in one of the two orders, because each entry goes in both ways. An entry told twice changes nothing, since a set keeps everything once. So each question gets the same answer as a search through the whole list.',
      use: 'When several groups come with the same list. The set is built once, and each group is only a few looks.',
      views: { crowd, known: { type: 'set', label: 'known, each pair in both directions' } },
      *steps({ people, pairs, group }) {
        const draw = people3d(people, pairs), known = new Set(pairs.flatMap(([a, b]) => [`${a}, ${b}`, `${b}, ${a}`])), done = []
        const set = (tone = {}) => ({ cells: [...known], tone })
        yield { at: pairs.length ? 'note' : [], say: pairs.length ? `Read the list once and put each pair into the set in both directions. ${pairs.length} entries make ${known.size} different ones.` : 'The list is empty, and so is the set.', vars: {}, crowd: draw({ now: group }), known: set() }
        for (let j = 1; j < group.length; j++) for (let i = 0; i < j; i++) {
          const a = group[i], b = group[j], key = `${a}, ${b}`, rest = group.filter((x) => x !== a && x !== b)
          if (!known.has(key)) {
            yield { at: ['ask', 'missing'], say: `Is (${key}) in the set? No. ${a} and ${b} are strangers, so return false.`, vars: {}, crowd: draw({ bad: [a, b], kept: rest }, { good: done }), known: set() }
            return false
          }
          done.push(pairs.find((p) => same(p, [a, b])))
          yield { at: 'ask', say: `Is (${key}) in the set? Yes.`, vars: {}, crowd: draw({ now: [a, b], kept: rest }, { good: done }), known: set({ good: [key] }) }
        }
        yield { at: 'end', say: group.length === 1 ? 'With one person there is nothing to ask. Return true.' : 'All questions were answered with yes. Return true.', vars: {}, crowd: draw({ good: group }, { good: done }), known: set() }
        return true
      },
      code: {
        python: `
def all_know(people, pairs, group):
    known = set()
    for a, b in pairs:
        known.add((a, b))                           #@ note
        known.add((b, a))                           #@ note
    for j in range(len(group)):
        for i in range(j):
            if (group[i], group[j]) not in known:   #@ ask
                return False                        #@ missing
    return True                                     #@ end
`,
        js: `
function allKnow(people, pairs, group) {
  const known = new Set();
  for (const [a, b] of pairs) {
    known.add(a * people + b);                                         //@ note
    known.add(b * people + a);                                         //@ note
  }
  for (let j = 0; j < group.length; j++) {
    for (let i = 0; i < j; i++) {
      if (!known.has(group[i] * people + group[j])) return false;      //@ ask missing
    }
  }
  return true;                                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean allKnow(int people, int[][] pairs, int[] group) {
    Set<Long> known = new HashSet<>();
    for (int[] p : pairs) {
      known.add((long) p[0] * people + p[1]);                                 //@ note
      known.add((long) p[1] * people + p[0]);                                 //@ note
    }
    for (int j = 0; j < group.length; j++) {
      for (int i = 0; i < j; i++) {
        if (!known.contains((long) group[i] * people + group[j])) return false;   //@ ask missing
      }
    }
    return true;                                                              //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

bool allKnow(int people, const vector<vector<int>>& pairs, const vector<int>& group) {
  unordered_set<long long> known;
  known.reserve(2 * pairs.size());
  for (const auto& p : pairs) {
    known.insert((long long)p[0] * people + p[1]);                        //@ note
    known.insert((long long)p[1] * people + p[0]);                        //@ note
  }
  for (int j = 0; j < (int)group.size(); j++) {
    for (int i = 0; i < j; i++) {
      if (!known.count((long long)group[i] * people + group[j])) return false;   //@ ask missing
    }
  }
  return true;                                                            //@ end
}
`,
      },
    },
    {
      id: 'count-the-pairs',
      name: 'Count the different pairs inside the group',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'One mark for each of the n travellers, then one look at each of the m entries. Nobody forms the pairs of the group at all, their number comes out of a formula.',
      idea: [
        'A group of k people has k · (k − 1) / 2 pairs: each of the k people meets k − 1 others, and that counts every pair from both sides.',
        'So do not ask which pair is missing, count how many are there. Go through the list once. An entry counts if both people belong to the group, and only the first time. Then compare the two numbers.',
      ],
      right: 'Every pair that is counted is a pair of the group, and none is counted twice, because the set keeps it once and always with the smaller number first. So the count can never be larger than k · (k − 1) / 2, and it reaches that number only when not a single pair is missing.',
      use: 'To check a group once. It reads the list a single time and needs no lucky order in the group.',
      views: { crowd, found: { type: 'set', label: 'found: different pairs inside the group' } },
      *steps({ people, pairs, group }) {
        const draw = people3d(people, pairs), found = new Set(), good = [], k = group.length, count = needed(group), rest = (p) => group.filter((x) => !p.includes(x))
        yield { at: 'mark', say: `Mark the ${k === 1 ? 'one traveller' : `${k} travellers`} of the group. ${k} · ${k - 1} / 2 = ${count}, so ${count === 1 ? '1 pair has' : `${count} pairs have`} to be found.`, vars: {}, crowd: draw({ kept: group }), found: { cells: [] } }
        for (const p of pairs) {
          const [a, b] = p, out = p.filter((x) => !group.includes(x)), key = name([Math.min(a, b), Math.max(a, b)])
          if (out.length) {
            yield { at: 'look', say: `${a} and ${b}: ${list(out)} ${out.length > 1 ? 'do' : 'does'} not belong to the group, so this entry says nothing.`, vars: { a, b }, crowd: draw({ gone: out, kept: group }, { good: [...good], gone: [p] }), found: { cells: [...found] } }
            continue
          }
          const old = found.has(key)
          found.add(key)
          if (!old) good.push(p)
          yield { at: ['look', 'count'], say: old ? `${a} and ${b} again. The pair is in the set already, so it stays at ${found.size}.` : `${a} and ${b} both belong to the group. That is pair number ${found.size}.`, vars: { a, b }, crowd: draw({ now: [a, b], kept: rest(p) }, { good: [...good] }), found: { cells: [...found], tone: old ? { pair: [key] } : { now: [key] } } }
        }
        const all = found.size === count
        yield { at: 'end', say: `${pairsText(found.size)} found, and ${count} ${count === 1 ? 'is' : 'are'} needed. ${all ? 'Nobody is a stranger: true.' : `${count - found.size === 1 ? 'One is' : `${count - found.size} are`} missing: false.`}`, vars: {}, crowd: draw(all ? { good: group } : { kept: group }, { good }), found: { cells: [...found], tone: all ? { good: [...found] } : {} } }
        return all
      },
      code: {
        python: `
def all_know(people, pairs, group):
    inside = [False] * people
    for x in group:
        inside[x] = True                         #@ mark
    found = set()
    for a, b in pairs:
        if inside[a] and inside[b]:              #@ look
            found.add((min(a, b), max(a, b)))    #@ count
    k = len(group)
    return len(found) == k * (k - 1) // 2        #@ end
`,
        js: `
function allKnow(people, pairs, group) {
  const inside = Array(people).fill(false);
  for (const x of group) inside[x] = true;                 //@ mark
  const found = new Set();
  for (const [a, b] of pairs) {
    if (inside[a] && inside[b]) {                          //@ look
      found.add(Math.min(a, b) * people + Math.max(a, b)); //@ count
    }
  }
  const k = group.length;
  return found.size === (k * (k - 1)) / 2;                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean allKnow(int people, int[][] pairs, int[] group) {
    boolean[] inside = new boolean[people];
    for (int x : group) inside[x] = true;                      //@ mark
    Set<Long> found = new HashSet<>();
    for (int[] p : pairs) {
      int a = p[0], b = p[1];
      if (inside[a] && inside[b]) {                            //@ look
        found.add((long) Math.min(a, b) * people + Math.max(a, b));   //@ count
      }
    }
    long k = group.length;
    return found.size() == k * (k - 1) / 2;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

bool allKnow(int people, const vector<vector<int>>& pairs, const vector<int>& group) {
  vector<bool> inside(people, false);
  for (int x : group) inside[x] = true;                        //@ mark
  unordered_set<long long> found;
  for (const auto& p : pairs) {
    int a = p[0], b = p[1];
    if (inside[a] && inside[b]) {                              //@ look
      found.insert((long long)min(a, b) * people + max(a, b)); //@ count
    }
  }
  long long k = group.size();
  return (long long)found.size() == k * (k - 1) / 2;           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a pair twice when it is told twice',
      js: `
function allKnow(people, pairs, group) {
  const inside = new Set(group), k = group.length;
  const count = pairs.filter(([a, b]) => inside.has(a) && inside.has(b)).length;
  return count === (k * (k - 1)) / 2;
}
`,
    },
    {
      name: 'Looks for each pair in one order only',
      js: `
function allKnow(people, pairs, group) {
  const known = new Set(pairs.map(([a, b]) => a * people + b));
  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) {
      if (!known.has(group[i] * people + group[j])) return false;
    }
  }
  return true;
}
`,
    },
    {
      name: 'Asks only the first one of the group',
      js: `
function allKnow(people, pairs, group) {
  const friends = new Set();
  for (const [a, b] of pairs) {
    if (a === group[0]) friends.add(b);
    if (b === group[0]) friends.add(a);
  }
  return group.slice(1).every((x) => friends.has(x));
}
`,
    },
    {
      name: 'Counts friends outside the group too',
      js: `
function allKnow(people, pairs, group) {
  const friends = Array.from({ length: people }, () => new Set());
  for (const [a, b] of pairs) {
    friends[a].add(b);
    friends[b].add(a);
  }
  return group.every((x) => friends[x].size >= group.length - 1);
}
`,
    },
    {
      name: 'Asks everybody about himself as well',
      js: `
function allKnow(people, pairs, group) {
  const known = new Set();
  for (const [a, b] of pairs) {
    known.add(a * people + b);
    known.add(b * people + a);
  }
  for (const a of group) {
    for (const b of group) {
      if (!known.has(a * people + b)) return false;
    }
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting entries, not pairs', text: 'The number of pairs has to fit exactly, so an entry that stands in the list twice can hide a missing one. Put each pair into a set, always with the smaller number first. Then `[1, 2]` and `[2, 1]` are the same.', wrong: 'Counts a pair twice when it is told twice', shows: { people: 3, pairs: [[0, 1], [1, 0], [1, 2]], group: [0, 1, 2] } },
    { title: 'Forgetting that a pair has no direction', text: 'Whoever asks for (0, 2) and has only (2, 0) in the set gets a “no” for two good friends. Put both directions in, or sort the two numbers before every look.', wrong: 'Looks for each pair in one order only', shows: { people: 3, pairs: [[1, 0]], group: [0, 1] } },
    { title: 'Letting one person speak for all', text: 'That somebody knows all others says nothing about the others. A tour guide knows each of his guests, and the guests have never met. Every pair needs its own answer.', wrong: 'Asks only the first one of the group', shows: { people: 4, pairs: [[1, 0], [1, 3]], group: [1, 0, 3] } },
    { title: 'Multiplying in 32 bits', text: 'In Java and C++ k · (k − 1) for 100,000 people is far above 2 billion, and an `int` turns it into some other number. Make k a `long` before you multiply.' },
  ],
  questions: [
    { q: 'What is a clique?', a: 'A set of points in a network in which any two are linked. The groups that get a compartment are the cliques of the network of friends. A single point counts as one too.' },
    { q: 'Why is the largest such group so hard to find?', a: 'To check one group you read the list once. But there are 2ⁿ groups, and nobody knows a way that is fast for every network and always finds the largest one. Checking is easy here, finding is not.' },
    { q: 'Where does k · (k − 1) / 2 come from?', a: 'Each of the k people can be paired with k − 1 others. That counts every pair twice, once from each side, so half of it is left. For 4 people it is 4 · 3 / 2 = 6.' },
    { q: 'Does it matter that somebody knows people outside the group?', a: 'No. Only pairs in which both belong to the group count. Friends on the platform can neither help nor harm.' },
  ],
  related: ['largest-group-of-friends', 'everybody-knows-but-knows-nobody', 'count-triangles-in-a-graph', 'is-this-network-a-tree'],
}

// As many people as n entries can make a full group of, the rest of the list tells of others. With a stranger the very last pair is missing,
// and another one stands there twice.
function party(r, n, stranger) {
  let k = 2
  while ((k * (k + 1)) / 2 <= n) k++
  const people = Math.max(k + 2, n >> 1), group = r.shuffle(upTo(people)).slice(0, k), pairs = []
  for (let j = 0; j < k; j++) for (let i = 0; i < j; i++) pairs.push(r.chance(0.5) ? [group[i], group[j]] : [group[j], group[i]])
  if (stranger) pairs[pairs.length - 1] = [...pairs[0]].reverse()
  const inside = new Set(group), others = upTo(people).filter((x) => !inside.has(x))
  while (pairs.length < n) { const a = r.pick(others), b = r.pick(group); pairs.push([a, b]) }
  return { people, pairs: r.shuffle(pairs), group }
}
// A group of n, in which only the given number of different pairs know each other
function crowdOf(r, n, count) {
  const pairs = []
  for (let step = 1; pairs.length < count && step < n; step++) for (let a = 0; a + step < n && pairs.length < count; a++) pairs.push([a + step, a])
  return { people: n, pairs: r.shuffle(pairs), group: r.shuffle(upTo(n)) }
}
