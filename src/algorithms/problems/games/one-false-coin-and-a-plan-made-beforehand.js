const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const mostCoins = (k) => (3 ** k - 3) / 2
const leastWeighings = (n) => { let k = 1; while (mostCoins(k) < n) k++; return k }
// The row of a coin as digits, one for each weighing: 0 stays on the table, 1 left, 2 right
const digits = (x, k) => x.toString(3).padStart(k, '0')
const turned = (row, t) => [...row].map((d) => (Number(d) + t) % 3).join('')
const mirrored = (row) => [...row].map((d) => (3 - Number(d)) % 3).join('')
const letters = (row) => [...row].map((d) => '-LR'[d]).join('')
const planOf = (rows, k) => upTo(rows.length ? k : 0).map((w) => rows.map((r) => '-LR'[r[w]]).join(''))
const SPECIAL = [[], ['001', '012', '102', '221'], ['012', '102', '220', '111', '221']]
// The rows of all coins in groups: first the special ones, then three by three
function groupsOf(n, k) {
  if (n < 3 || n > mostCoins(k)) return []
  const long = (t) => t + t[2].repeat(k - 3), out = n % 3 ? [SPECIAL[n % 3].map(long)] : [], used = n % 3 ? [long('001'), long('012')] : []
  for (let x = 1, have = out.flat().length; have < n; x++) { const row = digits(x, k); if (x.toString(3)[0] === '1' && !used.includes(row)) { out.push([0, 1, 2].map((t) => turned(row, t))); have += 3 } }
  return out
}
// Plays the plan through: does every case, each coin too heavy or too light, have results of its own?
function holds(plan, n, k) {
  if (!Array.isArray(plan) || !plan.length || plan.length > k) return false
  for (const t of plan) { if (typeof t !== 'string' || t.length !== n || /[^LR-]/.test(t) || t.split('L').length !== t.split('R').length) return false }
  const level = '-'.repeat(plan.length), seen = new Set()
  for (let i = 0; i < n; i++) {
    const heavy = plan.map((t) => t[i]).join(''), light = [...heavy].map((c) => (c === 'L' ? 'R' : c === 'R' ? 'L' : c)).join('')
    if (heavy === level || seen.has(heavy) || seen.has(light)) return false
    seen.add(heavy); seen.add(light)
  }
  return true
}
const PLAN = { type: 'grid', look: 'table', label: 'down: weighings, across: coins' }
// The plan as a picture, one column for each coin that has a row
const picture = (rows, k, tone = {}, room = 1) => { const wide = Math.max(rows.length, room); return { rows: upTo(k).map((w) => upTo(wide).map((i) => (rows[i] ? (rows[i][w] === '0' ? '-' : '-LR'[rows[i][w]]) : ''))), top: upTo(wide).map(String), left: upTo(k).map((w) => `${w + 1}`), tone: Object.fromEntries(Object.entries(tone).map(([t, all]) => [t, all.filter((i) => i < wide).flatMap((i) => upTo(k).map((w) => [w, i]))])) } }

