const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const key = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`)
const pairs = (k) => `${k} ${k === 1 ? 'pair' : 'pairs'}`
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const FIRST = [[0, 1], [2, 0], [1, 2], [3, 2], [2, 4], [5, 4], [6, 2]]
const SPOTS = [[0, 0.4], [0, 1.6], [1, 1], [1, 0], [2, 1], [3, 1], [1, 2]]
// Small numbers for the picture that look rolled. No two different selections of them have the same sum.
const ROLLED = [43, 234, 86, 124, 175, 112, 172, 399, 1073, 1693, 1957, 3957]
const directOf = (towns, trains) => { const all = upTo(towns).map(() => []); for (const [a, b] of trains) { all[a].push(b); all[b].push(a) } return all.map((list) => list.sort((x, y) => x - y)) }
const circle = (towns, trains, tone = {}, paths = {}) => ({ nodes: upTo(towns), edges: trains, pos: JSON.stringify(trains) === JSON.stringify(FIRST) ? SPOTS : undefined, tone, paths })
// All trains of these towns, as they are written in the input
const linesOf = (trains, ...towns) => trains.filter(([a, b]) => towns.includes(a) || towns.includes(b))
const isTwin = (direct, a, b) => direct[a].filter((x) => x !== b).join() === direct[b].filter((x) => x !== a).join()

export default {
  rank: 2010,
  title: 'Pairs of towns with the same direct trains',
  also: ['twin vertices in a graph', 'same neighbourhood', 'true twins and false twins'],
  level: 'hard',
  sections: ['graph-search'],
  parts: { hashing: 'random-fingerprints' },
  tags: ['hash map', 'randomness', 'graph', 'counting'],
  topics: ['graphs', 'hash-tables'],
  about: 'Which two towns could swap places on the railway map? Count the pairs with exactly the same direct trains, among 100,000 towns.',

  task: [
    'A railway map shows `towns` towns, numbered from 0. Each entry `[a, b]` of `trains` is a direct train between `a` and `b`, and it runs in both directions. Every train is listed once.',
    'Two towns are **twins** if direct trains take you to exactly the same places from both. Should a train join the two themselves, it is left out of the comparison: only all the others count.',
    'Return how many pairs of twins there are. Two towns without any train are twins as well.',
  ],
  call: {
    name: 'countTwins',
    takes: {
      towns: { type: 'int', label: 'Towns', min: 1, max: 100000, most: 8 },
      trains: { type: 'int[][]', label: 'Direct trains', min: 0, max: 99999, least: 0, upTo: 100000, most: 12 },
    },
    gives: 'long',
    valid({ towns, trains }) {
      if (trains.some((x) => x.length !== 2)) return 'Each train needs two towns, such as [0, 3].'
      if (trains.some(([a, b]) => a >= towns || b >= towns)) return `The towns go from 0 to ${towns - 1}.`
      if (trains.some(([a, b]) => a === b)) return 'A train needs two different towns.'
      if (new Set(trains.map(([a, b]) => key(a, b))).size < trains.length) return 'Each train is listed once, and [1, 0] is the same as [0, 1].'
    },
  },
  examples: [
    { in: { towns: 7, trains: FIRST }, out: 2, why: 'From 3 and from 6 the only train goes to 2. A train joins 0 and 1, and besides that each has only the one to 2. Town 4 has 2 as well, but 5 on top.' },
    { in: { towns: 4, trains: [] }, out: 6, why: 'No train runs at all, so all towns have the same ones: none. Of four towns you can form 6 pairs.' },
    { in: { towns: 5, trains: [[4, 1], [1, 3], [3, 0], [0, 4]] }, out: 2, why: '3 and 4 both have trains to 0 and 1, and 0 and 1 both have trains to 3 and 4. Town 2 has no train and no twin.' },
  ],
  limits: [
    { is: '1 to 100,000 towns', so: 'There are up to 5 billion pairs. That is too many to compare each one, and the answer itself can go beyond 32 bits.' },
    { is: '0 to 100,000 direct trains', so: 'Each one stands in the lists of two towns, so all lists together have at most 200,000 entries.' },
  ],
  hints: [
    'Write a list for each town: where do its trains go? Two towns without a train between them are twins when their lists are equal. How do you find equal lists without comparing each with each?',
    'Twins with a train between them never have equal lists: each stands in the list of the other. What could every town add to its own list to make them equal?',
    'A list can be replaced by one number. Give every town a large random number and add up the numbers of the towns in its list. Equal sums then mean equal lists.',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'a line is a direct train' } },
    *steps({ towns, trains }) {
      const draw = (say, tone, paths) => ({ say, net: circle(towns, trains, tone, paths) })
      yield draw('Seven towns and seven direct trains.')
      yield draw('3 and 6 have one train each, and both go to 2. They are twins.', { good: [3, 6], pair: [2] }, { good: linesOf(trains, 3, 6) })
      yield draw('3 and 4 are not. Both reach 2, but 4 has a train to 5 as well.', { bad: [3, 4] }, { pair: [[3, 2], [2, 4]], bad: [[5, 4]] })
      yield draw('A train joins 0 and 1. Leave it out, and each has only the one to 2. Twins too.', { good: [0, 1], pair: [2] }, { good: [[2, 0], [1, 2]], gone: [[0, 1]] })
      yield draw('No other two fit, so the answer is 2.', { good: [0, 1, 3, 6] })
    },
  },
  hidden: [
    { name: 'One town', in: { towns: 1, trains: [] }, breaks: 'Code that begins with a first pair. There is none, so the answer is 0.' },
    { name: 'Two towns and one train', in: { towns: 2, trains: [[1, 0]] }, breaks: 'Comparing the lists as they are: 0 has 1, and 1 has 0. Without each other both have none, so they are twins.', catches: ['Misses the twins with a train between them'] },
    { name: 'Some have no train', in: { towns: 5, trains: [[1, 3]] }, breaks: 'Passing over towns without a train. 0, 2 and 4 make three pairs of twins, and 1 and 3 one more.', catches: ['Passes over towns without a train', 'Counts one pair less than a group has towns'] },
    { name: 'Four in a row', in: { towns: 4, trains: [[0, 1], [1, 2], [2, 3]] }, breaks: 'Comparing how many trains a town has. The two ends have one each, but not the same one. There are no twins at all.', catches: ['Compares only how many trains there are'] },
    { name: 'Equal sums', in: { towns: 6, trains: [[0, 1], [0, 4], [5, 2], [5, 3]] }, breaks: 'Adding the numbers of the towns themselves. 0 has 1 and 4, 5 has 2 and 3, and both make 5.', catches: ['Adds the numbers of the towns themselves'] },
    { name: 'A train between any two', in: { towns: 5, trains: upTo(5).flatMap((a) => upTo(a).map((b) => [a, b])) }, breaks: 'Looking only for equal lists. No two are equal here, and still all 10 pairs are twins.', catches: ['Misses the twins with a train between them', 'Counts one pair less than a group has towns'] },
    { name: 'One in the middle', in: { towns: 6, trains: [[3, 0], [3, 1], [2, 3], [3, 4], [5, 3]] }, breaks: 'Writing each town into its own list every time. The five around 3 have no trains among them, and such twins get lost then.', catches: ['Puts each town into its own list every time', 'Counts each pair from both sides'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Comparing each of 5 billion pairs of towns.', catches: ['each-pair'] },
    { name: 'Largest size, no train at all', size: 100000, make: (r, n) => ({ towns: n, trains: [] }), want: ({ towns }) => (towns * (towns - 1)) / 2, breaks: 'Counting in 32 bits. All 4,999,950,000 pairs are twins.', catches: ['each-pair', 'Counts in 32 bits', 'Passes over towns without a train'] },
    { name: 'Largest size, two in the middle', size: 100000, make: (r, n) => ({ towns: n, trains: r.shuffle(upTo(Math.max(0, (n >> 1) - 1)).flatMap((i) => [[0, i + 2], [i + 2, 1]])) }), want: ({ towns, trains }) => { const around = trains.length / 2, alone = towns - 2 - around; return 1 + (around * (around - 1)) / 2 + (alone * (alone - 1)) / 2 }, breaks: 'Comparing long lists again and again. Towns 0 and 1 have 49,999 trains each, and the towns at the other end have just these two.', catches: ['each-pair', 'Counts in 32 bits', 'Puts each town into its own list every time'] },
    { name: 'Largest size, groups of three', size: 100000, make: (r, n) => { const who = r.shuffle(upTo(n)); return { towns: n, trains: r.shuffle(upTo(n).flatMap((i) => upTo(i % 3).map((k) => [who[i], who[i - k - 1]]))) } }, want: ({ towns }) => towns - (towns % 3) + (towns % 3 === 2 ? 1 : 0), breaks: 'Looking only for equal lists. In each group all three are joined, and that makes 99,999 pairs of twins with a train between them.', catches: ['each-pair', 'Misses the twins with a train between them', 'Compares only how many trains there are'] },
  ],
  random: (r, n = 0) => {
    const towns = n || r.int(1, 7), most = (towns * (towns - 1)) / 2, want = n ? Math.min(towns, most) : r.int(0, Math.min(10, most)), seen = new Set(), trains = []
    while (trains.length < want) { const a = r.int(0, towns - 1), b = r.int(0, towns - 1); if (a !== b && !seen.has(key(a, b))) { seen.add(key(a, b)); trains.push([a, b]) } }
    return { towns, trains }
  },

  approaches: [
    {
      id: 'each-pair',
      name: 'Compare each town with each other one',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      growth: false,
      cost: 'With n towns there are n · (n − 1) / 2 pairs, and comparing one can mean walking along a whole list. 1,000 towns make 499,500 pairs.',
      idea: [
        'For each town keep a set of the towns its trains go to. Take every pair once, the smaller number first.',
        'The two are twins if their sets are equally large and each town of the first set is in the second too. Only the second town itself may stand in the first set without that, for no town has a train to itself.',
      ],
      right: 'With equally large sets it is enough to look from one side. If a train joins the two, both lose one entry, and what is left is still equally many. When the whole first set lies in the second and that one is no larger, the two are equal.',
      use: 'For small maps. It is the task written down, so it also checks the other ways.',
      views: { net: { type: 'graph', label: 'a line is a direct train' }, found: { type: 'row', label: 'pairs of twins found', index: false } },
      *steps({ towns, trains }) {
        const direct = directOf(towns, trains), found = []
        const draw = (tone, paths, fresh = 0) => ({ net: circle(towns, trains, tone, paths), found: { cells: [...found], tone: { good: upTo(found.length).slice(found.length - fresh) } } })
        yield { at: 'begin', say: 'Write down where the trains of each town go. Then compare every two towns once.', vars: { twins: 0 }, ...draw() }
        for (const a of upTo(towns)) {
          const others = upTo(towns).filter((b) => b > a), twins = others.filter((b) => isTwin(direct, a, b)), mine = direct[a]
          if (!others.length) continue
          for (const b of twins) found.push(`${a} ${b}`)
          yield { at: ['pair', ...(twins.length ? ['count'] : [])], say: `${a} ${mine.length ? `has ${join(mine)}` : 'has no train'}. ${others.length > 1 ? `Compare with ${others[0]} to ${others.at(-1)}` : `Compare with ${others[0]}`}: ${twins.length ? `the same trains as ${join(twins)}` : 'none has the same trains'}.`, vars: { a, twins: found.length }, ...draw({ now: [a], good: twins, pair: mine.filter((x) => !twins.includes(x)) }, { now: linesOf(trains, a), good: linesOf(trains, ...twins).filter((line) => !line.includes(a)) }, twins.length) }
        }
        yield { at: 'end', say: `All pairs have been compared. The answer is ${found.length}.`, vars: { twins: found.length }, ...draw() }
        return found.length
      },
      code: {
        python: `
