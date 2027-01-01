const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const kids = (n) => `${n} ${n === 1 ? 'child' : 'children'}`
const names = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)

export default {
  rank: 9020,
  title: 'Rounds of a duel in a row',
  also: ['elimination rounds in a line', 'remove all at once each round', 'neighbours fight simulation', 'water fight'],
  level: 'hard',
  sections: ['stacks-and-queues', 'arrays'],
  parts: { 'linked-lists': 'neighbours-that-change' },
  tags: ['linked list', 'queue', 'simulation'],
  topics: ['linked-lists', 'queues'],
  about: 'Everyone in a row is hit from both sides, and the weak ones leave together. Count how many leave in each round.',

  task: [
    'Children stand in a row for a water duel. In every round each child is splashed by the two standing next to it, a child at the end only by one. Child `i`, counted from 0, throws `splash[i]` litres each time, and its raincoat keeps off up to `coat[i]` litres in a round.',
    'Whoever gets **more** in a round than the coat keeps off goes to dry. All these children leave at the same moment, at the end of the round. Then the others close the gaps, and the next round begins with dry coats.',
    'The duel is over after the first round in which nobody has to leave. Return how many children left in each round before that one. If nobody leaves at all, the list is empty.',
  ],
  call: {
    name: 'leavingEachRound',
    takes: {
      splash: { type: 'int[]', label: 'Litres each child throws', min: 0, max: 2000000000, least: 1, upTo: 200000, most: 8 },
      coat: { type: 'int[]', label: 'Litres each coat keeps off', min: 0, max: 2000000000, least: 1, upTo: 200000, most: 8 },
    },
    gives: 'int[]',
    valid: ({ splash, coat }) => (splash.length === coat.length ? undefined : 'Every child needs a splash and a coat, so both lists have the same length.'),
  },
  examples: [
    { in: { splash: [2, 5, 8, 4, 8, 9, 1], coat: [12, 7, 14, 3, 15, 13, 15] }, out: [2, 1], why: 'Counted from 0, child 1 gets 2 + 8 = 10 and keeps off 7, child 3 gets 16 and keeps off 3. They leave together. Now child 4 stands beside 2 and 5 and gets 8 + 9 = 17, more than its 15. In the third round nobody leaves.' },
    { in: { splash: [4, 4, 4, 4], coat: [1, 1, 1, 1] }, out: [4], why: 'Everybody gets too much in the first round, also the two at the ends. That a neighbour leaves as well helps nobody: they leave at the same moment.' },
    { in: { splash: [3, 9, 6], coat: [9, 9, 9] }, out: [], why: 'The children get 9, 9 and 9 litres. Each coat keeps off exactly that much, so nobody leaves.' },
  ],
  limits: [
    { is: '1 to 200,000 children', so: 'There can be nearly as many rounds as children. Looking at everybody in each round would be 20 billion looks.' },
    { is: 'Each number between 0 and 2,000,000,000', so: 'Two splashes together can be 4,000,000,000 litres. That does not fit into 32 bits.' },
  ],
  hints: [
    'Play a long row with a pencil. Whom do you look at again in round 2, and for whom can nothing have changed?',
    'Only a child that has got a new neighbour can be in danger. Who gets a new neighbour when somebody leaves?',
    'Let every child know who stands before and behind it. Then a gap is closed without moving anybody, and the two at its edges are the only ones to ask in the next round.',
  ],
  asks: {
    views: { kids: { type: 'grid', label: 'the children in their row' } },
    *steps({ splash, coat }) {
      const draw = (say, gets, tone = {}) => ({ say, kids: { rows: [splash, gets, coat], top: splash.map((_, i) => i), left: ['splash', 'gets', 'coat'], tone } })
      const none = splash.map(() => ''), off = (...cols) => cols.flatMap((c) => [[0, c], [1, c], [2, c]])
      yield draw('Seven children, counted from 0. The top row is what each one throws, the bottom row what its coat keeps off.', none)
      yield draw('Child 1 is splashed by 0 and 2: 2 + 8 = 10 litres. The coat keeps off only 7.', ['', 10, '', '', '', '', ''], { pair: [[0, 0], [0, 2]], bad: [[2, 1], [1, 1]] })
      yield draw('Nobody leaves yet. In this round child 2 is still splashed by 1 and 3: 9 litres, and its coat keeps off 14.', ['', 10, 9, '', '', '', ''], { pair: [[0, 1], [0, 3]], good: [[2, 2], [1, 2]] })
      yield draw('At the end of the round 1 and 3 leave, both at once. That makes 2.', [5, 10, 9, 16, 13, 9, 9], { bad: [[1, 1], [1, 3]] })
      yield draw('The gaps close. Child 4 stands between 2 and 5 now and gets 17 litres, more than 15.', ['', '', '', '', 17, '', ''], { gone: off(1, 3), pair: [[0, 2], [0, 5]], bad: [[2, 4], [1, 4]] })
      yield draw('So 1 child leaves in round 2. In round 3 nobody does, and the duel is over. Return 2, 1.', [8, '', 11, '', '', 9, 9], { gone: off(1, 3, 4) })
    },
  },
  hidden: [
    { name: 'A child alone', in: { splash: [7], coat: [0] }, breaks: 'Code that lets a child leave when the coat is just full. Nobody splashes here: 0 litres, and the coat keeps off 0.', catches: ['Lets a child leave when the coat is just full'] },
    { name: 'Between two gaps', in: { splash: [9, 5, 2, 5, 9], coat: [20, 1, 12, 1, 20] }, breaks: 'A list of children to ask without a check for doubles. The child in the middle stands beside two gaps, is noted twice and then counted twice.', catches: ['Asks one child twice'] },
    { name: 'The gap opens to the left', in: { splash: [1, 1, 1, 1, 9], coat: [5, 5, 5, 5, 20] }, breaks: 'Asking only the child behind each gap. Here the last child throws hard, and the row before it falls from the back to the front.', catches: ['Asks only the child behind a gap'] },
    { name: 'The coat dries between the rounds', in: { splash: [3, 1, 9, 1, 3], coat: [9, 14, 1, 14, 9] }, breaks: 'Adding up what a child has got since the first round. Only the one in the middle leaves. After it nobody gets more than 4 litres in one round.', catches: ['Lets the water add up over the rounds'] },
    { name: 'Everybody at once', in: { splash: [6, 6, 6, 6, 6], coat: [3, 3, 3, 3, 3] }, breaks: 'Taking children out during the round. Then the last one stands alone before it is asked, and nobody splashes it any more.', catches: ['Takes children out during the round'] },
    { name: 'A very full bucket', in: { splash: [2000000000, 0, 2000000000], coat: [0, 2000000000, 5] }, breaks: 'Adding two splashes in 32 bits. 4,000,000,000 becomes a negative number there, and the child in the middle stays.', catches: ['Adds two splashes in 32 bits'] },
    { name: 'Largest size, one in each round', size: 200000, make: 'worst', want: ({ splash }) => Array(splash.length - 1).fill(1), breaks: 'Asking the whole row again in every round. Each round has one child less, and there are 199,999 rounds.', catches: ['look-at-all'] },
    { name: 'Largest size, from the back', size: 200000, make: (r, n) => ({ splash: range(0, n).map((i) => (i === n - 1 ? 10 : 1)), coat: range(0, n).map((i) => (i === n - 1 ? 100 : 5)) }), want: ({ splash }) => Array(splash.length - 1).fill(1), breaks: 'Asking everybody in each round, and also going on only to the right. The row falls from its last child to its first.', catches: ['look-at-all', 'Asks only the child behind a gap'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Sums beyond 32 bits, a child asked twice, one side of a gap forgotten: among so many children and rounds each of these slips shows.', catches: ['look-at-all: python', 'Adds two splashes in 32 bits', 'Asks one child twice', 'Asks only the child behind a gap'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n <= 8) return { splash: r.ints(n, 0, 9), coat: r.ints(n, r.pick([0, 3]), r.pick([8, 14])) }
    return { splash: r.list(n, () => r.int(0, r.chance(0.3) ? 2000000000 : 900000000)), coat: r.ints(n, 1100000000, 2000000000) }
  },
  worst: (n) => ({ splash: range(0, n).map((i) => (i ? 1 : 10)), coat: range(0, n).map((i) => (i ? 5 : 100)) }),

  approaches: [
    {
      id: 'look-at-all',
      name: 'Ask the whole row in every round',
      time: 'O(n²)', space: 'O(n)',
      cost: 'One round costs as many looks as children are left. If a single child leaves each time, there are n rounds: for 200,000 children 20 billion looks.',
      idea: 'Keep the row of those who are still there. In each round ask everybody what the left and the right neighbour throw, and write the ones who stay into a new row. Nobody leaves the old row before all have been asked. When the new row is as long as the old one, the duel is over.',
      right: 'It plays the duel word for word. All are judged by the same row, and only then the new row takes its place, so leaving at the same moment is kept.',
      use: 'When few rounds are expected or the row is short. In a row by chance most children leave in the first rounds, and then it is quick as well.',
      views: { kids: { type: 'grid', label: 'children' }, counts: { type: 'row', label: 'left in each round', index: false } },
      *steps({ splash, coat }) {
        const n = splash.length, counts = [], gone = [], off = () => gone.flatMap((c) => [[0, c], [1, c], [2, c]])
        const kidsView = (gets, tone) => ({ rows: [splash, gets, coat], top: range(0, n), left: ['splash', 'gets', 'coat'], tone: { gone: off(), ...tone } })
        let row = range(0, n), looks = 0
        yield { at: 'begin', say: n === 1 ? 'One child stands there alone.' : `All ${n} children stand in the row.`, vars: {}, kids: kidsView(splash.map(() => '')), counts: { cells: [] } }
        for (;;) {
          const gets = splash.map(() => '')
          row.forEach((i, k) => { gets[i] = (k ? splash[row[k - 1]] : 0) + (k + 1 < row.length ? splash[row[k + 1]] : 0) })
          const wet = row.filter((i) => gets[i] > coat[i])
          looks += row.length
          yield { at: ['ask', ...(wet.length < row.length ? ['stay'] : [])], say: `Round ${counts.length + 1}: ask ${row.length === 1 ? 'the only child' : row.length === 2 ? 'both children' : `all ${row.length} children`}. ${wet.length ? `Too much for ${names(wet)}.` : 'Every coat is good enough.'}`, vars: { row: row.length, looks }, kids: kidsView(gets, { now: row.filter((i) => !wet.includes(i)).map((i) => [1, i]), bad: wet.flatMap((i) => [[2, i], [1, i]]) }), counts: { cells: [...counts] } }
          if (!wet.length) break
          gone.push(...wet)
          row = row.filter((i) => !wet.includes(i))
          counts.push(wet.length)
          yield { at: 'count', say: `${kids(wet.length)} ${wet.length === 1 ? 'leaves' : 'leave'}. The next round begins with ${row.length ? `a row of ${row.length}` : 'nobody'}.`, vars: { row: row.length, looks }, kids: kidsView(splash.map(() => '')), counts: { cells: [...counts], tone: { good: [counts.length - 1] } } }
          if (!row.length) break
        }
        yield { at: 'end', say: `Nobody has to leave any more, after ${looks} ${looks === 1 ? 'look' : 'looks'}. Return the counts.`, vars: {}, kids: kidsView(splash.map(() => '')), counts: { cells: [...counts], tone: { good: range(0, counts.length) } } }
        return counts
      },
      code: {
        python: `
def leaving_each_round(splash, coat):
    row, counts = list(range(len(splash))), []           #@ begin
    while True:
        rest = []
        for k, i in enumerate(row):                      #@ ask
            left = splash[row[k - 1]] if k > 0 else 0    #@ ask
            right = splash[row[k + 1]] if k + 1 < len(row) else 0   #@ ask
            if left + right <= coat[i]:                  #@ ask
                rest.append(i)                           #@ stay
        if len(rest) == len(row):
            return counts                                #@ end
        counts.append(len(row) - len(rest))              #@ count
        row = rest                                       #@ count
`,
        js: `
function leavingEachRound(splash, coat) {
  const counts = [];
  let row = splash.map((_, i) => i);                     //@ begin
  while (true) {
    const rest = [];
    for (let k = 0; k < row.length; k++) {               //@ ask
      const left = k > 0 ? splash[row[k - 1]] : 0;       //@ ask
      const right = k + 1 < row.length ? splash[row[k + 1]] : 0;   //@ ask
      if (left + right <= coat[row[k]]) rest.push(row[k]);         //@ ask stay
    }
    if (rest.length === row.length) return counts;       //@ end
    counts.push(row.length - rest.length);               //@ count
    row = rest;                                          //@ count
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] leavingEachRound(int[] splash, int[] coat) {
    List<Integer> counts = new ArrayList<>();
    int size = splash.length;
    int[] row = new int[size];
    for (int i = 0; i < size; i++) row[i] = i;             //@ begin
    while (true) {
      int[] rest = new int[size];
      int kept = 0;
      for (int k = 0; k < size; k++) {                     //@ ask
        long left = k > 0 ? splash[row[k - 1]] : 0;        //@ ask
        long right = k + 1 < size ? splash[row[k + 1]] : 0;   //@ ask
        if (left + right <= coat[row[k]]) rest[kept++] = row[k];   //@ ask stay
      }
      if (kept == size) break;
      counts.add(size - kept);                             //@ count
      row = rest;                                          //@ count
      size = kept;                                         //@ count
    }
    return counts.stream().mapToInt(x -> x).toArray();     //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> leavingEachRound(vector<int>& splash, vector<int>& coat) {
  vector<int> row(splash.size()), counts;
  iota(row.begin(), row.end(), 0);                         //@ begin
  while (true) {
    vector<int> rest;
    for (size_t k = 0; k < row.size(); k++) {              //@ ask
      long long left = k > 0 ? splash[row[k - 1]] : 0;     //@ ask
      long long right = k + 1 < row.size() ? splash[row[k + 1]] : 0;   //@ ask
      if (left + right <= coat[row[k]]) rest.push_back(row[k]);        //@ ask stay
    }
    if (rest.size() == row.size()) return counts;          //@ end
    counts.push_back(row.size() - rest.size());            //@ count
    row = rest;                                            //@ count
  }
}
`,
      },
    },
    {
      id: 'ask-at-the-gaps',
      name: 'Ask only beside the gaps',
      time: 'O(n)', space: 'O(n)',
      cost: 'The first round asks n children. After that each one who leaves causes two questions at most, and everybody leaves only once. So all rounds together are at most 3n questions.',
      idea: [
        'What a child gets depends only on its two neighbours. If both are the same as in the round before, it gets the same amount, and then it was enough for the coat. So from the second round on only children with a new neighbour are of interest: those at the edges of a gap.',
        'Let each child know the one before and the one behind it. When somebody leaves, these two are tied together, and nobody has to move up. Exactly these two go onto the list for the next round.',
        'Judge the whole list first and take the children out afterwards. And since one child can stand between two gaps, note for each one in which round it was written down, so that it gets onto the list only once.',
      ],
      right: 'Say a child leaves in round r, with r larger than 1. In round r − 1 it stayed, so it got less then than now. The amount can only change with a neighbour, so one of its neighbours left at the end of round r − 1. When that one was taken out, this child was tied to the far side of the gap and written down. So nobody who has to leave is ever missed, and an empty list means the duel is over.',
      use: 'Whenever a step changes little and the next step can only matter near the change: falling rows, games on a board, waiting jobs.',
      views: { kids: { type: 'grid', label: 'children, arrows show who splashes' }, counts: { type: 'row', label: 'left in each round', index: false } },
      *steps({ splash, coat }) {
        const n = splash.length, counts = [], gone = Array(n).fill(false)
        const before = range(0, n).map((i) => i - 1), after = range(0, n).map((i) => (i + 1 < n ? i + 1 : -1))
        const off = () => range(0, n).filter((c) => gone[c]).flatMap((c) => [[0, c], [1, c], [2, c]])
        const view = (gets, tone = {}, arrows) => ({ rows: [splash, gets, coat], top: range(0, n), left: ['splash', 'gets', 'coat'], tone: { gone: off(), ...tone }, ...(arrows ? { arrows } : {}) })
        const empty = splash.map(() => '')
        const hit = (i) => (before[i] >= 0 ? splash[before[i]] : 0) + (after[i] >= 0 ? splash[after[i]] : 0)
        let ask = range(0, n), asked = 0
        yield { at: 'begin', say: `Everyone knows the one before and the one behind. In round 1 ${n === 1 ? 'the only child' : n === 2 ? 'both children' : `all ${n} children`} must be asked.`, vars: { ask: names(ask) }, kids: view(empty), counts: { cells: [] } }
        for (;;) {
          const gets = [...empty]
          for (const i of ask) gets[i] = hit(i)
          asked += ask.length
          const wet = ask.filter((i) => gets[i] > coat[i]), dry = ask.filter((i) => gets[i] <= coat[i])
          const arrows = counts.length && wet.length < 3 ? wet.flatMap((i) => [before[i], after[i]].filter((j) => j >= 0).map((j) => [[0, j], [1, i]])) : undefined
          const reach = wet.length === 1 && counts.length ? ` Child ${wet[0]} gets ${gets[wet[0]]} and keeps off ${coat[wet[0]]}.` : ''
          const left = gone.filter((x) => !x).length
          yield { at: 'judge', say: `Round ${counts.length + 1}: ${!ask.length ? 'nobody is left to be asked.' : counts.length ? `ask ${names(ask)}${ask.length < left ? `, not all ${left}` : ''}.` : 'ask everybody.'}${reach || (wet.length ? ` Too much for ${names(wet)}.` : ask.length ? ' Every coat is good enough.' : '')}`, vars: { asked }, kids: view(gets, { now: dry.map((i) => [1, i]), bad: wet.flatMap((i) => [[2, i], [1, i]]) }, arrows), counts: { cells: [...counts] } }
          if (!wet.length) break
          counts.push(wet.length)
          for (const i of wet) {
            gone[i] = true
            if (before[i] >= 0) after[before[i]] = after[i]
            if (after[i] >= 0) before[after[i]] = before[i]
          }
          ask = [...new Set(wet.flatMap((i) => [before[i], after[i]]).filter((j) => j >= 0 && !gone[j]))]
          yield { at: ['count', 'leave', 'next', ...(ask.length ? ['note'] : [])], say: `${kids(wet.length)} ${wet.length === 1 ? 'leaves' : 'leave'} and the gap${wet.length === 1 ? '' : 's'} close${wet.length === 1 ? 's' : ''}. ${ask.length ? `Only ${names(ask)} ${ask.length === 1 ? 'has' : 'have'} a new neighbour.` : 'Nobody is left.'}`, vars: { asked, ask: ask.length ? names(ask) : '' }, kids: view(empty, { pair: ask.map((i) => [0, i]) }), counts: { cells: [...counts], tone: { good: [counts.length - 1] } } }
        }
        yield { at: 'end', say: `The duel is over after ${asked} ${asked === 1 ? 'question' : 'questions'}. Return the counts.`, vars: { asked }, kids: view(empty), counts: { cells: [...counts], tone: { good: range(0, counts.length) } } }
        return counts
      },
      code: {
        python: `
def leaving_each_round(splash, coat):
    n = len(splash)
    throws, keeps = [0] + splash + [0], [0] + coat + [0]   #@ begin
    before = list(range(-1, n + 1))                        #@ begin
    after = list(range(1, n + 3))                          #@ begin
    gone = [True] + [False] * n + [True]                   #@ begin
    noted, ask, counts = [0] * (n + 2), list(range(1, n + 1)), []   #@ begin
    while True:
        wet = [i for i in ask                              #@ judge
               if throws[before[i]] + throws[after[i]] > keeps[i]]   #@ judge
        if not wet:
            return counts                                  #@ end
        counts.append(len(wet))                            #@ count
        for i in wet:                                      #@ leave
            gone[i] = True                                 #@ leave
            after[before[i]] = after[i]                    #@ leave
            before[after[i]] = before[i]                   #@ leave
        ask = []                                           #@ next
        for i in wet:                                      #@ next
            for j in (before[i], after[i]):                #@ next
                if not gone[j] and noted[j] < len(counts):   #@ next
                    noted[j] = len(counts)                 #@ note
                    ask.append(j)                          #@ note
`,
        js: `
function leavingEachRound(splash, coat) {
  const n = splash.length, counts = [];
  const throws = [0, ...splash, 0], keeps = [0, ...coat, 0];           //@ begin
  const before = throws.map((_, i) => i - 1);                          //@ begin
  const after = throws.map((_, i) => i + 1);                           //@ begin
  const gone = throws.map((_, i) => i === 0 || i === n + 1);           //@ begin
  const noted = Array(n + 2).fill(0);                                  //@ begin
  let ask = splash.map((_, i) => i + 1);                               //@ begin
  while (true) {
    const wet = ask.filter((i) => throws[before[i]] + throws[after[i]] > keeps[i]);   //@ judge
    if (!wet.length) return counts;                                    //@ end
    counts.push(wet.length);                                           //@ count
    for (const i of wet) {                                             //@ leave
      gone[i] = true;                                                  //@ leave
      after[before[i]] = after[i];                                     //@ leave
      before[after[i]] = before[i];                                    //@ leave
    }
    ask = [];                                                          //@ next
    for (const i of wet) {                                             //@ next
      for (const j of [before[i], after[i]]) {                         //@ next
        if (gone[j] || noted[j] === counts.length) continue;           //@ next
        noted[j] = counts.length;                                      //@ note
        ask.push(j);                                                   //@ note
      }
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] leavingEachRound(int[] splash, int[] coat) {
    int n = splash.length;
    long[] throwsIt = new long[n + 2];                                 //@ begin
    int[] before = new int[n + 2], after = new int[n + 2], noted = new int[n + 2];
    boolean[] gone = new boolean[n + 2];
    gone[0] = gone[n + 1] = true;                                      //@ begin
    List<Integer> ask = new ArrayList<>(), counts = new ArrayList<>();
    for (int i = 0; i <= n + 1; i++) {                                 //@ begin
      before[i] = i - 1;                                               //@ begin
      after[i] = i + 1;                                                //@ begin
      if (gone[i]) continue;                                           //@ begin
      throwsIt[i] = splash[i - 1];                                     //@ begin
      ask.add(i);                                                      //@ begin
    }
    while (true) {
      List<Integer> wet = new ArrayList<>();
      for (int i : ask) {                                              //@ judge
        if (throwsIt[before[i]] + throwsIt[after[i]] > coat[i - 1]) wet.add(i);   //@ judge
      }
      if (wet.isEmpty()) break;
      counts.add(wet.size());                                          //@ count
      for (int i : wet) {                                              //@ leave
        gone[i] = true;                                                //@ leave
        after[before[i]] = after[i];                                   //@ leave
        before[after[i]] = before[i];                                  //@ leave
      }
      ask = new ArrayList<>();                                         //@ next
      for (int i : wet) {                                              //@ next
        for (int j : new int[] {before[i], after[i]}) {                //@ next
          if (gone[j] || noted[j] == counts.size()) continue;          //@ next
          noted[j] = counts.size();                                    //@ note
          ask.add(j);                                                  //@ note
        }
      }
    }
    return counts.stream().mapToInt(x -> x).toArray();                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> leavingEachRound(vector<int>& splash, vector<int>& coat) {
  int n = splash.size();
  vector<long long> throws(n + 2);                                     //@ begin
  vector<int> before(n + 2), after(n + 2), noted(n + 2), ask, counts;
  vector<bool> gone(n + 2);
  gone[0] = gone[n + 1] = true;                                        //@ begin
  for (int i = 0; i <= n + 1; i++) {                                   //@ begin
    before[i] = i - 1;                                                 //@ begin
    after[i] = i + 1;                                                  //@ begin
    if (gone[i]) continue;                                             //@ begin
    throws[i] = splash[i - 1];                                         //@ begin
    ask.push_back(i);                                                  //@ begin
  }
  while (true) {
    vector<int> wet;
    for (int i : ask) {                                                //@ judge
      if (throws[before[i]] + throws[after[i]] > coat[i - 1]) wet.push_back(i);   //@ judge
    }
    if (wet.empty()) return counts;                                    //@ end
    counts.push_back(wet.size());                                      //@ count
    for (int i : wet) {                                                //@ leave
      gone[i] = true;                                                  //@ leave
      after[before[i]] = after[i];                                     //@ leave
      before[after[i]] = before[i];                                    //@ leave
    }
    ask.clear();                                                       //@ next
    for (int i : wet) {                                                //@ next
      for (int j : {before[i], after[i]}) {                            //@ next
        if (gone[j] || noted[j] == (int)counts.size()) continue;       //@ next
        noted[j] = counts.size();                                      //@ note
        ask.push_back(j);                                              //@ note
      }
    }
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes children out during the round',
      js: `
function leavingEachRound(splash, coat) {
  const n = splash.length, counts = [];
  const throws = [0, ...splash, 0], keeps = [0, ...coat, 0];
  const before = throws.map((_, i) => i - 1), after = throws.map((_, i) => i + 1);
  while (true) {
    let left = 0;
    for (let i = after[0]; i <= n; i = after[i]) {
      if (throws[before[i]] + throws[after[i]] <= keeps[i]) continue;
      after[before[i]] = after[i];
      before[after[i]] = before[i];
      left++;
    }
    if (!left || counts.length > 30000) return counts;
    counts.push(left);
  }
}
`,
    },
    {
      name: 'Asks one child twice',
      js: `
function leavingEachRound(splash, coat) {
  const n = splash.length, counts = [];
  const throws = [0, ...splash, 0], keeps = [0, ...coat, 0];
  const before = throws.map((_, i) => i - 1), after = throws.map((_, i) => i + 1);
  const gone = throws.map((_, i) => i === 0 || i === n + 1);
  let ask = splash.map((_, i) => i + 1);
  while (true) {
    const wet = ask.filter((i) => throws[before[i]] + throws[after[i]] > keeps[i]);
    if (!wet.length) return counts;
    counts.push(wet.length);
    for (const i of wet) { gone[i] = true; after[before[i]] = after[i]; before[after[i]] = before[i]; }
    ask = [];
    for (const i of wet) for (const j of [before[i], after[i]]) if (!gone[j]) ask.push(j);
  }
}
`,
    },
    {
      name: 'Asks only the child behind a gap',
      js: `
function leavingEachRound(splash, coat) {
  const n = splash.length, counts = [];
  const throws = [0, ...splash, 0], keeps = [0, ...coat, 0];
  const before = throws.map((_, i) => i - 1), after = throws.map((_, i) => i + 1);
  const gone = throws.map((_, i) => i === 0 || i === n + 1);
  let ask = splash.map((_, i) => i + 1);
  while (true) {
    const wet = ask.filter((i) => throws[before[i]] + throws[after[i]] > keeps[i]);
    if (!wet.length) return counts;
    counts.push(wet.length);
    for (const i of wet) { gone[i] = true; after[before[i]] = after[i]; before[after[i]] = before[i]; }
    ask = wet.map((i) => after[i]).filter((j) => !gone[j]);
  }
}
`,
    },
    {
      name: 'Lets the water add up over the rounds',
      js: `
function leavingEachRound(splash, coat) {
  const counts = [], got = splash.map(() => 0);
  let row = splash.map((_, i) => i);
  while (counts.length < 2000) {
    row.forEach((i, k) => { got[i] += (k ? splash[row[k - 1]] : 0) + (k + 1 < row.length ? splash[row[k + 1]] : 0); });
    const rest = row.filter((i) => got[i] <= coat[i]);
    if (rest.length === row.length) break;
    counts.push(row.length - rest.length);
    row = rest;
  }
  return counts;
}
`,
    },
    {
      name: 'Lets a child leave when the coat is just full',
      js: `
function leavingEachRound(splash, coat) {
  const n = splash.length, counts = [];
  const throws = [0, ...splash, 0], keeps = [0, ...coat, 0];
  const before = throws.map((_, i) => i - 1), after = throws.map((_, i) => i + 1);
  const gone = throws.map((_, i) => i === 0 || i === n + 1);
  let ask = splash.map((_, i) => i + 1);
  while (true) {
    const wet = ask.filter((i) => throws[before[i]] + throws[after[i]] >= keeps[i]);
    if (!wet.length) return counts;
    counts.push(wet.length);
    for (const i of wet) { gone[i] = true; after[before[i]] = after[i]; before[after[i]] = before[i]; }
    ask = [...new Set(wet.flatMap((i) => [before[i], after[i]]))].filter((j) => !gone[j]);
  }
}
`,
    },
    {
      name: 'Adds two splashes in 32 bits',
      js: `
function leavingEachRound(splash, coat) {
  const n = splash.length, counts = [];
  const throws = [0, ...splash, 0], keeps = [0, ...coat, 0];
  const before = throws.map((_, i) => i - 1), after = throws.map((_, i) => i + 1);
  const gone = throws.map((_, i) => i === 0 || i === n + 1);
  let ask = splash.map((_, i) => i + 1);
  while (true) {
    const wet = ask.filter((i) => ((throws[before[i]] + throws[after[i]]) | 0) > keeps[i]);
    if (!wet.length) return counts;
    counts.push(wet.length);
    for (const i of wet) { gone[i] = true; after[before[i]] = after[i]; before[after[i]] = before[i]; }
    ask = [...new Set(wet.flatMap((i) => [before[i], after[i]]))].filter((j) => !gone[j]);
  }
}
`,
      why: 'In JavaScript it takes a trick to get it wrong, in Java and C++ it happens by itself. It shows only when two splashes are more than 2,147,483,647 litres together.',
    },
  ],
  mistakes: [
    { title: 'Closing a gap in the middle of a round', text: 'Then the next child is splashed by somebody who stood two places away when the round began, or by nobody at all. First judge all, then take them out.', wrong: 'Takes children out during the round', shows: { splash: [5, 5], coat: [2, 2] } },
    { title: 'Writing a child down twice', text: 'A child between two gaps has two new neighbours and is reached from both sides. Without a note it is asked twice, counted twice and taken out twice.', wrong: 'Asks one child twice', shows: { splash: [8, 3, 1, 3, 8], coat: [20, 0, 10, 0, 20] } },
    { title: 'Looking in one direction only', text: 'The child before the gap has a new neighbour as well. If you go through the row from left to right, it is easy to forget, because you have just passed it.', wrong: 'Asks only the child behind a gap', shows: { splash: [1, 1, 1, 9], coat: [5, 5, 5, 20] } },
    { title: 'Carrying water into the next round', text: 'The coats are dry at the start of each round. What counts is the amount of one round, not the sum since the beginning.', wrong: 'Lets the water add up over the rounds', shows: { splash: [2, 1, 9, 1, 2], coat: [9, 12, 1, 12, 9] } },
  ],
  questions: [
    { q: 'Why can a child be in danger later if it was safe before?', a: 'When a weak thrower leaves, a stronger one may take his place. In the first example child 4, counted from 0, first stands beside a 4 and later beside an 8. Safe in one round says nothing about the next.' },
    { q: 'Do I need a queue?', a: 'Two lists are enough: the one asked now and the one for the next round. A queue works too if each entry carries the number of its round, because all of one round must be judged before the first one leaves.' },
    { q: 'How many rounds can there be?', a: 'Up to n − 1. Put a strong thrower with a thick coat at the front and weak ones with thin coats behind it: each round the next one stands beside the strong child and leaves.' },
    { q: 'Could the one who stays at the end be found faster?', a: 'Not in general without playing the rounds, because who leaves depends on who left before. But as each child leaves only once, playing them costs no more than reading the input a few times.' },
  ],
  related: ['numbers-that-run-into-each-other', 'closest-earlier-value-for-every-day'],
}
