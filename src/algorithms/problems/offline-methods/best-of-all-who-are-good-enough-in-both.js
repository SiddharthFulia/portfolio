const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = ([sing, dance]) => sing + dance
const table = (people, tone = {}) => ({ rows: [people.map((p) => p[0]), people.map((p) => p[1]), people.map(sum)], left: ['sing', 'dance', 'total'], tone })
const column = (i, rows = [0, 1, 2]) => rows.map((r) => [r, i])
const columns = (list, rows) => list.flatMap((i) => column(i, rows))
const shown = (answers) => ({ cells: answers.map((x) => (x === null ? null : x)) })
// Whoever sings well dances badly, more or less, and each role is made so that somebody fits it.
const crowd = (r, n) => {
  const top = 1000000000, near = (x) => Math.max(1, Math.min(top, x)), pair = () => { const s = r.int(1, top); return [s, near(top - s + r.int(-9000000, 9000000))] }
  return { people: r.list(n, pair), roles: r.list(n, () => pair().map((x) => near(x - r.int(0, 12000000)))) }
}
const byRole = (roles) => range(0, roles.length).sort((a, b) => roles[b][0] - roles[a][0])
const people = (n) => (n === 1 ? '1 person' : `${n} people`)

export default {
  rank: 29023,
  title: 'Best of all who are good enough in both',
  known: ['offline queries', 'monotonic stack', 'Fenwick tree'],
  also: ['maximum sum queries', 'two-dimensional dominance maximum', 'best pair above two thresholds'],
  level: 'hard',
  sections: ['stacks-and-queues', 'range-queries'],
  parts: { 'offline-methods': 'offline-queries' },
  tags: ['offline queries', 'sorting', 'monotonic stack', 'fenwick tree', 'binary search'],
  topics: ['fenwick-trees', 'stacks', 'searching'],
  about: 'Each role in a musical asks for some skill in singing and in dancing. Who reaches both, and has the highest total of all who do?',

  task: [
    'Many people have tried out for a musical. Each of them got one mark for singing and one for dancing, so `people[i]` is `[sing, dance]`, and the higher the better.',
    'The list `roles` says what each role needs: `[sing, dance]` again, the lowest mark that is enough in each of the two. For every role the theatre looks at all people who reach both and wants the highest total, singing plus dancing.',
    'Return these totals in the order of `roles`, and -1 for a role that nobody is good enough for. The roles have nothing to do with each other: the same person may be the best for several.',
  ],
  call: {
    name: 'bestTotals',
    takes: {
      people: { type: 'int[][]', label: 'People: [sing, dance]', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 7 },
      roles: { type: 'int[][]', label: 'Roles: [sing, dance]', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 5 },
    },
    gives: 'int[]',
    valid({ people, roles }) {
      if (people.some((p) => p.length !== 2)) return 'People: each one needs two marks.'
      if (roles.some((r) => r.length !== 2)) return 'Roles: each one needs two marks.'
    },
  },
  examples: [
    { in: { people: [[7, 2], [3, 9], [5, 6], [9, 1], [4, 4]], roles: [[4, 3], [6, 1], [2, 7], [8, 5]] }, out: [11, 10, 12, -1], why: 'For the first role 5 + 6 = 11 and 4 + 4 = 8 are good enough in both. The 3 + 9 = 12 would be more, but 3 is too little singing. For the last role one person sings well enough and one dances well enough, but nobody does both.' },
    { in: { people: [[6, 6], [6, 2]], roles: [[6, 2], [6, 7]] }, out: [12, -1], why: 'Exactly the mark that is asked for is enough. A 7 in dancing nobody has.' },
  ],
  limits: [
    { is: '1 to 100,000 people', so: 'They can be sorted, but a list for each possible pair of marks is out of the question.' },
    { is: '1 to 100,000 roles', so: 'Looking at everybody for each role takes 10 billion looks.' },
    { is: 'Marks from 1 to 1,000,000,000', so: 'A total is 2,000,000,000 at most and just fits into 32 bits.' },
  ],
  hints: [
    'You know all roles before you give the first answer. In which order would you like to answer them, so that the singing takes care of itself?',
    'Begin with the role that asks for the most singing. Then people only ever join those who sing well enough, and nobody has to leave. What is left is a question about dancing alone.',
    'Somebody new sings no better than all who are there already. When is he of no use at all, and whom does he make useless? What do the ones that remain look like, sorted by dancing?',
  ],
  asks: {
    views: { people: { type: 'grid', look: 'table', label: 'one column for each person' }, best: { type: 'row', index: false, label: 'answers, role by role' } },
    *steps({ people: all, roles }) {
      const draw = (say, tone = {}, answers = [null, null, null, null]) => ({ say, people: table(all, tone), best: shown(answers.slice(0, roles.length)) })
      yield draw('Five people with their marks for singing and dancing, and below the total of both.')
      yield draw('The first role asks for 4 in singing and 3 in dancing. Two people reach both.', { good: [...column(2, [0, 1]), ...column(4, [0, 1])] })
      yield draw('The one with 12 in total is not among them, a 3 in singing is too little.', { bad: [[0, 1]], good: [...column(2, [0, 1]), ...column(4, [0, 1])] })
      yield draw('11 is more than 8, so 11 is the answer for this role.', { good: column(2) }, [11, null, null, null])
      yield draw('The last role asks for 8 and 5. One sings well enough, two dance well enough, nobody does both.', { bad: [[0, 3], [1, 1], [1, 2]] }, [11, null, null, null])
      yield draw('So its answer is −1, and the whole list is 11, 10, 12, −1.', {}, [11, 10, 12, -1])
    },
  },
  hidden: [
    { name: 'One person, one role', in: { people: [[1000000000, 1000000000]], roles: [[1000000000, 1000000000]] }, breaks: 'Asking for more than the mark of the role. This person reaches both exactly, with the largest total there can be.', catches: ['Asks for more than the mark of the role'] },
    { name: 'Good enough in one only', in: { people: [[9, 2], [2, 8]], roles: [[5, 5]] }, breaks: 'Code that checks the marks one after the other. One person sings well enough and another dances well enough, but that is not one person with both.', catches: ['Looks at the singing only'] },
    { name: 'Easy role first', in: { people: [[3, 9], [8, 2]], roles: [[2, 2], [6, 1]] }, breaks: 'Sorting the people but not the roles. The first role lets everybody in, and the second one then still sees the person who sings only a 3.', catches: ['Takes the roles as they come'] },
    { name: 'Hardest role last', in: { people: [[4, 4], [6, 3]], roles: [[1, 1], [5, 1], [7, 1]] }, breaks: 'Handing back the answers in the order in which they were found, the hardest role first.', catches: ['Returns the answers in the sorted order', 'Takes the roles as they come'] },
    { name: 'A weak dancer comes late', in: { people: [[9, 5], [8, 2]], roles: [[7, 3]] }, breaks: 'Letting everybody new into the list. The 2 in dancing lands behind the 5, and the search by halves finds nobody with a 3.', catches: ['Lets everybody new into the list'] },
    { name: 'Everybody the same', in: { people: [[5, 5], [5, 5], [5, 5]], roles: [[5, 5], [6, 5], [5, 6]] }, breaks: 'Stumbling over equal marks, or over a role that asks for just one more.', catches: ['Asks for more than the mark of the role'] },
    { name: 'Three with the same total', in: { people: [[7, 1], [6, 2], [5, 3], [4, 9]], roles: [[5, 2], [4, 4], [6, 3], [7, 1]] }, breaks: 'Remembering a single best person. Three of them have a total of 8 and dance differently, and the fourth has 13 but sings too little for three roles.', catches: ['Returns the answers in the sorted order'] },
    { name: 'Largest size, nobody is good enough', size: 100000, make: (r, n) => ({ people: range(0, n).map((i) => [4000 * (i + 1), 4000 * (n - i)]), roles: range(0, n).map((i) => [4000 * (i + 1), 4000 * (n - i) + 1]) }), want: ({ roles }) => roles.map(() => -1), breaks: 'Going through the people from the best total down and stopping at the first who fits. Nobody ever fits here, so all 10 billion looks are needed.', catches: ['ask-everybody', 'Looks at the singing only'] },
    { name: 'Largest size, everybody stays useful', size: 100000, make: (r, n) => ({ people: r.shuffle(range(0, n).map((i) => [2 * (n - i), i + 1])), roles: range(0, n).map(() => [1, r.int(1, n)]) }), want: ({ people, roles }) => roles.map(([, dance]) => 2 * (people.length - dance + 1) + dance), breaks: 'Searching the list of useful people from one end. All 100,000 of them are in it, because whoever dances better has less in total.', catches: ['ask-everybody'] },
    { name: 'Largest size, by chance', size: 100000, make: crowd, breaks: 'Whatever goes wrong only after thousands of people have come and gone, and looking at everybody for each role.', catches: ['ask-everybody', 'Looks at the singing only', 'Lets everybody new into the list'] },
  ],
  random(r, n = r.int(1, 7)) {
    const top = n > 8 ? 1000000000 : r.pick([5, 9]), count = n > 8 ? n : r.int(1, 5), pair = () => [r.int(1, top), r.int(1, top)]
    return { people: r.list(n, pair), roles: r.list(count, pair) }
  },
  worst: (n) => ({ people: range(0, n).map((i) => [2 * (n - i), i + 1]), roles: range(0, n).map((i) => [1 + (i * 7) % n, 1 + (i * 5) % n]) }),

  approaches: [
    {
      id: 'ask-everybody',
      name: 'Look at everybody for each role',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'Each of the q roles looks at all n people. 100,000 of both make 10 billion looks, far more than a second allows.',
      idea: [
        'Take one role and go through all people. Whoever has both marks is a candidate, and the highest total among the candidates is the answer. If there was none, it stays −1.',
      ],
      right: 'Every person is compared with both marks of the role, so nobody who is good enough is left out and nobody else gets in. The largest total of exactly these people is what was asked for.',
      use: 'For a few roles, or to check a quicker way on small lists.',
      views: { people: { type: 'grid', look: 'table', label: 'one column for each person' }, best: { type: 'row', index: false, label: 'answers, role by role' } },
      *steps({ people: all, roles }) {
        const answers = roles.map(() => null)
        yield { at: [], say: `${people(all.length)}, in no order. Each role looks at all of them.`, vars: {}, people: table(all), best: shown(answers) }
        for (let i = 0; i < roles.length; i++) {
          const [sing, dance] = roles[i], fit = range(0, all.length).filter((k) => all[k][0] >= sing && all[k][1] >= dance)
          const best = fit.reduce((m, k) => Math.max(m, sum(all[k])), -1), won = fit.filter((k) => sum(all[k]) === best)
          answers[i] = best
          yield { at: ['role', ...(fit.length ? ['fits'] : []), 'keep'], say: `Role ${i + 1} asks for ${sing} and ${dance}. ${fit.length ? `${people(fit.length)} ${fit.length === 1 ? 'reaches' : 'reach'} both, the best total is ${best}.` : 'Nobody reaches both, so the answer is −1.'}`, vars: { sing, dance, best }, people: table(all, { good: columns(won), pair: columns(fit.filter((k) => !won.includes(k))) }), best: { ...shown(answers), tone: { now: [i] } } }
        }
        yield { at: 'end', say: 'Every role has its answer, in the order in which they were asked.', vars: {}, people: table(all), best: shown(answers) }
        return answers
      },
      code: {
        python: `
def best_totals(people, roles):
    answers = []
    for sing, dance in roles:
        best = -1                              #@ role
        for s, d in people:                    #@ role
            if s >= sing and d >= dance and s + d > best:
                best = s + d                   #@ fits
        answers.append(best)                   #@ keep
    return answers                             #@ end
`,
        js: `
function bestTotals(people, roles) {
  const answers = [];
  for (const [sing, dance] of roles) {
    let best = -1;                             //@ role
    for (let i = 0; i < people.length; i++) {  //@ role
      const p = people[i];
      if (p[0] >= sing && p[1] >= dance && p[0] + p[1] > best) best = p[0] + p[1];  //@ fits
    }
    answers.push(best);                        //@ keep
  }
  return answers;                              //@ end
}
`,
        java: `
class Solution {
  static int[] bestTotals(int[][] people, int[][] roles) {
    int[] answers = new int[roles.length];
    for (int i = 0; i < roles.length; i++) {
      int sing = roles[i][0], dance = roles[i][1], best = -1;  //@ role
      for (int[] p : people) {                                 //@ role
        if (p[0] >= sing && p[1] >= dance && p[0] + p[1] > best) best = p[0] + p[1];  //@ fits
      }
      answers[i] = best;                                       //@ keep
    }
    return answers;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bestTotals(const vector<vector<int>>& people,
                       const vector<vector<int>>& roles) {
  vector<int> answers;
  for (const auto& role : roles) {
    int sing = role[0], dance = role[1], best = -1;  //@ role
    for (const auto& p : people) {                   //@ role
      if (p[0] >= sing && p[1] >= dance && p[0] + p[1] > best) best = p[0] + p[1];  //@ fits
    }
    answers.push_back(best);                         //@ keep
  }
  return answers;                                    //@ end
}
`,
      },
    },
    {
      id: 'tree-over-the-dancing',
      name: 'Let people in by singing, search by dancing',
      time: 'O((n + q) log n)', space: 'O(n + q)', growth: false,
      cost: 'Two sortings, then up to 17 steps in the tree for each person and for each role. For 100,000 of both that is about 3 million steps.',
      idea: [
        'Answer the roles in an order of your own: the one that asks for the most singing first. Before each role let in everybody who sings well enough for it. Nobody ever has to leave, because every later role asks for the same singing or less.',
        'So whoever is inside sings well enough, and only the dancing is left: what is the best total among all with at least this mark? Number the different dancing marks from the best down. Then the question is about the largest value in the first few places of a list.',
        'A Fenwick tree answers that. Place `i` of it holds the best total of a few neighbouring places, and up to 17 of these together cover any beginning of the list.',
      ],
      right: 'When a role is answered, exactly the people with enough singing are in the tree: all with a higher mark were let in before, and nobody below it. The query covers exactly the places of those who dance well enough. So the maximum is taken over the people who reach both. Totals only ever grow at a place, which is why a tree of maximums needs no way to take something out.',
      use: 'When the kept quantity is something else than a maximum too, for example a sum or a number of people. Then the next way does not work, and this one still does.',
      views: { people: { type: 'grid', look: 'table', label: 'people, the best singers first' }, tree: { type: 'grid', look: 'table', label: 'tree over the dancing marks' }, best: { type: 'row', index: false, label: 'answers, role by role' } },
      *steps({ people: given, roles }) {
        const all = [...given].sort((a, b) => b[0] - a[0]), order = byRole(roles), marks = [...new Set(all.map((p) => p[1]))].sort((a, b) => a - b), size = marks.length
        const held = Array(size + 1).fill(-1), answers = roles.map(() => null)
        const at = (dance) => size - marks.filter((m) => m < dance).length
        const draw = (tone = {}) => ({ rows: [range(1, size + 1).map((i) => marks[size - i]), range(1, size + 1).map((i) => (held[i] < 0 ? '–' : held[i]))], top: range(1, size + 1), left: ['dance', 'held'], tone })
        yield { at: 'sort', say: `Sort the people by singing and number the ${size} dancing ${size === 1 ? 'mark' : 'marks'} from the best down. The tree is empty.`, vars: {}, people: table(all), tree: draw(), best: shown(answers) }
        let used = 0
        for (const i of order) {
          const [sing, dance] = roles[i]
          while (used < all.length && all[used][0] >= sing) {
            const total = sum(all[used]), place = at(all[used][1]), set = []
            for (let k = place; k <= size && held[k] < total; k += k & -k) { held[k] = total; set.push(k) }
            used++
            yield { at: ['enter', ...(set.length ? ['raise'] : [])], say: `Role ${i + 1} asks for ${sing} in singing, and ${all[used - 1][0]} is enough: let this person in at place ${place}. ${set.length ? `The total ${total} goes to ${set.length === 1 ? 'place' : 'places'} ${set.join(', ')}.` : `There is a better total than ${total} already.`}`, vars: { role: i + 1, used }, people: table(all, { now: column(used - 1), kept: columns(range(0, used - 1)) }), tree: draw({ now: set.map((k) => [1, k - 1]) }) }
          }
          const asked = []
          let best = -1
          for (let k = at(dance); k > 0; k -= k & -k) { best = Math.max(best, held[k]); asked.push(k) }
          answers[i] = best
          yield { at: ['ask', 'write'], say: `Role ${i + 1} asks for ${dance} in dancing${at(dance) ? `: that is ${at(dance) === 1 ? 'place 1' : `places 1 to ${at(dance)}`}. Held there: ${best < 0 ? 'nothing, so −1' : best}.` : ', and nobody at all dances that well. −1.'}`, vars: { role: i + 1, used, best }, people: table(all, { kept: columns(range(0, used)) }), tree: draw({ good: asked.map((k) => [1, k - 1]), pair: range(0, at(dance)).map((k) => [0, k]) }), best: { ...shown(answers), tone: { good: [i] } } }
        }
        yield { at: 'end', say: 'All answers stand at the places of their roles.', vars: {}, people: table(all), tree: draw(), best: shown(answers) }
        return answers
      },
      code: {
        python: `
from bisect import bisect_left

def best_totals(people, roles):
    people = sorted(people, key=lambda p: -p[0])                      #@ sort
    order = sorted(range(len(roles)), key=lambda i: -roles[i][0])     #@ sort
    marks = sorted({dance for _, dance in people})                    #@ sort
    size, used = len(marks), 0                                        #@ sort
    held, answers = [-1] * (size + 1), [-1] * len(roles)              #@ sort
    for i in order:
        sing, dance = roles[i]
        while used < len(people) and people[used][0] >= sing:
            s, d = people[used]                                       #@ enter
            used += 1                                                 #@ enter
            at = size - bisect_left(marks, d)                         #@ enter
            while at <= size and held[at] < s + d:
                held[at] = s + d                                      #@ raise
                at += at & -at                                        #@ raise
        at, best = size - bisect_left(marks, dance), -1               #@ ask
        while at > 0:                                                 #@ ask
            if held[at] > best:
                best = held[at]
            at -= at & -at
        answers[i] = best                                             #@ write
    return answers                                                    #@ end
`,
        js: `
function bestTotals(people, roles) {
  const sorted = [...people].sort((a, b) => b[0] - a[0]);                              //@ sort
  const order = roles.map((_, i) => i).sort((a, b) => roles[b][0] - roles[a][0]);      //@ sort
  const marks = [...new Set(people.map((p) => p[1]))].sort((a, b) => a - b);           //@ sort
  const size = marks.length, held = new Array(size + 1).fill(-1);                      //@ sort
  const answers = new Array(roles.length).fill(-1);                                    //@ sort
  const placeOf = (dance) => {
    let lo = 0, hi = size;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (marks[mid] < dance) lo = mid + 1; else hi = mid;
    }
    return size - lo;
  };
  let used = 0;
  for (const i of order) {
    const [sing, dance] = roles[i];
    while (used < sorted.length && sorted[used][0] >= sing) {
      const [s, d] = sorted[used++];                                                   //@ enter
      for (let at = placeOf(d); at <= size && held[at] < s + d; at += at & -at) {      //@ enter
        held[at] = s + d;                                                              //@ raise
      }
    }
    let best = -1;                                                                     //@ ask
    for (let at = placeOf(dance); at > 0; at -= at & -at) {                            //@ ask
      if (held[at] > best) best = held[at];
    }
    answers[i] = best;                                                                 //@ write
  }
  return answers;                                                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestTotals(int[][] people, int[][] roles) {
    int[][] sorted = people.clone();                                                   //@ sort
    Arrays.sort(sorted, (a, b) -> Integer.compare(b[0], a[0]));                        //@ sort
    Integer[] order = new Integer[roles.length];                                       //@ sort
    Arrays.setAll(order, i -> i);                                                      //@ sort
    Arrays.sort(order, (a, b) -> Integer.compare(roles[b][0], roles[a][0]));           //@ sort
    int[] marks = Arrays.stream(people).mapToInt(p -> p[1]).sorted().distinct().toArray();  //@ sort
    int size = marks.length, used = 0;
    int[] held = new int[size + 1], answers = new int[roles.length];
    Arrays.fill(held, -1);                                                             //@ sort
    for (int i : order) {
      while (used < sorted.length && sorted[used][0] >= roles[i][0]) {
        int total = sorted[used][0] + sorted[used][1];                                 //@ enter
        int at = placeOf(marks, sorted[used++][1]);                                    //@ enter
        for (; at <= size && held[at] < total; at += at & -at) held[at] = total;       //@ raise
      }
      int best = -1;                                                                   //@ ask
      for (int at = placeOf(marks, roles[i][1]); at > 0; at -= at & -at) {             //@ ask
        best = Math.max(best, held[at]);
      }
      answers[i] = best;                                                               //@ write
    }
    return answers;                                                                    //@ end
  }

  static int placeOf(int[] marks, int dance) {
    int lo = 0, hi = marks.length;
    while (lo < hi) {
      int mid = (lo + hi) >>> 1;
      if (marks[mid] < dance) lo = mid + 1; else hi = mid;
    }
    return marks.length - lo;
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <vector>
using namespace std;

vector<int> bestTotals(vector<vector<int>> people, const vector<vector<int>>& roles) {
  sort(people.begin(), people.end(), greater<>());                              //@ sort
  vector<int> order(roles.size()), answers(roles.size(), -1), marks;            //@ sort
  iota(order.begin(), order.end(), 0);                                          //@ sort
  sort(order.begin(), order.end(),                                              //@ sort
       [&](int a, int b) { return roles[a][0] > roles[b][0]; });
  for (const auto& p : people) marks.push_back(p[1]);                           //@ sort
  sort(marks.begin(), marks.end());                                             //@ sort
  marks.erase(unique(marks.begin(), marks.end()), marks.end());                 //@ sort
  const int size = marks.size();
  vector<int> held(size + 1, -1);                                               //@ sort
  auto placeOf = [&](int dance) {
    return size - int(lower_bound(marks.begin(), marks.end(), dance) - marks.begin());
  };
  size_t used = 0;
  for (int i : order) {
    while (used < people.size() && people[used][0] >= roles[i][0]) {
      int total = people[used][0] + people[used][1];                            //@ enter
      int at = placeOf(people[used++][1]);                                      //@ enter
      for (; at <= size && held[at] < total; at += at & -at) held[at] = total;  //@ raise
    }
    int best = -1;                                                              //@ ask
    for (int at = placeOf(roles[i][1]); at > 0; at -= at & -at) {               //@ ask
      best = max(best, held[at]);
    }
    answers[i] = best;                                                          //@ write
  }
  return answers;                                                               //@ end
}
`,
      },
    },
    {
      id: 'keep-only-the-useful',
      name: 'Keep only those who can still win',
      time: 'O((n + q) log n)', space: 'O(n + q)', growth: false,
      cost: 'After the sorting each person is added at most once and removed at most once. Each role costs one search by halves, up to 17 looks.',
      idea: [
        'Let the people in as before, by falling singing, and compare each new one with those inside. He sings no better than anybody there. So if he does not dance better than all of them either, somebody inside beats him in both, and he will never be the answer.',
        'If he does dance better than all, he stays. Then everybody whose total is not higher than his can go: he dances better and has at least as much, so no later role would prefer them.',
        'Who is left forms a staircase: the dancing rises from step to step and the total falls. For a role take the first step with enough dancing. Further right the totals only get smaller, and a search by halves finds this step.',
      ],
      right: 'Two people are compared only when both sing well enough for the present role, and so for every later one. Whoever is thrown out has somebody inside who dances at least as well with at least the same total, and that one will do for each role the other would have done for. So the best total is never lost. And since the totals fall along the staircase, the first step with enough dancing has the highest total of all that are good enough.',
      use: 'Whenever a maximum is asked and things are only added. It needs no tree, and the staircase is often very short.',
      views: { people: { type: 'grid', look: 'table', label: 'people, the best singers first' }, stairs: { type: 'grid', look: 'table', label: 'those who can still win' }, best: { type: 'row', index: false, label: 'answers, role by role' } },
      *steps({ people: given, roles }) {
        const all = [...given].sort((a, b) => b[0] - a[0]), order = byRole(roles), answers = roles.map(() => null), stairs = []
        const draw = (tone = {}) => ({ rows: [stairs.map((k) => all[k][1]), stairs.map((k) => sum(all[k]))], left: ['dance', 'total'], tone })
        const kept = () => columns(stairs)
        yield { at: 'sort', say: `Sort the people by singing. Begin with the role that asks for the most of it, role ${order[0] + 1}.`, vars: {}, people: table(all), stairs: draw(), best: shown(answers) }
        let used = 0
        for (const i of order) {
          const [sing, dance] = roles[i]
          while (used < all.length && all[used][0] >= sing) {
            const k = used++, [s, d] = all[k], top = stairs.at(-1)
            if (stairs.length && all[top][1] >= d) {
              yield { at: ['enter', 'useless'], say: `Role ${i + 1} needs ${sing} in singing, so ${s} / ${d} comes in. But the last one inside dances ${all[top][1]} and sings no worse. Useless.`, vars: { role: i + 1, used }, people: table(all, { bad: column(k), kept: kept() }), stairs: draw({ pair: column(stairs.length - 1, [0, 1]) }) }
              continue
            }
            const out = []
            while (stairs.length && sum(all[stairs.at(-1)]) <= s + d) out.push(sum(all[stairs.pop()]))
            stairs.push(k)
            yield { at: ['enter', ...(out.length ? ['remove'] : []), 'push'], say: `Role ${i + 1} needs ${sing} in singing, so ${s} / ${d} comes in, ${stairs.length + out.length > 1 ? 'the best dancer so far' : 'the first one inside'}. ${out.length ? `The ${out.length === 1 ? 'total' : 'totals'} ${out.join(' and ')} can go, ${s + d} is better.` : stairs.length > 1 ? `The total ${s + d} is lower, so nobody has to go.` : `The total is ${s + d}.`}`, vars: { role: i + 1, used }, people: table(all, { now: column(k), kept: columns(stairs.slice(0, -1)) }), stairs: draw({ now: column(stairs.length - 1, [0, 1]) }) }
          }
          const step = stairs.findIndex((k) => all[k][1] >= dance), best = step < 0 ? -1 : sum(all[stairs[step]])
          answers[i] = best
          yield { at: ['search', ...(step < 0 ? [] : ['write'])], say: `Role ${i + 1} wants ${dance} in dancing. ${step < 0 ? 'No step has that much, the answer stays −1.' : `The first step that has it dances ${all[stairs[step]][1]}, with a total of ${best}.${step + 1 < stairs.length ? ' Further right it is less.' : ''}`}`, vars: { role: i + 1, used }, people: table(all, { kept: kept() }), stairs: draw({ gone: range(0, step < 0 ? stairs.length : step).flatMap((x) => column(x, [0, 1])), ...(step < 0 ? {} : { good: column(step, [0, 1]) }) }), best: { ...shown(answers), tone: { good: [i] } } }
        }
        yield { at: 'end', say: 'Each answer was written to the place of its role, so the order is right.', vars: {}, people: table(all), stairs: draw(), best: shown(answers) }
        return answers
      },
      code: {
        python: `
from bisect import bisect_left

def best_totals(people, roles):
    people = sorted(people, key=lambda p: -p[0])                      #@ sort
    order = sorted(range(len(roles)), key=lambda i: -roles[i][0])     #@ sort
    answers, used = [-1] * len(roles), 0                              #@ sort
    dances, totals = [], []                                           #@ sort
    for i in order:
        sing, dance = roles[i]
        while used < len(people) and people[used][0] >= sing:
            s, d = people[used]                                       #@ enter
            used += 1                                                 #@ enter
            if dances and dances[-1] >= d:
                continue                                              #@ useless
            while totals and totals[-1] <= s + d:
                dances.pop()                                          #@ remove
                totals.pop()                                          #@ remove
            dances.append(d)                                          #@ push
            totals.append(s + d)                                      #@ push
        step = bisect_left(dances, dance)                             #@ search
        if step < len(dances):
            answers[i] = totals[step]                                 #@ write
    return answers                                                    #@ end
`,
        js: `
function bestTotals(people, roles) {
  const sorted = [...people].sort((a, b) => b[0] - a[0]);                            //@ sort
  const order = roles.map((_, i) => i).sort((a, b) => roles[b][0] - roles[a][0]);    //@ sort
  const answers = new Array(roles.length).fill(-1), dances = [], totals = [];        //@ sort
  let used = 0;
  for (const i of order) {
    const [sing, dance] = roles[i];
    while (used < sorted.length && sorted[used][0] >= sing) {
      const [s, d] = sorted[used++];                                                 //@ enter
      if (dances.length && dances[dances.length - 1] >= d) continue;                 //@ useless
      while (totals.length && totals[totals.length - 1] <= s + d) {
        dances.pop();                                                                //@ remove
        totals.pop();                                                                //@ remove
      }
      dances.push(d);                                                                //@ push
      totals.push(s + d);                                                            //@ push
    }
    let lo = 0, hi = dances.length;                                                  //@ search
    while (lo < hi) {                                                                //@ search
      const mid = (lo + hi) >> 1;
      if (dances[mid] < dance) lo = mid + 1; else hi = mid;
    }
    if (lo < dances.length) answers[i] = totals[lo];                                 //@ write
  }
  return answers;                                                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestTotals(int[][] people, int[][] roles) {
    int[][] sorted = people.clone();                                             //@ sort
    Arrays.sort(sorted, (a, b) -> Integer.compare(b[0], a[0]));                  //@ sort
    Integer[] order = new Integer[roles.length];                                 //@ sort
    Arrays.setAll(order, i -> i);                                                //@ sort
    Arrays.sort(order, (a, b) -> Integer.compare(roles[b][0], roles[a][0]));     //@ sort
    int[] answers = new int[roles.length];
    int[] dances = new int[people.length], totals = new int[people.length];
    int used = 0, steps = 0;
    for (int i : order) {
      while (used < sorted.length && sorted[used][0] >= roles[i][0]) {
        int d = sorted[used][1], total = sorted[used][0] + d;                    //@ enter
        used++;                                                                  //@ enter
        if (steps > 0 && dances[steps - 1] >= d) continue;                       //@ useless
        while (steps > 0 && totals[steps - 1] <= total) steps--;                 //@ remove
        dances[steps] = d;                                                       //@ push
        totals[steps++] = total;                                                 //@ push
      }
      int lo = 0, hi = steps;                                                    //@ search
      while (lo < hi) {                                                          //@ search
        int mid = (lo + hi) >>> 1;
        if (dances[mid] < roles[i][1]) lo = mid + 1; else hi = mid;
      }
      answers[i] = lo < steps ? totals[lo] : -1;                                 //@ search write
    }
    return answers;                                                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <vector>
using namespace std;

vector<int> bestTotals(vector<vector<int>> people, const vector<vector<int>>& roles) {
  sort(people.begin(), people.end(), greater<>());                         //@ sort
  vector<int> order(roles.size()), answers(roles.size(), -1);              //@ sort
  iota(order.begin(), order.end(), 0);                                     //@ sort
  sort(order.begin(), order.end(),                                         //@ sort
       [&](int a, int b) { return roles[a][0] > roles[b][0]; });
  vector<int> dances, totals;                                              //@ sort
  size_t used = 0;
  for (int i : order) {
    while (used < people.size() && people[used][0] >= roles[i][0]) {
      int d = people[used][1], total = people[used][0] + d;                //@ enter
      used++;                                                              //@ enter
      if (!dances.empty() && dances.back() >= d) continue;                 //@ useless
      while (!totals.empty() && totals.back() <= total) {
        dances.pop_back();                                                 //@ remove
        totals.pop_back();                                                 //@ remove
      }
      dances.push_back(d);                                                 //@ push
      totals.push_back(total);                                             //@ push
    }
    size_t step = lower_bound(dances.begin(), dances.end(), roles[i][1]) - dances.begin();  //@ search
    if (step < dances.size()) answers[i] = totals[step];                   //@ write
  }
  return answers;                                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns the answers in the sorted order',
      js: `
function bestTotals(people, roles) {
  const sorted = [...roles].sort((a, b) => b[0] - a[0]);
  return sorted.map(([sing, dance]) => {
    let best = -1;
    for (const [s, d] of people) if (s >= sing && d >= dance) best = Math.max(best, s + d);
    return best;
  });
}
`,
    },
    {
      name: 'Looks at the singing only',
      js: `
function bestTotals(people, roles) {
  const order = roles.map((_, i) => i).sort((a, b) => roles[b][0] - roles[a][0]);
  const sorted = [...people].sort((a, b) => b[0] - a[0]), answers = [];
  let used = 0, best = -1;
  for (const i of order) {
    while (used < sorted.length && sorted[used][0] >= roles[i][0]) {
      best = Math.max(best, sorted[used][0] + sorted[used][1]);
      used++;
    }
    answers[i] = best;
  }
  return answers;
}
`,
    },
    {
      name: 'Takes the roles as they come',
      js: `
function bestTotals(people, roles) {
  const sorted = [...people].sort((a, b) => b[0] - a[0]), stairs = [];
  let used = 0;
  return roles.map(([sing, dance]) => {
    while (used < sorted.length && sorted[used][0] >= sing) {
      const [s, d] = sorted[used++];
      if (stairs.length && stairs[stairs.length - 1][0] >= d) continue;
      while (stairs.length && stairs[stairs.length - 1][1] <= s + d) stairs.pop();
      stairs.push([d, s + d]);
    }
    const step = stairs.find(([d]) => d >= dance);
    return step ? step[1] : -1;
  });
}
`,
    },
    {
      name: 'Asks for more than the mark of the role',
      js: `
function bestTotals(people, roles) {
  const sorted = [...people].sort((a, b) => b[0] + b[1] - a[0] - a[1]);
  return roles.map(([sing, dance]) => {
    const found = sorted.find(([s, d]) => s > sing && d > dance);
    return found ? found[0] + found[1] : -1;
  });
}
`,
    },
    {
      name: 'Lets everybody new into the list',
      js: `
function bestTotals(people, roles) {
  const sorted = [...people].sort((a, b) => b[0] - a[0]), dances = [], totals = [], answers = [];
  const order = roles.map((_, i) => i).sort((a, b) => roles[b][0] - roles[a][0]);
  let used = 0;
  for (const i of order) {
    while (used < sorted.length && sorted[used][0] >= roles[i][0]) {
      const [s, d] = sorted[used++];
      while (totals.length && totals[totals.length - 1] <= s + d) { dances.pop(); totals.pop(); }
      dances.push(d);
      totals.push(s + d);
    }
    let lo = 0, hi = dances.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (dances[mid] < roles[i][1]) lo = mid + 1; else hi = mid;
    }
    answers[i] = lo < dances.length ? totals[lo] : -1;
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting only the people', text: 'People are let in and never sent away again. That is fine as long as every role asks for no more singing than the one before. If an easy role comes first, it opens the door for people who are too weak for the next one.', wrong: 'Takes the roles as they come', shows: { people: [[2, 9], [7, 3]], roles: [[1, 1], [5, 2]] } },
    { title: 'Losing the order of the roles', text: 'The roles are answered from the hardest to the easiest in singing, but the theatre wants the answers as it asked. Sort the numbers of the roles, and write each answer to the place of its number.', wrong: 'Returns the answers in the sorted order', shows: { people: [[4, 4]], roles: [[1, 1], [5, 1]] } },
    { title: 'Keeping somebody who is beaten in both', text: 'A newcomer who dances no better than the last one inside breaks the rising order of the dancing. Then the search by halves looks on the wrong side. Leave such a newcomer out at once.', wrong: 'Lets everybody new into the list', shows: { people: [[9, 5], [8, 2]], roles: [[7, 3]] } },
    { title: 'Searching the best total first', text: 'It is tempting to sort everybody by total and take the first who fits. On lists made by chance that stops early, but when nobody fits it looks at all 100,000 people for every single role.' },
  ],
  questions: [
    { q: 'Why may I answer the questions in another order?', a: 'Because no answer changes anything for the others, and all of them are known from the start. Only the returned list has to be in the order of the roles, and the sorted numbers take care of that.' },
    { q: 'Could I sort by dancing instead?', a: 'Yes. Both marks play the same part. Whichever you sort by takes care of itself, and the staircase is built over the other one.' },
    { q: 'How long can the staircase get?', a: 'As long as the list of people. That happens when everybody who dances better sings so much worse that the total falls. With marks by chance only a few steps remain, but the code has to be ready for the long one.' },
    { q: 'What if people still join while the roles are being answered?', a: 'Then the order is fixed and sorting is not allowed. A tree over the singing with a smaller structure over the dancing in each node can do it, for one more factor of log n.' },
    { q: 'Does the same work for the smallest total?', a: 'With other rules for who can go. The smallest total that reaches both marks wants people who just reach them, so a newcomer with less singing is good news. The tree handles that by keeping minimums, the staircase needs to be thought through again.' },
  ],
  related: ['best-thing-for-each-budget', 'points-inside-many-rectangles', 'sort-the-questions-and-find-the-way-back'],
}
