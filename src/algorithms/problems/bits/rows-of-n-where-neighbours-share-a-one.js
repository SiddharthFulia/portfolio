const MOD = 1000000007
const range = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const ones = (x) => [...x.toString(2)].filter((c) => c === '1').length
const comma = (n) => n.toLocaleString('en-US')
const times = (a, b) => Number((BigInt(a) * BigInt(b)) % BigInt(MOD))
const choose = (n, k) => (k < 0 || k > n ? 0 : range(k).reduce((c, i) => (c * (n - i)) / (i + 1), 1))
// How many teams of t people share somebody with a given team of s people
const followers = (people) => range(people + 1).map((s) => range(people + 1).map((t) => choose(people, t) - choose(people - s, t)))
const count = (n, word) => `${comma(n)} ${word}${n === 1 ? '' : 's'}`

export default {
  rank: 27012,
  title: 'Somebody has to know where the key is',
  known: ['Matrix exponentiation'],
  also: ['rows of n where neighbours share a one', 'count arrays where neighbouring elements have a nonzero and', 'matrix power over the number of ones', 'sequences with a common bit'],
  level: 'hard',
  sections: ['dp-sequences', 'number-theory'],
  parts: { bits: 'and-or', 'dp-sequences': 'first-tables', 'number-theory': 'combinatorics' },
  tags: ['matrix', 'bit tricks', 'dynamic programming', 'remainders', 'combinations'],
  topics: [],
  about: 'Teams of volunteers look after a hut, and from week to week somebody stays. Count the plans for a quadrillion weeks.',

  task: [
    'A club with a number of `people` looks after a hut in the mountains. Each week a team is up there. Any selection of the people may be a team, from nobody at all up to the whole club.',
    'Only the team of the week before knows where the key is hidden. So from one week to the next, at least one person has to stay. In other words, two teams that follow each other must have somebody in common.',
    'Return how many different plans there are for the given number of `weeks`. Two plans are different if the team is not the same in at least one week. The number gets huge, so return its remainder when divided by 1,000,000,007.',
  ],
  call: {
    name: 'hutPlans',
    takes: {
      people: { type: 'int', label: 'People in the club', min: 1, max: 20, most: 4 },
      weeks: { type: 'long', label: 'Weeks', min: 1, max: 1000000000000000, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { people: 3, weeks: 3 }, out: 205, why: 'For two weeks there are 37 plans. For the third week it depends on who is up there: a single person leaves fewer choices than a team of three.' },
    { in: { people: 2, weeks: 4 }, out: 41, why: 'With Ann and Bob the team is Ann, Bob, or both. Only Ann after Bob and Bob after Ann are not allowed.' },
    { in: { people: 4, weeks: 1 }, out: 16, why: 'A single week has no neighbours. Each of the 16 selections is fine, and also the empty one.' },
  ],
  limits: [
    { is: '1 to 20 people', so: 'Up to 1,048,576 teams. A list with one entry for each is possible, a table with one for each pair of teams is not.' },
    { is: '1 to 1,000,000,000,000,000 weeks', so: 'One step for each week is too many. The number does not fit into 32 bits, and in JavaScript `&` and `>>` would cut it.' },
    { is: 'The remainder is below 1,000,000,007', met: () => true, so: 'The product of two remainders still fits into 64 bits, but not exactly into a number of JavaScript.' },
  ],
  hints: [
    'How many plans begin with a certain team? That depends only on how many plans for one week less begin with a team that may follow.',
    'Does it matter who is in the team, or only how many they are? Count, for a team of s people, how many teams of t people have nobody in common with it.',
    'Now one week is one multiplication with a small table. The table for two weeks is this table times itself, the one for four weeks is that one times itself, and so on.',
  ],
  asks: {
    views: { plan: { type: 'grid', label: 'who is up there in which week' } },
    *steps({ people, weeks }) {
      const names = range(people).map((i) => 'ABCDEFGHIJKLMNOPQRST'[i])
      const draw = (say, teams, tone = {}) => ({ say, plan: { rows: teams.map((team) => names.map((c) => (team.includes(c) ? c : ''))), top: names, left: teams.map((_, i) => `week ${i + 1}`), tone } })
      yield draw('Three people and three weeks. A team can be anyone: here A, then A and B, then B alone.', ['A', 'AB', 'B'], { now: [[0, 0], [1, 0], [1, 1], [2, 1]] })
      yield draw('A stays for week 2, and B stays for week 3. So this plan is allowed.', ['A', 'AB', 'B'], { good: [[0, 0], [1, 0]], pair: [[1, 1], [2, 1]] })
      yield draw('Here nobody of week 1 is there in week 2. They would not find the key.', ['A', 'BC', 'B'], { bad: [[0, 0], [1, 1], [1, 2]] })
      yield draw('The same team every week is fine, it has somebody in common with itself.', ['C', 'C', 'C'], { good: [[0, 2], [1, 2], [2, 2]] })
      yield draw(`An empty week is not, when there are others around it. In all there are ${comma(205)} plans.`, ['AB', '', 'AB'], { bad: [[1, 0], [1, 1], [1, 2]] })
    },
  },
  hidden: [
    { name: 'One person, one week', in: { people: 1, weeks: 1 }, breaks: 'Forgetting the empty team. In a single week nobody has to hand over anything, so there are two plans.', catches: ['Never allows the empty team'] },
    { name: 'One person, many weeks', in: { people: 1, weeks: 60 }, breaks: 'Going on with the empty team after the first week. The only plan is that the same person stays all the time.', catches: ['Lets everybody follow everybody'] },
    { name: 'Just two weeks', in: { people: 4, weeks: 2 }, breaks: 'Being off by one. From the first week to the second there is one change, not two.', catches: ['Makes one change too many'] },
    { name: 'Five people, 40 weeks', in: { people: 5, weeks: 40 }, breaks: 'Taking the remainder too late, or not for every product. The numbers leave the exact range after a few weeks.', catches: ['Loses digits in the products', 'Counts each size of a team once'] },
    { name: 'Weeks are a power of two', in: { people: 3, weeks: 33 }, breaks: 'Leaving out the last jump. There are 32 changes, in base two a one and five zeros.', catches: ['Makes one change too many', 'Counts each size of a team once'] },
    { name: 'Six people, twelve weeks', in: { people: 6, weeks: 12 }, breaks: 'Asking for teams that have nobody in common. That is the opposite, and for six people the two are far apart.', catches: ['Counts the teams that share nobody', 'Lets everybody follow everybody'] },
    { name: 'The whole club, a thousand weeks', size: 20, make: (r, n) => ({ people: Math.min(20, n), weeks: 1000 }), breaks: 'Comparing each team with each other one. With twenty people that is a trillion pairs for every single week.', catches: ['every-team-every-week', 'Counts each size of a team once'] },
    { name: 'Beyond 32 bits', size: 4294967297, make: (r, n) => ({ people: 4, weeks: n }), breaks: 'Cutting the number of weeks to 32 bits. 4,294,967,296 changes become none at all.', catches: ['Cuts the weeks to 32 bits', 'every-team-every-week', 'only-the-size-counts'] },
    { name: 'Largest size, three people', size: 1000000000000000, make: (r, n) => ({ people: 3, weeks: n }), breaks: 'Going from week to week. Even with the smallest table a quadrillion weeks take months.', catches: ['every-team-every-week', 'only-the-size-counts', 'Cuts the weeks to 32 bits'] },
    { name: 'Largest size, the whole club', size: 1000000000000000, make: (r, n) => ({ people: 20, weeks: n }), breaks: 'A table with one row for each team. For twenty people it has a trillion entries, and only the sizes make it small.', catches: ['every-team-every-week', 'only-the-size-counts', 'Loses digits in the products'] },
    { name: 'Largest size, by chance', size: 1000000000000000, make: (r, n) => ({ people: r.int(12, 19), weeks: n - r.int(0, Math.min(1000000, n - 1)) }), breaks: 'Any pattern that is right only for round numbers. Here jumps of all lengths have to be put together.', catches: ['every-team-every-week', 'only-the-size-counts', 'Makes one change too many'] },
  ],
  random: (r) => ({ people: r.int(1, 4), weeks: r.int(1, r.pick([3, 8, 8])) }),

  approaches: [
    {
      id: 'every-team-every-week',
      name: 'Week by week, every team',
      time: 'O(w · 4ᵖ)', space: 'O(2ᵖ)', growth: false,
      cost: 'w is the number of weeks and p the number of people. In each week each of the 2ᵖ teams is compared with each other one. For 20 people that are a trillion comparisons a week.',
      idea: [
        'Write a team as a number: person 0 counts 1, person 1 counts 2, person 2 counts 4. Two teams have somebody in common exactly when `team & old` is not 0.',
        'For each team keep the number of plans that end with it. After the first week that is 1 for each team, also for the empty one.',
        'For the next week add up, for each team, the plans of all teams that share somebody with it. At the end add up all teams.',
      ],
      right: 'Cut the last week off a plan, and what remains is a plan for one week less that ends with some team. This team has to share somebody with the last one, and nothing else is asked of it. So each plan is counted exactly once, at its last but one team. The empty team shares nobody, so it falls out by itself from the second week on.',
      use: 'For a handful of people and weeks, and to check the faster ways.',
      views: { plans: { type: 'grid', look: 'table', label: 'plans that end with this team' } },
      *steps({ people, weeks }) {
        const teams = 1 << people, name = (x) => x.toString(2).padStart(people, '0'), shown = range(Math.min(teams, 16)), columns = []
        const draw = (at, say, tone = {}, vars = {}) => {
          const first = Math.max(0, columns.length - 5), seen = range(Math.min(weeks, 5)).map((i) => columns[first + i] ?? [])
          return { at, say, vars, plans: { rows: shown.map((x) => seen.map((c) => c[x] ?? '')), top: seen.map((_, i) => `w${first + i + 1}`), left: shown.map(name), tone } }
        }
        let plans = Array(teams).fill(1)
        columns.push(plans)
        yield draw('begin', `${count(people, 'person').replace('persons', 'people')} can form ${teams} teams, here as numbers in base two. After one week there is one plan for each of them.`)
        for (let week = 2; week <= weeks; week++) {
          const after = range(teams).map((team) => range(teams).reduce((sum, old) => (team & old ? sum + plans[old] : sum), 0))
          columns.push([])
          const col = Math.min(4, columns.length - 1)
          if (week === 2 && teams <= 8) {
            for (const team of range(teams)) {
              const from = range(teams).filter((old) => team & old)
              columns[1][team] = after[team]
              yield draw('follow', team ? `${name(team)} can come after ${from.length} teams that share a one with it. So ${count(after[team], 'plan')} of two weeks end with it.` : `${name(0)} is the empty team. It shares a one with nobody, so no plan for two weeks ends with it.`, { now: from.map((old) => [old, 0]), good: [[team, col]] }, { week })
            }
          }
          plans = after.map((x) => x % MOD)
          columns[columns.length - 1] = plans
          yield draw('week', week === 2 && teams <= 8 ? `Week 2 is done. Together ${comma(plans.reduce((a, b) => a + b, 0) % MOD)} plans.` : `Week ${week} in the same way: for each team add up the numbers of all teams that share a one with it.`, { good: shown.map((x) => [x, col]) }, { week })
        }
        const total = plans.reduce((a, b) => a + b, 0) % MOD
        yield draw('end', `Add up the last column: ${comma(total)}.`, { good: shown.map((x) => [x, Math.min(4, columns.length - 1)]) })
        return total
      },
      code: {
        python: `
def hut_plans(people, weeks):
    teams = 1 << people
    plans = [1] * teams                          #@ begin
    for week in range(2, weeks + 1):
        after = [0] * teams
        for team in range(teams):
            for old in range(teams):
                if team & old:
                    after[team] += plans[old]    #@ follow
        plans = [x % 1000000007 for x in after]  #@ week
    return sum(plans) % 1000000007               #@ end
`,
        js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007, teams = 1 << people;
  let plans = new Array(teams).fill(1);          //@ begin
  for (let week = 2; week <= weeks; week++) {
    const after = new Array(teams).fill(0);
    for (let team = 0; team < teams; team++) {
      for (let old = 0; old < teams; old++) {
        if (team & old) after[team] += plans[old];  //@ follow
      }
    }
    plans = after.map((x) => x % MOD);           //@ week
  }
  return plans.reduce((a, b) => a + b, 0) % MOD;  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int hutPlans(int people, long weeks) {
    final long MOD = 1000000007;
    int teams = 1 << people;
    long[] plans = new long[teams];
    Arrays.fill(plans, 1);                       //@ begin
    for (long week = 2; week <= weeks; week++) {
      long[] after = new long[teams];
      for (int team = 0; team < teams; team++) {
        for (int old = 0; old < teams; old++) {
          if ((team & old) != 0) after[team] += plans[old];  //@ follow
        }
        after[team] %= MOD;                      //@ week
      }
      plans = after;                             //@ week
    }
    long total = 0;
    for (long x : plans) total += x;             //@ end
    return (int) (total % MOD);                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int hutPlans(int people, long long weeks) {
  const long long MOD = 1000000007;
  const int teams = 1 << people;
  vector<long long> plans(teams, 1);             //@ begin
  for (long long week = 2; week <= weeks; week++) {
    vector<long long> after(teams, 0);
    for (int team = 0; team < teams; team++) {
      for (int old = 0; old < teams; old++) {
        if (team & old) after[team] += plans[old];  //@ follow
      }
      after[team] %= MOD;                        //@ week
    }
    plans = after;                               //@ week
  }
  long long total = 0;
  for (long long x : plans) total += x;          //@ end
  return total % MOD;                            //@ end
}
`,
      },
    },
    {
      id: 'only-the-size-counts',
      name: 'Only the size of a team counts',
      time: 'O(w · p²)', space: 'O(p²)', growth: false,
      cost: 'There are only p + 1 sizes, so a week costs at most 441 multiplications and no longer a trillion. A thousand weeks are nothing, but a quadrillion are still too many.',
      idea: [
        'By symmetry, two teams of the same size have the same number of plans. Rename the people, and one becomes the other. So instead of a million teams keep only the sizes 0 to p.',
        'For a team of s people, count the teams of t people that may come next. In all there are “t out of p”. Those without anybody in common are chosen from the other p − s people, “t out of p − s”. The difference is the number of teams that fit.',
        'These numbers form a small table. In each week the new number for size s is the sum over all sizes t: the number of fitting teams times their plans. At the end, size s counts as often as there are teams of this size.',
      ],
      right: 'All teams of size t have the same number of plans, so instead of adding them one by one, multiply it by how many of them fit. How many fit depends only on s and t, because outside of a team of s people there are always p − s others. For s = 0 the difference is 0 everywhere, so the empty team drops out after the first week without a rule of its own.',
      use: 'Whenever a rule depends only on how many, not on which. That makes a small table out of an endless one, and then it is worth to think about many steps.',
      views: { follow: { type: 'grid', look: 'table', label: 'size now, size next: teams that fit' }, plans: { type: 'grid', look: 'table', label: 'plans that begin with one such team' } },
      *steps({ people, weeks }) {
        const sizes = range(people + 1), follow = followers(people), columns = []
        const draw = (at, say, vars = {}, table = {}, tone = {}) => {
          const first = Math.max(0, columns.length - 5), seen = range(Math.min(weeks, 5)).map((i) => columns[first + i] ?? [])
          return { at, say, vars, follow: { rows: follow, top: sizes.map(String), left: sizes.map(String), tone: table }, plans: { rows: sizes.map((s) => seen.map((c) => c[s] ?? '')), top: seen.map((_, i) => `${first + i + 1} wk`), left: sizes.map(String), tone } }
        }
        const one = Math.min(1, people), two = Math.min(2, people)
        yield draw('table', `After a team of ${one}, how many teams of ${two} fit? In all there are ${choose(people, two)}, and ${choose(people - one, two)} of them without this person. That leaves ${follow[one][two]}.`, {}, { now: [[one, two]] })
        let plans = sizes.map(() => 1)
        columns.push(plans)
        yield draw('begin', 'For a single week there is one plan for each team, no matter how large it is.', {}, {}, { now: sizes.map((s) => [s, 0]) })
        for (let week = 2; week <= weeks; week++) {
          const old = plans
          plans = sizes.map((s) => sizes.reduce((sum, t) => sum + follow[s][t] * old[t], 0) % MOD)
          columns.push([])
          const col = Math.min(4, columns.length - 1)
          if (week <= 3 && people <= 4) {
            for (const s of sizes.slice(1)) {
              columns.at(-1)[0] = 0
              columns.at(-1)[s] = plans[s]
              yield draw('week', `Size ${s}: ${sizes.slice(1).map((t) => `${follow[s][t]} · ${old[t]}`).join(' + ')} = ${plans[s]} plans for ${week} weeks.`, { week }, { now: sizes.slice(1).map((t) => [s, t]) }, { now: sizes.slice(1).map((t) => [t, col - 1]), good: [[s, col]] })
            }
          } else {
            columns[columns.length - 1] = plans
            yield draw('week', `${week} weeks: each row of the table times the column before.`, { week }, {}, { now: sizes.map((s) => [s, col - 1]), good: sizes.map((s) => [s, col]) })
          }
          columns[columns.length - 1] = plans
        }
        const total = sizes.reduce((sum, s) => sum + choose(people, s) * plans[s], 0) % MOD, parts = sizes.filter((s) => plans[s]).map((s) => `${choose(people, s)} · ${plans[s]}`)
        yield draw('end', `Each size counts as often as there are teams of it${parts.join(' + ').length < 70 ? `: ${parts.join(' + ')} = ${comma(total)}` : `. The remainder is ${comma(total)}`}.`, {}, {}, { good: sizes.map((s) => [s, Math.min(4, columns.length - 1)]) })
        return total
      },
      code: {
        python: `
from math import comb


def hut_plans(people, weeks):
    MOD, sizes = 1000000007, range(people + 1)
    follow = [[comb(people, t) - comb(people - s, t) for t in sizes]  #@ table
              for s in sizes]                    #@ table
    plans = [1 for s in sizes]                   #@ begin
    for week in range(2, weeks + 1):
        plans = [sum(follow[s][t] * plans[t] for t in sizes) % MOD  #@ week
                 for s in sizes]                 #@ week
    return sum(comb(people, s) * plans[s] for s in sizes) % MOD  #@ end
`,
        js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007, size = people + 1;
  const comb = Array.from({ length: size }, () => new Array(size).fill(0));
  for (let n = 0; n < size; n++) {
    comb[n][0] = 1;
    for (let k = 1; k <= n; k++) comb[n][k] = comb[n - 1][k - 1] + comb[n - 1][k];
  }
  const all = comb[people];
  const follow = comb.map((_, s) => all.map((x, t) => x - comb[people - s][t]));  //@ table
  let plans = new Array(size).fill(1);           //@ begin
  for (let week = 2; week <= weeks; week++) {
    const old = plans;
    plans = follow.map((row) => row.reduce((sum, x, t) => sum + x * old[t], 0) % MOD);  //@ week
  }
  return all.reduce((sum, x, s) => sum + x * plans[s], 0) % MOD;  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int hutPlans(int people, long weeks) {
    final long MOD = 1000000007;
    int size = people + 1;
    long[][] comb = new long[size][size], follow = new long[size][size];
    for (int n = 0; n < size; n++) {
      comb[n][0] = 1;
      for (int k = 1; k <= n; k++) comb[n][k] = comb[n - 1][k - 1] + comb[n - 1][k];
    }
    for (int s = 0; s < size; s++)
      for (int t = 0; t < size; t++)
        follow[s][t] = comb[people][t] - comb[people - s][t];  //@ table
    long[] plans = new long[size];
    Arrays.fill(plans, 1);                       //@ begin
    for (long week = 2; week <= weeks; week++) {
      long[] after = new long[size];
      for (int s = 0; s < size; s++) {
        for (int t = 0; t < size; t++) after[s] += follow[s][t] * plans[t];  //@ week
        after[s] %= MOD;                         //@ week
      }
      plans = after;                             //@ week
    }
    long total = 0;
    for (int s = 0; s < size; s++) total += comb[people][s] * plans[s];  //@ end
    return (int) (total % MOD);                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int hutPlans(int people, long long weeks) {
  const long long MOD = 1000000007;
  const int size = people + 1;
  vector<vector<long long>> comb(size, vector<long long>(size, 0)), follow = comb;
  for (int n = 0; n < size; n++) {
    comb[n][0] = 1;
    for (int k = 1; k <= n; k++) comb[n][k] = comb[n - 1][k - 1] + comb[n - 1][k];
  }
  for (int s = 0; s < size; s++)
    for (int t = 0; t < size; t++)
      follow[s][t] = comb[people][t] - comb[people - s][t];  //@ table
  vector<long long> plans(size, 1);              //@ begin
  for (long long week = 2; week <= weeks; week++) {
    vector<long long> after(size, 0);
    for (int s = 0; s < size; s++) {
      for (int t = 0; t < size; t++) after[s] += follow[s][t] * plans[t];  //@ week
      after[s] %= MOD;                           //@ week
    }
    plans = after;                               //@ week
  }
  long long total = 0;
  for (int s = 0; s < size; s++) total += comb[people][s] * plans[s];  //@ end
  return total % MOD;                            //@ end
}
`,
      },
    },
    {
      id: 'jumps-of-1-2-4-weeks',
      name: 'Jump 1, 2, 4, 8 weeks at once',
      time: 'O(p³ · log w)', space: 'O(p²)', growth: false,
      cost: 'A quadrillion has 50 places in base two. For each of them the table is multiplied by itself once, with 21 · 21 · 21 steps, so in all there are fewer than half a million multiplications.',
      idea: [
        'The small table says what one week does. If you multiply it by itself, you get a table that says what two weeks do. That one times itself is four weeks, then eight, and so on.',
        'There are w − 1 changes from week to week. Write this number in base two and use exactly the jumps whose place has a one. For 13 changes these are 1, 4 and 8.',
        'Multiply the table only with the list of plans when a jump is used. Table times table is needed just once for each place, for the next jump.',
      ],
      right: 'An entry of the table for a weeks tells in how many ways one gets from size s to size t in a weeks. Any way of a + b weeks has one size after a weeks, so the sum over it of both parts is exactly the product of the tables. That makes each doubled table right. Each jump is used once at most, and together they are w − 1 weeks long. The order of the jumps does not matter, because they are all powers of the same table.',
      use: 'The one to write down when the number of steps is huge and the rule is always the same.',
      views: { bits: { type: 'row', label: 'changes of week, in base two', index: false }, jump: { type: 'grid', look: 'table', label: 'what the present jump does' }, plans: { type: 'row', label: 'plans for each size of the first team' } },
      *steps({ people, weeks }) {
        const sizes = range(people + 1), digits = [...(weeks - 1).toString(2)]
        let jump = followers(people), plans = sizes.map(() => 1), left = weeks - 1, done = 0
        const draw = (at, say, k, table = {}, tone = {}, vars = { left }) => ({ at, say, vars, bits: { cells: digits, tone: k === null ? {} : { now: [digits.length - 1 - k], gone: range(k).map((i) => digits.length - 1 - i) } }, jump: { rows: jump, top: sizes.map(String), left: sizes.map(String), tone: table }, plans: { cells: plans, tone } })
        yield draw('begin', `${count(weeks, 'week')}, so there ${weeks === 2 ? 'is' : 'are'} ${count(weeks - 1, 'change')}. The table does one change, and for a single week every size has one plan.`, null)
        for (let k = 0; left > 0; k++) {
          const length = 2 ** k
          if (left % 2) {
            const old = plans
            plans = sizes.map((s) => sizes.reduce((sum, t) => (sum + times(jump[s][t], old[t])) % MOD, 0))
            done += length
            yield draw('use', `The place worth ${comma(length)} is 1. Each row of the table times the list: these are the plans for ${count(done + 1, 'week')}.`, k, { now: sizes.flatMap((s) => sizes.map((t) => [s, t])) }, { good: sizes })
          } else yield draw('ask', `The place worth ${comma(length)} is 0, so this jump is not used.`, k)
          left = Math.floor(left / 2)
          const now = jump
          jump = sizes.map((s) => sizes.map((t) => sizes.reduce((sum, m) => (sum + times(now[s][m], now[m][t])) % MOD, 0)))
          if (left) yield draw('double', `The table times itself does ${comma(2 * length)} changes at once.`, k + 1, { good: sizes.flatMap((s) => sizes.map((t) => [s, t])) })
        }
        const total = sizes.reduce((sum, s) => sum + choose(people, s) * plans[s], 0) % MOD, parts = sizes.filter((s) => plans[s]).map((s) => `${choose(people, s)} · ${plans[s]}`)
        yield draw('end', `Every size as often as there are teams of it${parts.join(' + ').length < 70 ? `: ${parts.join(' + ')} = ${comma(total)}` : `. The remainder is ${comma(total)}`}.`, null, {}, { good: sizes })
        return total
      },
      code: {
        python: `
from math import comb


def hut_plans(people, weeks):
    MOD, sizes = 1000000007, range(people + 1)
    jump = [[comb(people, t) - comb(people - s, t) for t in sizes]  #@ begin
            for s in sizes]                      #@ begin
    plans, left = [1 for s in sizes], weeks - 1  #@ begin
    while left > 0:
        if left % 2 == 1:                        #@ ask
            plans = [sum(jump[s][t] * plans[t] for t in sizes) % MOD  #@ use
                     for s in sizes]             #@ use
        left //= 2                               #@ double
        jump = [[sum(jump[s][m] * jump[m][t] for m in sizes) % MOD  #@ double
                 for t in sizes] for s in sizes]  #@ double
    return sum(comb(people, s) * plans[s] for s in sizes) % MOD  #@ end
`,
        js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007, size = people + 1;
  const times = (a, b) => (((a * (b >>> 15)) % MOD) * 32768 + a * (b & 32767)) % MOD;
  const comb = Array.from({ length: size }, () => new Array(size).fill(0));
  for (let n = 0; n < size; n++) {
    comb[n][0] = 1;
    for (let k = 1; k <= n; k++) comb[n][k] = comb[n - 1][k - 1] + comb[n - 1][k];
  }
  const all = comb[people];
  let jump = comb.map((_, s) => all.map((x, t) => x - comb[people - s][t]));  //@ begin
  let plans = new Array(size).fill(1), left = weeks - 1;  //@ begin
  while (left > 0) {
    const now = jump, old = plans;
    if (left % 2 === 1) {                        //@ ask
      plans = now.map((row) =>                   //@ use
        row.reduce((sum, x, t) => (sum + times(x, old[t])) % MOD, 0));  //@ use
    }
    left = Math.floor(left / 2);                 //@ double
    jump = now.map((row) => row.map((_, t) =>    //@ double
      row.reduce((sum, x, m) => (sum + times(x, now[m][t])) % MOD, 0)));  //@ double
  }
  return all.reduce((sum, x, s) => sum + x * plans[s], 0) % MOD;  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int hutPlans(int people, long weeks) {
    final long MOD = 1000000007;
    int size = people + 1;
    long[][] comb = new long[size][size], jump = new long[size][size];
    for (int n = 0; n < size; n++) {
      comb[n][0] = 1;
      for (int k = 1; k <= n; k++) comb[n][k] = comb[n - 1][k - 1] + comb[n - 1][k];
    }
    for (int s = 0; s < size; s++)
      for (int t = 0; t < size; t++)
        jump[s][t] = comb[people][t] - comb[people - s][t];  //@ begin
    long[] plans = new long[size];
    Arrays.fill(plans, 1);                       //@ begin
    for (long left = weeks - 1; left > 0; left /= 2) {
      long[] after = new long[size];
      long[][] twice = new long[size][size];
      for (int s = 0; s < size; s++) {
        for (int t = 0; t < size; t++) {
          after[s] = (after[s] + jump[s][t] * plans[t]) % MOD;  //@ use
          for (int m = 0; m < size; m++)
            twice[s][t] = (twice[s][t] + jump[s][m] * jump[m][t]) % MOD;  //@ double
        }
      }
      if (left % 2 == 1) plans = after;          //@ ask
      jump = twice;                              //@ double
    }
    long total = 0;
    for (int s = 0; s < size; s++) total += comb[people][s] * plans[s];  //@ end
    return (int) (total % MOD);                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int hutPlans(int people, long long weeks) {
  const long long MOD = 1000000007;
  const int size = people + 1;
  vector<vector<long long>> comb(size, vector<long long>(size, 0)), jump = comb;
  for (int n = 0; n < size; n++) {
    comb[n][0] = 1;
    for (int k = 1; k <= n; k++) comb[n][k] = comb[n - 1][k - 1] + comb[n - 1][k];
  }
  for (int s = 0; s < size; s++)
    for (int t = 0; t < size; t++)
      jump[s][t] = comb[people][t] - comb[people - s][t];  //@ begin
  vector<long long> plans(size, 1);              //@ begin
  for (long long left = weeks - 1; left > 0; left /= 2) {
    vector<long long> after(size, 0);
    vector<vector<long long>> twice(size, after);
    for (int s = 0; s < size; s++) {
      for (int t = 0; t < size; t++) {
        after[s] = (after[s] + jump[s][t] * plans[t]) % MOD;  //@ use
        for (int m = 0; m < size; m++)
          twice[s][t] = (twice[s][t] + jump[s][m] * jump[m][t]) % MOD;  //@ double
      }
    }
    if (left % 2 == 1) plans = after;            //@ ask
    jump = twice;                                //@ double
  }
  long long total = 0;
  for (int s = 0; s < size; s++) total += comb[people][s] * plans[s];  //@ end
  return total % MOD;                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the teams that share nobody',
      js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007n, size = people + 1;
  const comb = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return k > n ? 0 : c; };
  const sizes = Array.from({ length: size }, (_, i) => i);
  let jump = sizes.map((s) => sizes.map((t) => BigInt(comb(people - s, t))));
  let plans = sizes.map(() => 1n);
  for (let left = weeks - 1; left > 0; left = Math.floor(left / 2)) {
    const now = jump, old = plans;
    if (left % 2) plans = now.map((row) => row.reduce((sum, x, t) => (sum + x * old[t]) % MOD, 0n));
    jump = now.map((row) => sizes.map((t) => row.reduce((sum, x, m) => (sum + x * now[m][t]) % MOD, 0n)));
  }
  return Number(sizes.reduce((sum, s) => sum + BigInt(comb(people, s)) * plans[s], 0n) % MOD);
}
`,
    },
    {
      name: 'Lets everybody follow everybody',
      js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007n;
  let result = 1n, base = BigInt(2 ** people);
  for (let left = BigInt(weeks); left > 0n; left >>= 1n) {
    if (left & 1n) result = (result * base) % MOD;
    base = (base * base) % MOD;
  }
  return Number(result);
}
`,
    },
    {
      name: 'Counts each size of a team once',
      js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007n, size = people + 1;
  const comb = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return k > n ? 0 : c; };
  const sizes = Array.from({ length: size }, (_, i) => i);
  let jump = sizes.map((s) => sizes.map((t) => BigInt(comb(people, t) - comb(people - s, t))));
  let plans = sizes.map(() => 1n);
  for (let left = weeks - 1; left > 0; left = Math.floor(left / 2)) {
    const now = jump, old = plans;
    if (left % 2) plans = now.map((row) => row.reduce((sum, x, t) => (sum + x * old[t]) % MOD, 0n));
    jump = now.map((row) => sizes.map((t) => row.reduce((sum, x, m) => (sum + x * now[m][t]) % MOD, 0n)));
  }
  return Number(plans.reduce((a, b) => a + b, 0n) % MOD);
}
`,
    },
    {
      name: 'Makes one change too many',
      js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007n, size = people + 1;
  const comb = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return k > n ? 0 : c; };
  const sizes = Array.from({ length: size }, (_, i) => i);
  let jump = sizes.map((s) => sizes.map((t) => BigInt(comb(people, t) - comb(people - s, t))));
  let plans = sizes.map(() => 1n);
  for (let left = weeks; left > 0; left = Math.floor(left / 2)) {
    const now = jump, old = plans;
    if (left % 2) plans = now.map((row) => row.reduce((sum, x, t) => (sum + x * old[t]) % MOD, 0n));
    jump = now.map((row) => sizes.map((t) => row.reduce((sum, x, m) => (sum + x * now[m][t]) % MOD, 0n)));
  }
  return Number(sizes.reduce((sum, s) => sum + BigInt(comb(people, s)) * plans[s], 0n) % MOD);
}
`,
    },
    {
      name: 'Never allows the empty team',
      js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007n, size = people + 1;
  const comb = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return k > n ? 0 : c; };
  const sizes = Array.from({ length: size }, (_, i) => i);
  let jump = sizes.map((s) => sizes.map((t) => BigInt(comb(people, t) - comb(people - s, t))));
  let plans = sizes.map((s) => (s ? 1n : 0n));
  for (let left = weeks - 1; left > 0; left = Math.floor(left / 2)) {
    const now = jump, old = plans;
    if (left % 2) plans = now.map((row) => row.reduce((sum, x, t) => (sum + x * old[t]) % MOD, 0n));
    jump = now.map((row) => sizes.map((t) => row.reduce((sum, x, m) => (sum + x * now[m][t]) % MOD, 0n)));
  }
  return Number(sizes.reduce((sum, s) => sum + BigInt(comb(people, s)) * plans[s], 0n) % MOD);
}
`,
    },
    {
      name: 'Loses digits in the products',
      js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007, size = people + 1;
  const comb = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return k > n ? 0 : c; };
  const sizes = Array.from({ length: size }, (_, i) => i);
  let jump = sizes.map((s) => sizes.map((t) => comb(people, t) - comb(people - s, t)));
  let plans = sizes.map(() => 1);
  for (let left = weeks - 1; left > 0; left = Math.floor(left / 2)) {
    const now = jump, old = plans;
    if (left % 2) plans = now.map((row) => row.reduce((sum, x, t) => (sum + x * old[t]) % MOD, 0));
    jump = now.map((row) => sizes.map((t) => row.reduce((sum, x, m) => (sum + x * now[m][t]) % MOD, 0)));
  }
  return sizes.reduce((sum, s) => sum + comb(people, s) * plans[s], 0) % MOD;
}
`,
    },
    {
      name: 'Cuts the weeks to 32 bits',
      js: `
function hutPlans(people, weeks) {
  const MOD = 1000000007n, size = people + 1;
  const comb = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return k > n ? 0 : c; };
  const sizes = Array.from({ length: size }, (_, i) => i);
  let jump = sizes.map((s) => sizes.map((t) => BigInt(comb(people, t) - comb(people - s, t))));
  let plans = sizes.map(() => 1n);
  for (let left = weeks - 1; left !== 0; left >>>= 1) {
    const now = jump, old = plans;
    if (left & 1) plans = now.map((row) => row.reduce((sum, x, t) => (sum + x * old[t]) % MOD, 0n));
    jump = now.map((row) => sizes.map((t) => row.reduce((sum, x, m) => (sum + x * now[m][t]) % MOD, 0n)));
  }
  return Number(sizes.reduce((sum, s) => sum + BigInt(comb(people, s)) * plans[s], 0n) % MOD);
}
`,
    },
  ],
  mistakes: [
    { title: 'A table for all pairs of teams', text: 'To raise a table with one row for each team to a power is the right idea with the wrong table. For 20 people it has 2⁴⁰ entries. First look for states that behave alike: here only the size of the team counts.' },
    { title: 'Weeks and changes', text: 'Between w weeks there are w − 1 changes. With one week nothing is multiplied at all, and the answer is the number of all teams.', wrong: 'Makes one change too many', shows: { people: 2, weeks: 1 } },
    { title: 'Forgetting how many teams have one size', text: 'The list says how many plans begin with one certain team of this size. There are “s out of p” such teams, so multiply by that before you add up.', wrong: 'Counts each size of a team once', shows: { people: 3, weeks: 2 } },
    { title: 'Counting the wrong side', text: '“t out of p − s” is the number of teams that have nobody in common with the present one. These are the ones that may not follow. Take them away from all teams of this size.', wrong: 'Counts the teams that share nobody', shows: { people: 3, weeks: 2 } },
    { title: 'Products above 9 · 10¹⁵', text: 'Two remainders near a billion have a product near 10¹⁸. Java and C++ hold that in 64 bits, but a number of JavaScript loses the last digits. Split one factor into two parts, or use `BigInt`.' },
  ],
  questions: [
    { q: 'Why may the jumps be used in any order?', a: 'They are all powers of one table, and it makes no difference whether you make four weeks first and then one, or the other way round. With tables of different kinds the order would matter.' },
    { q: 'Could the table be even smaller?', a: 'Yes, a little. From the second week on the empty team is out, so the sizes 1 to p are enough if you treat a single week on its own. That saves one row and one column, and costs a special case.' },
    { q: 'How would it work if at least two people had to stay?', a: 'The same way, only with another table. Teams of t people that share exactly one person with a team of s are s times “t − 1 out of p − s”. Take these away as well.' },
    { q: 'Is there a way without table times table?', a: 'The numbers for 1, 2, 3 and more weeks follow a fixed rule that uses only the last p + 1 of them. With such a rule the jump needs about p² steps and not p³. For 21 rows it is not worth the trouble.' },
  ],
  related: ['a-very-long-staircase', 'count-selections-by-their-and', 'two-numbers-that-do-not-share-a-one', 'longest-stretch-without-shared-bits'],
}
