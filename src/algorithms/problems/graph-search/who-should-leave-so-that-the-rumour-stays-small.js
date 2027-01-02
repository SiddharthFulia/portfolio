const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const people = (k) => (k === 1 ? '1 person' : `${k} people`)
const FIRST = [[5, 0], [5, 7], [0, 3], [3, 7], [2, 5], [2, 1], [2, 4], [4, 9], [2, 9], [9, 8], [8, 6]]
const spots = (friends) => (String(friends) === String(FIRST) ? { pos: [[1.1, 0], [3, 0], [3, 1], [0, 0.6], [4, 0.5], [2, 1], [6, 1], [1.1, 1.3], [5, 1], [4, 1.5]] } : {})
const net = (n, friends, tone = {}, paths = {}, notes) => ({ nodes: range(0, n), edges: friends, ...spots(friends), tone, paths, ...(notes ? { notes } : {}) })
function nearOf(n, friends) {
  const near = range(0, n).map(() => [])
  for (const [a, b] of friends) { near[a].push(b); near[b].push(a) }
  return near
}
// Everybody who knows it in the end when one of them has left, in the order in which they hear it
function spread(near, knows, gone) {
  const told = new Set(knows.filter((p) => p !== gone))
  for (const p of told) for (const other of near[p]) if (other !== gone) told.add(other)
  return [...told]
}

// Friendships by chance
const links = (r, n, k) => range(0, n < 2 ? 0 : k).map(() => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] })
// One in four knows it and has small groups of its own, most of them joined to it in two places. Every friendship stands there twice
function twice(r, n) {
  const name = r.shuffle(range(0, n)), many = Math.max(1, n >> 2), friends = []
  for (let at = many; at < n;) {
    const size = Math.min(r.int(1, 4), n - at), who = r.int(0, many - 1)
    for (let i = 1; i < size; i++) friends.push([at + i - 1, at + i])
    friends.push([who, at])
    if (size > 1 && friends.length < n - many) friends.push([at + size - 1, r.chance(0.8) ? who : r.int(0, many - 1)])
    at += size
  }
  return { n, friends: r.shuffle([...friends, ...friends.map(([a, b]) => [b, a])].map(([a, b]) => [name[a], name[b]])), knows: r.shuffle(range(0, many)).map((i) => name[i]) }
}

// The groups of those who do not know it, each with its size and the friendships that lead to somebody who does, for the wrong answers
const groups = ({ joined = false, count, choose = 'better(saved[p], p, saved[best], best)', start = 'knows[0]', end = 'return best;' }) => `
function whoLeaves(n, friends, knows) {
  const near = Array.from({ length: n }, () => []), has = Array(n).fill(false), seen = Array(n).fill(false), saved = Array(n).fill(0);
  for (const [a, b] of friends) { near[a].push(b); near[b].push(a); }
  for (const p of knows) has[p] = true;
  for (let from = 0; from < n; from++) {
    if (seen[from]${joined ? '' : ' || has[from]'}) continue;
    const group = [from], links = [];
    seen[from] = true;
    for (const p of group) {
      ${joined ? 'if (has[p]) links.push(p);' : ''}
      for (const other of near[p]) {
        ${joined ? '' : 'if (has[other]) { links.push(other); continue; }'}
        if (!seen[other]) { seen[other] = true; group.push(other); }
      }
    }
    ${count}
  }
  const better = (x, p, y, q) => x > y || (x === y && p < q);
  let best = ${start};
  for (const p of knows) if (${choose}) best = p;
  ${end}
}
`
const ONE = 'if (links.length > 0 && links.every((p) => p === links[0])) '

