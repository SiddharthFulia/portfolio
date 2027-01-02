const M = 1000000007
const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const total = (places, kept, f) => kept.reduce((sum, i) => sum + places[i][f], 0)
// One column for each place: its scouts above, its euros below
const list = (places, tone = {}) => ({ rows: [0, 1].map((f) => places.map((p) => p[f])), top: upTo(places.length), left: ['scouts', 'euros'], tone: Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, ids.flatMap((i) => [[0, i], [1, i]])])) })
// All selections when every scout is used at one place only and there is work for everybody: 2ⁿ without those that earn too little
const allButPoor = ({ places, goal }) => {
  const exact = [1, ...Array(Math.max(0, goal - 1)).fill(0)]
  let all = 1
  for (const [, euros] of places) {
    all = (2 * all) % M
    for (let e = goal - 1; e >= euros; e--) exact[e] = (exact[e] + exact[e - euros]) % M
  }
  return goal ? (((all - exact.reduce((a, b) => (a + b) % M)) % M) + M) % M : all
}

export default {
  rank: 20024,
  title: 'Selections that earn enough with few people',
  known: ['profitable schemes'],
  also: ['knapsack with a minimum value', 'count subsets with at least this profit', 'two limits, one from below'],
  level: 'hard',
  parts: { 'dp-grids': 'subset-sum' },
  tags: ['dynamic programming', 'counting', 'remainders'],
  topics: ['dp-knapsack'],
  about: 'Scouts collect scrap metal and need money for a new tent. Count the selections of places that earn enough and have enough helpers.',

  task: [
    'A group of scouts collects scrap metal for a new tent. On the list are some places where metal can be picked up. Each place is a pair `[scouts, euros]`: how many scouts it takes to carry the metal, and how many euros the dealer pays for it.',
    'All places are visited at the same time, so nobody can help at two of them. There are `scouts` scouts, and some of them may stay at home. The tent costs `goal` euros, and it is fine to earn more than that.',
    'Return in how many ways the scouts can choose the places so that there are enough helpers and the money is enough. Two selections are different if some place is in only one of them. Choosing no place at all is a selection too. The number can be very large, so return only its remainder when divided by 1,000,000,007.',
  ],
  call: {
    name: 'countSelections',
    takes: {
      places: { type: 'int[][]', label: 'Places [scouts, euros]', min: 0, max: 5000, least: 1, upTo: 100, most: 5, width: 2 },
      scouts: { type: 'int', label: 'Number of scouts', min: 1, max: 100, most: 6 },
      goal: { type: 'int', label: 'Price of the tent', min: 0, max: 100, most: 7 },
    },
    gives: 'int',
    valid: ({ places }) => (places.some(([need]) => need < 1 || need > 100) ? 'Each place needs 1 to 100 scouts.' : undefined),
  },
  examples: [
    { in: { places: [[2, 3], [1, 2], [3, 6], [1, 2]], scouts: 5, goal: 5 }, out: 8, why: 'The third place earns 6 euros on its own. The two other scouts can stay at home, go to the first place, or to one or both of the small ones: 5 selections. Without the third place there are 3 more: the first one with one or both of the small ones.' },
    { in: { places: [[1, 4], [2, 0]], scouts: 2, goal: 0 }, out: 3, why: 'The tent is free, so any selection is enough, also the empty one. Only both places together would take three scouts.' },
    { in: { places: [[3, 9], [1, 1]], scouts: 2, goal: 3 }, out: 0, why: 'The first place would earn enough, but it takes three scouts. The other one earns only 1 euro.' },
  ],
  limits: [
    { is: '1 to 100 places, each for 1 to 100 scouts', so: 'There can be 2¹⁰⁰ selections, a number with 31 digits. They have to be counted in groups, not one by one.', met: ({ places }) => places.length === 100 },
    { is: '1 to 100 scouts', so: 'How many of them are still free is one of at most 101 numbers.' },
    { is: 'A place earns 0 to 5,000 euros', so: '100 places can earn half a million euros together. A table with a column for every sum would have 50 million cells.', met: ({ places }) => places.some((p) => p[1] === 5000) },
    { is: 'The tent costs 0 to 100 euros', so: 'This number is small, and the sums are not. So the table should be made of what is still missing.' },
  ],
  hints: [
    'Say you have decided about the first few places. What do you have to know about these decisions to go on, and what can you forget?',
    'The tent costs 5 euros. Is there any difference between having earned 5, 6 or 5,000 euros already?',
    'Keep a table: how many selections need at most so many scouts and earn at least so many euros? A new place leaves fewer scouts and less to earn for the others. What if it alone brings more than is wanted?',
  ],
  asks: {
    views: { places: { type: 'grid', label: 'one column for each place' } },
    *steps({ places, scouts, goal }) {
      const draw = (say, tone = {}) => ({ say, places: list(places, tone) })
      yield draw(`Four places. There are ${scouts} scouts, and the tent costs ${goal} euros.`)
      yield draw('Places 0 and 1 take 3 scouts and earn exactly 5 euros. Two scouts stay at home, and that is fine.', { good: [0, 1] })
      yield draw('Place 2 alone earns 6 euros. More than needed counts as well.', { good: [2] })
      yield draw('Places 1 and 3 earn only 4 euros. That does not count.', { bad: [1, 3] })
      yield draw('Places 0, 1 and 2 earn 11 euros, but they take 6 scouts.', { bad: [0, 1, 2] })
      yield draw('Eight selections keep both rules, so return 8. Places 1 and 3 are alike, but they are two places.')
    },
  },
  hidden: [
    { name: 'The tent is free', in: { places: [[1, 2], [2, 1], [1, 0]], scouts: 3, goal: 0 }, breaks: 'Forgetting the empty selection. Nothing has to be earned, so staying at home is allowed too.', catches: ['Leaves out the empty selection'] },
    { name: 'Far more than enough', in: { places: [[1, 5000], [2, 3]], scouts: 2, goal: 4 }, breaks: 'Stepping 5,000 columns to the left in a table with five columns. Such a place leaves nothing to earn, so the first column is meant.', catches: ['Counts only the exact price'] },
    { name: 'Too few hands', in: { places: [[2, 9], [3, 9]], scouts: 1, goal: 1 }, breaks: 'Looking only at the money. Each place earns enough, but none can be visited.' },
    { name: 'The money is never enough', in: { places: [[1, 2], [1, 3], [1, 1]], scouts: 3, goal: 7 }, breaks: 'Counting the best selection even if it is too poor. All three places together earn 6 euros.' },
    { name: 'One place and many scouts', in: { places: [[1, 2]], scouts: 6, goal: 4 }, breaks: 'Going through the scouts from the small end. The place then finds itself in the table and is visited again and again.', catches: ['Goes through the scouts from the front'] },
    { name: 'Somebody stays at home', in: { places: [[2, 5], [3, 5]], scouts: 4, goal: 5 }, breaks: 'Wanting work for every scout. No selection takes exactly four of them, but each place alone is fine.', catches: ['Wants work for every scout'] },
    { name: 'Four places alike', in: { places: [[1, 1], [1, 1], [1, 1], [1, 1]], scouts: 3, goal: 2 }, breaks: 'Remembering only which sums are possible and not how often. Any two or three of the four will do, and that makes 6 + 4.', catches: ['Counts sums and not selections'] },
    { name: 'Places that earn nothing', in: { places: [[1, 0], [2, 0], [1, 3]], scouts: 4, goal: 3 }, breaks: 'Leaving out places without money. They take scouts and change the selection, so they double the number.' },
    { name: 'Largest size, by chance', size: 100, make: 'random', breaks: 'A table with a column for every sum. It grows to hundreds of thousands of columns.', catches: ['every-selection', 'exact-sums', 'Forgets the remainder'] },
    { name: 'Largest size, one scout each', size: 100, make: (r, n) => ({ places: r.list(n, (i) => [1, i ? r.int(0, r.pick([3, 40, 5000])) : 5000]), scouts: 100, goal: 100 }), want: allButPoor, breaks: 'Keeping all sums apart. Hundred scouts can visit everything, so almost every one of the 2¹⁰⁰ selections earns enough.', catches: ['every-selection', 'exact-sums', 'Forgets the remainder'] },
    { name: 'Largest size, half of the scouts each', size: 100, make: (r, n) => ({ places: r.list(n, () => [50, 5000]), scouts: 100, goal: 100 }), want: ({ places: { length: n } }) => n + (n * (n - 1)) / 2, breaks: 'Counting pairs only, or single places only. One place is enough, and two are possible.', catches: ['Wants work for every scout', 'Counts only the exact price'] },
    { name: 'Largest size, 10 euros each', size: 100, make: (r, n) => ({ places: r.list(n, () => [1, 10]), scouts: 100, goal: 100 }), want: allButPoor, breaks: 'Adding up without remainders. The number has 31 digits, and JavaScript keeps only about 16 of them.', catches: ['every-selection', 'Forgets the remainder'] },
    { name: 'Largest size, every euro counts', size: 100, make: (r, n) => ({ places: r.list(n, () => [1, 1]), scouts: 100, goal: 100 }), breaks: 'A limit that is off by one. With 100 places of 1 euro each only the selection of all of them is enough.', catches: ['every-selection'] },
  ],
  random: (r, n) => (n
    ? { places: r.list(n, () => [r.int(1, r.pick([3, 3, 3, 100])), r.int(0, r.pick([5, 100, 5000]))]), scouts: 100, goal: 100 }
    : { places: r.list(r.int(1, 5), () => [r.int(1, 3), r.int(0, 5)]), scouts: r.int(1, 6), goal: r.int(0, 7) }),
  worst: (n) => ({ places: upTo(n).map((i) => [1, (i * 37) % 5001]), scouts: 100, goal: 100 }),

  approaches: [
    {
      id: 'every-selection',
      name: 'Visit it or leave it, for each place',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every place doubles the number of selections, as long as there are scouts left. With 100 places for one scout each there are 2¹⁰⁰ of them.',
      idea: [
        'Decide about one place after the other: leave it, or visit it if there are enough free scouts. Carry along how many are still free and how much has been earned.',
        'After the last place look at the money. If it is enough, this selection counts 1, otherwise 0. Each decision adds up the numbers of its two branches.',
      ],
      right: 'Every selection is exactly one row of such decisions, and two different ones part at some place. Selections with too many scouts are never begun, and the others are judged by their money at the end. So each good one is counted once.',
      use: 'For up to about 20 places, or to check the faster ways.',
      views: { places: { type: 'grid', label: 'one column for each place' } },
      *steps({ places, scouts, goal }) {
        const n = places.length, out = []
        let seen = 0, good = 0
        const draw = (at, say, vars, tone) => ({ at, say, vars, places: list(places, tone) })
        yield draw('begin', `Begin with ${many(scouts, 'free scout')} and no money. ${many(goal, 'euro')} ${goal === 1 ? 'is' : 'are'} wanted.`, {}, {})
        const choose = (i, free, earned, kept) => {
          if (i < n) {
            choose(i + 1, free, earned, kept)
            if (places[i][0] <= free) choose(i + 1, free - places[i][0], earned + places[i][1], [...kept, i])
            return
          }
          seen++
          const enough = earned >= goal, name = kept.length ? `${kept.length === 1 ? 'Place' : 'Places'} ${spoken(kept)}` : 'No place'
          if (enough) good++
          if (enough || seen < 3) out.push(draw('enough', `${name}: ${many(scouts - free, 'scout')}, ${many(earned, 'euro')}. ${enough ? `Enough, this is number ${good}.` : 'Not enough.'}`, { free, earned }, { [enough ? 'good' : 'bad']: kept, gone: upTo(n).filter((k) => !kept.includes(k)) }))
        }
        choose(0, scouts, 0, [])
        yield* out
        yield draw('begin', `${many(seen, 'selection')} had enough scouts, and ${good} of them earned enough.`, {}, {})
        return good % M
      },
      code: {
        python: `
def count_selections(places, scouts, goal):
    def choose(i, free, earned):
        if i == len(places):
            return 1 if earned >= goal else 0              #@ enough
        need, euros = places[i]
        ways = choose(i + 1, free, earned)
        if need <= free:
            ways += choose(i + 1, free - need, earned + euros)
        return ways % 1000000007

    return choose(0, scouts, 0)                            #@ begin
`,
        js: `
function countSelections(places, scouts, goal) {
  function choose(i, free, earned) {
    if (i === places.length) return earned >= goal ? 1 : 0;   //@ enough
    const [need, euros] = places[i];
    let ways = choose(i + 1, free, earned);
    if (need <= free) ways += choose(i + 1, free - need, earned + euros);
    return ways % 1000000007;
  }
  return choose(0, scouts, 0);                             //@ begin
}
`,
        java: `
class Solution {
  static int countSelections(int[][] places, int scouts, int goal) {
    return choose(places, 0, scouts, 0, goal);             //@ begin
  }

  static int choose(int[][] places, int i, int free, int earned, int goal) {
    if (i == places.length) return earned >= goal ? 1 : 0;   //@ enough
    int need = places[i][0], euros = places[i][1];
    int ways = choose(places, i + 1, free, earned, goal);
    if (need <= free) ways += choose(places, i + 1, free - need, earned + euros, goal);
    return ways % 1000000007;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int choose(const vector<vector<int>>& places, size_t i, int free, int earned, int goal) {
  if (i == places.size()) return earned >= goal ? 1 : 0;   //@ enough
  int need = places[i][0], euros = places[i][1];
  int ways = choose(places, i + 1, free, earned, goal);
  if (need <= free) ways += choose(places, i + 1, free - need, earned + euros, goal);
  return ways % 1000000007;
}

int countSelections(const vector<vector<int>>& places, int scouts, int goal) {
  return choose(places, 0, scouts, 0, goal);               //@ begin
}
`,
      },
    },
    {
      id: 'exact-sums',
      name: 'Remember scouts and euros, and how often',
      time: 'O(n · p · E)', space: 'O(p · E)', growth: false,
      cost: 'With p scouts and E euros in all there are up to p · E different pairs. Hundred places for one scout each can bring millions of them, and all are gone through for every place.',
      idea: [
        'Two selections with the same number of scouts and the same euros have the same future. So keep a map: for each pair of both numbers, how many selections lead to it.',
        'For a new place copy the map, because every selection may leave it out. Then add the place to each old pair: more scouts, more euros, the same number of ways. Pairs with too many scouts are dropped.',
        'In the end add up the ways of all pairs that have earned enough.',
      ],
      right: 'The map holds, for the places so far, the number of selections for each pair. A selection with a new place is an old one and this place, a selection without it is an old one. Both are added, and no selection is in both groups. So the map stays right after each place.',
      use: 'Good when only few different sums are possible, for example with a few places or with equal amounts. Large amounts make it far too big.',
      views: { places: { type: 'grid', label: 'one column for each place' }, states: { type: 'map', label: '"scouts, euros" and the number of ways' } },
      *steps({ places, scouts, goal }) {
        const n = places.length
        let states = new Map([['0, 0', 1]])
        const draw = (at, say, vars, tone, marks = {}) => ({ at, say, vars, places: list(places, tone), states: { pairs: [...states], tone: marks } })
        yield draw('begin', 'Before the first place there is one selection, the empty one: 0 scouts, 0 euros.', {}, {}, { now: ['0, 0'] })
        for (let i = 0; i < n; i++) {
          const [need, euros] = places[i], after = new Map(states), hit = []
          for (const [key, ways] of states) {
            const [h, e] = key.split(', ').map(Number)
            if (h + need > scouts) continue
            const to = `${h + need}, ${e + euros}`
            after.set(to, ((after.get(to) ?? 0) + ways) % M)
            hit.push(to)
          }
          const lost = states.size - hit.length
          states = after
          yield draw(hit.length ? ['place', 'add'] : 'place', `Place ${i}: ${many(need, 'scout')} and ${many(euros, 'euro')} more for every old pair. ${lost ? `${many(lost, 'pair')} would need too many scouts. ` : ''}Now there are ${many(states.size, 'pair')}.`, { need, euros }, { now: [i], kept: upTo(i) }, { now: hit })
        }
        const good = [...states].filter(([key]) => Number(key.split(', ')[1]) >= goal), answer = good.reduce((a, [, w]) => (a + w) % M, 0)
        yield draw('end', `${good.length === 1 ? '1 pair has' : `${good.length} pairs have`} at least ${many(goal, 'euro')}. ${good.length === 1 ? 'Its number is' : 'Their numbers add up to'} ${answer}.`, {}, {}, { good: good.map(([key]) => key) })
        return answer
      },
      code: {
        python: `
def count_selections(places, scouts, goal):
    states = {(0, 0): 1}                                   #@ begin
    for need, euros in places:
        after = dict(states)                               #@ place
        for (h, e), ways in states.items():
            if h + need <= scouts:
                pair = (h + need, e + euros)
                after[pair] = (after.get(pair, 0) + ways) % 1000000007   #@ add
        states = after
    return sum(ways for (h, e), ways in states.items() if e >= goal) % 1000000007   #@ end
`,
        js: `
function countSelections(places, scouts, goal) {
  const M = 1000000007, WIDE = 1000000;
  let states = new Map([[0, 1]]);                          //@ begin
  for (const [need, euros] of places) {
    const after = new Map(states);                         //@ place
    for (const [pair, ways] of states) {
      if (Math.floor(pair / WIDE) + need > scouts) continue;
      const next = pair + need * WIDE + euros;
      after.set(next, ((after.get(next) ?? 0) + ways) % M);   //@ add
    }
    states = after;
  }
  let answer = 0;
  for (const [pair, ways] of states) {
    if (pair % WIDE >= goal) answer = (answer + ways) % M;
  }
  return answer;                                           //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int countSelections(int[][] places, int scouts, int goal) {
    int M = 1000000007, WIDE = 1000000;
    Map<Integer, Integer> states = new HashMap<>();
    states.put(0, 1);                                      //@ begin
    for (int[] place : places) {
      int need = place[0], euros = place[1];
      Map<Integer, Integer> after = new HashMap<>(states);   //@ place
      for (Map.Entry<Integer, Integer> state : states.entrySet()) {
        int pair = state.getKey();
        if (pair / WIDE + need > scouts) continue;
        int next = pair + need * WIDE + euros;
        after.put(next, (after.getOrDefault(next, 0) + state.getValue()) % M);   //@ add
      }
      states = after;
    }
    int answer = 0;
    for (Map.Entry<Integer, Integer> state : states.entrySet()) {
      if (state.getKey() % WIDE >= goal) answer = (answer + state.getValue()) % M;
    }
    return answer;                                         //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int countSelections(const vector<vector<int>>& places, int scouts, int goal) {
  const int M = 1000000007, WIDE = 1000000;
  unordered_map<int, int> states;
  states[0] = 1;                                           //@ begin
  for (const vector<int>& place : places) {
    int need = place[0], euros = place[1];
    unordered_map<int, int> after = states;                //@ place
    for (const auto& [pair, ways] : states) {
      if (pair / WIDE + need > scouts) continue;
      int& cell = after[pair + need * WIDE + euros];
      cell = (cell + ways) % M;                            //@ add
    }
    states = after;
  }
  int answer = 0;
  for (const auto& [pair, ways] : states) {
    if (pair % WIDE >= goal) answer = (answer + ways) % M;
  }
  return answer;                                           //@ end
}
`,
      },
    },
    {
      id: 'enough-is-enough',
      name: 'A table of what is still missing',
      time: 'O(n · p · g)', space: 'O(p · g)', growth: false,
      cost: 'With p scouts and a price of g euros the table has (p + 1) · (g + 1) cells. 100 places, 100 scouts and 100 euros make a million steps, no matter how much a place earns.',
      idea: [
        'Let `ways[h][e]` be the number of selections that take **at most** h scouts and earn **at least** e euros. Without any place only the empty selection exists. It earns at least 0 euros, so column 0 begins with 1 and everything else with 0.',
        'A new place that takes `need` scouts and earns `euros` leaves h − need scouts to the others, and they only have to earn e − euros. Add that cell. If the place earns more than e, nothing is missing any more, so read **column 0**. All larger sums meet there.',
        'The cell to read lies in a higher row. So go through the rows from the bottom up, and each place is used once at most. The answer is in the corner at the bottom right.',
      ],
      right: 'A selection for the cell h, e either leaves the new place out, and then it was counted there before. Or it contains it, and then the others take at most h − need scouts and earn at least e − euros. If that is 0 or less, it is no condition at all, just as in column 0. Both groups have nothing in common. The rows above are still from before this place, so it cannot be counted twice.',
      use: 'For all questions with “at least”: everything above the goal is as good as the goal, so it needs no cells of its own.',
      views: { places: { type: 'grid', label: 'one column for each place' }, ways: { type: 'grid', label: 'scouts at most (down), euros at least (across)' } },
      *steps({ places, scouts, goal }) {
        const n = places.length, ways = upTo(scouts + 1).map(() => [1, ...Array(goal).fill(0)])
        const draw = (at, say, vars, tone, marks = {}, arrows = []) => ({ at, say, vars, places: list(places, tone), ways: { rows: ways.map((row) => [...row]), top: upTo(goal + 1), left: upTo(scouts + 1), tone: marks, arrows } })
        yield draw('begin', 'Without places there is only the empty selection. It earns at least 0 euros, so column 0 is 1.', {}, {}, { now: upTo(scouts + 1).map((h) => [h, 0]) })
        for (let i = 0; i < n; i++) {
          const [need, euros] = places[i], tone = { now: [i], kept: upTo(i) }, vars = { need, euros }
          if (need > scouts) { yield draw('place', `Place ${i} takes ${many(need, 'scout')}, more than there are. Nothing changes.`, vars, { ...tone, now: [], bad: [i] }); continue }
          const from = Math.max(0, goal - euros), old = ways[scouts][goal], more = ways[scouts - need][from]
          yield draw(['place', 'add'], `Place ${i}, corner cell. Without it ${old}. With it ${many(scouts - need, 'scout')} ${scouts - need === 1 ? 'is' : 'are'} free and ${from ? `${many(from, 'euro')} missing` : 'nothing is missing, so column 0'}: ${more}. Together ${old + more}.`, vars, tone, { now: [[scouts, goal]], pair: [[scouts - need, from]] }, [[[scouts - need, from], [scouts, goal]]])
          const hit = []
          for (let h = scouts; h >= need; h--) for (let e = 0; e <= goal; e++) {
            const add = ways[h - need][Math.max(0, e - euros)]
            if (add) hit.push([h, e])
            ways[h][e] = (ways[h][e] + add) % M
          }
          yield draw('add', `All rows from ${scouts} up to ${need} do the same: ${need} higher, ${euros} to the left${euros ? ', but never beyond column 0' : ''}. ${hit.length === 1 ? '1 cell grows' : `${hit.length} cells grow`}.`, vars, tone, { good: hit })
        }
        yield draw('end', `At most ${many(scouts, 'scout')} and at least ${many(goal, 'euro')}: ${ways[scouts][goal]}.`, {}, {}, { good: [[scouts, goal]] })
        return ways[scouts][goal]
      },
      code: {
        python: `
def count_selections(places, scouts, goal):
    ways = [[1] + [0] * goal for _ in range(scouts + 1)]   #@ begin
    for need, euros in places:                             #@ place
        for h in range(scouts, need - 1, -1):
            row, others = ways[h], ways[h - need]
            for e in range(goal + 1):
                row[e] = (row[e] + others[max(0, e - euros)]) % 1000000007   #@ add
    return ways[scouts][goal]                              #@ end
`,
        js: `
function countSelections(places, scouts, goal) {
  const ways = [];
  for (let h = 0; h <= scouts; h++) {
    ways.push(new Array(goal + 1).fill(0));
    ways[h][0] = 1;                                        //@ begin
  }
  for (const [need, euros] of places) {                    //@ place
    for (let h = scouts; h >= need; h--) {
      for (let e = 0; e <= goal; e++) {
        ways[h][e] = (ways[h][e] + ways[h - need][Math.max(0, e - euros)]) % 1000000007;   //@ add
      }
    }
  }
  return ways[scouts][goal];                               //@ end
}
`,
        java: `
class Solution {
  static int countSelections(int[][] places, int scouts, int goal) {
    int[][] ways = new int[scouts + 1][goal + 1];
    for (int h = 0; h <= scouts; h++) ways[h][0] = 1;      //@ begin
    for (int[] place : places) {                           //@ place
      int need = place[0], euros = place[1];
      for (int h = scouts; h >= need; h--) {
        for (int e = 0; e <= goal; e++) {
          ways[h][e] = (ways[h][e] + ways[h - need][Math.max(0, e - euros)]) % 1000000007;   //@ add
        }
      }
    }
    return ways[scouts][goal];                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int countSelections(const vector<vector<int>>& places, int scouts, int goal) {
  vector<vector<int>> ways(scouts + 1, vector<int>(goal + 1, 0));
  for (int h = 0; h <= scouts; h++) ways[h][0] = 1;        //@ begin
  for (const vector<int>& place : places) {                //@ place
    int need = place[0], euros = place[1];
    for (int h = scouts; h >= need; h--) {
      for (int e = 0; e <= goal; e++) {
        ways[h][e] = (ways[h][e] + ways[h - need][max(0, e - euros)]) % 1000000007;   //@ add
      }
    }
  }
  return ways[scouts][goal];                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts only the exact price', js: wrongWith({ add: '(e < euros ? 0 : ways[h - need][e - euros])' }) },
    { name: 'Goes through the scouts from the front', js: wrongWith({ rows: 'let h = need; h <= scouts; h++' }) },
    { name: 'Wants work for every scout', js: wrongWith({ start: 'h === 0 ? 1 : 0' }) },
    { name: 'Leaves out the empty selection', js: wrongWith({ out: 'goal === 0 ? ways[scouts][0] - 1 : ways[scouts][goal]' }) },
    { name: 'Forgets the remainder', js: wrongWith({ rest: '', out: 'ways[scouts][goal] % 1000000007' }) },
    {
      name: 'Counts sums and not selections',
      js: `
function countSelections(places, scouts, goal) {
  let states = new Set([0]);
  for (const [need, euros] of places) {
    const after = new Set(states);
    for (const pair of states) {
      const h = Math.floor(pair / 101) + need, e = Math.min(goal, (pair % 101) + euros);
      if (h <= scouts) after.add(h * 101 + e);
    }
    states = after;
  }
  return [...states].filter((pair) => pair % 101 === goal).length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting only the exact price', text: 'If the step to the left would leave the table, people skip it. But then a place that earns more than is missing never counts. Read column 0 in this case.', wrong: 'Counts only the exact price', shows: { places: [[1, 6], [2, 1]], scouts: 3, goal: 4 } },
    { title: 'Visiting a place twice', text: 'With one table for all places the rows must be filled from the bottom up. From the top down a row further up has this place already, and it is counted again.', wrong: 'Goes through the scouts from the front', shows: { places: [[2, 3]], scouts: 5, goal: 5 } },
    { title: 'Mixing “exactly” and “at most”', text: 'If only the cell for 0 scouts and 0 euros begins with 1, the table counts exact numbers of scouts. Then the whole last column has to be added up. Either begin with 1 in every row, or add up at the end.', wrong: 'Wants work for every scout', shows: { places: [[1, 4], [1, 4]], scouts: 4, goal: 4 } },
    { title: 'Forgetting that nothing can be enough', text: 'If the tent costs 0 euros, the empty selection counts as well. The start of the table takes care of it, so no special case is needed.', wrong: 'Leaves out the empty selection', shows: { places: [[2, 1]], scouts: 2, goal: 0 } },
  ],
  questions: [
    { q: 'Why may all sums above the price share a column?', a: 'Because no later step can tell them apart. Money is never lost again, so a selection that has enough stays good, whatever comes after it. Only for an upper limit, like the scouts, the exact number matters.' },
    { q: 'What if a place needed no scouts at all?', a: 'Then it would read its own row. Go through the euros from the right to the left as well, and the cells to the left are still from before. In column 0 a cell reads itself, which doubles it once, and that is right.' },
    { q: 'How would I find the most money and not the number of ways?', a: 'Then the price plays no part any more. It is the bag with one limit: for each number of scouts keep the most euros, and take the larger one of both possibilities.' },
    { q: 'Why is a remainder after each addition enough?', a: 'A sum of remainders leaves the same remainder as the sum of the whole numbers. Two remainders add up to less than 2,000,000,014, and that still fits into 32 bits with a sign.' },
  ],
  related: ['bag-with-two-limits', 'how-many-selections-with-this-sum'],
}

// The table of the last way, with one mistake in it
function wrongWith({ start = '1', rows = 'let h = scouts; h >= need; h--', add = 'ways[h - need][Math.max(0, e - euros)]', rest = ' % 1000000007', out = 'ways[scouts][goal]' }) {
  return `
function countSelections(places, scouts, goal) {
  const ways = [];
  for (let h = 0; h <= scouts; h++) {
    ways.push(new Array(goal + 1).fill(0));
    ways[h][0] = ${start};
  }
  for (const [need, euros] of places) {
    for (${rows}) {
      for (let e = goal; e >= 0; e--) {
        ways[h][e] = (ways[h][e] + ${add})${rest};
      }
    }
  }
  return ${out};
}
`
}
