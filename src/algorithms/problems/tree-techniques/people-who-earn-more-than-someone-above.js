const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
function crew(boss) {
  const n = boss.length, kids = range(0, n).map(() => [])
  for (let v = 1; v < n; v++) kids[boss[v]]?.push(v)
  return { n, tree: (tone = {}, notes) => ({ cells: range(0, n), kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
// A seat for each person in the order of a walk that finishes one branch before the next
function seated(boss) {
  const n = boss.length, size = Array(n).fill(1), seat = Array(n).fill(0), free = Array(n).fill(1), order = Array(n).fill(0)
  for (let v = n - 1; v > 0; v--) size[boss[v]] += size[v]
  for (let v = 1; v < n; v++) { const p = boss[v]; seat[v] = free[p]; free[p] += size[v]; free[v] = seat[v] + 1; order[seat[v]] = v }
  return { size, seat, order }
}
// Different wages in any order, two digits for the small ones that are drawn
function wages(r, n, rank = r.shuffle(range(0, n))) {
  const k = n > 8 ? Math.floor(1e9 / n) : 12
  return rank.map((place) => 1 + place * k + r.int(0, k - 1))
}
const hired = (r, n, up, rank) => ({ boss: range(0, n).map((i) => (i ? up(i) : -1)), wage: wages(r, n, rank) })
const MORE = { type: 'row', label: 'for each person: how many below earn more' }

export default {
  rank: 14023,
  title: 'People who earn more than someone above',
  also: ['count larger values in a subtree', 'number of descendants with a greater value', 'inversions between a node and its descendants', 'subordinates with a higher salary'],
  level: 'hard',
  sections: ['range-queries', 'sorting'],
  parts: { 'tree-techniques': 'changing-trees' },
  tags: ['tree', 'fenwick tree', 'depth-first search', 'sorting'],
  topics: ['trees', 'fenwick-trees', 'sorting'],
  about: 'In a theatre the star on stage may earn more than the director. For each person, count all those further down who get a higher wage.',

  task: [
    'Person 0 runs a theatre. Every other person `i` takes orders from person `boss[i]`, who has a smaller number. For person 0 the list says -1. Everybody earns `wage[i]` a week, and no two wages are the same.',
    'Below somebody are all who take orders from this person, all who take orders from those, and so on, at any distance.',
    'Return a list that says for each person how many of the people below earn more than this person does.',
  ],
  call: {
    name: 'earnMore',
    takes: {
      boss: { type: 'int[]', label: 'Takes orders from', min: -1, max: 199998, least: 1, upTo: 200000, most: 8 },
      wage: { type: 'int[]', label: 'Wage of a week', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 },
    },
    gives: 'int[]',
    valid({ boss, wage }) {
      if (boss[0] !== -1) return 'Person 0 takes orders from nobody, so the first entry is -1.'
      const odd = boss.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `Person ${odd} has to take orders from somebody with a smaller number, 0 to ${odd - 1}.`
      if (wage.length !== boss.length) return `There are ${boss.length} people, so ${boss.length} wages are needed.`
      return new Set(wage).size < wage.length ? 'Two people have the same wage. Here all wages are different.' : undefined
    },
  },
  examples: [
    { in: { boss: [-1, 0, 0, 1, 1, 2, 4, 2], wage: [52, 31, 74, 45, 23, 66, 38, 90] }, out: [3, 2, 1, 0, 1, 0, 0, 0], why: 'Below person 0, who gets 52, there are three with more: 74, 66 and 90. Person 1 gets 31. Of the three below, 45 and 38 are more, 23 is not. That 38 works for the one with 23 does not matter.' },
    { in: { boss: [-1, 0, 1, 2], wage: [5, 7, 6, 9] }, out: [3, 1, 1, 0], why: 'Everybody gives orders to one person. All three below person 0 earn more than 5. Below person 1, who gets 7, only the last one does.' },
  ],
  limits: [
    { is: '1 to 200,000 people', so: 'If everybody gives orders to just one person, there are 20 billion pairs of somebody above and somebody below.' },
    { is: '1 to 1,000,000,000 for a wage, all different', so: 'A counter for each possible wage would be too large. But only the order of the wages matters.' },
  ],
  hints: [
    'One way is to go up from each person and look at everybody above. For which shape of theatre does this take too long?',
    'Seat all people in one row, so that the people below somebody always sit right behind this person. In which order do you have to walk through the theatre for that?',
    'Now it is a question about a piece of a row: who in it earns more? If you let the people sit down in the right order, everybody who already sits earns more, and you only have to count.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the theatre, below each person: the wage' } },
    *steps({ boss, wage }) {
      const { tree } = crew(boss)
      yield { say: 'Eight people. Person 0 runs the theatre, and a line leads from everybody to those who take orders.', tree: tree({}, wage) }
      yield { say: 'Person 0 gets 52. Of all the others, 2, 5 and 7 get more. That makes 3.', tree: tree({ now: [0], good: [2, 5, 7] }, wage) }
      yield { say: 'Person 1 gets 31. Below are 3, 4 and 6, and only 4 gets less. That makes 2.', tree: tree({ now: [1], good: [3, 6], bad: [4] }, wage) }
      yield { say: 'Person 2 gets 74. Only 7 below earns more.', tree: tree({ now: [2], good: [7], bad: [5] }, wage) }
      yield { say: 'Person 4 gets 23, and 6 below earns more. Nobody works for 3, 5, 6 and 7, so they have 0.', tree: tree({ now: [4], good: [6] }, wage) }
    },
  },
  hidden: [
    { name: 'Alone in the theatre', in: { boss: [-1], wage: [1000000000] }, breaks: 'Letting a person sit down before counting, so that everybody is counted for themselves. Below the only one there is nobody.' },
    { name: 'The last one of a branch', in: { boss: [-1, 0, 1, 1], wage: [7, 3, 2, 5] }, breaks: 'Ending the piece of the row one seat too early. Person 3 sits on the last seat that belongs to person 1.', catches: ['Loses the last seat of a branch'] },
    { name: 'Two steps down', in: { boss: [-1, 0, 1], wage: [2, 1, 3] }, breaks: 'Looking only at those who take orders directly. The one who earns more than person 0 is two steps down.', catches: ['Counts only those directly below'] },
    { name: 'A rich one in between', in: { boss: [-1, 0, 1], wage: [1, 9, 5] }, breaks: 'Going up only until somebody earns more. Above person 1 there is another one who earns less than 5.', catches: ['Stops going up at somebody who earns more'] },
    { name: 'Not below, only beside', in: { boss: [-1, 0, 0, 0], wage: [4, 1, 2, 3] }, breaks: 'Counting everybody who sits further back in the row. Persons 2 and 3 do not work for person 1.', catches: ['Counts everybody further back'] },
    { name: 'Everybody earns less', in: { boss: [-1, 0, 0, 1, 1], wage: [9, 7, 8, 2, 3] }, breaks: 'Turning the comparison round. In this theatre nobody earns more than somebody above.', catches: ['Counts those who earn less'] },
    { name: 'Numbers that jump', in: { boss: [-1, 0, 0, 1, 2, 1], wage: [3, 2, 1, 6, 5, 4] }, breaks: 'Believing that the people below 1 have the next numbers after 1. Here these are 3 and 5, and 4 works for 2.', catches: ['Takes the numbers of the people for the seats'] },
    { name: 'Two thousand by chance', size: 2000, make: (r, n) => hired(r, n, (i) => r.int(Math.max(0, i - 30), i - 1)), breaks: 'Any slip at the ends of a branch. Nearly every branch here has another one right beside it.', catches: ['Loses the last seat of a branch', 'Counts only those directly below', 'Stops going up at somebody who earns more', 'Counts everybody further back', 'Counts those who earn less', 'Takes the numbers of the people for the seats'] },
    { name: 'Largest size, one long line', size: 200000, make: (r, n) => hired(r, n, (i) => i - 1), breaks: 'Going up from everybody to person 0. On average there are 100,000 people above.', catches: ['climb-from-everybody'] },
    { name: 'Largest size, wages rise downwards', size: 200000, make: (r, n) => hired(r, n, (i) => i - 1, range(0, n)), want: ({ boss }) => boss.map((_, i) => boss.length - 1 - i), breaks: 'Counting one by one. Every person further down earns more, so the answers add up to 20 billion.', catches: ['climb-from-everybody'] },
    { name: 'Largest size, many below a long line', size: 200000, make: (r, n) => hired(r, n, (i) => Math.min(i - 1, n >> 1)), breaks: 'Going up from 100,000 people who all have the same 100,000 above them.', catches: ['climb-from-everybody'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => hired(r, n, (i) => r.int(Math.max(0, i - 20000), i - 1)), breaks: 'Seats that do not fit together, somewhere among the branches of a theatre with 200,000 people.' },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5)
    return hired(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1))
  },
  worst: (n) => ({ boss: range(-1, n - 1), wage: range(1, n + 1) }),

  approaches: [
    {
      id: 'climb-from-everybody',
      name: 'Go up from everybody',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Everybody passes all people above. In a flat theatre that is quick. With 200,000 people in one line it is 20 billion looks.',
      idea: [
        'Ask from the other side: for whom does a person count? For everybody above who earns less.',
        'So go up from each person, boss by boss, until you have been at person 0. Whoever on this way earns less gets 1 more.',
      ],
      right: 'The way up passes exactly those who have the person somewhere below, each once. So every pair of somebody above and somebody below is compared one time, and it counts when the lower one earns more.',
      use: 'If there are only a few steps between the top and the bottom, as in most real companies.',
      views: { tree: { type: 'tree', label: 'the theatre, below each person: the wage' }, more: MORE },
      *steps({ boss, wage }) {
        const { n, tree } = crew(boss), more = Array(n).fill(0)
        yield { at: 'begin', say: 'Nobody has been counted yet.', vars: {}, tree: tree({}, wage), more: { cells: [...more] } }
        for (let i = 1; i < n; i++) {
          const poor = [], rich = []
          for (let p = boss[i]; p >= 0; p = boss[p]) if (wage[p] < wage[i]) { more[p]++; poor.push(p) } else rich.push(p)
          yield { at: ['up', ...(poor.length ? ['add'] : [])], say: `Person ${i} gets ${wage[i]}. On the way up ${poor.length ? `${said(poor)} ${poor.length === 1 ? 'earns' : 'earn'} less and ${poor.length === 1 ? 'gets' : 'get'} 1 more${rich.length ? `, ${said(rich)} ${rich.length === 1 ? 'does' : 'do'} not` : ''}` : `nobody earns less than that`}.`, vars: { i }, tree: tree({ now: [i], good: poor, bad: rich }, wage), more: { cells: [...more], tone: { good: poor } } }
        }
        yield { at: 'end', say: `Everybody has gone up once.`, vars: {}, tree: tree({}, wage), more: { cells: [...more] } }
        return more
      },
      code: {
        python: `
def earn_more(boss, wage):
    more = [0] * len(boss)                        #@ begin
    for i in range(1, len(boss)):
        p = boss[i]
        while p >= 0:
            if wage[p] < wage[i]:
                more[p] += 1                      #@ add
            p = boss[p]                           #@ up
    return more                                   #@ end
`,
        js: `
function earnMore(boss, wage) {
  const more = boss.map(() => 0);                 //@ begin
  for (let i = 1; i < boss.length; i++) {
    for (let p = boss[i]; p >= 0; p = boss[p]) {  //@ up
      if (wage[p] < wage[i]) more[p]++;           //@ add
    }
  }
  return more;                                    //@ end
}
`,
        java: `
class Solution {
  static int[] earnMore(int[] boss, int[] wage) {
    int[] more = new int[boss.length];            //@ begin
    for (int i = 1; i < boss.length; i++) {
      for (int p = boss[i]; p >= 0; p = boss[p]) { //@ up
        if (wage[p] < wage[i]) more[p]++;         //@ add
      }
    }
    return more;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> earnMore(const vector<int>& boss, const vector<int>& wage) {
  vector<int> more(boss.size(), 0);               //@ begin
  for (int i = 1; i < (int)boss.size(); i++) {
    for (int p = boss[i]; p >= 0; p = boss[p]) {  //@ up
      if (wage[p] < wage[i]) more[p]++;           //@ add
    }
  }
  return more;                                    //@ end
}
`,
      },
    },
    {
      id: 'sit-down-by-wage',
      name: 'Sit down from the highest wage on',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The seats take two rounds over all people. Sorting needs O(n log n). Then everybody asks the counter twice and sits down once, with at most 18 steps each time. The shape of the theatre plays no part.',
      idea: [
        'Give everybody a seat in one long row. Walk through the theatre and finish one branch before you begin the next. Then the people below somebody sit right behind this person, without a stranger in between.',
        'Now let them sit down one by one, the highest wage first. When it is the turn of a person, everybody who already sits earns more. So count the taken seats in the piece of the row that belongs to the people below. Only then the person sits down too.',
        'Counting the taken seats one by one would be slow again. A Fenwick tree keeps sums of stretches of 1, 2, 4 and more seats, so that taking a seat and counting up to a seat both need only a few steps.',
      ],
      right: 'The seats of the people below somebody are exactly the ones behind the own seat, as many as the branch has people. Because of the order, a seat is taken at this moment exactly when its person earns more. So the taken seats in this piece are the people who are asked for.',
      use: 'Whenever a question has two conditions, here “below” and “earns more”. One of them becomes the order of work, and the other one becomes a range.',
      views: { tree: { type: 'tree', label: 'the theatre, below each person: the seat' }, seats: { type: 'row', label: 'the row of seats, taken ones with the wage' }, more: MORE },
      *steps({ boss, wage }) {
        const { n, tree } = crew(boss), { size, seat, order } = seated(boss), more = Array(n).fill(0), row = Array(n).fill('')
        yield { at: 'seat', say: `Walk through the theatre, one branch after the other. In this order they get their seats: ${said(order)}.`, vars: {}, tree: tree({}, seat), seats: { cells: [...row] }, more: { cells: [...more] } }
        for (const i of range(0, n).sort((a, b) => wage[b] - wage[a])) {
          const last = seat[i] + size[i] - 1, taken = range(seat[i], last + 1).filter((s) => row[s] !== '')
          more[i] = taken.length
          row[seat[i]] = wage[i]
          yield { at: ['count', 'sit'], say: `Person ${i} gets ${wage[i]}. ${size[i] === 1 ? 'Nobody is below.' : `Those below have ${last - seat[i] === 1 ? `seat ${last}` : `seats ${seat[i] + 1} to ${last}`}, and ${taken.length === 0 ? 'none is' : taken.length === 1 ? '1 is' : `${taken.length} are`} taken.`} Then ${i} sits down on seat ${seat[i]}.`, vars: { i, begin: seat[i], end: last }, tree: tree({ now: [i], good: taken.map((s) => order[s]) }, seat), seats: { cells: [...row], tone: { now: [seat[i]], good: taken }, ...(size[i] > 1 ? { span: { below: [seat[i] + 1, last] } } : {}) }, more: { cells: [...more], tone: { now: [i] } } }
        }
        yield { at: 'end', say: 'Everybody sits, and everybody was counted at the right moment.', vars: {}, tree: tree({}, seat), seats: { cells: [...row] }, more: { cells: [...more] } }
        return more
      },
      code: {
        python: `
def earn_more(boss, wage):
    n = len(boss)
    size = [1] * n
    for i in range(n - 1, 0, -1):
        size[boss[i]] += size[i]
    seat, free = [0] * n, [1] * n
    for i in range(1, n):
        p = boss[i]
        seat[i] = free[p]                         #@ seat
        free[p] += size[i]
        free[i] = seat[i] + 1
    tree = [0] * (n + 1)

    def taken(s):                                 # on the seats 0 to s
        total, s = 0, s + 1
        while s > 0:
            total += tree[s]
            s &= s - 1
        return total

    more = [0] * n
    for i in sorted(range(n), key=lambda i: -wage[i]):
        begin, end = seat[i], seat[i] + size[i] - 1
        more[i] = taken(end) - taken(begin)       #@ count
        s = begin + 1
        while s <= n:
            tree[s] += 1                          #@ sit
            s += s & -s
    return more                                   #@ end
`,
        js: `
function earnMore(boss, wage) {
  const n = boss.length, size = Array(n).fill(1);
  for (let i = n - 1; i > 0; i--) size[boss[i]] += size[i];
  const seat = Array(n).fill(0), free = Array(n).fill(1);
  for (let i = 1; i < n; i++) {
    const p = boss[i];
    seat[i] = free[p];                            //@ seat
    free[p] += size[i];
    free[i] = seat[i] + 1;
  }
  const tree = Array(n + 1).fill(0);
  const taken = (last) => {                       // on the seats 0 to last
    let total = 0;
    for (let s = last + 1; s > 0; s &= s - 1) total += tree[s];
    return total;
  };
  const more = Array(n).fill(0);
  const order = boss.map((_, i) => i).sort((a, b) => wage[b] - wage[a]);
  for (const i of order) {
    const begin = seat[i], end = seat[i] + size[i] - 1;
    more[i] = taken(end) - taken(begin);          //@ count
    for (let s = begin + 1; s <= n; s += s & -s) tree[s]++; //@ sit
  }
  return more;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int taken(int[] tree, int last) {        // on the seats 0 to last
    int total = 0;
    for (int s = last + 1; s > 0; s &= s - 1) total += tree[s];
    return total;
  }

  static int[] earnMore(int[] boss, int[] wage) {
    int n = boss.length;
    int[] size = new int[n], seat = new int[n], free = new int[n];
    Arrays.fill(size, 1);
    Arrays.fill(free, 1);
    for (int i = n - 1; i > 0; i--) size[boss[i]] += size[i];
    for (int i = 1; i < n; i++) {
      int p = boss[i];
      seat[i] = free[p];                          //@ seat
      free[p] += size[i];
      free[i] = seat[i] + 1;
    }
    long[] order = new long[n];
    for (int i = 0; i < n; i++) order[i] = ((long) wage[i] << 32) | i;
    Arrays.sort(order);
    int[] tree = new int[n + 1], more = new int[n];
    for (int k = n - 1; k >= 0; k--) {
      int i = (int) order[k];
      int begin = seat[i], end = seat[i] + size[i] - 1;
      more[i] = taken(tree, end) - taken(tree, begin); //@ count
      for (int s = begin + 1; s <= n; s += s & -s) tree[s]++; //@ sit
    }
    return more;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> earnMore(const vector<int>& boss, const vector<int>& wage) {
  int n = boss.size();
  vector<int> size(n, 1), seat(n, 0), freeSeat(n, 1);
  for (int i = n - 1; i > 0; i--) size[boss[i]] += size[i];
  for (int i = 1; i < n; i++) {
    int p = boss[i];
    seat[i] = freeSeat[p];                        //@ seat
    freeSeat[p] += size[i];
    freeSeat[i] = seat[i] + 1;
  }
  vector<int> tree(n + 1, 0), more(n), order(n);
  auto taken = [&](int last) {                    // on the seats 0 to last
    int total = 0;
    for (int s = last + 1; s > 0; s &= s - 1) total += tree[s];
    return total;
  };
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) { return wage[a] > wage[b]; });
  for (int i : order) {
    int begin = seat[i], end = seat[i] + size[i] - 1;
    more[i] = taken(end) - taken(begin);          //@ count
    for (int s = begin + 1; s <= n; s += s & -s) tree[s]++; //@ sit
  }
  return more;                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts only those directly below',
      js: `
function earnMore(boss, wage) {
  const more = boss.map(() => 0);
  for (let i = 1; i < boss.length; i++) if (wage[boss[i]] < wage[i]) more[boss[i]]++;
  return more;
}
`,
    },
    {
      name: 'Stops going up at somebody who earns more',
      js: `
function earnMore(boss, wage) {
  const more = boss.map(() => 0);
  for (let i = 1; i < boss.length; i++) {
    for (let p = boss[i]; p >= 0 && wage[p] < wage[i]; p = boss[p]) more[p]++;
  }
  return more;
}
`,
    },
    ...[
      ['Counts everybody further back', 'seat[i]', 'wage[b] - wage[a]', 'taken(n - 1) - taken(begin)'],
      ['Counts those who earn less', 'seat[i]', 'wage[a] - wage[b]', 'taken(end) - taken(begin)'],
      ['Takes the numbers of the people for the seats', 'i', 'wage[b] - wage[a]', 'taken(end) - taken(begin)'],
      ['Loses the last seat of a branch', 'seat[i]', 'wage[b] - wage[a]', 'taken(Math.max(begin, end - 1)) - taken(begin)'],
    ].map(([name, place, order, count]) => ({
      name,
      js: `
function earnMore(boss, wage) {
  const n = boss.length, size = Array(n).fill(1);
  for (let i = n - 1; i > 0; i--) size[boss[i]] += size[i];
  const seat = Array(n).fill(0), free = Array(n).fill(1);
  for (let i = 1; i < n; i++) {
    const p = boss[i];
    seat[i] = free[p];
    free[p] += size[i];
    free[i] = seat[i] + 1;
  }
  const tree = Array(n + 1).fill(0), more = Array(n).fill(0);
  const taken = (last) => {
    let total = 0;
    for (let s = last + 1; s > 0; s &= s - 1) total += tree[s];
    return total;
  };
  for (const i of boss.map((_, i) => i).sort((a, b) => ${order})) {
    const begin = ${place}, end = Math.min(n - 1, begin + size[i] - 1);
    more[i] = ${count};
    for (let s = begin + 1; s <= n; s += s & -s) tree[s]++;
  }
  return more;
}
`,
    })),
  ],
  mistakes: [
    { title: 'Stopping too early on the way up', text: 'If somebody above earns more, a person still higher up may earn less. Wages do not have to fall from top to bottom, that is the whole point here.', wrong: 'Stops going up at somebody who earns more', shows: { boss: [-1, 0, 1], wage: [3, 8, 6] } },
    { title: 'Counting yourself', text: 'Your own seat is the first one of your piece of the row. If you sit down first and then count from there, you are in it. Count first, or begin one seat later.' },
    { title: 'Ending one seat too early', text: 'A branch of 3 people that begins at seat 5 has the seats 5, 6 and 7. The end is the own seat plus the number of people minus 1. Take off one more, and the last person is never counted.', wrong: 'Loses the last seat of a branch', shows: { boss: [-1, 0], wage: [2, 6] } },
    { title: 'Letting the piece run to the end', text: 'The people below sit right behind you, but not everybody who sits behind you is below you. The piece ends where the next branch begins. So you need the number of people in each branch.', wrong: 'Counts everybody further back', shows: { boss: [-1, 0, 0], wage: [9, 2, 4] } },
    { title: 'Beginning with the lowest wage', text: 'Then those who already sit earn less, and you count the wrong ones. If you like this order better, take the number of people below and subtract.', wrong: 'Counts those who earn less', shows: { boss: [-1, 0, 0], wage: [5, 2, 3] } },
  ],
  questions: [
    { q: 'What if two people may earn the same?', a: 'Then it depends on who sits down first. All with the same wage have to count before one of them sits down. Or sort them so that among equal ones the person further up comes first.' },
    { q: 'Could I keep a sorted list for each branch and join the lists?', a: 'Yes. Always put the smaller list into the larger one, then no wage is moved more than 17 times. But you need a sorted structure that can tell how many entries are above a value, and that is more code than the row of seats.' },
    { q: 'Does it work without seats?', a: 'Yes, with the trick of looking twice. Count by wages in the Fenwick tree while you walk: how many earn more than this person when you arrive, and how many when you have seen everybody below? The difference is the answer.' },
    { q: 'Why not go down from each person?', a: 'It is the same number of pairs, only seen from the other side. In one long line both need 20 billion looks.' },
  ],
  related: ['how-many-live-d-floors-below', 'branches-thicker-than-the-one-they-grow-from', 'numbers-above-x-in-a-range', 'size-of-every-subtree'],
}
