const MOD = 1000000007
const range = (n) => Array.from({ length: n }, (_, i) => i)
// How many evenings the drawing needs, and a number as its row of zeros and ones
const widthOf = (free) => Math.max(1, Math.max(...free).toString(2).length)
const row = (x, width) => x.toString(2).padStart(width, '0')
const ones = (x) => [...x.toString(2)].filter((c) => c === '1').length
const table = (free, width, tone = {}) => ({ rows: free.map((x) => [...row(x, width)].map(Number)), top: range(width).map((c) => width - 1 - c), left: free.map((_, i) => `singer ${i}`), tone })
const people = (n) => (n === 1 ? '1 friend' : `${n} friends`)
const groups = (n) => (n === 1 ? '1 group' : `${n} groups`)
const powers = (n) => range(n).reduce((list) => [...list, (list.at(-1) * 2) % MOD], [1])
const signed = (x) => ((x % MOD) + MOD) % MOD
// For each set of evenings: how many friends have time on all of them
function whoCan(free, width) {
  const can = Array(2 ** width).fill(0)
  for (const x of free) can[x]++
  for (let bit = 1; bit < can.length; bit *= 2) for (let set = 0; set < can.length; set++) if (!(set & bit)) can[set] += can[set | bit]
  return can
}
// The sets that are drawn: all of them for up to three evenings, else the first ones that suit anybody
const drawnSets = (can) => (can.length <= 8 ? range(can.length) : range(can.length).filter((set) => can[set] > 0).slice(0, 8))

