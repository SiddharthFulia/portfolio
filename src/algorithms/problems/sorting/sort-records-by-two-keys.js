const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const table = (list, tone = {}, both = [0, 1]) => ({ rows: [list.map((r) => r[0]), list.map((r) => r[1])], left: ['team', 'points'], top: range(0, list.length), tone: Object.fromEntries(Object.entries(tone).map(([name, at]) => [name, at.flatMap((c) => both.map((r) => [r, c]))])) })
const spoken = ([team, points]) => `team ${team} with ${points}`
const before = (a, b) => (a[0] !== b[0] ? a[0] < b[0] : a[1] > b[1])

export default {
  rank: 229,
  title: 'Sort records by two keys',
  known: ['lexicographic order'],
  also: ['multi-key sort', 'sort by two columns', 'sort pairs, first ascending, second descending', 'order by two fields'],
  level: 'easy',
  tags: ['sorting'],
  topics: ['sorting'],
  about: 'Bring pairs into order by their first value, and pairs that agree in it by the second one, from high to low.',

  task: [
    'After a team run every runner has a record of two numbers: the number of the team and the points. For the notice board the teams are listed from the smallest number to the largest. Within a team the runner with the most points comes first.',
    'You get the list `runners`, each entry as `[team, points]`. Return all entries in this order. Two runners can have the same team and the same points. Then both are in the result.',
  ],
  call: {
    name: 'sortRunners',
    takes: { runners: { type: 'int[][]', label: 'Runners: [team, points]', min: 0, max: 1000000, least: 0, upTo: 100000, most: 7 } },
    gives: 'int[][]',
    valid({ runners }) {
      const odd = runners.findIndex((r) => r.length !== 2)
      if (odd >= 0) return `Runners: entry ${odd + 1} needs two numbers, team and points.`
      if (runners.some(([team]) => team < 1 || team > 1000)) return 'Runners: the teams have the numbers 1 to 1,000.'
    },
  },
  examples: [
    { in: { runners: [[3, 70], [1, 55], [3, 90], [2, 40], [1, 80], [2, 65]] }, out: [[1, 80], [1, 55], [2, 65], [2, 40], [3, 90], [3, 70]], why: 'Teams 1, 2, 3 in rising order. Within team 1 the 80 stands before the 55, although 55 came first in the list.' },
    { in: { runners: [[10, 5], [9, 5], [10, 30]] }, out: [[9, 5], [10, 30], [10, 5]], why: 'Team 9 comes before team 10. The most points of all, 30, do not bring team 10 to the front.' },
    { in: { runners: [[4, 20], [4, 20], [4, 60]] }, out: [[4, 60], [4, 20], [4, 20]], why: 'All run for team 4, so only the points decide. Two equal records stay two.' },
  ],
  limits: [
    { is: '0 to 100,000 runners', so: 'A solution that compares every record with every other one takes up to 5 billion comparisons.' },
    { is: 'Teams from 1 to 1,000, points from 0 to 1,000,000', so: 'Many runners share a team, so the second key is needed all the time.', met: ({ runners }) => runners.some((r) => r[0] === 1000) && runners.some((r) => r[1] === 1000000) },
  ],
  hints: [
    'Take two runners and ask who stands higher on the board. When do the points matter for that, and when do they not?',
    'A sort only needs the answer to this one question. Look at the teams first, and at the points only if the teams are equal.',
    'Without a rule of two parts it also works with two sorts, one after the other. Which of the two keys has to come last?',
  ],
  asks: {
    views: { runners: { type: 'grid', label: 'runners' } },
    *steps({ runners }) {
      const sorted = [...runners].sort((a, b) => a[0] - b[0] || b[1] - a[1])
      const draw = (list, say, tone, both) => ({ say, vars: {}, runners: table(list, tone, both) })
      yield draw(runners, 'Six runners. Each column is one record: the team above, the points below.')
      yield draw(sorted, 'The team counts first. Both of team 1 stand in front, then team 2, then team 3.', { now: [0, 1], pair: [2, 3], kept: [4, 5] }, [0])
      yield draw(sorted, 'Within a team the points decide, and here more is better: 80 before 55, 65 before 40, 90 before 70.', { good: range(0, 6) }, [1])
      yield draw(runners, '90 are the most points of all, but they belong to team 3. That does not bring them to the front.', { bad: [2] })
      yield draw([...runners].sort((a, b) => a[0] - b[0] || a[1] - b[1]), 'This is wrong as well. The teams are in order, but within each team the points rise.', { bad: range(0, 6) }, [1])
      yield draw(sorted, 'Asked for are all six records. Team and points of a runner always move together.', { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'Nobody ran', in: { runners: [] } },
    { name: 'One runner', in: { runners: [[7, 0]] } },
    { name: 'Equal points, different teams', in: { runners: [[5, 10], [2, 10], [11, 10], [1, 10]] } },
    { name: 'More points for the lower team', in: { runners: [[1, 90], [2, 80], [3, 70]] } },
    { name: 'More points for the higher team', in: { runners: [[1, 10], [2, 20], [3, 30]] } },
    { name: 'One team, rising points', in: { runners: [[6, 1], [6, 2], [6, 10], [6, 20]] } },
    { name: 'The same record three times', in: { runners: [[2, 8], [1, 8], [2, 8], [2, 8]] } },
    { name: 'Smallest and largest numbers', in: { runners: [[1000, 0], [1, 0], [1000, 1000000], [1, 1000000]] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const teams = n === undefined ? r.pick([2, 4, 12]) : 1000, points = n === undefined ? r.pick([5, 50, 900]) : 1000000
    return { runners: r.list(n ?? r.int(0, 7), () => [r.int(1, teams), r.int(0, points)]) }
  },
  worst: (n) => ({ runners: Array.from({ length: n }, (_, i) => [1000 - Math.floor((i * 1000) / n), (i * 7) % 1000001]) }),

  approaches: [
    {
      id: 'insert-with-two-questions',
      name: 'Insert one by one, asking two questions',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A runner can have to pass all who are already on the board. If the list comes in backwards, that makes n · (n − 1) / 2 comparisons.',
      idea: [
        'Keep a board that is always in order. Take the runners one by one. Start at the lower end of the board and go up as long as the new runner belongs before the one standing there.',
        'Whether that is so is a question with two parts. If the teams differ, the smaller team goes first, and the points do not matter. If the teams are equal, more points go first.',
      ],
      right: 'The board is in order before each new runner. Everybody who is passed belongs behind the new one. The first who is not passed belongs before, and so does everybody above. So the board is in order again, and after the last runner nobody is missing.',
      use: 'For a handful of records, or when they come in one at a time and the board has to be right after each of them.',
      views: { runners: { type: 'grid', label: 'runners' }, board: { type: 'grid', label: 'board, its top is on the left' } },
      *steps({ runners }) {
        const board = []
        yield { at: 'begin', say: runners.length ? 'Looked for: the place of each runner on the board, by team first and then by points. The board is empty, so the first one finds a place at once.' : 'Nobody ran, so the board stays empty.', vars: {}, runners: table(runners), board: table(board) }
        for (let r = 0; r < runners.length; r++) {
          const one = runners[r]
          let i = board.length
          while (i > 0) {
            const other = board[i - 1], first = before(one, other), same = one[0] === other[0]
            yield { at: ['teams', same ? 'points' : 'unlike'], say: same ? `Both run for team ${one[0]}, so the points decide. ${one[1]} ${first ? `is more than ${other[1]}, so go up` : one[1] === other[1] ? 'is the same, so stay behind' : `is less than ${other[1]}, so stay behind`}.` : `Team ${one[0]} against team ${other[0]}: ${first ? 'the new one goes first' : 'stay behind'}${(first ? other[1] > one[1] : one[1] > other[1]) ? `, although ${Math.max(one[1], other[1])} are more points` : ''}. ${first ? 'So go up.' : 'Everybody above is in front too.'}`, vars: { i }, runners: table(runners, { gone: range(0, r), now: [r] }), board: table(board, first ? { pair: [i - 1] } : { kept: [i - 1] }) }
            if (!first) break
            i--
          }
          board.splice(i, 0, one)
          yield { at: 'insert', say: `${spoken(one)[0].toUpperCase()}${spoken(one).slice(1)} ${one[1] === 1 ? 'point' : 'points'} takes place ${i}${board.length - 1 - i ? `. ${board.length - 1 - i === 1 ? 'One runner moves' : `${board.length - 1 - i} runners move`} back` : ''}.`, vars: { i }, runners: table(runners, { gone: range(0, r + 1) }), board: table(board, { good: [i] }) }
        }
        yield { at: 'end', say: runners.length ? 'Everybody is on the board, and it is in order.' : 'The answer is the empty list.', vars: {}, runners: table(runners), board: table(board, { good: range(0, board.length) }) }
        return board
      },
      code: {
        python: `
def sort_runners(runners):
    board = []                                   #@ begin
    for one in runners:
        i = len(board)
        while i > 0 and goes_before(one, board[i - 1]):
            i -= 1
        board.insert(i, one)                     #@ insert
    return board                                 #@ end

def goes_before(a, b):
    if a[0] != b[0]:                             #@ teams
        return a[0] < b[0]                       #@ unlike
    return a[1] > b[1]                           #@ points
`,
        js: `
function sortRunners(runners) {
  const board = [];                              //@ begin
  for (const one of runners) {
    let i = board.length;
    while (i > 0 && goesBefore(one, board[i - 1])) {
      board[i] = board[i - 1];
      i--;
    }
    board[i] = one;                              //@ insert
  }
  return board;                                  //@ end
}

function goesBefore(a, b) {
  if (a[0] !== b[0]) return a[0] < b[0];         //@ teams unlike
  return a[1] > b[1];                            //@ points
}
`,
        java: `
class Solution {
  static int[][] sortRunners(int[][] runners) {
    int[][] board = new int[runners.length][];   //@ begin
    for (int n = 0; n < runners.length; n++) {
      int i = n;
      while (i > 0 && goesBefore(runners[n], board[i - 1])) {
        board[i] = board[i - 1];
        i--;
      }
      board[i] = runners[n];                     //@ insert
    }
    return board;                                //@ end
  }

  static boolean goesBefore(int[] a, int[] b) {
    if (a[0] != b[0]) return a[0] < b[0];        //@ teams unlike
    return a[1] > b[1];                          //@ points
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool goesBefore(const vector<int>& a, const vector<int>& b) {
  if (a[0] != b[0]) return a[0] < b[0];          //@ teams unlike
  return a[1] > b[1];                            //@ points
}

vector<vector<int>> sortRunners(const vector<vector<int>>& runners) {
  vector<vector<int>> board;                     //@ begin
  for (const vector<int>& one : runners) {
    int i = board.size();
    while (i > 0 && goesBefore(one, board[i - 1])) i--;
    board.insert(board.begin() + i, one);        //@ insert
  }
  return board;                                  //@ end
}
`,
      },
    },
    {
      id: 'two-stable-sorts',
      name: 'Sort twice, the less important key first',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two complete sorts, so about twice the comparisons of one. Each comparison looks at a single number.',
      idea: [
        'Sort by the points alone, the most first. The teams are all mixed up then, and that is fine.',
        'Now sort the result by the team alone, with a sort that is stable: records with equal keys stay in the order in which they stand. The runners of a team were in the order of their points, and they still are.',
      ],
      right: 'The second sort has the last word about teams, so they rise. For two runners of the same team it finds no difference and leaves their order as the first sort made it, more points before fewer. Without a stable sort this promise is missing, and the points of a team can be mixed.',
      use: 'In tables where somebody clicks on one column after the other, and with tools that can sort by a single key only.',
      views: { list: { type: 'grid', label: 'list' } },
      *steps({ runners }) {
        const byPoints = [...runners].sort((a, b) => b[1] - a[1]), byTeam = [...byPoints].sort((a, b) => a[0] - b[0])
        yield { at: 'begin', say: runners.length ? 'Looked for: the same order from two plain sorts. The one that comes last decides most, so the teams, which count first, have to wait.' : 'There is nothing to sort.', vars: {}, list: table(runners) }
        if (runners.length) {
          yield { at: 'points', say: `First sort by the points alone: ${words(byPoints.map((r) => r[1]))}. Nobody looks at the teams.`, vars: {}, list: table(byPoints, { now: range(0, byPoints.length) }, [1]) }
          for (const [n, team] of [...new Set(byTeam.map((r) => r[0]))].entries()) {
            const at = byPoints.flatMap((r, i) => (r[0] === team ? [i] : [])), points = at.map((i) => byPoints[i][1])
            yield { at: 'teams', say: at.length > 1 ? `${n ? '' : 'Then sort by the teams. '}Those of team ${team} stand in the order ${words(points)}, and a stable sort lets them keep it.` : `${n ? '' : 'Then sort by the teams. '}Team ${team} has one runner only, so there is no order to keep.`, vars: { team }, list: table(byPoints, { pair: at }) }
          }
          yield { at: 'teams', say: 'Now the teams are in rising order, and the points within each of them fall, as before.', vars: {}, list: table(byTeam, { good: range(0, byTeam.length) }) }
        }
        yield { at: 'end', say: 'Both sorts are done.', vars: {}, list: table(byTeam, { good: range(0, byTeam.length) }) }
        return byTeam
      },
      code: {
        python: `
def sort_runners(runners):
    board = list(runners)                        #@ begin
    board.sort(key=lambda r: r[1], reverse=True)   #@ points
    board.sort(key=lambda r: r[0])               #@ teams
    return board                                 #@ end
`,
        js: `
function sortRunners(runners) {
  const list = [...runners];                     //@ begin
  list.sort((a, b) => b[1] - a[1]);              //@ points
  list.sort((a, b) => a[0] - b[0]);              //@ teams
  return list;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] sortRunners(int[][] runners) {
    int[][] list = runners.clone();              //@ begin
    Arrays.sort(list, (a, b) -> b[1] - a[1]);    //@ points
    Arrays.sort(list, (a, b) -> a[0] - b[0]);    //@ teams
    return list;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> sortRunners(vector<vector<int>> runners) {
  auto& list = runners;                          //@ begin
  stable_sort(list.begin(), list.end(), [](const auto& a, const auto& b) {
    return a[1] > b[1];                          //@ points
  });
  stable_sort(list.begin(), list.end(), [](const auto& a, const auto& b) {
    return a[0] < b[0];                          //@ teams
  });
  return list;                                   //@ end
}
`,
      },
    },
    {
      id: 'one-sort-both-keys',
      name: 'One sort with a rule for both keys',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One sort, about 1.7 million comparisons for 100,000 records. A comparison looks at the points only when the teams are equal.',
      idea: [
        'Every language lets you give its sort a rule, or a key. The rule gets two records and says which one goes first: compare the teams, and if there is no difference, compare the points.',
        'With a key it is even shorter. A pair as key is compared part by part, from the left. The team rises, so it goes in as it is. The points shall fall, so they get a minus.',
      ],
      right: 'The rule always gives an answer of its own kind: with different teams it never looks at the points, with equal ones only at them. So it cannot contradict itself, and a sort that follows it puts teams in rising order and points in falling order within each team. A tie is left only between equal records.',
      use: 'The normal way. It grows with the task: a third key is one more line, asked only when the first two are equal.',
      views: { runners: { type: 'grid', label: 'runners' } },
      *steps({ runners }) {
        const asked = []
        const order = range(0, runners.length).sort((i, j) => { asked.push([i, j]); return runners[i][0] - runners[j][0] || runners[j][1] - runners[i][1] })
        yield { at: 'begin', say: runners.length > 1 ? 'Looked for: a rule that says for any two records which one goes first. The sort asks, the rule answers: teams first, points only if the teams are equal.' : 'With fewer than two records the sort has no question.', vars: {}, runners: table(runners) }
        for (const [i, j] of asked) {
          const a = runners[i], b = runners[j], same = a[0] === b[0], tie = same && a[1] === b[1], [first, second] = before(a, b) ? [i, j] : [j, i]
          yield { at: same ? 'points' : 'teams', say: tie ? `Team ${a[0]} with ${a[1]} twice. The two records are equal, so any order is right.` : same ? `Both are of team ${a[0]}. Then look at the points: ${runners[first][1]} is more than ${runners[second][1]}, so it goes first.` : `Team ${runners[first][0]} or team ${runners[second][0]}? Team ${runners[first][0]} goes first${runners[second][1] > runners[first][1] ? `, although ${runners[second][1]} is more than ${runners[first][1]}` : ', and nobody asks for the points'}.`, vars: {}, runners: table(runners, tie ? { now: [i, j] } : { good: [first], now: [second] }, same ? [0, 1] : [0]) }
        }
        const sorted = order.map((i) => runners[i])
        yield { at: 'end', say: asked.length ? `After ${asked.length === 1 ? 'one question' : `${asked.length} questions`} the order is known.` : 'The answer is the list as it is.', vars: {}, runners: table(sorted, { good: range(0, sorted.length) }) }
        return sorted
      },
      code: {
        python: `
def sort_runners(runners):
    def key(runner):                             #@ begin
        team, points = runner                    #@ teams
        return (team, -points)                   #@ points

    return sorted(runners, key=key)              #@ end
`,
        js: `
function sortRunners(runners) {
  const rule = (a, b) => {                       //@ begin
    if (a[0] !== b[0]) return a[0] - b[0];       //@ teams
    return b[1] - a[1];                          //@ points
  };
  return [...runners].sort(rule);                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] sortRunners(int[][] runners) {
    int[][] list = runners.clone();              //@ begin
    Arrays.sort(list, (a, b) -> {
      if (a[0] != b[0]) return a[0] - b[0];      //@ teams
      return b[1] - a[1];                        //@ points
    });
    return list;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> sortRunners(vector<vector<int>> runners) {
  auto rule = [](const vector<int>& a, const vector<int>& b) {   //@ begin
    if (a[0] != b[0]) return a[0] < b[0];        //@ teams
    return a[1] > b[1];                          //@ points
  };
  sort(runners.begin(), runners.end(), rule);
  return runners;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the points rise as well',
      js: `
function sortRunners(runners) {
  return [...runners].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
`,
    },
    {
      name: 'Sorts by the team first and by the points last',
      js: `
function sortRunners(runners) {
  const list = [...runners];
  list.sort((a, b) => a[0] - b[0]);
  list.sort((a, b) => b[1] - a[1]);
  return list;
}
`,
    },
    {
      name: 'Asks for a smaller team or more points in one go',
      js: `
function sortRunners(runners) {
  return [...runners].sort((a, b) => (a[0] < b[0] || a[1] > b[1] ? -1 : 1));
}
`,
    },
    {
      name: 'Sorts by the team only',
      js: `
function sortRunners(runners) {
  return [...runners].sort((a, b) => a[0] - b[0]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Joining the two questions with “or”', text: '“Smaller team or more points” says yes for both of 1, 10 and 2, 20, whichever is asked first. A rule that says “before” in both directions is no order, and the sort returns something by chance.', wrong: 'Asks for a smaller team or more points in one go', shows: { runners: [[1, 10], [2, 20]] } },
    { title: 'Sorting twice in the wrong order', text: 'The last sort decides. If that is the one by points, the teams are torn apart again. The most important key has to come last.', wrong: 'Sorts by the team first and by the points last', shows: { runners: [[1, 5], [2, 9]] } },
    { title: 'Turning the list around to get falling points', text: 'Turning around a sorted list turns both keys. To let only one of them fall, exchange `a` and `b` in its part of the rule, or put a minus in front of it in the key.' },
    { title: 'Using a pair as key without a minus', text: 'Pairs are compared from small to large in both parts. The teams come out right, and the runner with the fewest points stands on top of each team.', wrong: 'Lets the points rise as well', shows: { runners: [[3, 1], [3, 2]] } },
    { title: 'Subtracting where the numbers can get too large', text: 'In Java `a[0] - b[0]` is fine here. With values near 2 billion and negative ones the difference leaves 32 bits and its sign flips. `Integer.compare(a[0], b[0])` is safe always.' },
  ],
  questions: [
    { q: 'What does it mean that a sort is stable?', a: 'Records that are equal for the rule stay in the order in which they came. The sorts of Python and JavaScript are stable, and so is Java for objects. In C++ `sort` is not, but `stable_sort` is.' },
    { q: 'How do I sort by three keys or more?', a: 'Compare by the first one that differs. In a rule that is one more line for each key. With several stable sorts, go from the least important key to the most important one.' },
    { q: 'Which is faster, one sort or two?', a: 'Mostly one, since it needs only about half of the comparisons. In Python two sorts can be a little faster on long lists, because a pair takes longer to compare than a number. Two sorts are also handy when the keys go in different directions and a minus is not possible, for example with texts.' },
    { q: 'Can both keys be packed into one number?', a: 'Yes, when they are small enough: team · 1,000,001 + (1,000,000 − points). Smaller teams give smaller numbers, and more points do too within a team. Then plain numbers are sorted, which is very fast. Here they stay below 1.1 billion, so an `int` is enough. With larger keys you may need 64 bits.' },
    { q: 'How do I let a text fall as second key?', a: 'A text has no minus. Exchange the two records in this part of the rule, or sort twice: first by the text, falling, then by the other key with a stable sort.' },
  ],
}
