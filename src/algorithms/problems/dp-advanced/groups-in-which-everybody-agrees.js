const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const LAST = 1000000
const inSet = (set) => range(0, 21).filter((g) => (set >> g) & 1)
const who = (set) => (set ? `${inSet(set).length === 1 ? 'guest' : 'guests'} ${spoken(inSet(set))}` : 'nobody')
const foesOf = ({ guests, quarrels }) => { const foes = Array(guests).fill(0); for (const [a, b] of quarrels) { foes[a] |= 1 << b; foes[b] |= 1 << a } return foes }
const listsIn = (input) => { const foes = foesOf(input), lists = [1]; for (let g = 0; g < input.guests; g++) for (let set = 0, half = lists.length; set < half; set++) lists.push(lists[set] + lists[set & ~foes[g]]); return lists }
const good = (input) => { const foes = foesOf(input); return range(0, 2 ** input.guests).filter((set) => inSet(set).every((g) => !(foes[g] & set))) }
const power = (c, k) => { let result = 1; for (let i = 0; i < k; i++) result = (result * c) % LAST; return result }
// A quarrel is a line between two guests
const QUARRELS = { type: 'graph', label: 'a line: these two do not get along' }
const SPOT = [[0, 0], [1, 0], [1, 1], [0, 1]]
const people = ({ guests, quarrels }, look = {}) => ({ nodes: range(0, guests), edges: quarrels, pos: range(0, guests).map((i) => SPOT[i]), ...look })
// A cell for every set of guests: 0 and 1 across, 2 and 3 down
const SETS = { type: 'grid', label: 'a cell for each set of guests' }
const sheet = (cells, tone = {}) => ({
  rows: range(0, Math.ceil(cells.length / 4)).map((row) => cells.slice(4 * row, 4 * row + 4)),
  top: ['none', '0', '1', '0, 1'].slice(0, cells.length), left: ['–', '2', '3', '2, 3'].slice(0, Math.ceil(cells.length / 4)),
  tone: Object.fromEntries(Object.entries(tone).map(([look, sets]) => [look, sets.map((set) => [set >> 2, set & 3])])),
})
const pairsOf = (r, guests, each) => r.shuffle(range(0, guests).flatMap((a) => range(0, a).filter((b) => each(a, b)).map((b) => (r.chance(0.5) ? [a, b] : [b, a]))))
const upTo21 = (n) => Math.max(1, Math.min(21, n))