export default {
  rank: 23060,
  title: 'One false coin and a plan made beforehand',
  known: ['twelve coins puzzle', 'counterfeit coin problem', 'problem of the pennies'],
  also: ['balance puzzle', 'odd ball', 'static weighing', 'non adaptive weighing design', 'dyson coin weighing'],
  level: 'very hard',
  sections: ['numbers', 'number-theory'],
  parts: { games: 'chase-find-connect' },
  tags: ['game theory', 'maths', 'digit by digit'],
  topics: [],
  about: 'One coin is too light or too heavy, and all weighings have to be planned before the first one. Find a plan that always names the coin.',

  task: [
    'One of your coins is false: it is a little **lighter or heavier** than the others, which all weigh the same. Nobody knows which coin it is, or whether it is too light or too heavy. Scales with two pans show which side is heavier, or that both are equal, but not by how much.',
    'You may weigh at most `weighings` times, and you have to write down **the whole plan before the first weighing**. So no weighing can depend on the results before it. From all results together it must always be clear which coin is false **and** whether it is too light or too heavy.',
    'Return the plan as a list with one text for each weighing. A text has one letter for each coin, from coin 0 on: `L` for the left pan, `R` for the right pan, `-` for the table. In each weighing both pans must hold the same number of coins. If there are several plans, any of them is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'weighingPlan',
    takes: {
      coins: { type: 'int', label: 'Number of coins', min: 1, max: 10000, most: 10 },
      weighings: { type: 'int', label: 'Weighings allowed', min: 1, max: 9, most: 5 },
    },
    gives: 'string[]',
  },
  examples: [
    { in: { coins: 7, weighings: 3 }, out: ['--LR-LR', '-L-RLR-', 'LRRL-LR'], why: 'If coin 3 is too heavy, the right side goes down twice and then the left one. If it is too light, it is the other way round. The 14 cases all give different results.' },
    { in: { coins: 3, weighings: 2 }, out: ['-LR', 'LR-'], why: 'If only the first weighing is level, coin 0 is false. If only the second one is, it is coin 2. Otherwise it is coin 1. The side that goes down tells whether it is too heavy or too light.' },
    { in: { coins: 4, weighings: 2 }, out: [], why: 'There are 8 cases, and two weighings have 9 possible results. Without equal numbers in the pans it would just work. But then all 8 results are needed, and in each weighing 3 coins lie on the pans, which cannot be halved.' },
  ],
  limits: [
    { is: '1 to 10,000 coins', so: 'The plan has up to 90,000 letters. To write them down is all the work there should be.' },
    { is: '1 to 9 weighings', so: 'Nine weighings have 19,683 possible results. So every coin can have results of its own, but to try which coins get which takes forever.' },
  ],
  same: (got, want, { coins, weighings }) => (want.length ? holds(got, coins, weighings) : Array.isArray(got) && got.length === 0),
  hints: [
    'Look at the plan from the side of one coin. It has a letter in each weighing, and these letters in a row are exactly what the scales show if the coin is too heavy. What do they show if it is too light?',
    'So the rows of two coins must not be equal, and not mirrored either, with L and R changed. And a coin with only `-` is never found. How many coins can there be at most?',
    'Now the pans. Take a row and turn every letter one step further: - becomes L, L becomes R, R becomes -. Do it twice. What do the three rows have in each weighing? Then only the coins that are left over need a thought of their own.',
  ],
  asks: {
    views: { plan: PLAN },
    *steps({ coins, weighings }) {
      const rows = groupsOf(coins, weighings).flat(), show = (say, tone = {}) => ({ say, plan: picture(rows, weighings, tone) }), cells = (say, tone) => ({ say, plan: { ...picture(rows, weighings), tone } })
      yield { say: 'Seven coins, and one of them is false. Before the first weighing the plan for all three has to be ready.', plan: picture([], weighings, {}, coins) }
      yield cells('In the first weighing coins 2 and 5 lie on the left, 3 and 6 on the right. Both pans hold two coins.', { now: [[0, 2], [0, 5]], pair: [[0, 3], [0, 6]] })
      yield show('Say coin 3 is too heavy. Then the right side goes down, again the right one, then the left one.', { now: [3] })
      yield show('If coin 3 is too light, the other side goes down each time: left, left, right. No other coin can do that.', { pair: [3] })
      yield cells('Coin 4 lies on the scales only once. If only the second weighing is not level, it must be this one.', { now: [[1, 4]], gone: [[0, 4], [2, 4]] })
      yield show('Seven coins, too heavy or too light, make 14 cases. Each has results of its own, so the plan is right.', { good: upTo(coins) })
    },
  },
  hidden: [
    { name: 'One coin alone', in: { coins: 1, weighings: 1 }, breaks: 'Saying that a single coin needs no plan. It must be the false one, but nobody can say whether it is too light or too heavy.', catches: ['Promises one coin too many'] },
    { name: 'Two coins', in: { coins: 2, weighings: 4 }, breaks: 'Trusting in many weighings. One coin against the other always shows the same, and nobody knows which of them is right.', catches: ['Leaves the rest on the table'] },
    { name: 'One weighing', in: { coins: 3, weighings: 1 }, breaks: 'Planning more weighings than allowed. One weighing has three results, and three coins make six cases.', catches: ['Does not look how many weighings are allowed'] },
    { name: 'Five coins', in: { coins: 5, weighings: 3 }, breaks: 'Treating the coins in groups of three only. Two are left over, and they cannot both stay on the table.', catches: ['Leaves the rest on the table', 'Knows only multiples of three'] },
    { name: 'Nine coins', in: { coins: 9, weighings: 3 }, breaks: 'Two coins with mirrored rows. If one of them is too heavy, it looks just as if the other one were too light.', catches: ['Gives two coins mirrored rows'] },
    { name: 'Eleven coins', in: { coins: 11, weighings: 3 }, breaks: 'Forgetting that the pans need equal numbers. Almost all rows are in use here, so there is little choice.', catches: ['Forgets to level the pans', 'Knows only multiples of three'] },
    { name: 'More weighings than needed', in: { coins: 8, weighings: 4 }, breaks: 'A plan that fits only for the largest number of coins. With few coins most rows stay free.', catches: ['Leaves the rest on the table', 'Knows only multiples of three'] },
    { name: 'The most coins for four weighings', size: 39, make: (r, n) => ({ coins: n, weighings: leastWeighings(n) }), want: ({ coins: n, weighings: k }) => planOf(groupsOf(n, k).flat(), k), breaks: 'Giving up one coin too early. With four weighings 39 coins are possible, and no more.', catches: ['Gives up at the largest number'] },
    { name: 'One coin too many for four weighings', size: 40, make: (r, n) => ({ coins: n, weighings: leastWeighings(n) - 1 }), want: () => [], breaks: 'Counting only the results. 80 cases and 81 results seem to fit, but then 27 coins would have to lie on the pans in each weighing.', catches: ['give-rows-one-by-one', 'Promises one coin too many', 'Does not look how many weighings are allowed'] },
    { name: 'The most coins for five weighings', size: 120, make: (r, n) => ({ coins: n, weighings: leastWeighings(n) }), want: ({ coins: n, weighings: k }) => planOf(groupsOf(n, k).flat(), k), breaks: 'Two coins with the same results. All pairs of mirrored results but one are in use here.', catches: ['give-rows-one-by-one', 'Gives up at the largest number', 'Forgets to level the pans'] },
    { name: 'Two coins below the most', size: 9838, make: (r, n) => ({ coins: n, weighings: leastWeighings(n) }), want: ({ coins: n, weighings: k }) => planOf(groupsOf(n, k).flat(), k), breaks: 'Special rows that lie in more than two groups of three. Then too few whole groups are left for the other coins.', catches: ['give-rows-one-by-one', 'Leaves the rest on the table', 'Knows only multiples of three'] },
    { name: 'One coin below the most', size: 9839, make: (r, n) => ({ coins: n, weighings: leastWeighings(n) }), want: ({ coins: n, weighings: k }) => planOf(groupsOf(n, k).flat(), k), breaks: 'Special rows that lie in more than two groups of three. Five coins are left over here, and one whole group less.', catches: ['give-rows-one-by-one', 'Leaves the rest on the table', 'Knows only multiples of three'] },
    { name: 'The most coins for nine weighings', size: 9840, make: 'worst', want: ({ coins: n, weighings: k }) => planOf(groupsOf(n, k).flat(), k), breaks: 'Trying rows one after the other. There are 9,841 pairs of rows, and the one that has to stay free must be the right one.', catches: ['give-rows-one-by-one', 'Gives up at the largest number'] },
    { name: 'Ten thousand coins', size: 10000, make: (r, n) => ({ coins: n, weighings: Math.min(9, leastWeighings(n)) }), want: ({ coins: n, weighings: k }) => planOf(groupsOf(n, k).flat(), k), breaks: 'Using a tenth weighing. Nine are not enough for 10,000 coins, so the answer is an empty list.', catches: ['Does not look how many weighings are allowed'] },
  ],
  random: (r, n) => (n ? { coins: n, weighings: Math.min(9, leastWeighings(n) + r.int(0, 1)) } : r.chance(0.3) ? { coins: r.int(3, 10), weighings: 4 } : r.chance(0.8) ? { coins: r.int(3, 10), weighings: 3 } : { coins: r.int(1, 10), weighings: r.int(1, 2) }),
  worst: (n) => ({ coins: Math.min(9840, n), weighings: leastWeighings(Math.min(9840, n)) }),

  approaches: [
    {
      id: 'give-rows-one-by-one',
      name: 'Give the coins rows, one after the other',
      time: 'O(k · 3ᴿ)', space: 'O(R · k)', growth: false,
      cost: 'k is the number of weighings, and R = (3ᵏ - 1) / 2 is the number of rows if mirrored ones count as one. In the worst case each row is left out, taken as it is or taken mirrored. Three weighings are quick, four can take for ever.',
      idea: [
        'Every coin needs a **row**: its letters in all weighings. If the coin is too heavy, the results are its row. If it is too light, they are the mirrored row. So all rows and all mirrored rows must be different, and the row without any weighing is forbidden.',
        'Write down one of each pair of mirrored rows. Then go through the coins. Each one takes a row that comes later in the list than the last one, as it is or mirrored. Keep count of how far each weighing is **out of level**.',
        'If more coins are missing on a pan than coins are left, or fewer rows than coins are left, go back. When all coins have a row and all weighings are level, the plan is finished.',
      ],
      right: 'The order of the coins does not matter, so it is enough to take rows in the order of the list. Each set of rows with every choice of mirroring is tried, except for those that can no longer become level. So a plan is found if there is one.',
      use: 'For three weighings, and to find the special rows that the second way needs.',
      views: { plan: PLAN },
      *steps({ coins, weighings: k }) {
        const list = upTo(3 ** k).filter((x) => x && x.toString(3)[0] === '1').map((x) => digits(x, k)), taken = [], events = [], level = (rows) => upTo(k).map((w) => rows.reduce((s, r) => s + (r[w] === '1' ? 1 : r[w] === '2' ? -1 : 0), 0))
        let tries = 0
        const give = (i) => {
          const left = coins - taken.length, out = level(taken), rows = [...taken]
          if (!left) { const ok = out.every((s) => !s); if (!ok) events.push(['full', rows, out]); return ok }
          if (list.length - i < left || out.some((s) => Math.abs(s) > left)) { events.push(['hopeless', rows, out, list.length - i < left]); return false }
          for (let j = i; j < list.length; j++) for (const row of [list[j], mirrored(list[j])]) {
            taken.push(row); tries++
            events.push(['take', [...taken], level(taken)])
            if (give(j + 1)) return true
            taken.pop()
            events.push(['back', [...taken], level(taken)])
          }
          return false
        }
        const ok = give(0), tell = (out) => `The weighings are out by ${sayAll(out.map(Math.abs))}`
        yield { at: 'list', say: `There are ${list.length} rows for ${k === 1 ? 'one weighing' : `${k} weighings`}, if a row and its mirror image count as one. ${list.length < coins ? `That is too few for ${coins} coins.` : 'Each coin takes one of them.'}`, vars: { coins }, plan: picture([], k, {}, Math.min(coins, 10)) }
        for (const [what, rows, out, few] of events.slice(0, 11)) {
          const last = rows.length - 1, say = what === 'take' ? `Coin ${last} gets ${letters(rows[last])}. ${tell(out)}.` : what === 'full' ? `All coins have a row, but the pans are not level. ${tell(out)}.` : what === 'hopeless' ? (few ? 'Fewer rows than coins are left. Go back.' : `${tell(out)}, but only ${coins - rows.length === 1 ? 'one coin is' : `${coins - rows.length} coins are`} left. Go back.`) : `Take the row of coin ${rows.length} away again and try the next one.`
          yield { at: what, say, vars: { coins }, plan: picture(rows, k, what === 'take' ? { now: [last] } : what === 'back' ? {} : { bad: upTo(rows.length) }, Math.min(coins, 10)) }
        }
        if (!ok) { yield { at: 'none', say: `After ${tries.toLocaleString('en-US')} tries nothing is left. There is no plan, so return an empty list.`, vars: { coins }, plan: picture([], k, {}, Math.min(coins, 10)) }; return [] }
        yield { at: ['full', 'plan'], say: `After ${tries.toLocaleString('en-US')} tries all coins have rows, and every weighing is level. Read the plan line by line.`, vars: { coins }, plan: picture(taken, k, { good: upTo(coins) }) }
        return planOf(taken, k)
      },
      code: {
        python: `
def weighing_plan(coins, weighings):
    rows = []                            # 1 left, -1 right, 0 on the table
    for x in range(1, 3 ** weighings):
        row = [(x // 3 ** w + 1) % 3 - 1 for w in range(weighings - 1, -1, -1)]
        if next((d for d in row if d), 0) == 1:
            rows.append(row)                         #@ list
    out = [0] * weighings                # how far each weighing is out of level
    taken = []

    def give(i):
        left = coins - len(taken)
        if left == 0:
            return not any(out)                      #@ full
        if len(rows) - i < left or max(map(abs, out)) > left:
            return False                             #@ hopeless
        for j in range(i, len(rows)):
            for side in (1, -1):
                row = [side * d for d in rows[j]]
                taken.append(row)                    #@ take
                for w, d in enumerate(row):
                    out[w] += d
                if give(j + 1):
                    return True
                taken.pop()                          #@ back
                for w, d in enumerate(row):
                    out[w] -= d
        return False

    if not give(0):
        return []                                    #@ none
    return [''.join('-LR'[row[w]] for row in taken) for w in range(weighings)]   #@ plan
`,
        js: `
function weighingPlan(coins, weighings) {
  const rows = [];   // 1 left, -1 right, 0 on the table
  for (let x = 1; x < 3 ** weighings; x++) {
    const row = [];
    for (let w = weighings - 1; w >= 0; w--) {
      row.push(((Math.floor(x / 3 ** w) + 1) % 3) - 1);
    }
    if (row.find((d) => d !== 0) === 1) rows.push(row);   //@ list
  }
  const out = new Array(weighings).fill(0);   // how far each weighing is out of level
  const taken = [];
  function give(i) {
    const left = coins - taken.length;
    if (left === 0) return out.every((s) => s === 0);   //@ full
    if (rows.length - i < left || out.some((s) => Math.abs(s) > left)) {
      return false;                                  //@ hopeless
    }
    for (let j = i; j < rows.length; j++) {
      for (const side of [1, -1]) {
        const row = rows[j].map((d) => side * d);
        taken.push(row);                             //@ take
        row.forEach((d, w) => { out[w] += d; });
        if (give(j + 1)) return true;
        taken.pop();                                 //@ back
        row.forEach((d, w) => { out[w] -= d; });
      }
    }
    return false;
  }
  if (!give(0)) return [];                           //@ none
  const letter = (d) => (d === 1 ? 'L' : d === -1 ? 'R' : '-');
  return out.map((_, w) => taken.map((row) => letter(row[w])).join(''));   //@ plan
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int coins;
  static List<int[]> rows, taken;   // 1 left, -1 right, 0 on the table
  static int[] out;                 // how far each weighing is out of level

  static boolean hopeless(int i, int left) {
    if (rows.size() - i < left) return true;
    for (int s : out) if (Math.abs(s) > left) return true;
    return false;
  }

  static boolean level() {
    for (int s : out) if (s != 0) return false;
    return true;
  }

  static boolean give(int i) {
    int left = coins - taken.size();
    if (left == 0) return level();                   //@ full
    if (hopeless(i, left)) return false;             //@ hopeless
    for (int j = i; j < rows.size(); j++) {
      for (int side = 1; side >= -1; side -= 2) {
        int[] row = rows.get(j).clone();
        for (int w = 0; w < row.length; w++) { row[w] *= side; out[w] += row[w]; }
        taken.add(row);                              //@ take
        if (give(j + 1)) return true;
        taken.remove(taken.size() - 1);              //@ back
        for (int w = 0; w < row.length; w++) out[w] -= row[w];
      }
    }
    return false;
  }

  static String[] weighingPlan(int coinCount, int weighings) {
    coins = coinCount;
    rows = new ArrayList<>();
    taken = new ArrayList<>();
    out = new int[weighings];
    int all = (int) Math.round(Math.pow(3, weighings));
    for (int x = 1; x < all; x++) {
      int[] row = new int[weighings];
      int first = 0;
      for (int w = weighings - 1, rest = x; w >= 0; w--, rest /= 3) {
        row[w] = (rest + 1) % 3 - 1;
        if (row[w] != 0) first = row[w];
      }
      if (first == 1) rows.add(row);                 //@ list
    }
    if (!give(0)) return new String[0];              //@ none
    String[] plan = new String[weighings];
    for (int w = 0; w < weighings; w++) {
      StringBuilder text = new StringBuilder();
      for (int[] row : taken) text.append("R-L".charAt(row[w] + 1));
      plan[w] = text.toString();                     //@ plan
    }
    return plan;
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

struct Giver {
  int coins;
  vector<vector<int>> rows, taken;   // 1 left, -1 right, 0 on the table
  vector<int> out;                   // how far each weighing is out of level

  bool hopeless(int i, int left) const {
    if ((int)rows.size() - i < left) return true;
    for (int s : out) if (abs(s) > left) return true;
    return false;
  }

  bool level() const {
    for (int s : out) if (s != 0) return false;
    return true;
  }

  bool give(int i) {
    const int left = coins - (int)taken.size();
    if (left == 0) return level();                   //@ full
    if (hopeless(i, left)) return false;             //@ hopeless
    for (int j = i; j < (int)rows.size(); j++) {
      for (int side : {1, -1}) {
        vector<int> row = rows[j];
        for (size_t w = 0; w < row.size(); w++) { row[w] *= side; out[w] += row[w]; }
        taken.push_back(row);                        //@ take
        if (give(j + 1)) return true;
        taken.pop_back();                            //@ back
        for (size_t w = 0; w < row.size(); w++) out[w] -= row[w];
      }
    }
    return false;
  }
};

vector<string> weighingPlan(int coins, int weighings) {
  Giver g{coins, {}, {}, vector<int>(weighings)};
  int all = 1;
  for (int w = 0; w < weighings; w++) all *= 3;
  for (int x = 1; x < all; x++) {
    vector<int> row(weighings);
    int first = 0;
    for (int w = weighings - 1, rest = x; w >= 0; w--, rest /= 3) {
      row[w] = (rest + 1) % 3 - 1;
      if (row[w] != 0) first = row[w];
    }
    if (first == 1) g.rows.push_back(row);           //@ list
  }
  if (!g.give(0)) return {};                         //@ none
  vector<string> plan(weighings);
  for (int w = 0; w < weighings; w++) {
    for (const auto& row : g.taken) plan[w] += "R-L"[row[w] + 1];   //@ plan
  }
  return plan;
}
`,
      },
    },
    {
      id: 'turn-rows-in-groups-of-three',
      name: 'Turn rows in groups of three',
      time: 'O(n · k)', space: 'O(n · k)', growth: false,
      cost: 'n is the number of coins, k the number of weighings. Each coin gets its row at once, letter by letter, and no row is ever taken back. That makes at most 90,000 letters.',
      idea: [
        'Write a row with digits: 0 for the table, 1 for left, 2 for right. **Turning** it means adding 1 to every digit, where 2 becomes 0. A row and its two turned ones have a 0, a 1 and a 2 in each weighing: one coin on the table, one on each pan. So three such coins are always level.',
        'As the first row of each group take one that begins with 0 and whose first other digit is 1. Then no two rows are equal or mirrored. That makes (3ᵏ - 3) / 2 coins, and **more are impossible**.',
        'If one or two coins are left over, begin with a special set of 4 or 5 rows that are level among themselves. They use up the groups of 001 and 012, so these two are left out afterwards. With more than three weighings the last digit is repeated.',
      ],
      right: [
        'In each of these rows the first change of digits goes one step forward: 0 to 1, 1 to 2 or 2 to 0. In a mirrored row it goes one step back. So no row is the mirror image of another one. Two groups never share a row either, since turned back to a 0 at the front it leads to one first row only.',
        'There are (3ᵏ - 1) / 2 pairs of mirrored rows, and each coin needs one of them. In each weighing 3ᵏ⁻¹ of these pairs lie on a pan, an odd number. So one pair at least stays free. The special sets take four rows from two groups, some of them mirrored, and with five coins also the row 111, which is in no group. So enough whole groups are left.',
      ],
      use: 'Whenever a plan has to be fixed beforehand. The same thought builds tests in which many samples are mixed and the faulty one is found from the pattern of results.',
      views: { plan: PLAN },
      *steps({ coins, weighings: k }) {
        const most = mostCoins(k), groups = groupsOf(coins, k), room = Math.min(coins, 10), rows = []
        if (!groups.length) { yield { at: 'limit', say: coins < 3 ? 'With fewer than three coins there is no good coin to compare with. Return an empty list.' : `${k === 1 ? 'One weighing is' : `${k} weighings are`} enough for ${(3 ** k - 3) / 2} coins at most, and here are ${coins}. Return an empty list.`, vars: { most }, plan: picture([], k, {}, room) }; return [] }
        yield { at: 'limit', say: `${k} weighings are enough for (3 to the power of ${k}, minus 3) / 2 = ${most} coins. So a plan for ${coins} exists.`, vars: { most }, plan: picture([], k, {}, room) }
        groups.forEach((g) => rows.push(...g))
        let have = 0
        for (const g of groups) {
          const own = upTo(g.length).map((i) => have + i), done = upTo(have), seen = (n) => rows.slice(0, n)
          if (g.length > 3) {
            yield { at: 'special', say: `${coins} divided by 3 leaves ${coins % 3}. So begin with ${g.length} special rows: ${sayAll(g.map(letters))}. They are level among themselves.`, vars: { most }, plan: picture(seen(g.length), k, { pair: own }, room) }
          } else {
            yield { at: 'first', say: `Coin ${have} gets ${letters(g[0])}, a row that begins on the table and then goes left first.`, vars: { most }, plan: picture(seen(have + 1), k, { kept: done, now: [have] }, room) }
            yield { at: 'turn', say: `Turn it twice: ${letters(g[1])} and ${letters(g[2])}. In each weighing one of the three lies left, one right and one on the table.`, vars: { most }, plan: picture(seen(have + 3), k, { kept: done, now: own }, room) }
          }
          have += g.length
        }
        const plan = planOf(rows, k)
        yield { at: 'plan', say: `All ${coins} coins have a row. Read the plan line by line, one text for each weighing, and return it.`, vars: { most }, plan: picture(rows, k, { good: upTo(coins) }) }
        return plan
      },
      code: {
        python: `
def weighing_plan(coins, weighings):
    if coins < 3 or coins > (3 ** weighings - 3) // 2:   #@ limit
        return []
    special = [[], ['001', '012', '102', '221'], ['012', '102', '220', '111', '221']]
    stretch = lambda row: [int(d) for d in row + row[2] * (weighings - 3)]
    rows, used = [], []                  # digits: 0 table, 1 left, 2 right
    if coins % 3:
        rows = [stretch(row) for row in special[coins % 3]]   #@ special
        used = [stretch('001'), stretch('012')]
    x = 0
    while len(rows) < coins:
        x += 1
        row = [x // 3 ** w % 3 for w in range(weighings - 1, -1, -1)]
        if next(d for d in row if d) == 1 and row not in used:
            rows.append(row)                         #@ first
            for turn in (1, 2):
                rows.append([(d + turn) % 3 for d in row])   #@ turn
    return [''.join('-LR'[row[w]] for row in rows) for w in range(weighings)]   #@ plan
`,
        js: `
function weighingPlan(coins, weighings) {
  if (coins < 3 || coins > (3 ** weighings - 3) / 2) return [];   //@ limit
  const special = [[], ['001', '012', '102', '221'], ['012', '102', '220', '111', '221']];
  const stretch = (row) => row + row[2].repeat(weighings - 3);
  let rows = [], used = [];   // digits: 0 table, 1 left, 2 right
  if (coins % 3) {
    rows = special[coins % 3].map(stretch);          //@ special
    used = [stretch('001'), stretch('012')];
  }
  for (let x = 1; rows.length < coins; x++) {
    const digits = x.toString(3), row = digits.padStart(weighings, '0');
    if (digits[0] !== '1' || used.includes(row)) continue;
    rows.push(row);                                  //@ first
    for (const turn of [1, 2]) {
      rows.push([...row].map((d) => (Number(d) + turn) % 3).join(''));   //@ turn
    }
  }
  const plan = [];
  for (let w = 0; w < weighings; w++) {
    plan.push(rows.map((row) => '-LR'[row[w]]).join(''));   //@ plan
  }
  return plan;
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static String stretch(String row, int weighings) {
    return row + row.substring(2).repeat(weighings - 3);
  }

  static String turned(String row, int turn) {
    StringBuilder out = new StringBuilder();
    for (char d : row.toCharArray()) out.append((d - '0' + turn) % 3);
    return out.toString();
  }

  static String[] weighingPlan(int coins, int weighings) {
    long all = Math.round(Math.pow(3, weighings));
    if (coins < 3 || coins > (all - 3) / 2) return new String[0];   //@ limit
    String[][] special = {
      {}, {"001", "012", "102", "221"}, {"012", "102", "220", "111", "221"},
    };
    List<String> rows = new ArrayList<>(), used = new ArrayList<>();
    if (coins % 3 > 0) {                 // digits: 0 table, 1 left, 2 right
      for (String row : special[coins % 3]) rows.add(stretch(row, weighings));   //@ special
      used.add(stretch("001", weighings));
      used.add(stretch("012", weighings));
    }
    for (int x = 1; rows.size() < coins; x++) {
      String digits = Integer.toString(x, 3);
      String row = "0".repeat(weighings - digits.length()) + digits;
      if (digits.charAt(0) != '1' || used.contains(row)) continue;
      rows.add(row);                                 //@ first
      for (int turn = 1; turn < 3; turn++) rows.add(turned(row, turn));   //@ turn
    }
    String[] plan = new String[weighings];
    for (int w = 0; w < weighings; w++) {
      StringBuilder text = new StringBuilder();
      for (String row : rows) text.append("-LR".charAt(row.charAt(w) - '0'));
      plan[w] = text.toString();                     //@ plan
    }
    return plan;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<string> weighingPlan(int coins, int weighings) {
  int all = 1;
  for (int w = 0; w < weighings; w++) all *= 3;
  if (coins < 3 || coins > (all - 3) / 2) return {};   //@ limit
  const vector<vector<string>> special{
      {}, {"001", "012", "102", "221"}, {"012", "102", "220", "111", "221"}};
  const auto stretch = [&](const string& row) {
    return row + string(weighings - 3, row[2]);
  };
  vector<string> rows, used;   // digits: 0 table, 1 left, 2 right
  if (coins % 3) {
    for (const auto& row : special[coins % 3]) rows.push_back(stretch(row));   //@ special
    used = {stretch("001"), stretch("012")};
  }
  for (int x = 1; (int)rows.size() < coins; x++) {
    string row(weighings, '0');
    for (int w = weighings - 1, rest = x; w >= 0; w--, rest /= 3) row[w] += rest % 3;
    if (row[row.find_first_not_of('0')] != '1') continue;
    if (find(used.begin(), used.end(), row) != used.end()) continue;
    rows.push_back(row);                             //@ first
    for (int turn = 1; turn < 3; turn++) {
      string next = row;
      for (char& d : next) d = char('0' + (d - '0' + turn) % 3);
      rows.push_back(next);                          //@ turn
    }
  }
  vector<string> plan(weighings);
  for (int w = 0; w < weighings; w++) {
    for (const auto& row : rows) plan[w] += "-LR"[row[w] - '0'];   //@ plan
  }
  return plan;
}
`,
      },
    },
  ],
  wrong: [
    ['Promises one coin too many', "return coins === most(weighings) + 1 ? show([...build(coins - 1, weighings), '0'.repeat(weighings)]) : show(build(coins, weighings));"],
    ['Forgets to level the pans', 'if (coins < 3 || coins > most(weighings)) return [];\n  const rows = [];\n  for (let x = 1; rows.length < coins; x++) if (x.toString(3)[0] === \'1\') rows.push(x.toString(3).padStart(weighings, \'0\'));\n  return show(rows);'],
    ['Gives two coins mirrored rows', 'return show(build(coins, weighings, true));'],
    ['Leaves the rest on the table', "if (coins > most(weighings)) return [];\n  const rest = coins % 3;\n  return show([...build(coins - rest, weighings), ...Array(rest).fill('0'.repeat(weighings))]);"],
    ['Knows only multiples of three', 'return coins % 3 ? [] : show(build(coins, weighings));'],
    ['Does not look how many weighings are allowed', 'let k = 1;\n  while (most(k) < coins) k++;\n  return show(build(coins, k), k);'],
    ['Gives up at the largest number', 'return coins >= most(weighings) ? [] : show(build(coins, weighings));'],
  ].map(([name, body]) => ({
    name,
    js: `
function weighingPlan(coins, weighings) {
  const most = (k) => (3 ** k - 3) / 2;
  const turned = (row, t) => [...row].map((d) => (Number(d) + t) % 3).join('');
  const build = (n, k, both = false) => {
    if (n < 3 || n > most(k)) return [];
    const long = (row) => row + row[2].repeat(k - 3);
    const special = [[], ['001', '012', '102', '221'], ['012', '102', '220', '111', '221']];
    const rows = n % 3 ? special[n % 3].map(long) : [], used = n % 3 ? [long('001'), long('012')] : [];
    for (let x = 1; rows.length < n; x++) {
      const row = x.toString(3).padStart(k, '0');
      if ((x.toString(3)[0] === '1' || both) && !used.includes(row)) for (const t of [0, 1, 2]) rows.push(turned(row, t));
    }
    return rows;
  };
  const show = (rows, k = weighings) => (rows.length ? Array.from({ length: k }, (_, w) => rows.map((r) => '-LR'[r[w]]).join('')) : []);
  ${body}
}
`,
  })),
  mistakes: [
    { title: 'Counting only the results', text: 'With k weighings there are 3ᵏ results, one of them all level. The others would fit for (3ᵏ - 1) / 2 coins. But both pans need the same number of coins, and that costs one coin more.', wrong: 'Promises one coin too many', shows: { coins: 1, weighings: 1 } },
    { title: 'Leaving coins on the table', text: 'If a coin is never weighed, all results are level when it is false. Then you know the coin, but not whether it is too light or too heavy. With two such coins you do not even know which.', wrong: 'Leaves the rest on the table', shows: { coins: 10, weighings: 3 } },
    { title: 'Forgetting the mirrored rows', text: 'The rows LR- and RL- are different, and still they do not go together. If the first coin is too heavy, the scales show the same as if the second one were too light.', wrong: 'Gives two coins mirrored rows', shows: { coins: 6, weighings: 3 } },
    { title: 'Putting unequal numbers on the pans', text: 'Four good coins are heavier than three, so the result says nothing. Different rows are not enough. Every weighing has to be level in number.', wrong: 'Forgets to level the pans', shows: { coins: 6, weighings: 4 } },
  ],
  questions: [
    { q: 'Would it help to decide after each weighing?', a: 'Not if the kind of fault is asked for too. The largest number of coins is the same. For the same number of coins it is only easier to think of a way, as you can sort out coins step by step.' },
    { q: 'What if I need not say whether the coin is too light or too heavy?', a: 'Then one more coin is possible, which is never weighed. If all weighings are level, it must be that one.' },
    { q: 'What if I have another coin that is surely good?', a: 'Then the pans can be filled up with it, and the odd number does no harm any more. So one more coin is possible: (3ᵏ - 1) / 2 in all.' },
    { q: 'How do I read the results?', a: 'Write down L, R or - for the side that goes down. If this row belongs to a coin, that coin is too heavy. Otherwise mirror it, and the coin with the mirrored row is too light. If neither is there, one of the weighings went wrong.' },
    { q: 'Where does the turning come from?', a: 'Freeman Dyson described it in 1946 in a short paper with the title “The problem of the pennies”. It settled the question for every number of coins at once.' },
  ],
  related: ['find-a-number-although-one-answer-may-be-false', 'which-secret-codes-are-still-possible', 'crack-the-code-in-as-few-guesses-as-possible', 'cost-of-guessing-in-the-worst-case'],
}