export default {
  rank: 27009,
  title: 'Groups without a common evening',
  known: ['Inclusion and exclusion'],
  also: ['count selections by their and', 'count subsequences with and equal to zero', 'subsets whose bitwise and is zero', 'superset sums', 'sum over subsets'],
  level: 'hard',
  sections: ['dp-advanced', 'number-theory'],
  parts: { bits: 'bitmasks', 'dp-advanced': 'bitmask-dp', 'number-theory': 'inclusion-exclusion' },
  tags: ['bitmask', 'counting', 'dynamic programming', 'combinations'],
  topics: [],
  about: 'Singers have ticked the evenings on which they have time. How many groups among 200,000 people share no evening at all?',

  task: [
    'A choir looks for a date. There are 18 evenings with the numbers 0 to 17, and each singer has ticked the free ones. The ticks of one singer are kept as one number: evening 0 counts 1, evening 1 counts 2, evening 2 counts 4, and so on. These numbers are the list `free`.',
    'Any choice of one or more singers is a group. Return how many groups have no evening on which all of them have time.',
    'Two groups are different if they are not the same people, even when the ticks are the same. The number can be huge, so return its remainder when it is divided by 1,000,000,007.',
  ],
  call: {
    name: 'groupsWithoutEvening',
    takes: { free: { type: 'int[]', label: 'Free evenings of each singer', min: 0, max: 262143, least: 1, upTo: 200000, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { free: [5, 6, 3, 5] }, out: 3, why: 'In base two these are 101, 110, 011 and 101. Any two of them share an evening. The three groups without one are the singers 0, 1, 2, the singers 1, 2, 3, and all four together.' },
    { in: { free: [0, 4, 0] }, out: 6, why: 'Two singers have no time at all. Every group with one of them has no common evening. Of the seven groups only the one with singer 1 alone is left out.' },
    { in: { free: [7, 7] }, out: 0, why: 'Both have time on the same three evenings, and so does every group.' },
  ],
  limits: [
    { is: '1 to 200,000 singers', so: 'The number of groups has about 60,000 digits then. Nobody can go through them, and everything has to be counted with remainders.' },
    { is: 'Each number between 0 and 262,143', so: 'These are 18 evenings and so 262,144 different sets of evenings. Going through all singers for each set would be 52 billion looks.' },
  ],
  hints: [
    'It is easier to count the groups that do have time together on certain evenings. Say 8 singers can come on Monday: how many groups can be made of them?',
    'Take all groups, take away those that share evening 0, those that share evening 1, and so on. A group that shares two evenings is taken away twice then. What has to be added again?',
    'You need, for each set of evenings, how many singers have ticked all of it. Start with those who ticked exactly this set, and hand the numbers on from larger sets to smaller ones, one evening after the other.',
  ],
  asks: {
    views: { table: { type: 'grid', label: 'who has time on which evening' } },
    *steps({ free }) {
      const draw = (say, tone = {}) => ({ say, table: { ...table(free, 3, tone), left: free.map((_, i) => `singer ${i}`) } })
      yield draw('Four singers and three evenings. The 5 is 101 in base two: time on the evenings 2 and 0.')
      yield draw('The singers 0 and 1 can both come on evening 2. This group has a date, so it does not count.', { bad: [[0, 0], [1, 0]] })
      yield draw('The singers 0, 1 and 2: on every evening one of them has no time. This group counts.', { good: [[0, 1], [1, 2], [2, 0]] })
      yield draw('Singer 3 has the same ticks as singer 0, but is another person. So 1, 2 and 3 are a second group.', { good: [[1, 2], [2, 0], [3, 1]] })
      yield draw('All four together have no date either. No other group is like that. Return 3.', { good: [[0, 1], [1, 2], [2, 0], [3, 1]] })
    },
  },
  hidden: [
    { name: 'One who never has time', in: { free: [0] }, breaks: 'Looking for two singers who do not fit together. Somebody who has ticked nothing is such a group already.', catches: ['Looks only at pairs'] },
    { name: 'One with one evening', in: { free: [4] }, breaks: 'Counting the group with nobody in it, or taking a single singer for a group without an evening. This one can come on evening 2.' },
    { name: 'The same ticks twice', in: { free: [1, 2, 2] }, breaks: 'Throwing equal numbers together. The second and the third singer are two people, which makes three groups.', catches: ['Counts equal ticks only once'] },
    { name: 'Everybody on another evening', in: { free: [1, 2, 4, 8] }, breaks: 'Stopping at groups of two. The four groups of three and the whole choir have no common evening either.', catches: ['Looks only at pairs'] },
    { name: 'Two shared evenings', in: { free: [3, 3] }, breaks: 'Taking away the groups of each evening and adding nothing again. All three groups share both evenings and are taken away twice.', catches: ['Takes each evening away once'] },
    { name: 'Nobody ticked exactly one evening', in: { free: [6, 5, 3] }, breaks: 'Counting only those who ticked exactly a set of evenings. Two singers have time on evening 0, but nobody has ticked it alone.', catches: ['Asks for exactly these ticks'] },
    { name: 'Some tick much, some little', in: { free: [15, 7, 9, 6] }, breaks: 'Handing the numbers on to larger sets and not to smaller ones. The first singer can come on all four evenings, and so on each single one.', catches: ['Hands on to the larger sets'] },
    { name: 'The last evening', in: { free: [131072, 262143, 131071, 65536] }, breaks: 'A table or a loop that ends at evening 16. The first singer has time only on evening 17.' },
    { name: 'Thirty-one singers', in: { free: [11, 5, 1, 5, 11, 7, 5, 6, 7, 5, 11, 5, 1, 3, 11, 1, 11, 5, 9, 5, 12, 3, 3, 11, 11, 5, 1, 1, 1, 3, 1] }, breaks: 'A remainder that is left below zero. All groups leave a smaller remainder here than those of evening 0 alone, so the difference is negative.', catches: ['Leaves the remainder below zero'] },
    { name: 'Two thousand singers, ten evenings', size: 2000, make: (r, n) => ({ free: r.ints(n, 0, 1023).map((x, i) => (i % 3 ? x | r.int(0, 1023) : x)) }), breaks: 'Working out a power of two first and taking the remainder later. It has hundreds of digits here.', catches: ['Takes the remainder only at the end', 'Takes each evening away once', 'Swaps the two loops'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Keeping a list of all common evenings and going through it for each singer. Soon it holds tens of thousands of sets.', catches: ['join-one-by-one', 'set-by-set', 'Swaps the two loops'] },
    { name: 'Largest size, each misses one evening', size: 200000, make: (r, n) => ({ free: r.shuffle(Array.from({ length: n }, (_, i) => 262143 - 2 ** (i % 18))) }), want: ({ free }) => {
      const missing = range(18).map((k) => free.filter((x) => x === 262143 - 2 ** k).length)
      let all = 1n
      for (const many of missing) { let p = 1n; for (let i = 0; i < many; i++) p = (p * 2n) % BigInt(MOD); all = (all * (p - 1n + BigInt(MOD))) % BigInt(MOD) }
      return Number(all)
    }, breaks: 'The same list at its worst: after a few singers all 262,144 sets stand in it, and every later one has to be joined to each.', catches: ['join-one-by-one', 'set-by-set'] },
    { name: 'Largest size, nobody has time', size: 200000, make: (r, n) => ({ free: Array(n).fill(0) }), want: ({ free }) => { let p = 1; for (let i = 0; i < free.length; i++) p = (p * 2) % MOD; return p - 1 }, breaks: 'Numbers of groups that do not fit into any type. Every one of the groups counts, and there are 2 to the power of 200,000, less one.', catches: ['Takes the remainder only at the end', 'Counts equal ticks only once', 'Looks only at pairs'] },
  ],
  random: (r, n) => ({ free: n ? r.ints(n, 0, 262143) : r.ints(r.int(1, 6), 0, r.pick([3, 7, 15])) }),
  worst: (n) => ({ free: Array.from({ length: n }, (_, i) => 262143 - 2 ** (i % 18)) }),

  approaches: [
    {
      id: 'join-one-by-one',
      name: 'Let the singers join all groups one by one',
      time: 'O(n · 2ᵇ)', space: 'O(2ᵇ)', growth: false,
      cost: 'b is the number of evenings. The list can hold all 2ᵇ sets of evenings, and each of the n singers goes through it once. With 200,000 singers and 18 evenings that is up to 52 billion steps.',
      idea: [
        'For a group only one thing matters: the evenings that all of its people share. That is the AND of their numbers. So do not keep the groups, keep for each set of evenings how many groups share exactly this set.',
        'A new singer is a group alone, and can also join each group that is there already. The evenings that are left are the AND of both, so the counts move to the new sets, while the old groups stay as well.',
      ],
      right: 'Each group is built once, by adding its people in the order of the list. So after the last singer every group stands in exactly one count, the one for its common evenings. Those with the AND 0 share no evening, and that is the question.',
      use: 'For a few hundred singers, or when there are few different sets of evenings. It also tells how many groups share any other set.',
      views: { table: { type: 'grid', label: 'free evenings' }, groups: { type: 'map', label: 'common evenings, number of groups' } },
      *steps({ free }) {
        const width = widthOf(free), show = (map) => [...map].sort((a, b) => b[0] - a[0]).map(([set, many]) => [row(set, width), many])
        let counts = new Map()
        yield { at: 'begin', say: 'No singer has been looked at, so there is no group yet.', vars: {}, table: table(free, width), groups: { pairs: [] } }
        for (const [i, x] of free.entries()) {
          const grown = new Map(counts), before = signed([...counts.values()].reduce((a, b) => a + b, 0)), touched = new Set([row(x, width)])
          grown.set(x, ((grown.get(x) ?? 0) + 1) % MOD)
          for (const [both, many] of counts) { grown.set(both & x, ((grown.get(both & x) ?? 0) + many) % MOD); touched.add(row(both & x, width)) }
          counts = grown
          yield { at: ['alone', ...(i ? ['join'] : [])], say: i ? `Singer ${i} has ${row(x, width)}. That is one group alone, and a new one with ${before === 1 ? 'the group so far' : `each of the ${before} groups so far`}, by an AND.` : `Singer 0 has ${row(x, width)}. Alone this is the first group.`, vars: { x }, table: table(free, width, { now: range(width).map((c) => [i, c]) }), groups: { pairs: show(counts), tone: { now: [...touched] } } }
        }
        const none = row(0, width), answer = counts.get(0) ?? 0
        yield { at: 'end', say: answer ? `${row(0, width)} means that no evening is left. That is so for ${groups(answer)}.` : 'No group has come down to nothing but zeros. The answer is 0.', vars: {}, table: table(free, width), groups: { pairs: show(counts), tone: answer ? { good: [none] } : {} } }
        return answer
      },
      code: {
        python: `
def groups_without_evening(free):
    mod = 1_000_000_007
    groups = {}                                      #@ begin
    for x in free:
        grown = dict(groups)
        grown[x] = (grown.get(x, 0) + 1) % mod       #@ alone
        for both, many in groups.items():
            common = both & x                        #@ join
            grown[common] = (grown.get(common, 0) + many) % mod  #@ join
        groups = grown
    return groups.get(0, 0)                          #@ end
`,
        js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007;
  let groups = new Map();                            //@ begin
  for (const x of free) {
    const grown = new Map(groups);
    grown.set(x, ((grown.get(x) ?? 0) + 1) % mod);   //@ alone
    for (const [both, many] of groups) {
      const common = both & x;                       //@ join
      grown.set(common, ((grown.get(common) ?? 0) + many) % mod);  //@ join
    }
    groups = grown;
  }
  return groups.get(0) ?? 0;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int groupsWithoutEvening(int[] free) {
    final int mod = 1000000007;
    Map<Integer, Integer> groups = new HashMap<>();  //@ begin
    for (int x : free) {
      Map<Integer, Integer> grown = new HashMap<>(groups);
      grown.merge(x, 1, (a, b) -> (a + b) % mod);    //@ alone
      for (Map.Entry<Integer, Integer> group : groups.entrySet()) {
        int common = group.getKey() & x;             //@ join
        grown.merge(common, group.getValue(), (a, b) -> (a + b) % mod);  //@ join
      }
      groups = grown;
    }
    return groups.getOrDefault(0, 0);                //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int groupsWithoutEvening(const vector<int>& free) {
  const int mod = 1000000007;
  unordered_map<int, int> groups;                    //@ begin
  for (int x : free) {
    unordered_map<int, int> grown = groups;
    grown[x] = (grown[x] + 1) % mod;                 //@ alone
    for (const auto& [both, many] : groups) {
      int& count = grown[both & x];                  //@ join
      count = (count + many) % mod;                  //@ join
    }
    groups = move(grown);
  }
  return groups.count(0) ? groups[0] : 0;            //@ end
}
`,
      },
    },
    {
      id: 'set-by-set',
      name: 'Ask for each set of evenings who can come',
      time: 'O(n · 2ᵇ)', space: 'O(n + 2ᵇ)', growth: false,
      cost: 'For each of the 2ᵇ sets all n singers are looked at once. That are the same 52 billion looks at the largest size, but without a list that grows.',
      idea: [
        'Turn the question round. If c singers have time on evening 0, then every choice among them shares this evening: 2ᶜ − 1 groups. That is easy to count, for one evening as for any set of them.',
        'Begin with all groups. Take away those that share evening 0, those that share evening 1, and so on. A group that shares two evenings has been taken away twice now, so add the groups for every two evenings again. Then three are wrong, and they are taken away.',
        'So go through all sets of evenings, count who has ticked the whole set, and add 2ᶜ − 1 for a set of even size, or take it away for an odd one.',
      ],
      right: 'Look at one group and the evenings that all its people share. It is counted once for each set made of these evenings, with plus or minus. If there is at least one shared evening, half of the sets have even size and half odd, so the group adds up to 0. If there is none, only the empty set is left, with a plus: the group counts once.',
      use: 'When there are few evenings. This way of counting with plus and minus helps whenever “none of them” is asked and “all of these” is easy.',
      views: { table: { type: 'grid', label: 'free evenings' }, sets: { type: 'grid', look: 'table', label: 'each set: who can come, groups with + or −' } },
      *steps({ free }) {
        const width = widthOf(free), can = whoCan(free, width), sets = drawnSets(can), power = powers(free.length), done = []
        const names = sets.map((set) => row(set, width)), show = (tone = {}) => ({ rows: sets.map((set, k) => (k < done.length ? [can[set], done[k]] : ['', ''])), left: names, top: ['come', '±'], tone })
        let total = 0
        yield { at: 'begin', say: `With ${width === 1 ? 'one evening' : `${width} evenings`} there are ${can.length} sets, from none at all to all of them.`, vars: { total }, table: table(free, width), sets: show() }
        for (const [k, set] of sets.entries()) {
          const some = signed(power[can[set]] - 1), odd = ones(set) % 2
          total = signed(odd ? total - some : total + some)
          done.push(some ? `${odd ? '−' : '+'}${some}` : '0')
          const cells = free.flatMap((x, i) => ((x & set) === set ? [...row(set, width)].flatMap((c, j) => (c === '1' ? [[i, j]] : [])) : []))
          yield { at: ['who', odd ? 'minus' : 'plus'], say: set === 0 ? `No evening is asked for: all ${free.length} can come, and they make ${groups(some)}.` : `${row(set, width)}: ${can[set] ? `${can[set]} can come, that is ${groups(some)}. ${ones(set) === 1 ? 'One evening' : `${ones(set)} evenings`}, so ${odd ? 'take away' : 'add'}` : `nobody can come on all of them, so there is nothing to ${odd ? 'take away' : 'add'}`}.`, vars: { some }, table: table(free, width, { now: cells }), sets: show({ [odd ? 'bad' : 'good']: [[k, 0], [k, 1]] }) }
        }
        let all = 0
        for (let set = 0; set < can.length; set++) all = signed(all + (ones(set) % 2 ? -1 : 1) * (power[can[set]] - 1))
        if (can.length > 8 && sets.length < can.length) yield { at: [], say: `The other ${can.length - sets.length} sets are done in the same way.`, vars: {}, table: table(free, width) }
        yield { at: 'end', say: `All sets are done. What remains after plus and minus is ${groups(all)} without a common evening.`, vars: {}, table: table(free, width), sets: show() }
        return all
      },
      code: {
        python: `
def groups_without_evening(free):
    mod, total = 1_000_000_007, 0                    #@ begin
    size = 2                                         #@ begin
    while size <= max(free):
        size *= 2
    for chosen in range(size):
        can = 0
        for x in free:
            if x & chosen == chosen:                 #@ who
                can += 1
        some = pow(2, can, mod) - 1                  #@ who
        if bin(chosen).count('1') % 2:
            total -= some                            #@ minus
        else:
            total += some                            #@ plus
    return total % mod                               #@ end
`,
        js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007, power = [1];
  let most = 0, size = 2, total = 0;                 //@ begin
  for (const x of free) {
    if (x > most) most = x;
    power.push((power[power.length - 1] * 2) % mod);
  }
  while (size <= most) size *= 2;
  const odd = new Uint8Array(size);
  for (let chosen = 0; chosen < size; chosen++) {
    odd[chosen] = odd[chosen >> 1] ^ (chosen & 1);
    let can = 0;
    for (const x of free) {
      if ((x & chosen) === chosen) can++;            //@ who
    }
    const some = power[can] - 1;                     //@ who
    if (odd[chosen]) total = (total - some) % mod;   //@ minus
    else total = (total + some) % mod;               //@ plus
  }
  return (total + mod) % mod;                        //@ end
}
`,
        java: `
class Solution {
  static int groupsWithoutEvening(int[] free) {
    final int mod = 1000000007;
    int most = 0, size = 2, n = free.length;         //@ begin
    int[] power = new int[n + 1];
    power[0] = 1;
    for (int i = 0; i < n; i++) {
      most = Math.max(most, free[i]);
      power[i + 1] = power[i] * 2 % mod;
    }
    while (size <= most) size *= 2;
    long total = 0;
    for (int chosen = 0; chosen < size; chosen++) {
      int can = 0;
      for (int x : free) {
        if ((x & chosen) == chosen) can++;           //@ who
      }
      int some = power[can] - 1;                     //@ who
      if (Integer.bitCount(chosen) % 2 == 1) total -= some;  //@ minus
      else total += some;                            //@ plus
    }
    return (int) ((total % mod + mod) % mod);        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int groupsWithoutEvening(const vector<int>& free) {
  const int mod = 1000000007, n = free.size();
  int size = 2;                                      //@ begin
  while (size <= *max_element(free.begin(), free.end())) size *= 2;
  vector<int> power(n + 1, 1);
  for (int i = 0; i < n; i++) power[i + 1] = power[i] * 2 % mod;
  long long total = 0;
  for (int chosen = 0; chosen < size; chosen++) {
    int can = 0;
    for (int x : free) {
      if ((x & chosen) == chosen) can++;             //@ who
    }
    int some = power[can] - 1;                       //@ who
    if (__builtin_popcount(chosen) % 2) total -= some;  //@ minus
    else total += some;                              //@ plus
  }
  return (total % mod + mod) % mod;                  //@ end
}
`,
      },
    },
    {
      id: 'hand-the-counts-on',
      name: 'Hand the counts on, evening by evening',
      time: 'O(2ᵇ · b + n)', space: 'O(2ᵇ + n)', growth: false,
      cost: 'For each of the b evenings one walk over all 2ᵇ sets: 18 · 262,144 is about 4.7 million steps. The singers are looked at only once, when they are put into the table.',
      idea: [
        'The plus and minus of the way before stay as they are. Only the counting was slow, because every set asked all singers again. But the sets have a lot to do with each other: who can come on the evenings 0 and 1 can also come on evening 0 alone.',
        'Begin with a table of who ticked exactly each set. Then take one evening after the other. For this evening every set without it gets the number of the same set with it, added to its own.',
        'After the last evening each entry says how many singers ticked at least this set. Then add and take away as before.',
      ],
      right: 'After the walk for some evenings, an entry holds the singers who have ticked all of its evenings, may have ticked more among the evenings that are done, and agree exactly in the others. That is true at the start, when no evening is done. One more evening joins the two halves “not ticked” and “ticked”, which have no singer in common. So each singer reaches each part of his ticks along one single way and is counted once.',
      use: 'Whenever something is asked for all subsets at once and there are up to about 20 things. The walk is known as sum over subsets.',
      views: { table: { type: 'grid', label: 'free evenings' }, can: { type: 'grid', look: 'table', label: 'singers for each set, evening by evening' } },
      *steps({ free }) {
        const width = widthOf(free), final = whoCan(free, width), sets = drawnSets(final), power = powers(free.length), now = Array(final.length).fill(0), names = sets.map((set) => row(set, width))
        for (const x of free) now[x]++
        const lines = [['=', sets.map((set) => now[set])]], grid = (tone = {}, arrows = []) => ({ rows: sets.map((_, k) => lines.map((l) => l[1][k])), top: lines.map((l) => l[0]), left: names, tone, arrows })
        yield { at: 'exact', say: `How many singers ticked exactly this set? ${row(free[0], width)} came ${['', 'once', 'twice'][free.filter((x) => x === free[0]).length] ?? `${free.filter((x) => x === free[0]).length} times`}.`, vars: {}, table: table(free, width), can: grid({ now: sets.flatMap((set, k) => (now[set] ? [[k, 0]] : [])) }) }
        for (let evening = 0; evening < width; evening++) {
          const bit = 2 ** evening, old = [...now]
          for (let set = 0; set < now.length; set++) if (!(set & bit)) now[set] += now[set | bit]
          lines.push([`+${evening}`, sets.map((set) => now[set])])
          if (lines.length > 5) lines.shift()
          const r = lines.length - 1, moved = sets.flatMap((set, c) => { const d = sets.indexOf(set | bit); return set & bit || d < 0 || !old[set | bit] ? [] : [[c, d]] })
          yield { at: 'hand', say: moved.length ? `Evening ${evening}: each set without it gets the singers of the same set with it. ${names[moved[0][0]]} gets ${old[sets[moved[0][1]]]} from ${names[moved[0][1]]}.` : `Evening ${evening}: nobody who is drawn here has ticked it, so no count changes.`, vars: { evening }, can: grid({ now: moved.map(([c]) => [c, r]) }, moved.map(([c, d]) => [[d, r - 1], [c, r]])) }
        }
        const sign = (set) => (ones(set) % 2 ? '−' : '+')
        lines.push(['±', sets.map((set) => (now[set] ? `${sign(set)}${signed(power[now[set]] - 1)}` : '0'))])
        const r = lines.length - 1, by = (odd) => sets.flatMap((set, c) => (ones(set) % 2 === odd && now[set] ? [[c, r]] : []))
        yield { at: ['plus', 'minus'], say: `Now each entry is complete. ${people(now[0]).replace('friend', 'singer')} make ${groups(signed(power[now[0]] - 1))}. Sets of even size add theirs, sets of odd size take theirs away.`, vars: {}, can: grid({ good: by(0), bad: by(1) }) }
        let total = 0
        for (let set = 0; set < now.length; set++) total = signed(total + (ones(set) % 2 ? -1 : 1) * (power[now[set]] - 1))
        const sum = (odd) => signed(range(now.length).filter((set) => ones(set) % 2 === odd).reduce((a, set) => (a + power[now[set]] - 1) % MOD, 0))
        yield { at: 'end', say: `${sum(0)} added, ${sum(1)} taken away: ${groups(total)} ${total === 1 ? 'has' : 'have'} no common evening.`, vars: {}, can: grid({ good: by(0), bad: by(1) }) }
        return total
      },
      code: {
        python: `
def groups_without_evening(free):
    mod = 1_000_000_007
    evenings = max(1, max(free).bit_length())
    size = 1 << evenings
    can = [0] * size
    for x in free:
        can[x] += 1                                  #@ exact
    for evening in range(evenings):
        bit = 1 << evening
        for chosen in range(size):
            if not chosen & bit:
                can[chosen] += can[chosen + bit]     #@ hand
    power = [1]
    for _ in free:
        power.append(power[-1] * 2 % mod)
    total = 0
    for chosen in range(size):
        if bin(chosen).count('1') % 2:
            total -= power[can[chosen]] - 1          #@ minus
        else:
            total += power[can[chosen]] - 1          #@ plus
    return total % mod                               #@ end
`,
        js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007, power = [1];
  let most = 0, size = 2, total = 0;
  for (const x of free) {
    if (x > most) most = x;
    power.push((power[power.length - 1] * 2) % mod);
  }
  while (size <= most) size *= 2;
  const can = new Int32Array(size), odd = new Uint8Array(size);
  for (const x of free) can[x]++;                    //@ exact
  for (let bit = 1; bit < size; bit *= 2) {
    for (let chosen = 0; chosen < size; chosen++) {
      if (!(chosen & bit)) can[chosen] += can[chosen + bit];  //@ hand
    }
  }
  for (let chosen = 0; chosen < size; chosen++) {
    odd[chosen] = odd[chosen >> 1] ^ (chosen & 1);
    const some = power[can[chosen]] - 1;
    if (odd[chosen]) total = (total - some) % mod;   //@ minus
    else total = (total + some) % mod;               //@ plus
  }
  return (total + mod) % mod;                        //@ end
}
`,
        java: `
class Solution {
  static int groupsWithoutEvening(int[] free) {
    final int mod = 1000000007;
    int most = 0, size = 2, n = free.length;
    int[] power = new int[n + 1];
    power[0] = 1;
    for (int i = 0; i < n; i++) {
      most = Math.max(most, free[i]);
      power[i + 1] = power[i] * 2 % mod;
    }
    while (size <= most) size *= 2;
    int[] can = new int[size];
    for (int x : free) can[x]++;                     //@ exact
    for (int bit = 1; bit < size; bit *= 2) {
      for (int chosen = 0; chosen < size; chosen++) {
        if ((chosen & bit) == 0) can[chosen] += can[chosen + bit];  //@ hand
      }
    }
    long total = 0;
    for (int chosen = 0; chosen < size; chosen++) {
      int some = power[can[chosen]] - 1;
      if (Integer.bitCount(chosen) % 2 == 1) total -= some;  //@ minus
      else total += some;                            //@ plus
    }
    return (int) ((total % mod + mod) % mod);        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int groupsWithoutEvening(const vector<int>& free) {
  const int mod = 1000000007, n = free.size();
  int size = 2;
  while (size <= *max_element(free.begin(), free.end())) size *= 2;
  vector<int> power(n + 1, 1), can(size);
  for (int i = 0; i < n; i++) power[i + 1] = power[i] * 2 % mod;
  for (int x : free) can[x]++;                       //@ exact
  for (int bit = 1; bit < size; bit *= 2) {
    for (int chosen = 0; chosen < size; chosen++) {
      if (!(chosen & bit)) can[chosen] += can[chosen + bit];  //@ hand
    }
  }
  long long total = 0;
  for (int chosen = 0; chosen < size; chosen++) {
    int some = power[can[chosen]] - 1;
    if (__builtin_popcount(chosen) % 2) total -= some;  //@ minus
    else total += some;                              //@ plus
  }
  return (total % mod + mod) % mod;                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes each evening away once',
      js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007, all = (n) => { let p = 1; for (let i = 0; i < n; i++) p = (p * 2) % mod; return p - 1; };
  let total = all(free.length);
  for (let bit = 1; bit <= 131072; bit *= 2) {
    total = (total - all(free.filter((x) => x & bit).length) + mod) % mod;
  }
  return total;
}
`,
    },
    {
      name: 'Looks only at pairs',
      js: `
function groupsWithoutEvening(free) {
  const many = new Map();
  for (const x of free) many.set(x, (many.get(x) ?? 0) + 1);
  const size = 262144, can = new Float64Array(size);
  for (const [x, m] of many) can[x] = m;
  for (let bit = 1; bit < size; bit *= 2) for (let s = 0; s < size; s++) if (!(s & bit)) can[s] += can[s + bit];
  let pairs = 0;
  for (let s = 0; s < size; s++) {
    let odd = 0;
    for (let x = s; x; x &= x - 1) odd ^= 1;
    pairs += (odd ? -1 : 1) * (can[s] * (can[s] - 1)) / 2;
  }
  return pairs % 1000000007;
}
`,
    },
    {
      name: 'Counts equal ticks only once',
      js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007, size = 262144, can = new Int32Array(size), power = [1];
  for (const x of free) { can[x] = 1; power.push((power.at(-1) * 2) % mod); }
  for (let bit = 1; bit < size; bit *= 2) for (let s = 0; s < size; s++) if (!(s & bit)) can[s] += can[s + bit];
  let total = 0;
  for (let s = 0; s < size; s++) {
    let odd = 0;
    for (let x = s; x; x &= x - 1) odd ^= 1;
    total = (total + (odd ? 1 - power[can[s]] : power[can[s]] - 1)) % mod;
  }
  return (total + mod) % mod;
}
`,
    },
    {
      name: 'Asks for exactly these ticks',
      js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007, size = 262144, can = new Int32Array(size), power = [1];
  for (const x of free) { can[x]++; power.push((power.at(-1) * 2) % mod); }
  can[0] = free.length;
  let total = 0;
  for (let s = 0; s < size; s++) {
    let odd = 0;
    for (let x = s; x; x &= x - 1) odd ^= 1;
    total = (total + (odd ? 1 - power[can[s]] : power[can[s]] - 1)) % mod;
  }
  return (total + mod) % mod;
}
`,
    },
    {
      name: 'Hands on to the larger sets',
      js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007, size = 262144, can = new Int32Array(size), power = [1];
  for (const x of free) { can[x]++; power.push((power.at(-1) * 2) % mod); }
  for (let bit = 1; bit < size; bit *= 2) for (let s = 0; s < size; s++) if (s & bit) can[s] += can[s - bit];
  let total = 0;
  for (let s = 0; s < size; s++) {
    let odd = 0;
    for (let x = s; x; x &= x - 1) odd ^= 1;
    total = (total + (odd ? 1 - power[can[s]] : power[can[s]] - 1)) % mod;
  }
  return (total + mod) % mod;
}
`,
    },
    {
      name: 'Swaps the two loops',
      js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007, size = 262144, can = new Int32Array(size), power = [1];
  for (const x of free) { can[x]++; power.push((power.at(-1) * 2) % mod); }
  for (let s = 0; s < size; s++) for (let bit = 1; bit < size; bit *= 2) if (!(s & bit)) can[s] += can[s + bit];
  let total = 0;
  for (let s = 0; s < size; s++) {
    let odd = 0;
    for (let x = s; x; x &= x - 1) odd ^= 1;
    total = (total + (odd ? 1 - power[can[s]] : power[can[s]] - 1)) % mod;
  }
  return (total + mod) % mod;
}
`,
    },
    {
      name: 'Leaves the remainder below zero',
      js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007, size = 262144, can = new Int32Array(size), power = [1];
  for (const x of free) { can[x]++; power.push((power.at(-1) * 2) % mod); }
  for (let bit = 1; bit < size; bit *= 2) for (let s = 0; s < size; s++) if (!(s & bit)) can[s] += can[s + bit];
  let plus = 0, minus = 0;
  for (let s = 0; s < size; s++) {
    let odd = 0;
    for (let x = s; x; x &= x - 1) odd ^= 1;
    if (odd) minus = (minus + power[can[s]] - 1) % mod;
    else plus = (plus + power[can[s]] - 1) % mod;
  }
  return (plus - minus) % mod;
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function groupsWithoutEvening(free) {
  const mod = 1000000007, size = 262144, can = new Int32Array(size);
  for (const x of free) can[x]++;
  for (let bit = 1; bit < size; bit *= 2) for (let s = 0; s < size; s++) if (!(s & bit)) can[s] += can[s + bit];
  let total = 0;
  for (let s = 0; s < size; s++) {
    let odd = 0;
    for (let x = s; x; x &= x - 1) odd ^= 1;
    total += (odd ? -1 : 1) * (2 ** can[s] - 1);
  }
  return total % mod;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking away and never adding', text: 'A group that shares two evenings is among the groups of the first and among those of the second. So it is taken away twice, and the result is too small, often below zero. Every two evenings need a plus, every three a minus again.', wrong: 'Takes each evening away once', shows: { free: [3, 3] } },
    { title: 'Testing only two at a time', text: 'In 101, 110 and 011 any two share an evening, and all three together do not. And one singer without any tick is a group already.', wrong: 'Looks only at pairs', shows: { free: [3, 5, 6] } },
    { title: 'The evening in the inner loop', text: 'If all evenings are done for one set before the next set begins, a set gets numbers from others that are not finished yet. 000 then never hears of a singer with 011. The evening has to be the outer loop.', wrong: 'Swaps the two loops', shows: { free: [3] } },
    { title: 'Handing on in the wrong direction', text: 'Who ticked more evenings can come to every smaller set. So the numbers go from the set with the evening to the one without it. The other way round it counts who ticked nothing else.', wrong: 'Hands on to the larger sets', shows: { free: [7, 3, 4] } },
    { title: 'A remainder below zero', text: 'After taking away, the difference of two remainders can be negative, and in JavaScript, Java and C++ the sign `%` keeps the minus. Add 1,000,000,007 and take the remainder once more.' },
  ],
  questions: [
    { q: 'Why is it 2ᶜ − 1 and not 2ᶜ?', a: 'Each of the c singers can be in the group or not, which makes 2ᶜ choices. One of them is the choice without anybody, and that is no group. If you leave out the − 1 everywhere, the mistakes cancel each other out here, because there are as many sets with plus as with minus.' },
    { q: 'How do I count the groups that share exactly one certain evening?', a: 'Keep only the singers who have ticked it, delete this evening from their numbers, and count the groups without a common evening among them. The same works for any set of evenings.' },
    { q: 'How many evenings can this way take?', a: 'The table doubles with each one. With 20 evenings there are about 20 million steps, with 25 more than 800 million. Beyond that you would need few singers, or ticks with a special shape.' },
    { q: 'Is there a way to do without plus and minus?', a: 'Yes. After the walk, entry s of a second table holds the number of groups that share at least s, which is 2ᶜ − 1. Walk once more and take away in place of adding: then each entry says how many groups share exactly s, and entry 0 is the answer.' },
  ],
  related: ['sum-over-all-subsets', 'numbers-divisible-by-one-of-a-list', 'write-down-a-set-as-one-number', 'all-patterns-inside-a-pattern', 'largest-and-of-two-numbers'],
}