export default {
  rank: 15018,
  title: 'Who should leave so that the rumour stays small',
  known: ['connected components', 'union-find'],
  also: ['minimize malware spread', 'remove one infected node', 'stop an infection in a network'],
  level: 'hard',
  sections: ['hashing'],
  parts: { 'graph-search': 'bfs-and-dfs' },
  tags: ['depth-first search', 'counting', 'graph', 'union-find'],
  topics: ['graph-traversal', 'dsu', 'graphs'],
  about: 'Some people in a village know a rumour and will tell all their friends. Only one of them can be sent away in time. Who should it be?',

  task: [
    'A village has `n` people, numbered from 0 to `n - 1`. Each entry `[a, b]` in `friends` says that `a` and `b` are friends. Everybody in the list `knows` has heard a rumour that is not true. Tonight all of them will tell it to their friends, those will tell their own friends, and so it goes on until nobody new hears it.',
    'You can invite exactly one person from `knows` to a trip, before anybody has said a word. This person is gone then: tells nobody, hears nothing, passes nothing on, and is not counted.',
    'Return the person whose leaving keeps the number of people who know the rumour in the end as small as possible. If several are equally good, return the smallest number.',
  ],
  call: {
    name: 'whoLeaves',
    takes: {
      n: { type: 'int', label: 'People', min: 1, max: 50000, most: 10 },
      friends: { type: 'int[][]', label: 'Friendships', min: 0, max: 49999, least: 0, upTo: 100000, most: 12 },
      knows: { type: 'int[]', label: 'Who knows the rumour', min: 0, max: 49999, least: 1, upTo: 50000, most: 6 },
    },
    gives: 'int',
    valid({ n, friends, knows }) {
      if (friends.some((x) => x.length !== 2)) return 'Each friendship needs two people, such as [3, 0].'
      const far = [...friends.flat(), ...knows].find((x) => x >= n)
      if (far !== undefined) return `There is nobody with the number ${far}. With ${people(n)} the last number is ${n - 1}.`
      const alone = friends.find(([a, b]) => a === b)
      if (alone) return `[${alone}]: a friendship needs two different people.`
      if (new Set(knows).size < knows.length) return 'Each person may stand in `knows` once.'
    },
  },
  examples: [
    { in: { n: 10, friends: FIRST, knows: [2, 5, 8] }, out: 5, why: 'Without 5 nobody tells 0, 3 and 7, and 6 people know it in the end: 2, 8, 1, 4, 9 and 6. If 2 or 8 leaves, it is 8 people.' },
    { in: { n: 5, friends: [[3, 0], [1, 2]], knows: [3, 1] }, out: 1, why: 'Each of the two would tell one friend. It makes no difference who leaves, so the smaller number is the answer. Nobody ever tells 4.' },
    { in: { n: 5, friends: [[0, 1], [1, 2], [2, 3], [3, 4]], knows: [4, 0] }, out: 0, why: '1, 2 and 3 can hear it from both sides. Whoever leaves, the other one tells them all.' },
  ],
  limits: [
    { is: '1 to 50,000 people', so: 'Any number of them may know the rumour, even all. Playing the night through for each of them can take billions of steps.' },
    { is: '0 to 100,000 friendships', so: 'You can look at each friendship several times, but not anew for each person who might leave.' },
    { is: 'The same friendship may be listed twice', met: ({ friends }) => new Set(friends.map(([a, b]) => `${Math.min(a, b)} ${Math.max(a, b)}`)).size < friends.length, so: 'It is still one person who brings the rumour, not two.' },
  ],
  hints: [
    'Somebody who knows the rumour already will know it in the end, whoever else leaves. So look only at the others. Who of them could be spared?',
    'Take all who know it out of the picture. The others fall into groups of friends. What happens to a whole group when one of its members hears the rumour?',
    'A group stays in peace if nobody brings the rumour in. How many different people could bring it, and when does it help that one of them leaves?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'red: knows the rumour' }, ends: { type: 'map', label: 'who leaves: how many know it in the end' } },
    *steps({ n, friends, knows }) {
      const near = nearOf(n, friends)
      const draw = (say, tone, pairs, paths = {}) => ({ say, net: net(n, friends, tone, paths), ends: { pairs } })
      yield draw('Ten people. 2, 5 and 8 know the rumour, the lines are friendships.', { bad: knows }, [])
      yield draw('If nobody leaves, it runs through all friendships. In the end all 10 know it.', { bad: range(0, n) }, [], { bad: friends })
      yield draw('2 leaves. Now nobody tells 1, but 4 and 9 hear it from 8. 8 people know it.', { gone: [2], good: [1], bad: spread(near, knows, 2) }, [[2, 8]])
      yield draw('5 leaves, and 0, 3 and 7 are spared. 6 people know it.', { gone: [5], good: [0, 3, 7], bad: spread(near, knows, 5) }, [[2, 8], [5, 6]])
      yield draw('8 leaves. That spares only 6. 4 and 9 hear it from 2. Again 8 people.', { gone: [8], good: [6], bad: spread(near, knows, 8) }, [[2, 8], [5, 6], [8, 8]])
      yield draw('The smallest count is 6 people, so 5 should leave. 2 has more friends, but that is not what counts.', { good: [5] }, [[2, 8], [5, 6], [8, 8]])
    },
  },
  hidden: [
    { name: 'Only one person', in: { n: 1, friends: [], knows: [0] }, breaks: 'Returning nobody because nobody is spared. Exactly one person leaves in any case, and here it can only be 0.', catches: ['Finds nobody if nobody is spared'] },
    { name: 'Everybody has two sources', in: { n: 7, friends: [[1, 0], [0, 2], [2, 3], [4, 1], [3, 4], [5, 3], [1, 5], [2, 6]], knows: [3, 1] }, breaks: 'Taking the first one of the list when it makes no difference. 3 stands there first, but 1 is the smaller number.', catches: ['Takes the first of several', 'Finds nobody if nobody is spared'] },
    { name: 'Two links into a small group', in: { n: 8, friends: [[0, 1], [0, 2], [1, 2], [4, 3], [3, 5], [5, 7]], knows: [0, 4] }, breaks: 'Counting a group once for each friendship that leads into it. 0 has two friends in a group of two, but that spares two people and not four.', catches: ['Counts a group for each friendship'] },
    { name: 'Three friends who know each other', in: { n: 9, friends: [[6, 0], [1, 6], [6, 3], [0, 1], [3, 1], [2, 4], [4, 8], [8, 5], [5, 7]], knows: [6, 2] }, breaks: 'Adding the group once for each friend in it. Behind 6 stand three people and not nine, and behind 2 there are four.', catches: ['Counts a group for each friendship'] },
    { name: 'Two links, but one person', in: { n: 6, friends: [[5, 0], [0, 2], [2, 3], [3, 5], [1, 4]], knows: [1, 5] }, breaks: 'Taking two friendships for two people. Both of them lead to 5, so the group of three is spared when 5 leaves.', catches: ['Takes two friendships for two people'] },
    { name: 'Two who know it side by side', in: { n: 7, friends: [[2, 3], [2, 0], [3, 1], [1, 4], [3, 6]], knows: [2, 3] }, breaks: 'Seeing one large group with two people who know it, where nothing can be done. But 3 alone stands before 1, 4 and 6.', catches: ['Joins those who know it as well'] },
    { name: 'A long row between two', in: { n: 8, friends: [[3, 0], [6, 0], [1, 6], [4, 1], [7, 4], [2, 5]], knows: [3, 7, 5] }, breaks: 'Sharing out the four people between 3 and 7, a pair for each. Whoever of the two leaves, the other one still tells all four.', catches: ['Shares people out by who is nearer'] },
    { name: 'Many small groups', in: { n: 9, friends: [[1, 3], [3, 2], [2, 4], [8, 0], [8, 5], [6, 8], [8, 7]], knows: [1, 8] }, breaks: 'Comparing single groups. 1 stands before a group of three, and 8 before four people who live alone.', catches: ['Looks only at the largest group'] },
    { name: 'The one with the most friends', in: { n: 8, friends: [[2, 0], [2, 1], [2, 3], [2, 4], [6, 0], [1, 6], [3, 6], [6, 5], [5, 7], [4, 6]], knows: [2, 6] }, breaks: 'Sending away the one with the most friends, or giving up because both belong to one large group. 2 can spare nobody, as all its friends know 6 too.', catches: ['Joins those who know it as well'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Playing the night through for each person who knows it. That is 25,000 times nearly the whole village.', catches: ['try-each-one'] },
    { name: 'Largest size, all know it', size: 50000, make: (r, n) => ({ n, friends: links(r, n, 2 * n), knows: r.shuffle(range(0, n)) }), want: () => 0, breaks: 'Playing it through 50,000 times, only to see that there is nobody left who could be spared.', catches: ['try-each-one', 'Takes the first of several', 'Finds nobody if nobody is spared'] },
    { name: 'Largest size, every second one in a row', size: 50000, make: (r, n, name = r.shuffle(range(0, n))) => ({ n, friends: r.shuffle(range(1, n)).map((i) => [name[i - 1], name[i]]), knows: r.shuffle(range(0, n).filter((i) => i % 2 === 1 - (n % 2))).map((i) => name[i]) }), breaks: 'Playing it through 25,000 times. The people in between all have two sources, only the one at the end of the row has just one.', catches: ['try-each-one', 'Joins those who know it as well'] },
    { name: 'Largest size, one long row', size: 50000, make: (r, n, name = r.shuffle(range(0, n))) => ({ n, friends: r.shuffle(range(1, n)).map((i) => [name[i], name[i - 1]]), knows: [name[0], name[n >> 2]] }), want: ({ knows }) => knows[1], breaks: 'Going through a group with a function that calls itself. Behind the second person stands a row of more than 37,000 others.', catches: ['Joins those who know it as well'] },
    { name: 'Largest size, two long rows', size: 50000, make: (r, n, name = r.shuffle(range(0, n)), a = Math.floor((3 * n) / 4)) => ({ n, friends: r.shuffle(range(1, n).filter((i) => i !== a + 1)).map((i) => [name[i], name[i - 1]]), knows: [name[0], name[a], name[a + 1]] }), breaks: 'Giving each person to the nearest one who knows it. The longer row has one of them at each end, so only the shorter row can be spared.', catches: ['Shares people out by who is nearer'] },
    { name: 'Largest size, all friendships twice', size: 50000, make: (r, n) => twice(r, n), breaks: 'Mixing up friendships and people. Each friendship is listed twice here, and many groups hang on one person in several ways.', catches: ['try-each-one', 'Counts a group for each friendship', 'Takes two friendships for two people', 'Looks only at the largest group'] },
  ],
  random(r, n = r.int(1, 8)) {
    const some = n > 8 ? n >> 1 : r.int(1, Math.min(n, 4))
    return { n, friends: links(r, n, n > 8 ? 2 * n : r.int(0, n + 2)), knows: r.shuffle(range(0, n)).slice(0, some) }
  },
  worst: (n) => ({ n, friends: range(1, n).map((i) => [i - 1, i]), knows: range(0, n).filter((i) => i % 2 === 0) }),

  approaches: [
    {
      id: 'try-each-one',
      name: 'Play the night through for each of them',
      time: 'O(s · (n + m))', space: 'O(n + m)',
      growth: false,
      cost: 's is the number of people who know it, m the number of friendships. With 25,000 of them in a connected village of 50,000, each round looks at nearly everybody and at every friendship from both sides.',
      idea: [
        'There are only as many possibilities as people in `knows`. So try each of them.',
        'Mark the one who leaves as if the rumour had been told there already, but don\'t count this person and don\'t go on from there. Then walk outward from all others who know it. Whoever is not marked yet hears it now.',
        'Count how many know it in the end. Go through the candidates from the smallest number up and keep the first with the smallest count.',
      ],
      right: 'The walk does exactly what the rumour does: it goes from everybody who knows it to all friends who stay. So the count is the true number for each candidate. All are tried, and of equal ones the smallest number comes first.',
      use: 'When only a few people know it. It also tells how many will know it in the end.',
      views: { net: { type: 'graph', label: 'red: knows it in the end' }, ends: { type: 'map', label: 'who leaves: how many know it in the end' } },
      *steps({ n, friends, knows }) {
        const near = nearOf(n, friends), ends = []
        let best = -1, fewest = n + 1
        for (const gone of [...knows].sort((a, b) => a - b)) {
          const rest = knows.filter((p) => p !== gone), told = spread(near, knows, gone), fresh = told.filter((p) => !rest.includes(p)).sort((a, b) => a - b), spared = range(0, n).filter((p) => p !== gone && !told.includes(p))
          yield { at: 'leave', say: `${gone} leaves. ${rest.length ? `The rumour starts at ${list(rest)}.` : 'Then nobody is left who knows it.'}`, vars: {}, net: net(n, friends, { gone: [gone], bad: rest }), ends: { pairs: [...ends] } }
          const better = told.length < fewest
          if (better) { best = gone; fewest = told.length }
          ends.push([gone, told.length])
          yield { at: ['walk', ...(better ? ['best'] : [])].filter((m) => m !== 'walk' || fresh.length), say: `${fresh.length ? `${list(fresh)} ${fresh.length > 1 ? 'hear' : 'hears'} it.` : 'Nobody new hears it.'} ${people(told.length)} know${told.length === 1 ? 's' : ''} it${spared.length ? `, ${list(spared)} ${spared.length > 1 ? 'do' : 'does'} not` : ''}. ${better ? (ends.length > 1 ? 'That is better than before.' : 'This is the first number to beat.') : 'That is no better.'}`, vars: {}, net: net(n, friends, { gone: [gone], bad: told, good: spared }), ends: { pairs: [...ends], tone: { now: [gone] } } }
        }
        yield { at: 'end', say: `The smallest count is ${fewest}, so ${best} should leave.`, vars: {}, net: net(n, friends, { now: [best] }), ends: { pairs: [...ends], tone: { good: [best] } } }
        return best
      },
      code: {
        python: `
def who_leaves(n, friends, knows):
    near = [[] for _ in range(n)]
    for a, b in friends:
        near[a].append(b)
        near[b].append(a)
    best, fewest = -1, n + 1
    for gone in sorted(knows):
        told = [False] * n
        told[gone] = True                              #@ leave
        people = [p for p in knows if p != gone]       #@ leave
        for p in people:
            told[p] = True
        for p in people:
            for other in near[p]:
                if not told[other]:
                    told[other] = True                 #@ walk
                    people.append(other)               #@ walk
        if len(people) < fewest:
            best, fewest = gone, len(people)           #@ best
    return best                                        #@ end
`,
        js: `
function whoLeaves(n, friends, knows) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of friends) {
    near[a].push(b);
    near[b].push(a);
  }
  let best = -1, fewest = n + 1;
  for (const gone of [...knows].sort((a, b) => a - b)) {
    const told = new Uint8Array(n);
    told[gone] = 1;                                    //@ leave
    const people = knows.filter((p) => p !== gone);    //@ leave
    for (const p of people) told[p] = 1;
    for (const p of people) {
      for (const other of near[p]) {
        if (told[other]) continue;
        told[other] = 1;                               //@ walk
        people.push(other);                            //@ walk
      }
    }
    if (people.length < fewest) {
      best = gone;                                     //@ best
      fewest = people.length;                          //@ best
    }
  }
  return best;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int whoLeaves(int n, int[][] friends, int[] knows) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] pair : friends) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }
    int[] sorted = knows.clone();
    Arrays.sort(sorted);
    int best = -1, fewest = n + 1;
    for (int gone : sorted) {
      boolean[] told = new boolean[n];
      int[] people = new int[n];
      int count = 0;
      told[gone] = true;                               //@ leave
      for (int p : knows) if (p != gone) people[count++] = p;    //@ leave
      for (int i = 0; i < count; i++) told[people[i]] = true;
      for (int i = 0; i < count; i++) {
        for (int other : near.get(people[i])) {
          if (told[other]) continue;
          told[other] = true;                          //@ walk
          people[count++] = other;                     //@ walk
        }
      }
      if (count < fewest) {
        best = gone;                                   //@ best
        fewest = count;                                //@ best
      }
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int whoLeaves(int n, const vector<vector<int>>& friends, const vector<int>& knows) {
  vector<vector<int>> near(n);
  for (const auto& pair : friends) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }
  vector<int> sorted = knows;
  sort(sorted.begin(), sorted.end());
  int best = -1, fewest = n + 1;
  for (int gone : sorted) {
    vector<char> told(n, 0);
    vector<int> people;
    told[gone] = 1;                                    //@ leave
    for (int p : knows) if (p != gone) people.push_back(p);    //@ leave
    for (int p : people) told[p] = 1;
    for (size_t i = 0; i < people.size(); i++) {
      const int p = people[i];
      for (int other : near[p]) {
        if (told[other]) continue;
        told[other] = 1;                               //@ walk
        people.push_back(other);                       //@ walk
      }
    }
    if (static_cast<int>(people.size()) < fewest) {
      best = gone;                                     //@ best
      fewest = people.size();                          //@ best
    }
  }
  return best;                                         //@ end
}
`,
      },
    },
    {
      id: 'groups-with-one-source',
      name: 'Find the groups that hang on one person',
      time: 'O(n + m)', space: 'O(n + m)',
      growth: false,
      cost: 'm is the number of friendships. Everybody belongs to one group at most and is looked at once, each friendship once from either side.',
      idea: [
        'Whoever knows the rumour and stays will know it in the end. That is the same for every choice, so only the **others** make the difference.',
        'Leave out all who know it. The others fall into groups of friends. If one member of a group hears the rumour, the whole group does.',
        'Walk through each group, count its members and collect the different people at its edge who know the rumour. If that is **exactly one** person, the group is spared when this person leaves. With two or more, one of them always remains.',
        'Add up for each person the sizes of these groups. The largest sum wins, and of equal sums the smallest number.',
      ],
      right: 'The rumour can enter a group only over a friendship with somebody who knows it, since everybody else beside the group would belong to it. So a group stays in peace exactly when all such people are gone. Only one leaves, so that works only for groups with a single source. What a person spares is therefore the sum of these groups, and the fewest know it in the end where this sum is largest.',
      use: 'For large networks. The walk can also be done with union-find: join all friends who don\'t know it, then look at the friendships around those who do.',
      views: { net: { type: 'graph', label: 'red: knows the rumour' }, edge: { type: 'set', label: 'who could tell this group' }, spares: { type: 'map', label: 'who leaves: how many are spared' } },
      *steps({ n, friends, knows }) {
        const near = nearOf(n, friends), has = new Set(knows), seen = new Set(), spares = new Map([...knows].sort((a, b) => a - b).map((p) => [p, 0]))
        const draw = (at, say, tone, edge = [], paths = {}, lit = {}) => ({ at, say, vars: {}, net: net(n, friends, tone, paths), edge: { cells: edge }, spares: { pairs: [...spares], tone: lit } })
        yield draw('begin', `${list(knows)} ${knows.length > 1 ? 'know' : 'knows'} the rumour already. The question is only who of the others can be spared.`, { bad: knows })
        for (let start = 0; start < n; start++) {
          if (has.has(start) || seen.has(start)) continue
          const group = [start], edge = new Set(), inside = [], across = []
          seen.add(start)
          for (const p of group) for (const other of near[p]) { if (has.has(other)) { edge.add(other); across.push([p, other]); continue } inside.push([p, other]); if (!seen.has(other)) { seen.add(other); group.push(other) } }
          const sorted = [...group].sort((a, b) => a - b), done = [...seen].filter((p) => !group.includes(p))
          if (group.length > 1) yield draw(['start', 'walk'], `Begin at ${start}. Without those who know it, ${list(sorted)} form one group of ${group.length}.`, { now: group, bad: knows, gone: done }, [], { now: inside })
          const who = [...edge]
          if (who.length === 1) spares.set(who[0], spares.get(who[0]) + group.length)
          const name = group.length > 1 ? 'The group' : `${start} is alone and`
          yield draw([...(group.length > 1 ? [] : ['start']), ...(who.length ? ['edge'] : []), ...(who.length === 1 ? ['spare'] : ['check'])], who.length === 1 ? `${name} can hear it only from ${who[0]}${across.length > 1 && new Set(across.map(String)).size > 1 ? `, over ${across.length} friendships` : ''}. If ${who[0]} leaves, ${people(group.length)} ${group.length > 1 ? 'are' : 'is'} spared.` : who.length ? `${name} can hear it from ${list(who)}. One of them always stays, so nothing is gained here.` : `${name} has no friend who knows it, so the rumour never gets there.`, { [who.length === 1 ? 'good' : 'kept']: group, bad: knows, gone: done }, who, { [who.length === 1 ? 'good' : 'bad']: across }, who.length === 1 ? { now: who } : {})
        }
        const best = [...spares].reduce((a, b) => (b[1] > a[1] ? b : a))
        yield draw('end', best[1] ? `${best[0]} spares the most people, ${best[1]}. So ${best[0]} should leave.` : `Nobody can be spared, so it makes no difference. ${best[0]} has the smallest number.`, { now: [best[0]], bad: knows.filter((p) => p !== best[0]) }, [], {}, { good: [best[0]] })
        return best[0]
      },
      code: {
        python: `
def who_leaves(n, friends, knows):
    near = [[] for _ in range(n)]
    for a, b in friends:
        near[a].append(b)
        near[b].append(a)
    has, seen, spares = [False] * n, [False] * n, [0] * n
    for p in knows:
        has[p] = True                                  #@ begin
    for start in range(n):
        if has[start] or seen[start]:
            continue
        seen[start] = True                             #@ start
        group, edge = [start], set()                   #@ start
        for p in group:
            for other in near[p]:
                if has[other]:
                    edge.add(other)                    #@ edge
                elif not seen[other]:
                    seen[other] = True                 #@ walk
                    group.append(other)                #@ walk
        if len(edge) == 1:                             #@ check
            spares[edge.pop()] += len(group)           #@ spare
    return min(knows, key=lambda p: (-spares[p], p))   #@ end
`,
        js: `
function whoLeaves(n, friends, knows) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of friends) {
    near[a].push(b);
    near[b].push(a);
  }
  const has = Array(n).fill(false), seen = Array(n).fill(false), spares = Array(n).fill(0);
  for (const p of knows) has[p] = true;                //@ begin
  for (let start = 0; start < n; start++) {
    if (has[start] || seen[start]) continue;
    const group = [start], edge = new Set();           //@ start
    seen[start] = true;                                //@ start
    for (const p of group) {
      for (const other of near[p]) {
        if (has[other]) {
          edge.add(other);                             //@ edge
        } else if (!seen[other]) {
          seen[other] = true;                          //@ walk
          group.push(other);                           //@ walk
        }
      }
    }
    if (edge.size !== 1) continue;                     //@ check
    for (const p of edge) spares[p] += group.length;   //@ spare
  }
  let best = knows[0];
  for (const p of knows) {
    if (spares[p] > spares[best] || (spares[p] === spares[best] && p < best)) best = p;
  }
  return best;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int whoLeaves(int n, int[][] friends, int[] knows) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] pair : friends) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }
    boolean[] has = new boolean[n], seen = new boolean[n];
    int[] spares = new int[n];
    for (int p : knows) has[p] = true;                 //@ begin
    for (int start = 0; start < n; start++) {
      if (has[start] || seen[start]) continue;
      Set<Integer> edge = new HashSet<>();             //@ start
      Deque<Integer> waiting = new ArrayDeque<>(List.of(start));    //@ start
      int size = 0;
      seen[start] = true;                              //@ start
      while (!waiting.isEmpty()) {
        int p = waiting.pop();
        size++;
        for (int other : near.get(p)) {
          if (has[other]) {
            edge.add(other);                           //@ edge
          } else if (!seen[other]) {
            seen[other] = true;                        //@ walk
            waiting.push(other);                       //@ walk
          }
        }
      }
      if (edge.size() != 1) continue;                  //@ check
      for (int p : edge) spares[p] += size;            //@ spare
    }
    int best = knows[0];
    for (int p : knows) {
      if (spares[p] > spares[best] || (spares[p] == spares[best] && p < best)) best = p;
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int whoLeaves(int n, const vector<vector<int>>& friends, const vector<int>& knows) {
  vector<vector<int>> near(n);
  for (const auto& pair : friends) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }
  vector<char> has(n, 0), seen(n, 0);
  vector<int> spares(n, 0);
  for (int p : knows) has[p] = 1;                      //@ begin
  for (int start = 0; start < n; start++) {
    if (has[start] || seen[start]) continue;
    vector<int> group = {start};                       //@ start
    unordered_set<int> edge;                           //@ start
    seen[start] = 1;                                   //@ start
    for (size_t i = 0; i < group.size(); i++) {
      const int p = group[i];
      for (int other : near[p]) {
        if (has[other]) {
          edge.insert(other);                          //@ edge
        } else if (!seen[other]) {
          seen[other] = 1;                             //@ walk
          group.push_back(other);                      //@ walk
        }
      }
    }
    if (edge.size() != 1) continue;                    //@ check
    spares[*edge.begin()] += group.size();             //@ spare
  }
  int best = knows[0];
  for (int p : knows) {
    if (spares[p] > spares[best] || (spares[p] == spares[best] && p < best)) best = p;
  }
  return best;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Joins those who know it as well', js: groups({ joined: true, count: 'if (links.length === 1) saved[links[0]] += group.length;' }) },
    { name: 'Takes two friendships for two people', js: groups({ count: 'if (links.length === 1) saved[links[0]] += group.length;' }) },
    { name: 'Counts a group for each friendship', js: groups({ count: `${ONE}for (const p of links) saved[p] += group.length;` }) },
    { name: 'Looks only at the largest group', js: groups({ count: `${ONE}saved[links[0]] = Math.max(saved[links[0]], group.length);` }) },
    {
      name: 'Shares people out by who is nearer',
      js: `
function whoLeaves(n, friends, knows) {
  const near = Array.from({ length: n }, () => []), from = Array(n).fill(-1), saved = Array(n).fill(0);
  for (const [a, b] of friends) { near[a].push(b); near[b].push(a); }
  for (const p of knows) from[p] = p;
  for (let ring = knows; ring.length > 0;) {
    const next = new Map();
    for (const p of ring) for (const other of near[p]) {
      if (from[other] !== -1) continue;
      next.set(other, next.has(other) && next.get(other) !== from[p] ? -2 : from[p]);
    }
    for (const [p, source] of next) { from[p] = source; if (source >= 0) saved[source]++; }
    ring = [...next.keys()];
  }
  let best = knows[0];
  for (const p of knows) if (saved[p] > saved[best] || (saved[p] === saved[best] && p < best)) best = p;
  return best;
}
`,
    },
    { name: 'Takes the first of several', js: groups({ count: `${ONE}saved[links[0]] += group.length;`, choose: 'saved[p] > saved[best]' }) },
    { name: 'Finds nobody if nobody is spared', js: groups({ count: `${ONE}saved[links[0]] += group.length;`, end: 'return saved[best] > 0 ? best : -1;' }) },
  ],
  mistakes: [
    { title: 'One large group with several who know it', text: 'If you join all friends, those who know it included, two of them in one group seem to spoil everything. But the one who leaves also cuts the ways that lead over this person. What lies behind is spared.', wrong: 'Joins those who know it as well', shows: { n: 5, friends: [[1, 3], [3, 0], [0, 4]], knows: [1, 3] } },
    { title: 'Friendships instead of people', text: 'A group may have several friendships with the same person. That is still one source. So collect the people at the edge of a group in a set, and don\'t count the lines.', wrong: 'Takes two friendships for two people', shows: { n: 5, friends: [[4, 1], [4, 2], [2, 1], [0, 3]], knows: [0, 4] } },
    { title: 'The same group added twice', text: 'If you go around the person who leaves and add the group of each friend, a group with two friends in it is added twice. Each group may count only once.', wrong: 'Counts a group for each friendship', shows: { n: 6, friends: [[0, 5], [0, 5], [3, 1], [1, 2]], knows: [0, 3] } },
    { title: 'Giving each person to the nearest source', text: 'A walk that starts at all who know it at once finds out from whom each person hears it first. But somebody farther away would tell the same person as well, only later. What counts is whether there is a second source at all.', wrong: 'Shares people out by who is nearer', shows: { n: 7, friends: [[1, 0], [0, 2], [0, 3], [3, 4], [5, 6]], knows: [1, 4, 5] } },
    { title: 'Nobody can be spared', text: 'It may happen that every group has two sources. The task still wants an answer: then all are equally good, and the smallest number leaves.', wrong: 'Finds nobody if nobody is spared', shows: { n: 3, friends: [[2, 0], [0, 1]], knows: [2, 1] } },
  ],
  questions: [
    { q: 'Why not just send away the one with the most friends?', a: 'Friends who hear the rumour from somebody else as well are not spared. In the first example 2 has four friends, but only one of them hears it from nobody else. 5 has three friends, and behind two of them stands a group that hangs on 5 alone.' },
    { q: 'Does it matter that the person who leaves is not counted?', a: 'Not for the choice. Each of them would have known it in the end, so each choice makes the number smaller by one for that. The difference lies only in the others who are spared.' },
    { q: 'What if two people may leave?', a: 'Then a group with two sources can be spared too, but only if exactly these two go. So besides the sum for each person one needs a sum for each pair that stands around a group. For three and more it soon gets hard.' },
    { q: 'What if somebody who does not know the rumour may be sent away?', a: 'Then the best person may stand in the middle of a group and cut it in two. That calls for the points that hold a network together, and for the size of what lies behind each of them.' },
    { q: 'What changes if the person stays, but keeps quiet and may still hear it again?', a: 'If this person never passes it on, everything is as before, only the count is larger by one. If a second telling makes this person talk after all, it helps only when nobody else in the whole connected part knows it.' },
  ],
  related: ['count-connected-groups', 'points-that-hold-the-network-together', 'fewest-messengers-to-reach-everybody', 'is-there-a-way-between-two-points', 'are-two-points-in-one-group'],
}