def count_twins(towns, trains):
    direct = [set() for _ in range(towns)]         #@ begin
    for a, b in trains:
        direct[a].add(b)                           #@ begin
        direct[b].add(a)                           #@ begin
    twins = 0
    for a in range(towns):
        for b in range(a + 1, towns):
            if len(direct[a]) != len(direct[b]):                       #@ pair
                continue
            if all(x == b or x in direct[b] for x in direct[a]):       #@ pair
                twins += 1                         #@ count
    return twins                                   #@ end
`,
        js: `
function countTwins(towns, trains) {
  const direct = Array.from({ length: towns }, () => new Set());       //@ begin
  for (const [a, b] of trains) {
    direct[a].add(b);                              //@ begin
    direct[b].add(a);                              //@ begin
  }
  let twins = 0;
  for (let a = 0; a < towns; a++) {
    for (let b = a + 1; b < towns; b++) {
      let same = direct[a].size === direct[b].size;                    //@ pair
      if (!same) continue;
      for (const x of direct[a]) {                 //@ pair
        if (x !== b && !direct[b].has(x)) same = false;                //@ pair
      }
      if (same) twins++;                           //@ count
    }
  }
  return twins;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countTwins(int towns, int[][] trains) {
    List<Set<Integer>> direct = new ArrayList<>();                     //@ begin
    for (int i = 0; i < towns; i++) direct.add(new HashSet<>());       //@ begin
    for (int[] pair : trains) {
      direct.get(pair[0]).add(pair[1]);            //@ begin
      direct.get(pair[1]).add(pair[0]);            //@ begin
    }
    long twins = 0;
    for (int a = 0; a < towns; a++) {
      for (int b = a + 1; b < towns; b++) {
        boolean same = direct.get(a).size() == direct.get(b).size();           //@ pair
        if (!same) continue;
        for (int x : direct.get(a)) {              //@ pair
          if (x != b && !direct.get(b).contains(x)) same = false;      //@ pair
        }
        if (same) twins++;                         //@ count
      }
    }
    return twins;                                  //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

long long countTwins(int towns, const vector<vector<int>>& trains) {
  vector<unordered_set<int>> direct(towns);        //@ begin
  for (const auto& pair : trains) {
    direct[pair[0]].insert(pair[1]);               //@ begin
    direct[pair[1]].insert(pair[0]);               //@ begin
  }
  long long twins = 0;
  for (int a = 0; a < towns; a++) {
    for (int b = a + 1; b < towns; b++) {
      bool same = direct[a].size() == direct[b].size();                //@ pair
      if (!same) continue;
      for (int x : direct[a]) {                    //@ pair
        if (x != b && !direct[b].count(x)) same = false;               //@ pair
      }
      if (same) twins++;                           //@ count
    }
  }
  return twins;                                    //@ end
}
`,
      },
    },
    {
      id: 'sorted-lists',
      name: 'Sort the lists and look for equal ones',
      time: 'O(n + m log n)', space: 'O(n + m)',
      growth: false,
      cost: 'All lists together have 2 · m entries. They are sorted and used as keys twice, which is a few million steps at the largest size. All of them have to be kept in memory.',
      idea: [
        'Equal lists should meet by themselves. Sort the list of each town and use the whole list as the key of a map that counts how often it has come so far. A town whose list comes for the fourth time has found three twins.',
        'This finds the twins without a train between them. Two joined towns stand in each other\'s lists, so those lists differ. Now write every town into its own list as well and go through the map once more: two joined towns with the same others have equal lists now.',
      ],
      right: 'In the first round two joined towns cannot meet, because each stands in the list of the other but not in its own. In the second round only joined towns can meet: an equal list contains both of them. So each pair of twins is counted in exactly one round.',
      use: 'The exact way, good when the lists are there anyway and fit into memory twice.',
      views: { net: { type: 'graph', label: 'a line is a direct train' }, seen: { type: 'map', label: 'sorted list → how often so far' } },
      *steps({ towns, trains }) {
        const direct = directOf(towns, trains)
        let twins = 0, seen = new Map()
        yield { at: 'lists', say: 'Write a list for each town: where do its trains go? Equal lists are to meet in a map.', vars: { twins }, net: circle(towns, trains), seen: { pairs: [] } }
        for (const round of [1, 2]) {
          seen = new Map()
          const who = new Map()
          for (const i of upTo(towns)) {
            const list = round === 1 ? direct[i] : [...direct[i], i].sort((x, y) => x - y), name = list.join(' ') || 'none', same = seen.get(name) ?? 0, before = who.get(name) ?? []
            twins += same
            seen.set(name, same + 1)
            who.set(name, [...before, i])
            const lead = round === 1 ? `${i} has ${list.length ? join(list) : 'no train'}.` : i ? `The list of ${i} is now ${join(list)}.` : `Second round: each town stands in its own list too. 0 has ${join(list)}.`
            yield { at: [round === 1 ? 'first' : 'second', 'count'], say: `${lead} ${same ? `The same list as ${join(before)}, so ${same === 1 ? 'one pair' : `${same} pairs`} more.` : 'This list is new.'}`, vars: { i, twins }, net: circle(towns, trains, same ? { good: [...before, i] } : { now: [i] }, { [same ? 'good' : 'now']: linesOf(trains, i) }), seen: { pairs: [...seen], tone: { [same ? 'good' : 'now']: [name] } } }
          }
        }
        yield { at: 'end', say: `Both rounds together make ${pairs(twins)} of twins.`, vars: { twins }, net: circle(towns, trains) }
        return twins
      },
      code: {
        python: `
def count_twins(towns, trains):
    direct = [[] for _ in range(towns)]            #@ lists
    for a, b in trains:
        direct[a].append(b)                        #@ lists
        direct[b].append(a)                        #@ lists
    twins = 0
    for with_oneself in (False, True):
        seen = {}
        for i in range(towns):
            if with_oneself:
                direct[i].append(i)                #@ second
            key = tuple(sorted(direct[i]))         #@ first second
            same = seen.get(key, 0)                #@ count
            twins += same                          #@ count
            seen[key] = same + 1                   #@ count
    return twins                                   #@ end
`,
        js: `
function countTwins(towns, trains) {
  const direct = Array.from({ length: towns }, () => []);              //@ lists
  for (const [a, b] of trains) {
    direct[a].push(b);                             //@ lists
    direct[b].push(a);                             //@ lists
  }
  let twins = 0;
  for (const withOneself of [false, true]) {
    const seen = new Map();
    for (let i = 0; i < towns; i++) {
      if (withOneself) direct[i].push(i);          //@ second
      const key = direct[i].sort((x, y) => x - y).join(' ');           //@ first second
      const same = seen.get(key) ?? 0;             //@ count
      twins += same;                               //@ count
      seen.set(key, same + 1);                     //@ count
    }
  }
  return twins;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countTwins(int towns, int[][] trains) {
    List<List<Integer>> direct = new ArrayList<>();                    //@ lists
    for (int i = 0; i < towns; i++) direct.add(new ArrayList<>());     //@ lists
    for (int[] pair : trains) {
      direct.get(pair[0]).add(pair[1]);            //@ lists
      direct.get(pair[1]).add(pair[0]);            //@ lists
    }
    long twins = 0;
    for (boolean withOneself : new boolean[] {false, true}) {
      Map<List<Integer>, Integer> seen = new HashMap<>();
      for (int i = 0; i < towns; i++) {
        List<Integer> key = direct.get(i);         //@ first second
        if (withOneself) key.add(i);               //@ second
        Collections.sort(key);                     //@ first second
        int same = seen.getOrDefault(key, 0);      //@ count
        twins += same;                             //@ count
        seen.put(key, same + 1);                   //@ count
      }
    }
    return twins;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string_view>
#include <unordered_map>
#include <vector>
using namespace std;

long long countTwins(int towns, const vector<vector<int>>& trains) {
  vector<vector<int>> direct(towns);               //@ lists
  for (const auto& pair : trains) {
    direct[pair[0]].push_back(pair[1]);            //@ lists
    direct[pair[1]].push_back(pair[0]);            //@ lists
  }
  long long twins = 0;
  for (bool withOneself : {false, true}) {
    unordered_map<string_view, int> seen(2 * towns);      // looks at the lists, copies none
    for (int i = 0; i < towns; i++) {
      auto& list = direct[i];
      if (withOneself) list.push_back(i);          //@ second
      sort(list.begin(), list.end());              //@ first second
      string_view key((const char*)list.data(), list.size() * sizeof(int));  //@ count
      twins += seen[key]++;                        //@ count
    }
  }
  return twins;                                    //@ end
}
`,
      },
    },
    {
      id: 'random-sums',
      name: 'Replace each list by a sum of random numbers',
      time: 'O(n + m)', space: 'O(n)',
      growth: false,
      cost: 'Two additions for each train and two looks into a map for each town. No list is kept: two numbers for each town are enough, even if the trains come in one by one.',
      idea: [
        'Every town gets a large random number. For each train add the number of one end to the total of the other. In the end the total of a town is a fingerprint of its whole list, whatever the order in which the trains came.',
        'Equal totals are twins without a train between them. For the joined ones, all towns add their own number on top. Two joined towns with the same others then have added up the same numbers, and equal totals show them as well.',
      ],
      right: 'Equal lists always give equal totals. Different lists give different totals but for a chance of one in 2⁶⁴, since one rolled number would have to hit a single value. Joined towns cannot meet in the first round and the others not in the second, for the lists differ there by the two themselves. So no pair counts twice.',
      use: 'The way for large maps. When a train is added or cancelled, the totals of its two ends are mended with one addition or subtraction each.',
      views: { net: { type: 'graph', label: 'a line is a direct train' }, number: { type: 'row', label: 'random number of each town' }, total: { type: 'row', label: 'total of the towns in its list' } },
      *steps({ towns, trains }) {
        const number = ROLLED.slice(0, towns), total = Array(towns).fill(0), direct = directOf(towns, trains)
        let twins = 0
        const draw = (marks = {}) => ({ net: circle(towns, trains, marks.net, marks.lines), number: { cells: number, tone: marks.number ?? {} }, total: { cells: [...total], tone: marks.total ?? {} } })
        // All towns whose total occurs more than once, and the number of pairs they make
        const groups = (list) => { const by = new Map(); list.forEach((t, i) => by.set(t, [...(by.get(t) ?? []), i])); return [...by].filter(([, who]) => who.length > 1) }
        const count = (found) => found.reduce((sum, [, who]) => sum + (who.length * (who.length - 1)) / 2, 0)
        const tell = (found) => (found.length === 1 ? `${join(found[0][1])} ${found[0][1].length > 2 ? 'all' : 'both'} have ${found[0][0]}` : `${found.length} totals occur more than once`)
        yield { at: 'roll', say: 'Roll a number for every town. Here they are small, in the code they have up to 64 bits.', vars: {}, ...draw({ number: { now: upTo(towns) } }) }
        for (const [a, b] of trains) {
          total[a] += number[b]
          total[b] += number[a]
          yield { at: 'add', say: `A train joins ${a} and ${b}. ${a} adds the ${number[b]} of ${b}, and ${b} adds the ${number[a]} of ${a}.`, vars: { a, b }, ...draw({ net: { now: [a, b] }, lines: { now: [[a, b]] }, number: { pair: [a, b] }, total: { now: [a, b] } }) }
        }
        const apart = groups(total)
        twins += count(apart)
        yield { at: 'apart', say: apart.length ? `Look for equal totals: ${tell(apart)}. That makes ${pairs(twins)} of twins without a train between them.` : 'Look for equal totals. There are none, so all twins must have a train between them.', vars: { twins }, ...draw({ net: { good: apart.flatMap(([, who]) => who) }, total: { good: apart.flatMap(([, who]) => who) } }) }
        for (const i of upTo(towns)) total[i] += number[i]
        const close = groups(total)
        yield { at: 'own', say: `Now all add their own number too.${direct[0].length ? ` 0 gets to ${total[0] - number[0]} + ${number[0]} = ${total[0]}.` : ''}`, vars: { twins }, ...draw({ number: { now: upTo(towns) }, total: { now: upTo(towns) } }) }
        twins += count(close)
        yield { at: 'joined', say: close.length ? `Equal totals again: ${tell(close)}. That makes ${pairs(count(close))} of twins with a train between them.` : 'No two totals are equal now, so no train joins two twins.', vars: { twins }, ...draw({ net: { good: close.flatMap(([, who]) => who) }, total: { good: close.flatMap(([, who]) => who) } }) }
        yield { at: 'end', say: `Both kinds together: ${twins}.`, vars: { twins }, ...draw() }
        return twins
      },
      code: {
        python: `
import random

def equal_pairs(totals):
    seen, pairs = {}, 0
    for total in totals:
        pairs += seen.get(total, 0)
        seen[total] = seen.get(total, 0) + 1
    return pairs

def count_twins(towns, trains):
    number = [random.getrandbits(64) for _ in range(towns)]        #@ roll
    total = [0] * towns                            #@ roll
    for a, b in trains:
        total[a] += number[b]                      #@ add
        total[b] += number[a]                      #@ add
    twins = equal_pairs(total)                     #@ apart
    for i in range(towns):
        total[i] += number[i]                      #@ own
    twins += equal_pairs(total)                    #@ joined
    return twins                                   #@ end
`,
        js: `
const LIMIT = 2 ** 52;

function equalPairs(totals) {
  const seen = new Map();
  let pairs = 0;
  for (const total of totals) {
    const same = seen.get(total) ?? 0;
    pairs += same;
    seen.set(total, same + 1);
  }
  return pairs;
}

function countTwins(towns, trains) {
  const number = Array.from({ length: towns }, () => Math.floor(Math.random() * LIMIT));   //@ roll
  const total = new Array(towns).fill(0);          //@ roll
  for (const [a, b] of trains) {
    total[a] = (total[a] + number[b]) % LIMIT;     //@ add
    total[b] = (total[b] + number[a]) % LIMIT;     //@ add
  }
  let twins = equalPairs(total);                   //@ apart
  for (let i = 0; i < towns; i++) {
    total[i] = (total[i] + number[i]) % LIMIT;     //@ own
  }
  twins += equalPairs(total);                      //@ joined
  return twins;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long equalPairs(long[] totals) {
    Map<Long, Integer> seen = new HashMap<>();
    long pairs = 0;
    for (long total : totals) {
      int same = seen.getOrDefault(total, 0);
      pairs += same;
      seen.put(total, same + 1);
    }
    return pairs;
  }

  static long countTwins(int towns, int[][] trains) {
    SplittableRandom random = new SplittableRandom();      //@ roll
    long[] number = new long[towns], total = new long[towns];          //@ roll
    for (int i = 0; i < towns; i++) number[i] = random.nextLong();     //@ roll
    for (int[] pair : trains) {
      total[pair[0]] += number[pair[1]];           //@ add
      total[pair[1]] += number[pair[0]];           //@ add
    }
    long twins = equalPairs(total);                //@ apart
    for (int i = 0; i < towns; i++) {
      total[i] += number[i];                       //@ own
    }
    twins += equalPairs(total);                    //@ joined
    return twins;                                  //@ end
  }
}
`,
        cpp: `
#include <cstdint>
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;

long long equalPairs(const vector<uint64_t>& totals) {
  unordered_map<uint64_t, int> seen;
  long long pairs = 0;
  for (uint64_t total : totals) pairs += seen[total]++;
  return pairs;
}

long long countTwins(int towns, const vector<vector<int>>& trains) {
  mt19937_64 random(random_device{}());                    //@ roll
  vector<uint64_t> number(towns), total(towns);    //@ roll
  for (auto& x : number) x = random();             //@ roll
  for (const auto& pair : trains) {
    total[pair[0]] += number[pair[1]];             //@ add
    total[pair[1]] += number[pair[0]];             //@ add
  }
  long long twins = equalPairs(total);             //@ apart
  for (int i = 0; i < towns; i++) {
    total[i] += number[i];                         //@ own
  }
  twins += equalPairs(total);                      //@ joined
  return twins;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Misses the twins with a train between them',
      js: `
function countTwins(towns, trains) {
  const direct = Array.from({ length: towns }, () => []);
  for (const [a, b] of trains) {
    direct[a].push(b);
    direct[b].push(a);
  }
  const seen = new Map();
  let twins = 0;
  for (const list of direct) {
    const key = list.sort((x, y) => x - y).join(' '), same = seen.get(key) ?? 0;
    twins += same;
    seen.set(key, same + 1);
  }
  return twins;
}
`,
    },
    {
      name: 'Puts each town into its own list every time',
      js: `
function countTwins(towns, trains) {
  const direct = Array.from({ length: towns }, (_, i) => [i]);
  for (const [a, b] of trains) {
    direct[a].push(b);
    direct[b].push(a);
  }
  const seen = new Map();
  let twins = 0;
  for (const list of direct) {
    const key = list.sort((x, y) => x - y).join(' '), same = seen.get(key) ?? 0;
    twins += same;
    seen.set(key, same + 1);
  }
  return twins;
}
`,
    },
    {
      name: 'Adds the numbers of the towns themselves',
      js: `
function countTwins(towns, trains) {
  const total = new Array(towns).fill(0), many = new Array(towns).fill(0);
  for (const [a, b] of trains) {
    total[a] += b;
    total[b] += a;
    many[a]++;
    many[b]++;
  }
  let twins = 0;
  for (const own of [0, 1]) {
    const seen = new Map();
    for (let i = 0; i < towns; i++) {
      if (own && !many[i]) continue;
      const key = many[i] + ' ' + (total[i] + own * i), same = seen.get(key) ?? 0;
      twins += same;
      seen.set(key, same + 1);
    }
  }
  return twins;
}
`,
    },
    {
      name: 'Compares only how many trains there are',
      js: `
function countTwins(towns, trains) {
  const many = new Array(towns).fill(0);
  for (const pair of trains) for (const x of pair) many[x]++;
  const seen = new Map();
  let twins = 0;
  for (const k of many) {
    twins += seen.get(k) ?? 0;
    seen.set(k, (seen.get(k) ?? 0) + 1);
  }
  return twins;
}
`,
    },
    {
      name: 'Passes over towns without a train',
      js: `
function countTwins(towns, trains) {
  const direct = Array.from({ length: towns }, () => []);
  for (const [a, b] of trains) {
    direct[a].push(b);
    direct[b].push(a);
  }
  let twins = 0;
  for (const own of [false, true]) {
    const seen = new Map();
    for (let i = 0; i < towns; i++) {
      if (!direct[i].length) continue;
      const key = (own ? [...direct[i], i] : direct[i]).sort((x, y) => x - y).join(' '), same = seen.get(key) ?? 0;
      twins += same;
      seen.set(key, same + 1);
    }
  }
  return twins;
}
`,
    },
    {
      name: 'Counts one pair less than a group has towns',
      js: `
function countTwins(towns, trains) {
  const direct = Array.from({ length: towns }, () => []);
  for (const [a, b] of trains) {
    direct[a].push(b);
    direct[b].push(a);
  }
  let twins = 0;
  for (const own of [false, true]) {
    const seen = new Set();
    for (let i = 0; i < towns; i++) {
      if (own) direct[i].push(i);
      const key = direct[i].sort((x, y) => x - y).join(' ');
      if (seen.has(key)) twins++;
      seen.add(key);
    }
  }
  return twins;
}
`,
    },
    {
      name: 'Counts each pair from both sides',
      js: `
function countTwins(towns, trains) {
  const direct = Array.from({ length: towns }, () => []);
  for (const [a, b] of trains) {
    direct[a].push(b);
    direct[b].push(a);
  }
  let twins = 0;
  for (const own of [false, true]) {
    const groups = new Map();
    for (let i = 0; i < towns; i++) {
      if (own) direct[i].push(i);
      const key = direct[i].sort((x, y) => x - y).join(' ');
      groups.set(key, (groups.get(key) ?? 0) + 1);
    }
    for (const size of groups.values()) twins += size * (size - 1);
  }
  return twins;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      why: 'The count leaves 32 bits only when more than 65,000 towns are twins of each other, so only the largest tests can show it.',
      js: `
function countTwins(towns, trains) {
  const direct = Array.from({ length: towns }, () => []);
  for (const [a, b] of trains) {
    direct[a].push(b);
    direct[b].push(a);
  }
  let twins = 0;
  for (const own of [false, true]) {
    const seen = new Map();
    for (let i = 0; i < towns; i++) {
      if (own) direct[i].push(i);
      const key = direct[i].sort((x, y) => x - y).join(' '), same = seen.get(key) ?? 0;
      twins = (twins + same) | 0;
      seen.set(key, same + 1);
    }
  }
  return twins;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the twins with a train between them', text: 'Two joined towns never have equal lists, since each stands in the list of the other. They need a second round in which every town stands in its own list as well.', wrong: 'Misses the twins with a train between them', shows: { towns: 2, trains: [[0, 1]] } },
    { title: 'Doing only the second round', text: 'With every town in its own list, two without a train between them always differ: each list has its owner and lacks the other one. Both rounds are needed, and no pair shows up in both.', wrong: 'Puts each town into its own list every time', shows: { towns: 3, trains: [[0, 1], [1, 2]] } },
    { title: 'Counting towns where pairs are asked', text: 'Three towns with equal lists make three pairs, four make six. Each new one pairs up with all that came before, so add their number and not just 1.', wrong: 'Counts one pair less than a group has towns', shows: { towns: 3, trains: [] } },
    { title: 'Using the plain numbers as fingerprints', text: 'Towns 1 and 4 add up to the same as towns 2 and 3, and they are equally many. Only numbers that nobody can foresee keep such sums apart.', wrong: 'Adds the numbers of the towns themselves', shows: { towns: 6, trains: [[0, 1], [0, 4], [5, 2], [5, 3]] } },
  ],
  questions: [
    { q: 'How likely is a wrong answer with random sums?', a: 'There are up to 5 billion pairs in each of the two rounds. With 64 bits the chance that any of them agrees by accident is about one in two billion for the whole run. With the 52 bits of the JavaScript version it is about one in 450,000. Two sums per town, used together as the key, would make it vanish.' },
    { q: 'Why do the sums in JavaScript begin again at 2⁵²?', a: 'Beyond 2⁵³ a number there is no longer exact, and a rounded sum depends on the order of the additions. Taking the remainder after each step keeps it exact. In Java and C++ a 64-bit number runs over by itself, with the same effect.' },
    { q: 'Can a town have twins of both kinds?', a: 'No. Say 0 and 1 are twins without a train between them, and 1 and 2 are twins with one. Then 2 has a train to 0 too, because 0 and 1 have the same ones. So 0 is in the list of 2 and has to be in the list of 1, which it is not.' },
  ],
  related: ['count-triangles-in-a-graph', 'equal-rows-and-columns', 'do-two-beginnings-hold-the-same-values'],
}
