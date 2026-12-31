const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const teamsOf = (k) => (k === 1 ? '1 team' : `${k} teams`)
const FIRST = [[0, 1], [4, 5], [2, 0], [0, 3], [1, 2], [5, 0], [6, 4], [3, 2], [0, 4], [5, 6]]
// Hiker 0 in the middle, three friends to the left and the others to the right
const spotsOf = (links) => (JSON.stringify(links) === JSON.stringify(FIRST) ? [[2, 0.5], [1, 0], [0, 0.5], [1, 1], [3, 0], [3, 1], [4, 0.5]] : undefined)
const key = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`)
const friendsOf = (n, links) => { const all = upTo(n).map(() => new Set()); for (const [a, b] of links) { all[a].add(b); all[b].add(a) } return all }
// The three sides of a team, or any other set of links, as they are written in the input
const sides = (links, ...pairs) => { const want = new Set(pairs.map(([a, b]) => key(a, b))); return links.filter(([a, b]) => want.has(key(a, b))) }
const triple = (links, a, b, c) => sides(links, [a, b], [b, c], [a, c])
const sorted = (...xs) => xs.sort((a, b) => a - b).join(' ')
// Everybody in a ring, and hiker 0 in the middle knows them all
const wheel = (n) => ({ n, links: [...upTo(n - 1).map((i) => [0, i + 1]), ...upTo(Math.max(0, n - 2)).map((i) => [i + 1, i + 2])] })

export default {
  rank: 445,
  title: 'Count the triangles in a graph',
  known: ['triangle counting'],
  also: ['number of triangles in an undirected graph', 'clustering coefficient', 'cliques of three'],
  level: 'medium',
  tags: ['graph', 'hash set', 'counting'],
  topics: ['graphs', 'hash-tables'],
  about: 'Three go on one rope, and all three have to know each other. How many such teams can a mountain club put together?',

  task: [
    'A mountain club has `n` hikers, numbered from 0 to `n - 1`. An entry `[a, b]` in `links` says that `a` and `b` know each other. Knowing always goes both ways, and each pair is written down once, in any order.',
    'On the glacier three hikers go on one rope, and each of the three has to know both others. Two who only have a common friend are not enough.',
    'Return how many different teams of three are possible. A hiker can belong to several teams, and the order within a team does not matter.',
  ],
  call: {
    name: 'countTeams',
    takes: {
      n: { type: 'int', label: 'Hikers', min: 1, max: 2500, most: 8 },
      links: { type: 'int[][]', label: 'Who knows whom', min: 0, max: 2499, least: 0, upTo: 10000, most: 14 },
    },
    gives: 'int',
    valid({ n, links }) {
      if (links.some((x) => x.length !== 2)) return 'Each entry needs two hikers, such as [0, 3].'
      const far = links.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no hiker ${far}. With ${n} hikers the last one is ${n - 1}.`
      if (links.some(([a, b]) => a === b)) return 'An entry needs two different hikers.'
      if (new Set(links.map(([a, b]) => key(a, b))).size < links.length) return 'Each pair is written down only once, and [1, 0] is the same pair as [0, 1].'
    },
  },
  examples: [
    { in: { n: 7, links: FIRST }, out: 4, why: 'The teams are 0 1 2, 0 2 3, 0 4 5 and 4 5 6. Hiker 0 belongs to three of them. 1, 0 and 4 are no team, because 1 and 4 do not know each other.' },
    { in: { n: 4, links: [[0, 1], [1, 2], [2, 3], [3, 0]] }, out: 0, why: 'The four know each other round in a ring. Of any three, two have never met.' },
    { in: { n: 4, links: [[0, 1], [2, 1], [2, 0], [3, 0], [1, 3], [2, 3]] }, out: 4, why: 'Everybody knows everybody. Each of the four can stay at home, and the other three are a team.' },
  ],
  limits: [
    { is: '1 to 2,500 hikers', so: 'There are about 2.6 billion ways to pick three of them. Looking at each one takes too long.' },
    { is: '0 to 10,000 pairs', so: 'That is few: out of 300 possible pairs only one knows each other. Whoever starts from the pairs has much less to do.' },
    { is: 'A single hiker may know all others', met: ({ n, links }) => n > 3 && friendsOf(n, links).some((f) => f.size === n - 1) },
  ],
  hints: [
    'Three nested loops over the hikers find every team. For which pairs is it no use to look for a third one at all?',
    'Take a pair that knows each other. Who can be the third one? How do you find all of them at once, and how often do you find each team in this way?',
    'It gets slow when somebody with thousands of friends is asked for all of them again and again. Could you always ask the one who has fewer?',
  ],
  asks: {
    views: { club: { type: 'graph', label: 'a line joins two who know each other' } },
    *steps({ n, links }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, club: { nodes: upTo(n), edges: links, pos: spotsOf(links), tone, paths } })
      yield draw('Seven hikers. A line means that two know each other.')
      yield draw('0, 1 and 2 are a team: each of them knows both others. In the drawing that is a triangle.', { good: [0, 1, 2] }, { good: triple(links, 0, 1, 2) })
      yield draw('1, 0 and 4 are no team. 0 knows both, but 1 and 4 have never met.', { bad: [1, 4], pair: [0] }, { pair: sides(links, [0, 1], [0, 4]) })
      yield draw('0 can go with 2 and 3 as well. A hiker may belong to several teams.', { good: [0, 2, 3] }, { good: triple(links, 0, 2, 3) })
      yield draw('4 and 5 know each other and have two common friends, 0 and 6. That makes two teams.', { good: [0, 6], pair: [4, 5] }, { good: [...triple(links, 0, 4, 5), ...triple(links, 4, 5, 6)] })
      yield draw('There are no more triangles, so the answer is 4.', { good: upTo(n) }, { good: links })
    },
  },
  cases: [
    { name: 'One hiker', in: { n: 1, links: [] } },
    { name: 'Three who all know each other', in: { n: 3, links: [[0, 1], [1, 2], [2, 0]] } },
    { name: 'Three in a row', in: { n: 3, links: [[0, 1], [1, 2]] } },
    { name: 'One knows all, the others nobody', in: { n: 6, links: [[3, 0], [3, 1], [3, 2], [3, 4], [3, 5]] } },
    { name: 'One in the middle of a ring', in: { n: 6, links: [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] } },
    { name: 'Two teams that never meet', in: { n: 7, links: [[4, 6], [5, 4], [6, 5], [2, 1], [0, 2], [1, 0]] } },
    { name: 'Two teams with a common pair', in: { n: 4, links: [[1, 2], [0, 1], [2, 0], [3, 1], [2, 3]] } },
    { name: 'Everybody knows everybody', in: { n: 6, links: upTo(6).flatMap((a) => upTo(a).map((b) => (a + b) % 2 ? [a, b] : [b, a])) } },
  ],
  large: [300, 2500],
  random(r, n) {
    const size = n || r.int(3, 7), seen = new Set(), links = [], hub = r.int(0, size - 1)
    const add = (a, b) => { if (a !== b && !seen.has(key(a, b))) { seen.add(key(a, b)); links.push(r.chance(0.5) ? [a, b] : [b, a]) } }
    // Friends live near each other, so that there are triangles, and one hiker knows many
    const m = n ? size * 4 : r.int(2, Math.min(12, (size * (size - 1)) / 2))
    for (let k = 0; k < (n ? 40 * m : m) && links.length < m; k++) {
      const a = r.int(0, size - 1)
      add(a, n ? (r.chance(0.2) ? hub : Math.min(size - 1, a + r.int(1, 6))) : r.int(0, size - 1))
    }
    return { n: size, links: r.shuffle(links) }
  },
  worst: (n) => wheel(Math.max(3, n)),

  approaches: [
    {
      id: 'try-every-three',
      name: 'Try every group of three',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are about n³ / 6 groups of three. With 2,500 hikers that is 2.6 billion, and the table of who knows whom has 6 million entries.',
      idea: [
        'Write the pairs into a table, so that one look tells whether two hikers know each other. Then go through all groups of three.',
        'Always pick the three in the order of their numbers: `a` before `b` before `c`. So each group comes up only once. Then ask three questions: do `a` and `b` know each other, `a` and `c`, and `b` and `c`?',
      ],
      right: 'Every group of three has exactly one order from small to large, so each is looked at once and none is left out. The three questions are just what the task asks for.',
      use: 'For small clubs, up to a few hundred hikers, and when nearly everybody knows everybody. It also counts correctly without any thinking, which makes it a good test for the others.',
      views: { club: { type: 'graph', label: 'a line joins two who know each other' }, teams: { type: 'row', label: 'the teams found', index: false } },
      *steps({ n, links }) {
        const friends = friendsOf(n, links), teams = []
        const draw = (at, say, tone = {}, paths = {}, fresh = 0) => ({ at, say, vars: { teams: teams.length }, club: { nodes: upTo(n), edges: links, pos: spotsOf(links), tone, paths }, teams: { cells: [...teams], tone: { good: upTo(teams.length).slice(teams.length - fresh) } } })
        yield draw('table', `Wanted is the number of threes who all know each other. Go through all groups, always with the numbers from small to large.`)
        let skipped = 0
        for (const a of upTo(n)) for (let b = a + 1; b < n; b++) {
          if (!friends[a].has(b)) { skipped++; continue }
          const third = upTo(n).filter((c) => c > b), fit = third.filter((c) => friends[a].has(c) && friends[b].has(c))
          for (const c of fit) teams.push(`${a} ${b} ${c}`)
          const lead = skipped ? `${skipped === 1 ? 'With one pair' : `With ${skipped} pairs`} that never met no third one helps. ` : ''
          skipped = 0
          yield draw(fit.length ? ['pair', 'count'] : 'pair', `${lead}${a} and ${b} know each other. ${third.length ? `As a third, try ${third.length > 1 ? `${third[0]} to ${third.at(-1)}` : third[0]}: ${fit.length ? `${list(fit)} know${fit.length > 1 ? '' : 's'} both` : 'nobody knows both'}.` : 'Nobody comes after them.'}`, { now: [a, b], good: fit }, { now: sides(links, [a, b]), good: sides(links, ...fit.flatMap((c) => [[a, c], [b, c]])) }, fit.length)
        }
        yield draw('end', `All groups have been looked at. That makes ${teamsOf(teams.length)}.`)
        return teams.length
      },
      code: {
        python: `
def count_teams(n, links):
    knows = [[False] * n for _ in range(n)]
    for a, b in links:
        knows[a][b] = knows[b][a] = True       #@ table

    teams = 0
    for a in range(n):
        for b in range(a + 1, n):              #@ pair
            for c in range(b + 1, n):          #@ pair
                if knows[a][b] and knows[a][c] and knows[b][c]:
                    teams += 1                 #@ count
    return teams                               #@ end
`,
        js: `
function countTeams(n, links) {
  const knows = Array.from({ length: n }, () => Array(n).fill(false));
  for (const [a, b] of links) knows[a][b] = knows[b][a] = true;    //@ table

  let teams = 0;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {          //@ pair
      for (let c = b + 1; c < n; c++) {        //@ pair
        if (knows[a][b] && knows[a][c] && knows[b][c]) teams++;    //@ count
      }
    }
  }
  return teams;                                //@ end
}
`,
        java: `
class Solution {
  static int countTeams(int n, int[][] links) {
    boolean[][] knows = new boolean[n][n];
    for (int[] link : links) {
      knows[link[0]][link[1]] = knows[link[1]][link[0]] = true;    //@ table
    }

    int teams = 0;
    for (int a = 0; a < n; a++) {
      for (int b = a + 1; b < n; b++) {        //@ pair
        for (int c = b + 1; c < n; c++) {      //@ pair
          if (knows[a][b] && knows[a][c] && knows[b][c]) teams++;  //@ count
        }
      }
    }
    return teams;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countTeams(int n, const vector<vector<int>>& links) {
  vector<vector<bool>> knows(n, vector<bool>(n, false));
  for (auto& link : links) {
    knows[link[0]][link[1]] = knows[link[1]][link[0]] = true;      //@ table
  }

  int teams = 0;
  for (int a = 0; a < n; a++) {
    for (int b = a + 1; b < n; b++) {          //@ pair
      for (int c = b + 1; c < n; c++) {        //@ pair
        if (knows[a][b] && knows[a][c] && knows[b][c]) teams++;    //@ count
      }
    }
  }
  return teams;                                //@ end
}
`,
      },
    },
    {
      id: 'common-friends-of-each-pair',
      name: 'Look for the common friends of each pair',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'm is the number of pairs. For each of them you go through the friends of one hiker, and that can be up to n. With sets, each question whether the other one knows them too takes a single look.',
      idea: [
        'Every team contains a pair that knows each other. So begin with the pairs in the list, not with the hikers. The third one must be a friend of both.',
        'Keep a set of friends for each hiker. For a pair `a`, `b`, go through the friends of `a` and ask for each whether `b` knows them too.',
        'Each team has three pairs, and it is found at each of them. So divide by 3 at the end.',
      ],
      right: 'Whoever knows both of a pair makes a team with them, and nobody else does. So at each pair exactly its teams are counted. A team of three has three pairs, all of them are in the list, and each counts it once. Three times the number, divided by 3, is the number.',
      use: 'When the friends are kept in sets anyway, and when nobody has very many of them. You also learn how many common friends each pair has.',
      views: { club: { type: 'graph', label: 'a line joins two who know each other' }, both: { type: 'grid', label: 'x: these are the friends of the two', look: 'table' } },
      *steps({ n, links }) {
        const friends = friendsOf(n, links)
        let found = 0
        yield { at: 'sets', say: `Wanted is the number of threes who all know each other. Collect the friends of each hiker in a set, then take one pair after the other.`, vars: { found }, club: { nodes: upTo(n), edges: links, pos: spotsOf(links) } }
        for (const [a, b] of links) {
          const fit = upTo(n).filter((c) => friends[a].has(c) && friends[b].has(c))
          found += fit.length
          const cells = (row, who) => upTo(n).filter((c) => friends[who].has(c) && !fit.includes(c)).map((c) => [row, c])
          yield {
            at: fit.length ? ['pair', 'count'] : 'pair',
            say: `${a} and ${b}: ${fit.length ? `${list(fit)} ${fit.length > 1 ? 'are friends' : 'is a friend'} of both, so count ${fit.length}` : 'they have no common friend'}. ${fit.length ? `That makes ${found}.` : `It stays at ${found}.`}`,
            vars: { found },
            club: { nodes: upTo(n), edges: links, pos: spotsOf(links), tone: { now: [a, b], good: fit }, paths: { now: sides(links, [a, b]), good: sides(links, ...fit.flatMap((c) => [[a, c], [b, c]])) } },
            both: { rows: [a, b].map((who) => upTo(n).map((c) => (friends[who].has(c) ? 'x' : ''))), top: upTo(n), left: [`${a}`, `${b}`], tone: { good: fit.flatMap((c) => [[0, c], [1, c]]), pair: [...cells(0, a), ...cells(1, b)] } },
          }
        }
        yield { at: 'end', say: found ? `Each team has been counted three times, once at each of its pairs. ${found} / 3 = ${found / 3}.` : 'No pair has a common friend, so there is no team at all: 0.', vars: { found }, club: { nodes: upTo(n), edges: links, pos: spotsOf(links) } }
        return found / 3
      },
      code: {
        python: `
def count_teams(n, links):
    friends = [set() for _ in range(n)]
    for a, b in links:
        friends[a].add(b)                      #@ sets
        friends[b].add(a)                      #@ sets

    found = 0
    for a, b in links:                         #@ pair
        for c in friends[a]:
            if c in friends[b]:                #@ pair
                found += 1                     #@ count
    return found // 3                          #@ end
`,
        js: `
function countTeams(n, links) {
  const friends = Array.from({ length: n }, () => new Set());
  for (const [a, b] of links) {
    friends[a].add(b);                         //@ sets
    friends[b].add(a);                         //@ sets
  }

  let found = 0;
  for (const [a, b] of links) {                //@ pair
    for (const c of friends[a]) {
      if (friends[b].has(c)) found++;          //@ pair count
    }
  }
  return found / 3;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countTeams(int n, int[][] links) {
    List<Set<Integer>> friends = new ArrayList<>();
    for (int i = 0; i < n; i++) friends.add(new HashSet<>());
    for (int[] link : links) {
      friends.get(link[0]).add(link[1]);       //@ sets
      friends.get(link[1]).add(link[0]);       //@ sets
    }

    int found = 0;
    for (int[] link : links) {                 //@ pair
      Set<Integer> others = friends.get(link[1]);
      for (int c : friends.get(link[0])) {
        if (others.contains(c)) found++;       //@ pair count
      }
    }
    return found / 3;                          //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int countTeams(int n, const vector<vector<int>>& links) {
  vector<unordered_set<int>> friends(n);
  for (auto& link : links) {
    friends[link[0]].insert(link[1]);          //@ sets
    friends[link[1]].insert(link[0]);          //@ sets
  }

  int found = 0;
  for (auto& link : links) {                   //@ pair
    for (int c : friends[link[0]]) {
      if (friends[link[1]].count(c)) found++;  //@ pair count
    }
  }
  return found / 3;                            //@ end
}
`,
      },
    },
    {
      id: 'arrows-from-few-to-many',
      name: 'Ask only the one with fewer friends',
      time: 'O(m · √m)', space: 'O(n + m)',
      growth: false,
      cost: 'm is the number of pairs. After the turn, at most about √(2m) arrows leave each hiker, for 10,000 pairs that is 141. So for each arrow there are at most that many looks.',
      idea: [
        'Two things are wasted in the other ways: each team is found three times, and somebody whom everybody knows is asked for all friends again and again.',
        'So give each pair a direction: the arrow goes from the hiker with **fewer** friends to the one with more. If both have the same number, the smaller number comes first. Then only few arrows leave each hiker, even the most popular one.',
        'Now each team has exactly one hiker from whom two arrows lead to the others. Go through all hikers: mark where the arrows from `a` lead. If an arrow runs between two marked ones, that is a team.',
      ],
      right: 'The rule puts all hikers in one row from few friends to many. In each team one of the three stands first in this row, so both arrows leave from there, and the third arrow runs between the other two. So each team is found exactly once. Few arrows leave a hiker, because all who are pointed at have at least as many friends, and there cannot be many of them.',
      use: 'For large networks in which a few points have very many links. In social networks and on roads between websites it is always like that.',
      views: { club: { type: 'graph', label: 'an arrow leads to the one with more friends', directed: true }, friends: { type: 'row', label: 'for each hiker: how many friends' } },
      *steps({ n, links }) {
        const count = friendsOf(n, links).map((f) => f.size), pos = spotsOf(links)
        const turned = links.map(([a, b]) => (count[a] < count[b] || (count[a] === count[b] && a < b) ? [a, b] : [b, a]))
        const out = upTo(n).map((a) => turned.filter(([x]) => x === a).map(([, b]) => b))
        let teams = 0
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: { teams }, club: { nodes: upTo(n), edges: turned, pos, tone, paths }, friends: { cells: count, tone } })
        const most = upTo(n).reduce((x, y) => (count[y] > count[x] ? y : x), 0)
        yield draw(['friends', 'turn'], `Wanted is the number of threes who all know each other. Count the friends and turn each line into an arrow to the one with more. ${most} has the most, ${count[most]}.`, { now: [most] })
        for (const a of upTo(n)) {
          const inner = out[a].flatMap((b) => out[b].filter((c) => out[a].includes(c)).map((c) => [b, c]))
          teams += inner.length
          const ends = [...new Set(inner.flat())], fresh = inner.map(([b, c]) => sorted(a, b, c)).join(' and ')
          const say = !out[a].length ? `From ${a} no arrow leads away. Every team with ${a} is found from somebody else.` : out[a].length === 1 ? `From ${a} only one arrow leads away, to ${out[a][0]}. For a team there have to be two.`
            : `From ${a} arrows lead to ${list([...out[a]].sort((x, y) => x - y))}. ${inner.length ? `Between them there ${inner.length > 1 ? `are ${inner.length} arrows: teams` : `is the arrow from ${inner[0][0]} to ${inner[0][1]}: team`} ${fresh.length < 50 ? fresh : `${inner.length} in all`}.` : 'No arrow runs between them.'}`
          yield draw(inner.length ? ['mark', 'count'] : 'mark', say, { now: [a], good: ends, pair: out[a].filter((b) => !ends.includes(b)) }, { pair: turned.filter(([x, y]) => x === a && !ends.includes(y)), good: [...turned.filter(([x, y]) => x === a && ends.includes(y)), ...inner] })
        }
        yield draw('end', `Every hiker has been the first one of the row once. That makes ${teamsOf(teams)}, and nothing has to be divided.`)
        return teams
      },
      code: {
        python: `
def count_teams(n, links):
    friends = [0] * n
    for a, b in links:
        friends[a] += 1                        #@ friends
        friends[b] += 1

    arrows = [[] for _ in range(n)]
    for a, b in links:
        if (friends[a], a) > (friends[b], b):  #@ turn
            a, b = b, a
        arrows[a].append(b)                    #@ turn

    teams = 0
    for a in range(n):
        marked = set(arrows[a])                #@ mark
        for b in arrows[a]:
            for c in arrows[b]:
                if c in marked:
                    teams += 1                 #@ count
    return teams                               #@ end
`,
        js: `
function countTeams(n, links) {
  const friends = Array(n).fill(0);
  for (const [a, b] of links) {
    friends[a]++;                              //@ friends
    friends[b]++;
  }

  const arrows = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    const first = friends[a] < friends[b] || (friends[a] === friends[b] && a < b);      //@ turn
    if (first) arrows[a].push(b);              //@ turn
    else arrows[b].push(a);
  }

  const marked = Array(n).fill(-1);
  let teams = 0;
  for (let a = 0; a < n; a++) {
    for (const b of arrows[a]) marked[b] = a;  //@ mark
    for (const b of arrows[a]) {
      for (const c of arrows[b]) if (marked[c] === a) teams++;     //@ count
    }
  }
  return teams;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countTeams(int n, int[][] links) {
    int[] friends = new int[n];
    for (int[] link : links) {
      friends[link[0]]++;                      //@ friends
      friends[link[1]]++;
    }

    List<List<Integer>> arrows = new ArrayList<>();
    for (int i = 0; i < n; i++) arrows.add(new ArrayList<>());
    for (int[] link : links) {
      int a = link[0], b = link[1];
      boolean first = friends[a] < friends[b] || (friends[a] == friends[b] && a < b);   //@ turn
      if (first) arrows.get(a).add(b);         //@ turn
      else arrows.get(b).add(a);
    }

    int[] marked = new int[n];
    Arrays.fill(marked, -1);
    int teams = 0;
    for (int a = 0; a < n; a++) {
      for (int b : arrows.get(a)) marked[b] = a;         //@ mark
      for (int b : arrows.get(a)) {
        for (int c : arrows.get(b)) if (marked[c] == a) teams++;   //@ count
      }
    }
    return teams;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countTeams(int n, const vector<vector<int>>& links) {
  vector<int> friends(n, 0);
  for (auto& link : links) {
    friends[link[0]]++;                        //@ friends
    friends[link[1]]++;
  }

  vector<vector<int>> arrows(n);
  for (auto& link : links) {
    int a = link[0], b = link[1];
    bool first = friends[a] < friends[b] || (friends[a] == friends[b] && a < b);        //@ turn
    if (first) arrows[a].push_back(b);         //@ turn
    else arrows[b].push_back(a);
  }

  vector<int> marked(n, -1);
  int teams = 0;
  for (int a = 0; a < n; a++) {
    for (int b : arrows[a]) marked[b] = a;     //@ mark
    for (int b : arrows[a]) {
      for (int c : arrows[b]) if (marked[c] == a) teams++;         //@ count
    }
  }
  return teams;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts each team once for each of its pairs',
      js: `
function countTeams(n, links) {
  const friends = Array.from({ length: n }, () => new Set());
  for (const [a, b] of links) { friends[a].add(b); friends[b].add(a); }
  let found = 0;
  for (const [a, b] of links) for (const c of friends[a]) if (friends[b].has(c)) found++;
  return found;
}
`,
    },
    {
      name: 'Is content when one of the three knows both others',
      js: `
function countTeams(n, links) {
  const friends = Array(n).fill(0);
  for (const [a, b] of links) { friends[a]++; friends[b]++; }
  return friends.reduce((sum, k) => sum + (k * (k - 1)) / 2, 0);
}
`,
    },
    {
      name: 'Takes each pair only in the direction it is written',
      js: `
function countTeams(n, links) {
  const knows = Array.from({ length: n }, () => new Set());
  for (const [a, b] of links) knows[a].add(b);
  let teams = 0;
  for (const [a, b] of links) for (const c of knows[b]) if (knows[a].has(c)) teams++;
  return teams;
}
`,
    },
    {
      name: 'Lets each hiker go in one team only',
      js: `
function countTeams(n, links) {
  const friends = Array.from({ length: n }, () => new Set()), away = new Set();
  for (const [a, b] of links) { friends[a].add(b); friends[b].add(a); }
  let teams = 0;
  for (const [a, b] of links) for (const c of friends[a]) {
    if (!friends[b].has(c) || away.has(a) || away.has(b) || away.has(c)) continue;
    away.add(a).add(b).add(c);
    teams++;
  }
  return teams;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting to divide by 3', text: 'Whoever starts from the pairs meets each team at all three of its pairs. Either divide at the end, or make sure by an order that only one of them counts.', wrong: 'Counts each team once for each of its pairs', shows: { n: 3, links: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Asking only two of the three questions', text: 'If `a` knows both `b` and `c`, that does not make a team yet. The third side is missing: do `b` and `c` know each other?', wrong: 'Is content when one of the three knows both others', shows: { n: 3, links: [[0, 1], [1, 2]] } },
    { title: 'Reading a pair as a one-way street', text: 'The pairs are written down in any order. If you only note for `a` that it knows `b`, teams get lost whose three pairs point round in a circle.', wrong: 'Takes each pair only in the direction it is written', shows: { n: 3, links: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Crossing hikers off after the first team', text: 'The question is how many teams are possible, not how many can be on the way at the same time. So everybody stays in play.', wrong: 'Lets each hiker go in one team only', shows: { n: 4, links: [[1, 2], [0, 1], [2, 0], [3, 1], [2, 3]] } },
  ],
  questions: [
    { q: 'What are the triangles in a network good for?', a: 'They tell how closely a circle of friends is knit. If many of your friends know each other, you are in a dense group. The clustering coefficient measures just that: the triangles there are, divided by those that would be possible.' },
    { q: 'Would it be enough to go through the smaller set at each pair?', a: 'Yes, that is the same idea in another form. For each pair ask the hiker with fewer friends for them and look them up at the other one. It takes O(m · √m) too, but finds each team three times.' },
    { q: 'Why does the square root of m come up?', a: 'If more than √(2m) arrows left a hiker, all who are pointed at would have at least as many friends. Together that would be more than 2m friendships counted from both sides, and there are only 2m.' },
    { q: 'What is different with groups of four?', a: 'The direction trick helps there too: look for arrows between those that are marked already, one level deeper. But the work grows with each person more, and for groups of any size no fast way is known.' },
    { q: 'Can I list the teams instead of counting them?', a: 'Yes, put the three numbers into a list instead of raising the counter. There can be more teams than pairs, with 10,000 pairs up to about 470,000, so the list may get long.' },
  ],
  related: ['neighbour-lists-from-links', 'everybody-knows-but-knows-nobody', 'three-numbers-with-sum-zero', 'can-the-points-be-split-into-two-camps'],
}