export default {
  rank: 21027,
  title: 'Groups in which everybody agrees',
  known: ['inclusion and exclusion over sets', 'counting covers by independent sets'],
  also: ['chromatic number by inclusion exclusion', 'graph coloring in 2^n', 'set cover counting', 'sum over subsets with signs'],
  level: 'very hard',
  sections: ['bits', 'number-theory'],
  parts: { 'dp-advanced': 'bitmask-dp', bits: 'bitmasks', 'number-theory': 'inclusion-exclusion' },
  tags: ['dynamic programming', 'bitmask', 'counting', 'combinations', 'remainders'],
  topics: [],
  about: 'A guest list for each evening, and nobody may meet an opponent there. In how many ways does everyone get to come at least once?',

  task: [
    'A host has invitations for `evenings` evenings and writes one guest list for each of them. The guests are numbered from 0 to `guests - 1`. Each pair in `quarrels` names two guests who do not get along, and they may never be on the same list.',
    'Everybody has to come at least once, and may come more often. A list may also stay empty, then the host is alone on that evening. Return in how many ways the lists can be written. Two ways are different if at least one evening has another list. The number can be huge, so return only its last six digits, as a number: the remainder after dividing by 1,000,000.',
  ],
  call: {
    name: 'countGuestLists',
    takes: {
      guests: { type: 'int', label: 'Guests', min: 1, max: 21, most: 4 },
      quarrels: { type: 'int[][]', label: 'Pairs who do not get along', min: 0, max: 20, least: 0, upTo: 210, most: 6 },
      evenings: { type: 'int', label: 'Evenings', min: 1, max: 1000, most: 3 },
    },
    gives: 'int',
    valid({ guests, quarrels }) {
      if (quarrels.some((pair) => pair.length !== 2 || pair[0] === pair[1])) return 'Pairs who do not get along: each pair needs two different guests.'
      if (quarrels.some((pair) => pair.some((g) => g >= guests))) return `Pairs who do not get along: the guests go from 0 to ${guests - 1}.`
      if (new Set(quarrels.map(([a, b]) => Math.min(a, b) * 32 + Math.max(a, b))).size < quarrels.length) return 'Pairs who do not get along: each pair comes only once.'
      return undefined
    },
  },
  examples: [
    { in: { guests: 4, quarrels: [[0, 2], [2, 3]], evenings: 2 }, out: 6, why: 'Guest 2 gets along with neither 0 nor 3. So 2 comes on one evening and the other two on the other one: 2 ways. Guest 1 can come on the first evening, on the second or on both: 3 ways. 2 · 3 = 6.' },
    { in: { guests: 2, quarrels: [[0, 1]], evenings: 3 }, out: 12, why: 'On each evening one of them comes or nobody. 6 ways have an evening without guests, in the other 6 one guest comes twice.' },
    { in: { guests: 3, quarrels: [], evenings: 2 }, out: 27, why: 'All get along. Each guest comes on the first evening, on the second or on both: 3 · 3 · 3.' },
    { in: { guests: 3, quarrels: [[0, 1], [0, 2], [1, 2]], evenings: 2 }, out: 0, why: 'Only one of the three can come on an evening, and there are two evenings.' },
  ],
  limits: [
    { is: '1 to 21 guests', so: 'There are 2,097,152 sets of guests. But whoever looks at all pairs of a set and a part of it has 3²¹ of them, more than 10 billion.', met: ({ guests }) => guests === 21 },
    { is: '0 to 210 quarrels', so: 'With 210 all 21 guests quarrel with each other, and only one can come at a time.' },
    { is: '1 to 1,000 evenings', so: 'Going evening by evening over all sets is too much work. All evenings are alike, and that can be used.' },
  ],
  hints: [
    'First forget that everybody has to come. If you know how many lists are allowed at all, in how many ways can all evenings be filled?',
    'Count the allowed lists for every set of guests: those that name only people of this set. Add the guests one by one. What does a new guest change, if it is on the list and if it is not?',
    'Now you know for each set how many ways stay inside it. Some of the ways for all guests leave guest 0 out. In which cell of your table does their number stand? And what is left for guest 1 when you have taken them away?',
  ],
  asks: {
    views: { quarrels: QUARRELS, plan: { type: 'grid', label: 'evenings down, guests across' } },
    *steps(input) {
      const { guests, evenings } = input, plan = (lists, tone = {}) => ({ rows: lists.map((list) => range(0, guests).map((g) => (list.includes(g) ? 'x' : ''))), left: range(1, evenings + 1), top: range(0, guests), tone })
      const ticks = (lists) => lists.flatMap((list, e) => list.map((g) => [e, g]))
      yield { say: `${guests} guests and ${evenings} evenings. A line joins two who must not be on the same list: 0 with 2, and 2 with 3.`, quarrels: people(input), plan: plan([[], []]) }
      yield { say: 'One way: 0 and 3 come first, 1 and 2 on the second evening. Nobody meets an opponent, and everyone has come.', quarrels: people(input), plan: plan([[0, 3], [1, 2]], { good: ticks([[0, 3], [1, 2]]) }) }
      yield { say: 'Guest 1 gets along with all and may come twice. This is another way, and it counts as well.', quarrels: people(input, { tone: { pair: [1] } }), plan: plan([[0, 1, 3], [1, 2]], { good: [[0, 0], [0, 3], [1, 2]], pair: [[0, 1], [1, 1]] }) }
      yield { say: 'This does not count. 2 and 3 do not get along.', quarrels: people(input, { tone: { bad: [2, 3] }, paths: { bad: [[2, 3]] } }), plan: plan([[0, 1], [2, 3]], { bad: [[1, 2], [1, 3]] }) }
      yield { say: 'Nor does this one. Both lists are fine, but guest 2 never comes.', quarrels: people(input, { tone: { bad: [2] } }), plan: plan([[0, 1, 3], [1]], { kept: ticks([[0, 1, 3], [1]]) }) }
      yield { say: 'The evenings are not alike. With the first way the other way round there are 6 in all. Return 6.', quarrels: people(input), plan: plan([[1, 2], [0, 3]], { good: ticks([[1, 2], [0, 3]]) }) }
    },
  },
  hidden: [
    { name: 'One guest, one evening', in: { guests: 1, quarrels: [], evenings: 1 }, breaks: 'Counting every way to fill the evening. The empty list is allowed, but then the only guest never comes.' },
    { name: 'One guest, three evenings', in: { guests: 1, quarrels: [], evenings: 3 }, breaks: 'Letting the guest come only once, or on all three evenings. Every choice but “never” counts, and that makes 7.', catches: ['Lets each guest come only once', 'Leaves no evening empty'] },
    { name: 'Two who never meet', in: { guests: 2, quarrels: [[0, 1]], evenings: 1 }, breaks: 'A quarrel that is noted with guest 0 only. When guest 1 is added, nobody knows of it any more.', catches: ['Notes a quarrel with one of the two only'] },
    { name: 'Three guests, three quarrels', in: { guests: 3, quarrels: [[1, 0], [2, 1], [0, 2]], evenings: 3 }, breaks: 'Taking away the ways without 0, without 1 and without 2, and stopping there. Ways that leave out two of them were taken away twice.', catches: ['Stops after the first subtraction'] },
    { name: 'Five in a ring', in: { guests: 5, quarrels: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]], evenings: 3 }, breaks: 'Thinking that two evenings are enough because everybody quarrels with only two others. A ring of five needs three.', catches: ['Lets each guest come only once', 'Notes a quarrel with one of the two only'] },
    { name: 'Everybody quarrels with guest 3', in: { guests: 4, quarrels: [[3, 0], [3, 1], [3, 2]], evenings: 4 }, breaks: 'Forgetting that evenings may stay empty or repeat a guest. The three others get along and can come in any mix.', catches: ['Lets each guest come only once', 'Leaves no evening empty', 'Stops after the first subtraction'] },
    { name: 'Two circles of friends', in: { guests: 6, quarrels: [[0, 1], [2, 0], [1, 2], [5, 4], [3, 5]], evenings: 4 }, breaks: 'Mixing up the two parts. Nobody of the first three quarrels with one of the last three, so the two counts are multiplied.', catches: ['Notes a quarrel with one of the two only', 'Stops after the first subtraction'] },
    { name: 'Two friends, eighteen evenings', in: { guests: 2, quarrels: [], evenings: 18 }, breaks: 'A remainder below 0. The ways without guest 1 end with larger digits than all ways together, so a million has to be added.', catches: ['Leaves a remainder below 0', 'Lets each guest come only once'] },
    { name: 'Three guests, nineteen evenings', in: { guests: 3, quarrels: [[0, 1]], evenings: 19 }, breaks: 'The same, after several subtractions. The sign may not be dropped either, 491,996 is wrong as well.', catches: ['Leaves a remainder below 0', 'Stops after the first subtraction'] },
    { name: 'Twelve guests, many quarrels', size: 12, make: (r, n) => { const guests = Math.min(12, n); return { guests, quarrels: pairsOf(r, guests, () => r.chance(0.6)), evenings: 5 } }, breaks: 'Ways that leave out many guests at once. Of twelve, up to eleven can be missing, and taking away only those without one of them is far off.', catches: ['Stops after the first subtraction'] },
    { name: 'All 21 get along', size: 21, make: (r, n) => ({ guests: upTo21(n), quarrels: [], evenings: 1000 }), want: ({ guests, evenings }) => Number(((2n ** BigInt(evenings) - 1n) ** BigInt(guests)) % 1000000n), breaks: 'Going through each set and all its parts. With 21 guests these are 10 billion pairs, and here every part is an allowed list.', catches: ['evening-by-evening', 'take-away-the-smaller-sets'] },
    { name: 'All 21 quarrel with each other', size: 21, make: (r, n) => ({ guests: upTo21(n), quarrels: pairsOf(r, upTo21(n), () => true), evenings: 1000 }), want: ({ guests, evenings }) => { let sum = 0n, choose = 1n; for (let j = 0; j <= guests; j++) { sum += (j % 2 ? -1n : 1n) * choose * BigInt(guests + 1 - j) ** BigInt(evenings); choose = (choose * BigInt(guests - j)) / BigInt(j + 1) } return Number(((sum % 1000000n) + 1000000n) % 1000000n) }, breaks: 'Going evening by evening. Only 22 lists are allowed, but there are a thousand evenings and two million sets.', catches: ['evening-by-evening', 'take-away-the-smaller-sets'] },
    { name: '21 guests, quarrels by chance', size: 21, make: 'random', breaks: 'The same number of pairs, whatever the quarrels are like: a table of sets does not get smaller when fewer lists are allowed.', catches: ['evening-by-evening', 'take-away-the-smaller-sets'] },
    { name: '21 guests in pairs who quarrel', size: 21, make: (r, n) => ({ guests: upTo21(n), quarrels: pairsOf(r, upTo21(n), (a, b) => a % 2 === 1 && b === a - 1), evenings: 7 }), want: ({ guests, evenings }) => Number(((3n ** BigInt(evenings) - 2n * 2n ** BigInt(evenings) + 1n) ** BigInt(guests >> 1)) * (guests % 2 ? 2n ** BigInt(evenings) - 1n : 1n) % 1000000n), breaks: 'Trying all lists for few evenings. Seven evenings are not many, but nearly 120,000 lists are allowed for each.', catches: ['evening-by-evening', 'take-away-the-smaller-sets'] },
  ],
  random: (r, n) => { const guests = n ? upTo21(n) : r.int(1, 4), often = r.pick([0.2, 0.5, 0.8]); return { guests, quarrels: pairsOf(r, guests, () => r.chance(n ? 0.25 : often)), evenings: n ? r.int(900, 1000) : r.int(1, 3) } },
  worst: (n) => ({ guests: upTo21(n), quarrels: [], evenings: 1000 }),

  approaches: [
    {
      id: 'evening-by-evening',
      name: 'Evening by evening, with all sets of guests',
      time: 'O(k · g · 2ⁿ)', space: 'O(2ⁿ)',
      growth: false,
      cost: 'k is the number of evenings, g that of the allowed lists and n that of the guests. Every evening joins each allowed list with each set. If 21 guests all get along, one evening alone needs 4 trillion steps.',
      idea: [
        'What has to be known after some evenings? Not the lists themselves, only who has been there so far. So keep a table with a cell for every set of guests, and in it the number of ways in which exactly these people have come.',
        'Before the first evening only the empty set has a way. On each evening try every allowed list: whoever has been there before and whoever is on the list tonight make the new set together. The old number of ways is added there.',
        'After the last evening the cell of all guests holds the answer.',
      ],
      right: 'Each way to write the lists leads through exactly one row of sets, one after each evening, and it is counted in the cell of the set it has reached. Different lists of an evening are added separately, also when they lead to the same set. So no way is lost, and none is counted twice.',
      use: 'Up to about 10 guests and a few evenings. It also works when every evening has rules of its own.',
      views: { quarrels: QUARRELS, ways: { ...SETS, label: 'ways in which just these have come so far' } },
      *steps(input) {
        const { guests, evenings } = input, size = 2 ** guests, lists = good(input)
        let ways = range(0, size).map((set) => (set ? 0 : 1))
        yield { at: ['good', 'begin'], say: `${many(lists.length, 'list')} ${lists.length === 1 ? 'is' : 'are'} allowed, the empty one too. Before the first evening nobody has come, and that is 1 way.`, vars: { evening: 0 }, quarrels: people(input), ways: sheet(ways, { now: [0] }) }
        for (let evening = 1; evening <= evenings; evening++) {
          const before = ways
          ways = Array(size).fill(0)
          if (evening === 1) {
            for (const list of lists) ways[list]++
            yield { at: ['empty', 'join', 'next'], say: 'On the first evening each allowed list is one way, and its guests are the set that has come.', vars: { evening }, quarrels: people(input), ways: sheet(ways, { now: lists }) }
            continue
          }
          for (const list of lists) {
            for (let set = 0; set < size; set++) ways[set | list] = (ways[set | list] + before[set]) % LAST
            const to = [...new Set(before.flatMap((w, set) => (w ? [set | list] : [])))]
            yield { at: [...(list ? [] : ['empty']), 'join', ...(list === lists.at(-1) ? ['next'] : [])], say: `Evening ${evening}, tonight ${who(list)}. ${list ? `Every set that had come gets ${inSet(list).length === 1 ? 'this guest' : 'these'} added, and its ways are counted there.` : 'Nothing changes for any set, all ways are kept.'}`, vars: { evening }, quarrels: people(input, { tone: { now: inSet(list) } }), ways: sheet(ways, { now: to }) }
          }
        }
        yield { at: 'end', say: `The last cell stands for all guests. ${ways.at(-1)} ${ways.at(-1) === 1 ? 'way leads' : 'ways lead'} there.`, vars: {}, quarrels: people(input), ways: sheet(ways, { good: [size - 1] }) }
        return ways.at(-1)
      },
      code: {
        python: `
def count_guest_lists(guests, quarrels, evenings):
    size = 1 << guests
    good = []                                  #@ good
    for group in range(size):
        if all(not (group >> a & 1 and group >> b & 1) for a, b in quarrels):
            good.append(group)
    ways = [1] + [0] * (size - 1)              #@ begin
    for _ in range(evenings):
        later = [0] * size                     #@ empty
        for group in good:
            for come in range(size):
                later[come | group] += ways[come]   #@ join
        ways = [count % 1000000 for count in later]   #@ next
    return ways[size - 1]                      #@ end
`,
        js: `
function countGuestLists(guests, quarrels, evenings) {
  const size = 2 ** guests, good = [];         //@ good
  for (let group = 0; group < size; group++) {
    if (quarrels.every(([a, b]) => !((group >> a) & (group >> b) & 1))) good.push(group);
  }
  let ways = new Array(size).fill(0);
  ways[0] = 1;                                 //@ begin
  for (let evening = 1; evening <= evenings; evening++) {
    const later = new Array(size).fill(0);     //@ empty
    for (const group of good) {
      for (let come = 0; come < size; come++) later[come | group] += ways[come];   //@ join
    }
    ways = later.map((count) => count % 1000000);   //@ next
  }
  return ways[size - 1];                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countGuestLists(int guests, int[][] quarrels, int evenings) {
    int size = 1 << guests;
    List<Integer> good = new ArrayList<>();    //@ good
    for (int group = 0; group < size; group++) {
      boolean fine = true;
      for (int[] q : quarrels) fine &= ((group >> q[0]) & (group >> q[1]) & 1) == 0;
      if (fine) good.add(group);
    }
    long[] ways = new long[size];
    ways[0] = 1;                               //@ begin
    for (int evening = 1; evening <= evenings; evening++) {
      long[] later = new long[size];           //@ empty
      for (int group : good) {
        for (int come = 0; come < size; come++) later[come | group] += ways[come];   //@ join
      }
      for (int come = 0; come < size; come++) later[come] %= 1000000;
      ways = later;                            //@ next
    }
    return (int) ways[size - 1];               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countGuestLists(int guests, vector<vector<int>>& quarrels, int evenings) {
  int size = 1 << guests;
  vector<int> good;                            //@ good
  for (int group = 0; group < size; group++) {
    bool fine = true;
    for (auto& q : quarrels) fine &= ((group >> q[0]) & (group >> q[1]) & 1) == 0;
    if (fine) good.push_back(group);
  }
  vector<long long> ways(size, 0);
  ways[0] = 1;                                 //@ begin
  for (int evening = 1; evening <= evenings; evening++) {
    vector<long long> later(size, 0);          //@ empty
    for (int group : good) {
      for (int come = 0; come < size; come++) later[come | group] += ways[come];   //@ join
    }
    for (auto& count : later) count %= 1000000;
    ways = later;                              //@ next
  }
  return ways[size - 1];                       //@ end
}
`,
      },
    },
    {
      id: 'take-away-the-smaller-sets',
      name: 'Count inside each set, take away its smaller parts',
      time: 'O(3ⁿ)', space: 'O(2ⁿ)',
      growth: false,
      cost: 'n is the number of guests. For each set all its parts are visited, and a guest can be in both, in the set only or in none: 3 choices for each. That makes 531,441 pairs for 12 guests, but 10 billion for 21. The evenings cost next to nothing.',
      idea: [
        'The evenings are only hard because they have to work together to bring everybody in. So ask for less: in how many ways can the lists be written if only people of a set may come, but nobody has to?',
        'Then no evening has anything to do with another one. If `c` lists are allowed inside the set, each evening has `c` choices, and there are `c` to the power of `evenings` ways.',
        'These ways bring in some part of the set each, perhaps all of it. If you know for every smaller part in how many ways exactly this part comes, take these numbers away. What is left are the ways that bring in the whole set.',
      ],
      right: 'Every way that stays inside a set has exactly one set of people who really come, and that is a part of it. So the number of ways inside is the sum over all parts, and taking away the smaller ones leaves those for the set itself. The parts have smaller numbers than the set, so they are ready when they are needed.',
      use: 'Up to about 17 guests. It gives the number for every set of guests, not only for all of them.',
      views: { quarrels: QUARRELS, exactly: { ...SETS, label: 'ways in which exactly these come' } },
      *steps(input) {
        const { guests, evenings } = input, lists = listsIn(input), exactly = []
        const cells = () => range(0, 2 ** guests).map((set) => exactly[set] ?? '')
        yield { at: 'lists', say: `For each set the allowed lists with only these people are counted. For all ${guests === 1 ? 'one' : guests} together there are ${lists.at(-1)}.`, vars: {}, quarrels: people(input), exactly: sheet(cells()) }
        for (let set = 0; set < 2 ** guests; set++) {
          const parts = range(0, set).filter((part) => (part & set) === part), inside = power(lists[set], evenings), less = parts.reduce((sum, part) => sum + exactly[part], 0)
          exactly.push((((inside - less) % LAST) + LAST) % LAST)
          yield {
            at: ['inside', ...(set ? ['less'] : []), 'exact'],
            say: set ? `Only ${who(set)}: ${many(lists[set], 'list')}${evenings > 1 ? `, ${Array(evenings).fill(lists[set]).join(' · ')} = ${inside} ways` : ''}. In ${less} of them somebody never comes. ${exactly[set]} ${exactly[set] === 1 ? 'is' : 'are'} left.` : `If nobody may come, every list stays empty. That is 1 way.`,
            vars: { inside }, quarrels: people(input, { tone: { now: inSet(set) } }), exactly: sheet(cells(), { now: [set], pair: parts }),
          }
        }
        yield { at: 'end', say: `The set of all guests is reached. Return ${exactly.at(-1)}.`, vars: {}, quarrels: people(input), exactly: sheet(cells(), { good: [2 ** guests - 1] }) }
        return exactly.at(-1)
      },
      code: {
        python: `
def count_guest_lists(guests, quarrels, evenings):
    foes = [0] * guests
    for a, b in quarrels:
        foes[a] |= 1 << b
        foes[b] |= 1 << a
    lists = [1]                                #@ lists
    for g in range(guests):
        for group in range(1 << g):
            lists.append(lists[group] + lists[group & ~foes[g]])
    exact = []
    for group in range(1 << guests):
        ways = pow(lists[group], evenings, 1000000)   #@ inside
        part = group
        while part:
            part = (part - 1) & group
            ways -= exact[part]                #@ less
        exact.append(ways % 1000000)           #@ exact
    return exact[-1]                           #@ end
`,
        js: `
function countGuestLists(guests, quarrels, evenings) {
  const size = 2 ** guests, foes = new Array(guests).fill(0);
  for (const [a, b] of quarrels) {
    foes[a] |= 1 << b;
    foes[b] |= 1 << a;
  }
  const lists = [1];                           //@ lists
  for (let g = 0; g < guests; g++) {
    for (let set = 0; set < 1 << g; set++) lists.push(lists[set] + lists[set & ~foes[g]]);
  }
  const exact = new Array(size).fill(0);
  for (let set = 0; set < size; set++) {
    let ways = 1;
    for (let e = 0; e < evenings; e++) ways = (ways * lists[set]) % 1000000;   //@ inside
    for (let part = set; part > 0; ) {
      part = (part - 1) & set;
      ways -= exact[part];                     //@ less
    }
    exact[set] = ((ways % 1000000) + 1000000) % 1000000;   //@ exact
  }
  return exact[size - 1];                      //@ end
}
`,
        java: `
class Solution {
  static int countGuestLists(int guests, int[][] quarrels, int evenings) {
    int size = 1 << guests;
    int[] foes = new int[guests];
    for (int[] q : quarrels) {
      foes[q[0]] |= 1 << q[1];
      foes[q[1]] |= 1 << q[0];
    }
    int[] lists = new int[size];
    lists[0] = 1;                              //@ lists
    for (int g = 0; g < guests; g++) {
      int half = 1 << g;
      for (int set = 0; set < half; set++) {
        lists[half + set] = lists[set] + lists[set & ~foes[g]];
      }
    }
    int[] exact = new int[size];
    for (int set = 0; set < size; set++) {
      long ways = 1;
      for (int e = 0; e < evenings; e++) ways = ways * lists[set] % 1000000;   //@ inside
      for (int part = set; part > 0; ) {
        part = (part - 1) & set;
        ways -= exact[part];                   //@ less
      }
      exact[set] = (int) (((ways % 1000000) + 1000000) % 1000000);   //@ exact
    }
    return exact[size - 1];                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countGuestLists(int guests, vector<vector<int>>& quarrels, int evenings) {
  int size = 1 << guests;
  vector<int> foes(guests, 0);
  for (auto& q : quarrels) {
    foes[q[0]] |= 1 << q[1];
    foes[q[1]] |= 1 << q[0];
  }
  vector<int> lists = {1};                     //@ lists
  for (int g = 0; g < guests; g++) {
    for (int set = 0; set < 1 << g; set++) {
      lists.push_back(lists[set] + lists[set & ~foes[g]]);
    }
  }
  vector<int> exact(size, 0);
  for (int set = 0; set < size; set++) {
    long long ways = 1;
    for (int e = 0; e < evenings; e++) ways = ways * lists[set] % 1000000;   //@ inside
    for (int part = set; part > 0;) {
      part = (part - 1) & set;
      ways -= exact[part];                     //@ less
    }
    exact[set] = ((ways % 1000000) + 1000000) % 1000000;   //@ exact
  }
  return exact[size - 1];                      //@ end
}
`,
      },
    },
    {
      id: 'fold-the-table-guest-by-guest',
      name: 'Fold the table once for each guest',
      time: 'O(2ⁿ · log k)', space: 'O(2ⁿ)',
      growth: false,
      cost: 'n is the number of guests, k that of the evenings. Unfolding and folding the table take 2ⁿ steps each, about two million for 21 guests. The power is worked out at most once for each cell, with about ten products for 1,000 evenings.',
      idea: [
        'Build a table with a cell for each set: how many allowed lists name only people of this set? It begins with one cell, for nobody. Each new guest doubles it. The new cell of a set has all lists without the guest, plus those with them, and on these none of their opponents can stand.',
        'Raise every cell to the power of `evenings`. Now it says in how many ways the lists can be written if only the people of this set may come, whether they do or not.',
        'Then make sure that everybody comes, one guest after the other. Lay the half of the table without the last guest over the half with them and subtract. What is left are the ways in which this guest really comes, and the table is half as large. After the fold for guest 0 a single number is left.',
      ],
      right: 'The folding never loses its meaning: a cell counts the ways that use only its set and the guests folded in so far, and in which each of these comes at least once. Before a fold, the ways without the next guest stand in one half, and the other half allows this guest but does not insist. So the difference is exactly the number of ways in which the guest comes. In the last cell nobody is open any more, and everybody has come.',
      use: 'When many equal choices have to cover everything together, and the count of what stays inside a set is easy. It only counts. Lists that overlap are no trouble, and trying to avoid them would make it harder.',
      views: { quarrels: QUARRELS, table: { ...SETS, label: '0 and 1 across, 2 and 3 down' } },
      *steps(input) {
        const { guests, evenings } = input, foes = foesOf(input)
        let cells = [1]
        yield { at: 'one', say: 'If nobody may come there is one list, the empty one. The table has one cell.', vars: {}, quarrels: people(input), table: sheet(cells, { now: [0] }) }
        for (let g = 0; g < guests; g++) {
          const half = cells.length, lower = foes[g] & (half - 1)
          for (let set = 0; set < half; set++) cells.push(cells[set] + cells[set & ~foes[g]])
          yield {
            at: 'double', say: `Guest ${g} doubles the table. New cell: the lists without ${g} plus those with ${g}${lower ? `, and there ${spoken(inSet(lower), 'or')} cannot be` : half > 1 ? '. Nobody so far quarrels with them' : ''}.`,
            vars: { g }, quarrels: people(input, { tone: { now: [g], bad: inSet(lower) } }), table: sheet(cells, { kept: range(0, half), now: range(half, 2 * half) }),
          }
        }
        const before = cells
        cells = cells.map((c) => power(c, evenings))
        yield { at: 'power', say: evenings === 1 ? 'There is one evening, so each list is one way.' : `Nobody has to come yet, so each evening is free: every cell to the power of ${evenings}. ${before.at(-1)} becomes ${cells.at(-1)}.`, vars: {}, quarrels: people(input), table: sheet(cells, { now: range(0, cells.length) }) }
        for (let g = guests - 1; g >= 0; g--) {
          const half = 2 ** g, from = cells[2 * half - 1], off = cells[half - 1]
          cells = cells.slice(0, 2 * half).map((x, set) => (set < half ? cells[half + set] - x : x))
          yield {
            at: 'fold', say: `Guest ${g} has to come. ${half > 1 ? `The half with ${g} minus the half without: the last cell becomes` : 'Subtract once more:'} ${from} − ${off < 0 ? `(−${-off})` : off} = ${String(cells[half - 1]).replace('-', '−')}.`,
            vars: { g }, quarrels: people(input, { tone: { now: [g], kept: range(g + 1, guests) } }), table: sheet(cells, { now: range(0, half), gone: range(half, 2 * half) }),
          }
        }
        const answer = ((cells[0] % LAST) + LAST) % LAST
        yield { at: 'end', say: `Everybody has been folded in. One cell is left, return ${answer}.`, vars: {}, quarrels: people(input, { tone: { good: range(0, guests) } }), table: sheet([answer], { good: [0] }) }
        return answer
      },
      code: {
        python: `
def count_guest_lists(guests, quarrels, evenings):
    foes = [0] * guests
    for a, b in quarrels:
        foes[a] |= 1 << b
        foes[b] |= 1 << a
    lists = [1]                                #@ one
    for g in range(guests):
        open_to = ~foes[g]
        lists += [count + lists[group & open_to] for group, count in enumerate(lists)]   #@ double
    known = {count: pow(count, evenings, 1000000) for count in set(lists)}
    ways = [known[count] for count in lists]   #@ power
    while len(ways) > 1:
        half = len(ways) // 2
        ways = [come - none for none, come in zip(ways, ways[half:])]   #@ fold
    return ways[0] % 1000000                   #@ end
`,
        js: `
function countGuestLists(guests, quarrels, evenings) {
  const size = 2 ** guests, foes = new Array(guests).fill(0);
  for (const [a, b] of quarrels) {
    foes[a] |= 1 << b;
    foes[b] |= 1 << a;
  }
  const lists = new Array(size).fill(1);       //@ one
  for (let g = 0; g < guests; g++) {
    const half = 1 << g;
    for (let set = 0; set < half; set++) {
      lists[half + set] = lists[set] + lists[set & ~foes[g]];   //@ double
    }
  }
  const known = new Array(size + 1).fill(-1);
  const ways = lists.map((count) => {
    if (known[count] >= 0) return known[count];
    let result = 1, base = count % 1000000;
    for (let left = evenings; left > 0; left >>= 1) {
      if (left & 1) result = (result * base) % 1000000;
      base = (base * base) % 1000000;
    }
    return (known[count] = result);            //@ power
  });
  for (let half = size / 2; half >= 1; half /= 2) {
    for (let set = 0; set < half; set++) ways[set] = ways[half + set] - ways[set];   //@ fold
  }
  return ((ways[0] % 1000000) + 1000000) % 1000000;   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countGuestLists(int guests, int[][] quarrels, int evenings) {
    int size = 1 << guests;
    int[] foes = new int[guests];
    for (int[] q : quarrels) {
      foes[q[0]] |= 1 << q[1];
      foes[q[1]] |= 1 << q[0];
    }
    int[] lists = new int[size];
    lists[0] = 1;                              //@ one
    for (int g = 0; g < guests; g++) {
      int half = 1 << g;
      for (int set = 0; set < half; set++) {
        lists[half + set] = lists[set] + lists[set & ~foes[g]];   //@ double
      }
    }
    int[] known = new int[size + 1];
    Arrays.fill(known, -1);
    long[] ways = new long[size];
    for (int set = 0; set < size; set++) {
      int count = lists[set];
      if (known[count] < 0) {
        long result = 1, base = count % 1000000;
        for (int left = evenings; left > 0; left >>= 1) {
          if ((left & 1) == 1) result = result * base % 1000000;
          base = base * base % 1000000;
        }
        known[count] = (int) result;
      }
      ways[set] = known[count];                //@ power
    }
    for (int half = size / 2; half >= 1; half /= 2) {
      for (int set = 0; set < half; set++) ways[set] = ways[half + set] - ways[set];   //@ fold
    }
    return (int) (((ways[0] % 1000000) + 1000000) % 1000000);   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countGuestLists(int guests, vector<vector<int>>& quarrels, int evenings) {
  int size = 1 << guests;
  vector<int> foes(guests, 0);
  for (auto& q : quarrels) {
    foes[q[0]] |= 1 << q[1];
    foes[q[1]] |= 1 << q[0];
  }
  vector<int> lists(size, 1);                  //@ one
  for (int g = 0; g < guests; g++) {
    int half = 1 << g;
    for (int set = 0; set < half; set++) {
      lists[half + set] = lists[set] + lists[set & ~foes[g]];   //@ double
    }
  }
  vector<int> known(size + 1, -1);
  vector<long long> ways(size);
  for (int set = 0; set < size; set++) {
    int count = lists[set];
    if (known[count] < 0) {
      long long result = 1, base = count % 1000000;
      for (int left = evenings; left > 0; left >>= 1) {
        if (left & 1) result = result * base % 1000000;
        base = base * base % 1000000;
      }
      known[count] = result;
    }
    ways[set] = known[count];                  //@ power
  }
  for (int half = size / 2; half >= 1; half /= 2) {
    for (int set = 0; set < half; set++) ways[set] = ways[half + set] - ways[set];   //@ fold
  }
  return ((ways[0] % 1000000) + 1000000) % 1000000;   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Lets each guest come only once',
      js: `
function countGuestLists(guests, quarrels, evenings) {
  const size = 2 ** guests, foes = new Array(guests).fill(0);
  for (const [a, b] of quarrels) { foes[a] |= 1 << b; foes[b] |= 1 << a; }
  const fine = new Array(size).fill(true);
  for (let g = 0; g < guests; g++) {
    for (let set = 0; set < 1 << g; set++) fine[set | (1 << g)] = fine[set] && !(set & foes[g]);
  }
  let ways = new Array(size).fill(0);
  ways[0] = 1;
  for (let evening = 1; evening <= evenings; evening++) {
    const later = new Array(size).fill(0);
    for (let set = 0; set < size; set++) {
      for (let list = set; ; list = (list - 1) & set) {
        if (fine[list]) later[set] += ways[set ^ list];
        if (!list) break;
      }
      later[set] %= 1000000;
    }
    ways = later;
  }
  return ways[size - 1];
}
`,
    },
    {
      name: 'Stops after the first subtraction',
      js: `
function countGuestLists(guests, quarrels, evenings) {
  const foes = new Array(guests).fill(0), lists = [1], all = 2 ** guests - 1;
  for (const [a, b] of quarrels) { foes[a] |= 1 << b; foes[b] |= 1 << a; }
  for (let g = 0; g < guests; g++) {
    for (let set = 0; set < 1 << g; set++) lists.push(lists[set] + lists[set & ~foes[g]]);
  }
  const ways = (set) => {
    let result = 1;
    for (let e = 0; e < evenings; e++) result = (result * lists[set]) % 1000000;
    return result;
  };
  let answer = ways(all);
  for (let g = 0; g < guests; g++) answer -= ways(all ^ (1 << g));
  return ((answer % 1000000) + 1000000) % 1000000;
}
`,
    },
    {
      name: 'Leaves a remainder below 0',
      js: `
function countGuestLists(guests, quarrels, evenings) {
  const foes = new Array(guests).fill(0), lists = [1];
  for (const [a, b] of quarrels) { foes[a] |= 1 << b; foes[b] |= 1 << a; }
  for (let g = 0; g < guests; g++) {
    for (let set = 0; set < 1 << g; set++) lists.push(lists[set] + lists[set & ~foes[g]]);
  }
  const known = new Map();
  let ways = lists.map((count) => {
    if (!known.has(count)) {
      let result = 1;
      for (let e = 0; e < evenings; e++) result = (result * count) % 1000000;
      known.set(count, result);
    }
    return known.get(count);
  });
  for (let g = guests - 1; g >= 0; g--) {
    const half = 1 << g;
    ways = Array.from({ length: half }, (_, set) => (ways[set | half] - ways[set]) % 1000000);
  }
  return ways[0];
}
`,
    },
    {
      name: 'Notes a quarrel with one of the two only',
      js: `
function countGuestLists(guests, quarrels, evenings) {
  const size = 2 ** guests, foes = new Array(guests).fill(0);
  for (const [a, b] of quarrels) foes[a] |= 1 << b;
  const lists = new Array(size).fill(1);
  for (let g = 0; g < guests; g++) {
    for (let set = 0; set < 1 << g; set++) lists[set | (1 << g)] = lists[set] + lists[set & ~foes[g]];
  }
  const known = new Array(size + 1).fill(-1);
  const ways = lists.map((count) => {
    if (known[count] < 0) {
      known[count] = 1;
      for (let e = 0; e < evenings; e++) known[count] = (known[count] * count) % 1000000;
    }
    return known[count];
  });
  for (let half = size / 2; half >= 1; half /= 2) {
    for (let set = 0; set < half; set++) ways[set] = ways[half + set] - ways[set];
  }
  return ((ways[0] % 1000000) + 1000000) % 1000000;
}
`,
    },
    {
      name: 'Leaves no evening empty',
      js: `
function countGuestLists(guests, quarrels, evenings) {
  const size = 2 ** guests, foes = new Array(guests).fill(0);
  for (const [a, b] of quarrels) { foes[a] |= 1 << b; foes[b] |= 1 << a; }
  const lists = new Array(size).fill(1);
  for (let g = 0; g < guests; g++) {
    for (let set = 0; set < 1 << g; set++) lists[set | (1 << g)] = lists[set] + lists[set & ~foes[g]];
  }
  const known = new Array(size + 1).fill(-1);
  const ways = lists.map((count) => {
    if (known[count] < 0) {
      known[count] = 1;
      for (let e = 0; e < evenings; e++) known[count] = (known[count] * (count - 1)) % 1000000;
    }
    return known[count];
  });
  for (let half = size / 2; half >= 1; half /= 2) {
    for (let set = 0; set < half; set++) ways[set] = ways[half + set] - ways[set];
  }
  return ((ways[0] % 1000000) + 1000000) % 1000000;
}
`,
    },
  ],
  mistakes: [
    { title: 'Splitting the guests up', text: 'If every guest gets exactly one evening, the lists never overlap. That is another and even harder question. Here somebody may come on several evenings, and all these ways count.', wrong: 'Lets each guest come only once', shows: { guests: 2, quarrels: [], evenings: 2 } },
    { title: 'Forgetting that everybody has to come', text: 'The number of allowed lists to the power of the evenings counts every way to fill them, also those in which a guest is never invited, and even the one in which all lists are empty.' },
    { title: 'Taking the same ways away twice', text: 'The ways without guest 0 and the ways without guest 1 overlap: some leave out both. Whoever subtracts one after the other from the same total takes these away twice. Folding avoids it, because the second subtraction only sees ways in which the first guest has come.', wrong: 'Stops after the first subtraction', shows: { guests: 2, quarrels: [], evenings: 1 } },
    { title: 'A quarrel that works one way only', text: 'When guest 3 is added, the table asks who of the guests 0 to 2 cannot be on the same list. If the pair was noted only with the other one, guest 3 knows nothing of it. Note each pair with both.', wrong: 'Notes a quarrel with one of the two only', shows: { guests: 3, quarrels: [[0, 2]], evenings: 1 } },
  ],
  questions: [
    { q: 'How many evenings are needed at least?', a: 'The smallest number for which there is any way at all, so raise `evenings` from 1 until the count is no longer 0. This is the chromatic number of the network of quarrels. But work with the exact count then, or with remainders by several large primes: the last six digits can all be 0 although there are ways.' },
    { q: 'Why are overlapping lists easier to count than separate ones?', a: 'Because the evenings then know nothing of each other, and their choices can be multiplied. As soon as a guest may come only once, each evening depends on all the others. The help is to keep, for each set, the allowed lists by their length, and to ask for lengths that add up to the number of guests.' },
    { q: 'What has folding to do with inclusion and exclusion?', a: 'It is the same sum, done in small portions. Written out, every set is added if an even number of guests is missing and subtracted if it is odd. Folding spreads these signs by itself, guest after guest, and nobody has to count bits.' },
    { q: 'Can I see the numbers for the other sets of guests too?', a: 'Yes. Subtract in place: for every guest, and every set with this guest, take away the cell without them, and do not shrink the table. Then each cell holds the ways in which exactly its people come. That takes n · 2ⁿ steps in place of 2ⁿ.' },
    { q: 'What if the host does not want to be alone on any evening?', a: 'Then the empty list falls away, and each set has one allowed list fewer. Subtract 1 from each cell before the power is taken. Everything else stays as it is.' },
  ],
  related: ['sum-over-all-subsets', 'colour-a-map-with-k-colours', 'smallest-team-with-all-skills', 'nobody-gets-their-own', 'ways-to-form-k-groups', 'largest-group-of-friends'],
}
