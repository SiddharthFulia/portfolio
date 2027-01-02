const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const NAMES = 'ABCDEF'
// All ways for the first n guests in exactly k teams. A way is a list of teams, a team is a word such as AC.
const waysOf = (n, k) => (n === 0 ? (k === 0 ? [[]] : []) : [...waysOf(n - 1, k).flatMap((way) => way.map((_, i) => join(way, i, NAMES[n - 1]))), ...(k > 0 ? waysOf(n - 1, k - 1).map((way) => [...way, NAMES[n - 1]]) : [])])
const join = (way, i, guest) => way.map((team, j) => (i === j ? team + guest : team))
const chooseOf = (m, j) => (j === 0 || j === m ? 1 : chooseOf(m - 1, j - 1) + chooseOf(m - 1, j))
const TABLE = { type: 'grid', label: 'ways: teams down, guests across' }
const FEW = 5 // more lines than this are not drawn

export default {
  rank: 743,
  title: 'Ways to form k groups',
  known: ['Stirling numbers of the second kind', 'set partition'],
  also: ['partition a set into k subsets', 'k non-empty subsets', 'bell numbers', 'stirling numbers'],
  level: 'medium',
  tags: ['dynamic programming', 'counting', 'combinations', 'recursion'],
  topics: [],
  about: 'Guests with names form exactly k teams for a quiz night. In how many ways can they sit together? A look at the last guest is enough.',

  task: [
    'At a quiz night `guests` people want to form exactly `teams` teams. Everybody joins one team, and no team is empty. The size of a team does not matter.',
    'The teams have no name and no number. Only one thing counts: who sits with whom. In how many ways can the guests do this? The number soon gets long, so return only its last five digits, as a number: the remainder after dividing by 100,000.',
  ],
  call: {
    name: 'waysToTeamUp',
    takes: {
      guests: { type: 'int', label: 'Guests', min: 1, max: 1000, most: 6 },
      teams: { type: 'int', label: 'Teams', min: 1, max: 500, most: 6 },
    },
    gives: 'int',
  },
  examples: [
    { in: { guests: 4, teams: 2 }, out: 7, why: 'One guest sits alone and the others together: 4 ways. Or two and two: A with B, with C or with D, 3 ways.' },
    { in: { guests: 5, teams: 3 }, out: 25, why: 'Sizes 3, 1 and 1 give 10 ways, one for each three who sit together. Sizes 2, 2 and 1 give 15.' },
    { in: { guests: 5, teams: 4 }, out: 10, why: 'Exactly two guests share a team, and there are 10 such pairs.' },
    { in: { guests: 3, teams: 5 }, out: 0, why: 'Five teams need at least five guests.' },
  ],
  limits: [
    { is: '1 to 1,000 guests', so: 'Only 15 guests and 5 teams already have 210,766,920 ways. They can be counted, but not listed.' },
    { is: '1 to 500 teams', so: 'A table with a cell for each number of guests and each number of teams has 500,000 cells. That is little.' },
  ],
  hints: [
    'Three guests are seated already, and a fourth one comes in. Which choices does she have? Does it matter who sits where?',
    'Split all ways into two heaps: those in which the last guest sits alone, and those in which she has company.',
    'If she sits alone, how many teams have the others formed? And if she joined one of them, how many teams were there to choose from?',
  ],
  asks: {
    views: { teams: { type: 'grid', label: 'each line is a team' } },
    *steps({ guests: n, teams: k }) {
      const draw = (say, way, tone) => ({ say, teams: { rows: way.map((team) => range(0, 3).map((i) => team[i] ?? '')), tone: { [tone]: way.flatMap((team, r) => [...team].map((_, c) => [r, c])) } } })
      yield draw(`${n} guests, A, B, C and D, form ${k} teams. For example A with B, and C with D. That is one way.`, ['AB', 'CD'], 'good')
      yield draw('The teams may differ in size. A, B and D together and C alone is another way.', ['ABD', 'C'], 'good')
      yield draw('Teams have no number. C alone and the others together is the same way as before. It does not count again.', ['C', 'ABD'], 'bad')
      yield draw('B is missing here. Everybody has to sit somewhere, so this does not count.', ['A', 'CD'], 'bad')
      yield draw(`Here nobody sits in the second team. ${k} teams are asked for, so this does not count either.`, ['ABC', ''], 'bad')
      yield draw(`In all there are ${waysOf(n, k).length} ways. Only longer numbers than five digits are cut, so return ${waysOf(n, k).length}.`, ['AC', 'BD'], 'good')
    },
  },
  hidden: [
    { name: 'One guest, one team', in: { guests: 1, teams: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Everybody in one team', in: { guests: 6, teams: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Everybody alone', in: { guests: 6, teams: 6 }, breaks: 'Code that counts the teams as if they had numbers.', catches: ['Counts the teams as if they had numbers', 'Also counts ways with fewer teams'] },
    { name: 'One team too many', in: { guests: 4, teams: 5 }, breaks: 'Code that also counts ways with fewer teams.', catches: ['Also counts ways with fewer teams'] },
    { name: 'Two teams', in: { guests: 6, teams: 2 }, breaks: 'Code that lets the last guest join in one way only.', catches: ['Counts the teams as if they had numbers', 'Also counts ways with fewer teams', 'Lets the last guest join in one way only', 'Only looks at the sizes of the teams'] },
    { name: 'One pair, the others alone', in: { guests: 7, teams: 6 }, breaks: 'Code that only looks at the sizes of the teams.', catches: ['Counts the teams as if they had numbers', 'Also counts ways with fewer teams', 'Lets the last guest join in one way only', 'Only looks at the sizes of the teams'] },
    { name: 'Ten guests, five teams', in: { guests: 10, teams: 5 }, breaks: 'Code that lets the last guest join in one way only, or that only looks at the sizes of the teams.', catches: ['Counts the teams as if they had numbers', 'Also counts ways with fewer teams', 'Lets the last guest join in one way only', 'Only looks at the sizes of the teams'] },
    { name: 'The first count with six digits', in: { guests: 11, teams: 4 }, breaks: 'Code that counts the teams as if they had numbers, or that also counts ways with fewer teams.', catches: ['Counts the teams as if they had numbers', 'Also counts ways with fewer teams', 'Lets the last guest join in one way only', 'Only looks at the sizes of the teams'] },
    { name: 'Eleven guests, five teams', in: { guests: 11, teams: 5 }, breaks: 'Code that lets the last guest join in one way only, or that only looks at the sizes of the teams.', catches: ['Counts the teams as if they had numbers', 'Also counts ways with fewer teams', 'Lets the last guest join in one way only', 'Only looks at the sizes of the teams'] },
    { name: 'The first count with seven digits', in: { guests: 12, teams: 5 }, breaks: 'Code that counts the teams as if they had numbers, or that also counts ways with fewer teams.', catches: ['Counts the teams as if they had numbers', 'Also counts ways with fewer teams', 'Lets the last guest join in one way only', 'Only looks at the sizes of the teams'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Seat one guest after the other” and “Choose who sits with the last guest” run out of time here in some languages.', catches: ['seat-them-all', 'team-of-the-last-guest: python', 'Counts the teams as if they had numbers', 'Also counts ways with fewer teams', 'Lets the last guest join in one way only', 'Only looks at the sizes of the teams'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: '“Seat one guest after the other” and “Choose who sits with the last guest” run out of time here in some languages.', catches: ['seat-them-all', 'team-of-the-last-guest: python', 'Counts the teams as if they had numbers', 'Also counts ways with fewer teams', 'Lets the last guest join in one way only', 'Only looks at the sizes of the teams'], near: ['team-of-the-last-guest: js'] },
  ],
  random: (r, n) => (n ? { guests: n, teams: r.int(Math.ceil(n / 8), Math.ceil(n / 4)) } : { guests: r.int(1, 6), teams: r.int(1, 6) }),
  worst: (n) => ({ guests: n, teams: Math.ceil(n / 2) }),

  approaches: [
    {
      id: 'seat-them-all',
      name: 'Seat one guest after the other',
      time: 'O(kⁿ)', space: 'O(n)',
      cost: 'n is the number of guests, k the number of teams. Each guest has up to k teams to choose from. For 20 guests and 5 teams that is nearly a million times a million ways.',
      idea: [
        'The guests come in one after the other. Each one joins a team that is open already, or opens a new one if there are fewer than `teams` so far. Try every choice, and for each of them every choice of the next guest.',
        'When all are seated, look at the number of teams. If it is the right one, this is one more way.',
      ],
      right: 'A new team is always opened by the first of its guests who comes in. So the teams stand in one fixed order, and the same groups never turn up a second time in another order. Every way of sitting comes up exactly once, because each guest has exactly one choice that leads to it.',
      use: 'For up to about 12 guests, when you want to see the ways themselves, and to check the table.',
      views: { teams: { type: 'grid', label: 'each line is a team' }, found: { type: 'items', label: 'ways found so far' } },
      *steps({ guests: n, teams: k }) {
        const found = [], last = NAMES[n - 1]
        const draw = (at, say, way, tone, moved) => ({ at, say, vars: { found: found.length }, teams: { rows: range(0, k).map((r) => range(0, n).map((c) => way[r]?.[c] ?? '')), tone: { [tone]: way.flatMap((team, r) => [...team].flatMap((x, c) => (x === moved ? [] : [[r, c]]))), now: way.flatMap((team, r) => (team.includes(moved) ? [[r, team.indexOf(moved)]] : [])) } }, found: { cells: found.length > 12 ? [`${found.length - 11} more`, ...found.slice(-11)] : [...found], tone: { good: found.length && tone === 'good' ? [Math.min(found.length, 12) - 1] : [] } } })
        yield draw('open', n === 1 ? 'A comes in and opens a team.' : `A comes in and opens the first team. ${n > 2 ? 'Everybody after her' : 'B'} joins an open team or opens a new one, up to ${k}.`, ['A'], 'kept', 'A')
        function* seat(way, g) {
          if (g < n - 1) {
            for (let i = 0; i < way.length; i++) yield* seat(join(way, i, NAMES[g]), g + 1)
            if (way.length < k) yield* seat([...way, NAMES[g]], g + 1)
            return
          }
          for (let i = 0; i <= way.length && i < k; i++) {
            const opens = i === way.length, next = opens ? [...way, last] : join(way, i, last), fits = next.length === k
            if (fits) found.push(next.join(' '))
            yield draw([opens ? 'open' : 'join', 'done'], `${way.length > 1 ? `The teams are ${spoken(way)}` : `${way[0]} is one team`}. ${last} ${opens ? 'opens a new one' : `joins ${way[i]}`}. ${fits ? `${many(k, 'team')}: way ${found.length}.` : `Only ${many(next.length, 'team')}, so this does not count.`}`, next, fits ? 'good' : 'bad', last)
          }
        }
        if (n > 1) yield* seat(['A'], 1)
        else { if (k === 1) found.push('A'); yield draw('done', k === 1 ? 'Nobody else comes. 1 team, as asked: way 1.' : `Nobody else comes. Only 1 team, and ${k} are asked for.`, ['A'], k === 1 ? 'good' : 'bad') }
        yield draw('end', `Every choice was tried. ${found.length === 1 ? 'There is 1 way' : `There are ${found.length} ways`}.`, found.length ? found.at(-1).split(' ') : ['A'], found.length ? 'good' : 'gone')
        return found.length
      },
      code: {
        python: `
def ways_to_team_up(guests, teams):
    def seat(seated, open_teams):
        if seated == guests:
            return 1 if open_teams == teams else 0   #@ done
        count = 0
        for team in range(open_teams):
            count += seat(seated + 1, open_teams)    #@ join
        if open_teams < teams:
            count += seat(seated + 1, open_teams + 1)   #@ open
        return count

    return seat(0, 0) % 100_000                      #@ end
`,
        js: `
function waysToTeamUp(guests, teams) {
  function seat(seated, openTeams) {
    if (seated === guests) return openTeams === teams ? 1 : 0;   //@ done
    let count = 0;
    for (let team = 0; team < openTeams; team++) {
      count += seat(seated + 1, openTeams);          //@ join
    }
    if (openTeams < teams) {
      count += seat(seated + 1, openTeams + 1);      //@ open
    }
    return count;
  }

  return seat(0, 0) % 100000;                        //@ end
}
`,
        java: `
class Solution {
  static int waysToTeamUp(int guests, int teams) {
    return (int) (seat(0, 0, guests, teams) % 100000);   //@ end
  }

  static long seat(int seated, int openTeams, int guests, int teams) {
    if (seated == guests) return openTeams == teams ? 1 : 0;   //@ done
    long count = 0;
    for (int team = 0; team < openTeams; team++) {
      count += seat(seated + 1, openTeams, guests, teams);   //@ join
    }
    if (openTeams < teams) {
      count += seat(seated + 1, openTeams + 1, guests, teams);   //@ open
    }
    return count;
  }
}
`,
        cpp: `
long long seat(int seated, int openTeams, int guests, int teams) {
  if (seated == guests) return openTeams == teams ? 1 : 0;   //@ done
  long long count = 0;
  for (int team = 0; team < openTeams; team++) {
    count += seat(seated + 1, openTeams, guests, teams);   //@ join
  }
  if (openTeams < teams) {
    count += seat(seated + 1, openTeams + 1, guests, teams);   //@ open
  }
  return count;
}

int waysToTeamUp(int guests, int teams) {
  return seat(0, 0, guests, teams) % 100000;         //@ end
}
`,
      },
    },
    {
      id: 'team-of-the-last-guest',
      name: 'Choose who sits with the last guest',
      time: 'O(n² · k)', space: 'O(n²)',
      cost: 'n is the number of guests, k the number of teams. Each of the n · k cells adds up at most n products. For 1,000 guests and 500 teams these are about 250 million.',
      idea: [
        'Look at the team of the last guest. She sits alone, or with one of the others, or with two of them, and so on. First count in how many ways these companions can be chosen.',
        'Whoever is not with her has to form the other teams, one team less. That is the same question with fewer guests. So multiply the two numbers, and add up over all numbers of companions.',
        'How many ways there are to choose j people out of m is in the table `choose`. It is made with the same trick: either the last of the m people is chosen, or she is not.',
      ],
      right: 'The last guest sits in exactly one team, and this team has exactly one number of companions. So each way belongs to exactly one product. In a product every choice of companions goes with every way for the rest, because the two have no guest in common.',
      use: 'When the size of a team matters, for example at most four people in each: then leave out the terms with too many companions.',
      views: { table: TABLE, pick: { type: 'grid', label: 'the last guest and her company' } },
      *steps({ guests: n, teams: k }) {
        const ways = range(0, k + 1).map((t) => range(0, n + 1).map((g) => waysOf(g, t).length)), shown = ways.map((r) => r.map(() => ''))
        const table = (tone = {}) => ({ rows: shown, top: range(0, n + 1), left: range(0, k + 1), tone })
        const lines = (g, t, upTo = g) => range(0, n).map((j) => (j >= upTo || j >= g ? ['', '', ''] : [chooseOf(g - 1, j), ways[t - 1][g - 1 - j], chooseOf(g - 1, j) * ways[t - 1][g - 1 - j]]))
        const pick = (rows, tone = {}) => ({ rows, top: ['picks', 'others', 'ways'], left: range(0, n).map((j) => (j ? `+ ${j}` : 'alone')), tone })
        const last = NAMES[n - 1], blank = range(0, n).map(() => ['', '', ''])
        yield { at: 'pick', say: n === 1 ? 'A is the last guest, and there is nobody to choose from. She can only sit alone.' : n === 2 ? 'B is the last guest. She picks nobody or A as company: 1 way each.' : `${last} is the last guest. As company she can pick ${spoken([...range(0, n - 1).map((j) => j || 'none'), 'all'], 'or')} of the others: in ${spoken(range(0, n).map((j) => chooseOf(n - 1, j)))} ways.`, table: table(), pick: pick(blank.map((r, j) => [chooseOf(n - 1, j), '', '']), { now: range(0, n).map((j) => [j, 0]) }) }
        shown[0] = ways[0]
        yield { at: 'start', say: 'The table begins with no guest and no team. Nothing is left to decide: 1 way. Guests without any team are not allowed: 0.', table: table({ good: [[0, 0]] }), pick: pick(blank) }
        for (let t = 1; t <= k; t++) {
          shown[t] = ways[t].map((x, g) => (t === 1 && k > 1 ? x : g ? '' : 0))
          if (t === 1 && k > 1) { yield { at: ['with', 'keep'], say: 'One team: all sit with the last guest, and nobody is left. That is 1 way for every number of guests.', vars: { t }, table: table({ good: range(1, n + 1).map((g) => [1, g]) }), pick: pick(lines(n, 1), { good: [[n - 1, 2]] }) }; continue }
          for (let g = 1; g <= n; g++) {
            const parts = lines(g, t)
            if (g === n && t === k) for (let j = 0; j < g; j++) {
              const [picks, others] = parts[j], left = g - 1 - j
              const who = j === 0 ? `${last} sits alone.` : `${last} picks ${j < g - 1 ? `${j} of the ${g - 1} others` : j === 1 ? 'the one other' : `all ${j} others`}, ${many(picks, 'way')}.`
              yield { at: 'with', say: `${who} ${left ? `The other ${left === 1 ? 'one' : left} ${left === 1 ? 'has' : 'have'} to form ${many(t - 1, 'team')}, ${many(others, 'way')}.` : t > 1 ? `Nobody is left to form ${many(t - 1, 'more team')}, 0 ways.` : 'Nobody is left, and no team is missing, 1 way.'} ${picks} · ${others} = ${picks * others}.`, vars: { t }, table: table({ pair: [[t - 1, left]], now: [[t, g]] }), pick: pick(lines(g, t, j + 1), { now: [[j, 2]] }) }
            }
            shown[t][g] = ways[t][g]
            const sum = range(0, g).map((j) => parts[j][2])
            yield { at: g === n && t === k ? 'keep' : ['with', 'keep'], say: `${many(g, 'guest')}, ${many(t, 'team')}: ${sum.length > 1 ? `${sum.join(' + ')} = ` : ''}${ways[t][g]}.${g < t ? ' There are too few guests.' : ''}`, vars: { t }, table: table({ pair: range(0, g).map((m) => [t - 1, m]), good: [[t, g]] }), pick: pick(parts, { pair: range(0, g).map((j) => [j, 2]) }) }
          }
        }
        yield { at: 'end', say: `The last cell is the answer: ${many(ways[k][n], 'way')}.`, vars: { t: k }, table: table({ good: [[k, n]] }), pick: pick(lines(n, k)) }
        return ways[k][n]
      },
      code: {
        python: `
def ways_to_team_up(guests, teams):
    choose = []
    for m in range(guests):
        choose.append([1] * (m + 1))
        for j in range(1, m):
            choose[m][j] = (choose[m - 1][j - 1] + choose[m - 1][j]) % 100_000
    before = [1] + [0] * guests                      #@ start
    for t in range(1, teams + 1):
        now = [0] * (guests + 1)
        for g in range(1, guests + 1):
            count = 0
            for j, picks in enumerate(choose[g - 1]):   #@ pick
                count += picks * before[g - 1 - j]   #@ with
            now[g] = count % 100_000                 #@ keep
        before = now
    return before[guests]                            #@ end
`,
        js: `
function waysToTeamUp(guests, teams) {
  const choose = [];
  for (let m = 0; m < guests; m++) {
    choose.push(Array(m + 1).fill(1));
    for (let j = 1; j < m; j++) {
      choose[m][j] = (choose[m - 1][j - 1] + choose[m - 1][j]) % 100000;
    }
  }
  let before = Array(guests + 1).fill(0);
  before[0] = 1;                                     //@ start
  for (let t = 1; t <= teams; t++) {
    const now = Array(guests + 1).fill(0);
    for (let g = 1; g <= guests; g++) {
      const picks = choose[g - 1];                   //@ pick
      let count = 0;
      for (let j = 0; j < g; j++) {
        count += picks[j] * before[g - 1 - j];       //@ with
      }
      now[g] = count % 100000;                       //@ keep
    }
    before = now;
  }
  return before[guests];                             //@ end
}
`,
        java: `
class Solution {
  static int waysToTeamUp(int guests, int teams) {
    long[][] choose = new long[guests][guests];
    for (int m = 0; m < guests; m++) {
      choose[m][0] = 1;
      for (int j = 1; j <= m; j++) {
        choose[m][j] = (choose[m - 1][j - 1] + choose[m - 1][j]) % 100000;
      }
    }
    long[] before = new long[guests + 1];
    before[0] = 1;                                   //@ start
    for (int t = 1; t <= teams; t++) {
      long[] now = new long[guests + 1];
      for (int g = 1; g <= guests; g++) {
        long[] picks = choose[g - 1];                //@ pick
        long count = 0;
        for (int j = 0; j < g; j++) {
          count += picks[j] * before[g - 1 - j];     //@ with
        }
        now[g] = count % 100000;                     //@ keep
      }
      before = now;
    }
    return (int) before[guests];                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysToTeamUp(int guests, int teams) {
  vector<vector<long long>> choose(guests, vector<long long>(guests, 0));
  for (int m = 0; m < guests; m++) {
    choose[m][0] = 1;
    for (int j = 1; j <= m; j++) {
      choose[m][j] = (choose[m - 1][j - 1] + choose[m - 1][j]) % 100000;
    }
  }
  vector<long long> before(guests + 1, 0);
  before[0] = 1;                                     //@ start
  for (int t = 1; t <= teams; t++) {
    vector<long long> now(guests + 1, 0);
    for (int g = 1; g <= guests; g++) {
      const vector<long long>& picks = choose[g - 1];   //@ pick
      long long count = 0;
      for (int j = 0; j < g; j++) {
        count += picks[j] * before[g - 1 - j];       //@ with
      }
      now[g] = count % 100000;                       //@ keep
    }
    before = now;
  }
  return before[guests];                             //@ end
}
`,
      },
    },
    {
      id: 'alone-or-not',
      name: 'Only ask whether the last guest sits alone',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'n is the number of guests, k the number of teams. Each cell takes one product and one sum. For 1,000 guests and 500 teams these are half a million cells.',
      idea: [
        'Send the last guest out for a moment. The others are seated already. Now she comes back in, and she has only two kinds of choices.',
        'She may join a team. Then the others had formed all k teams already, and each of the k teams is a new way. How large the teams are and who sits in them does not matter.',
        'Or she sits alone. Then the others had formed k - 1 teams, and there is one way for her. So the number for n guests in k teams is k times the number for one guest less, plus the number for one guest and one team less.',
      ],
      right: 'Take any way and send the last guest out. If she had company, k teams are left, and if she sat alone, k - 1. So each way comes from exactly one smaller way. And every smaller way with k teams leads to k different new ones, because the last guest has other company each time. Nothing is missing, and nothing comes twice.',
      use: 'For the plain count. The same question about the last one, alone or in company, solves many tasks about groups. In the drawing you see the whole table, the code keeps one column of it.',
      views: { seats: { type: 'grid', label: 'each line: how the others sit' }, table: TABLE },
      *steps({ guests: n, teams: k }) {
        const ways = range(0, k + 1).map((t) => range(0, n + 1).map((g) => waysOf(g, t).length)), shown = ways.map((r) => r.map(() => ''))
        const wide = Math.max(1, Math.min(k, n)), last = NAMES[n - 1]
        const table = (tone = {}) => ({ rows: shown, top: range(0, n + 1), left: range(0, k + 1), tone })
        // The lines for guest g and t teams: first those where she joins, then those where she opens the last team
        const seats = (g, t, joins, opens) => {
          const all = [...waysOf(g - 1, t).map((way) => [way, true]), ...waysOf(g - 1, t - 1).map((way) => [way, false])].slice(0, FEW)
          const rows = all.map(([way, full]) => range(0, wide).map((i) => way[i] ?? (!full && opens && i === t - 1 ? NAMES[g - 1] : '')))
          return { rows: rows.length ? rows : [Array(wide).fill('')], tone: { good: all.flatMap(([way, full], r) => (full ? (joins ? way.map((_, i) => [r, i]) : []) : opens ? [[r, t - 1]] : [])), gone: all.flatMap(([way, full], r) => (!full && opens ? way.map((_, i) => [r, i]) : [])) } }
        }
        const j = n > 1 ? ways[k][n - 1] : 0, a = ways[k - 1][n - 1], drawn = j + a > FEW ? ` The first ${FEW} lines are drawn.` : ''
        const others = NAMES.slice(0, n - 1), here = others.length > 1 ? spoken([...others]) : others
        if (j && a) {
          yield { at: [], say: `${last} is the last guest. Send her out for a moment. ${here} are seated already, and each line shows one way.${drawn}`, table: table(), seats: seats(n, k, false, false) }
          yield { at: [], say: `${last} comes back. Where the others have ${many(k, 'team')} already, she can join ${k === 1 ? 'it' : k === 2 ? 'either one' : 'any of them'}, green. ${many(j, 'line')}, ${many(k, 'choice')} each: ${j * k}.`, table: table(), seats: seats(n, k, true, false) }
          yield { at: [], say: `Where they have only ${many(k - 1, 'team')}, ${last} has to open the last one alone: ${a}. Every green place is one way, ${j * k} + ${a} = ${ways[k][n]}.`, table: table(), seats: seats(n, k, true, true) }
          yield { at: [], say: `So we only need two numbers for ${many(n - 1, 'guest')}: with ${many(k, 'team')} and with ${many(k - 1, 'team')}. A table brings them, guest by guest.`, table: table({ now: [[k, n]], pair: [[k, n - 1], [k - 1, n - 1]] }), seats: seats(n, k, true, true) }
        }
        for (let t = 0; t <= k; t++) shown[t][0] = ways[t][0]
        yield { at: 'start', say: 'The table begins with nobody. No guest, no team, nothing left to decide: 1 way. Without a guest no team can be filled: 0.', table: table({ good: [[0, 0]] }), seats: { rows: [Array(wide).fill('')] } }
        for (let g = 1; g <= n; g++) {
          shown[0][g] = 0
          for (let t = 1; t <= k; t++) {
            const x = ways[t][g - 1], y = ways[t - 1][g - 1], guest = NAMES[g - 1]
            shown[t][g] = ways[t][g]
            if (g < t) { if (t === g + 1) for (let q = t; q <= k; q++) shown[q][g] = 0; if (t < k) continue }
            const say = g < t ? `${many(g, 'guest')} cannot fill ${k > g + 1 ? 'more teams than that' : many(t, 'team')}: 0.` : g === 1 ? 'A opens the first team. That is 1 way.' : t === 1 ? `${guest} can only join the one team: 1 way.` : `${guest} and ${t} teams. Joining: ${t} · ${x} = ${t * x}. Alone: ${y}. Together ${ways[t][g]}.`
            yield { at: ['join', 'alone', 'keep'], say, vars: { g, t }, table: table({ pair: [[t, g - 1], [t - 1, g - 1]], good: [[t, g]] }), ...(g >= t && { seats: seats(g, t, true, true) }) }
          }
        }
        yield { at: 'end', say: `The last cell is the answer: ${many(ways[k][n], 'way')}. Nobody had to list them.`, vars: { g: n, t: k }, table: table({ good: [[k, n]] }) }
        return ways[k][n]
      },
      code: {
        python: `
def ways_to_team_up(guests, teams):
    before = [1] + [0] * teams                       #@ start
    for g in range(1, guests + 1):
        now = [0] * (teams + 1)
        for t in range(1, teams + 1):
            joins = t * before[t]                    #@ join
            alone = before[t - 1]                    #@ alone
            now[t] = (joins + alone) % 100_000       #@ keep
        before = now
    return before[teams]                             #@ end
`,
        js: `
function waysToTeamUp(guests, teams) {
  let before = Array(teams + 1).fill(0);
  before[0] = 1;                                     //@ start
  for (let g = 1; g <= guests; g++) {
    const now = Array(teams + 1).fill(0);
    for (let t = 1; t <= teams; t++) {
      const joins = t * before[t];                   //@ join
      const alone = before[t - 1];                   //@ alone
      now[t] = (joins + alone) % 100000;             //@ keep
    }
    before = now;
  }
  return before[teams];                              //@ end
}
`,
        java: `
class Solution {
  static int waysToTeamUp(int guests, int teams) {
    int[] before = new int[teams + 1];
    before[0] = 1;                                   //@ start
    for (int g = 1; g <= guests; g++) {
      int[] now = new int[teams + 1];
      for (int t = 1; t <= teams; t++) {
        int joins = t * before[t];                   //@ join
        int alone = before[t - 1];                   //@ alone
        now[t] = (joins + alone) % 100000;           //@ keep
      }
      before = now;
    }
    return before[teams];                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysToTeamUp(int guests, int teams) {
  vector<int> before(teams + 1, 0);
  before[0] = 1;                                     //@ start
  for (int g = 1; g <= guests; g++) {
    vector<int> now(teams + 1, 0);
    for (int t = 1; t <= teams; t++) {
      int joins = t * before[t];                     //@ join
      int alone = before[t - 1];                     //@ alone
      now[t] = (joins + alone) % 100000;             //@ keep
    }
    before = now;
  }
  return before[teams];                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the teams as if they had numbers',
      js: `
function waysToTeamUp(guests, teams) {
  let before = Array(teams + 1).fill(0);
  before[0] = 1;
  for (let g = 1; g <= guests; g++) {
    before = before.map((x, t) => (t ? t * (x + before[t - 1]) % 100000 : 0));
  }
  return before[teams];
}
`,
    },
    {
      name: 'Also counts ways with fewer teams',
      js: `
function waysToTeamUp(guests, teams) {
  let before = Array(teams + 1).fill(0);
  before[0] = 1;
  for (let g = 1; g <= guests; g++) {
    before = before.map((x, t) => (t ? (t * x + before[t - 1]) % 100000 : 0));
  }
  return before.reduce((a, b) => a + b, 0) % 100000;
}
`,
    },
    {
      name: 'Lets the last guest join in one way only',
      js: `
function waysToTeamUp(guests, teams) {
  let before = Array(teams + 1).fill(0);
  before[0] = 1;
  for (let g = 1; g <= guests; g++) {
    before = before.map((x, t) => (t ? (x + before[t - 1]) % 100000 : 0));
  }
  return before[teams];
}
`,
    },
    {
      name: 'Only looks at the sizes of the teams',
      js: `
function waysToTeamUp(guests, teams) {
  const ways = Array.from({ length: teams + 1 }, () => Array(guests + 1).fill(0));
  ways[0][0] = 1;
  for (let t = 1; t <= teams; t++) {
    for (let g = t; g <= guests; g++) ways[t][g] = (ways[t - 1][g - 1] + ways[t][g - t]) % 100000;
  }
  return ways[teams][guests];
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving the teams numbers', text: 'If A may sit in team 1 or in team 2, each way is counted once for every order of the teams. Two guests in two teams give 2 that way, but there is only one way: each sits alone.', wrong: 'Counts the teams as if they had numbers', shows: { guests: 2, teams: 2 } },
    { title: 'Forgetting to multiply', text: 'With k teams open the last guest has k choices, not one. She sits with other people each time. The number for the others has to be taken k times.', wrong: 'Lets the last guest join in one way only', shows: { guests: 3, teams: 2 } },
    { title: 'Reading “exactly” as “at most”', text: 'A row of the table for all numbers of teams must not be added up at the end. Three guests have 3 ways with two teams. The way with everybody together has one team and does not belong to them.', wrong: 'Also counts ways with fewer teams', shows: { guests: 3, teams: 2 } },
    { title: 'Treating the guests as equal', text: 'If only the sizes count, three guests in two teams have a single way: 2 and 1. But it matters who sits alone, so there are 3.', wrong: 'Only looks at the sizes of the teams', shows: { guests: 3, teams: 2 } },
  ],
  questions: [
    { q: 'How is that different from rows of equal chairs?', a: 'With equal things only the sizes of the groups count. Ten chairs can be put into five rows in 7 ways. Ten guests have names, and they form five teams in 42,525 ways. So a rule for equal things never fits people, and the other way round.' },
    { q: 'What if the teams do have names?', a: 'Then each way counts once for every order of the names: twice for two teams, 3 · 2 · 1 = 6 times for three, and so on. For four guests in two teams with names that is 7 · 2 = 14.' },
    { q: 'What if any number of teams is fine?', a: 'Add up the row for all numbers of teams. Four guests have 1 + 7 + 6 + 1 = 15 ways. These totals are called Bell numbers: 1, 2, 5, 15, 52, 203.' },
    { q: 'Is there a short formula?', a: 'For two teams, yes: 2 to the power of n - 1, minus 1. Everybody but A decides whether to sit with A, and only the case that all of them do is wrong. For k teams there is a sum with k terms of changing sign, which has to be divided by 1 · 2 · … · k at the end. With the last five digits alone you cannot do that.' },
    { q: 'For how many teams are there the most ways?', a: 'For 10 guests it is 5 teams, half as many. But that does not go on: for 20 guests it is 8, for 50 guests 16 and for 100 guests only 28.' },
    { q: 'Why may the remainder be taken in every step?', a: 'The last five digits of a sum or a product depend only on the last five digits of its parts. So the numbers stay small, and the result is the same as if you cut it off at the very end.' },
  ],
  related: ['ways-to-split-n-into-parts', 'all-groups-of-k-numbers', 'choose-k-of-n-with-a-remainder', 'row-of-the-number-triangle'],
}
