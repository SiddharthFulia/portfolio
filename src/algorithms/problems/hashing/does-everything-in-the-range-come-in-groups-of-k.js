const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const part = (list, a, b) => list.slice(a, b + 1)
const low = (i) => i & -i
const countsOf = (list) => { const count = new Map(); for (const x of list) count.set(x, (count.get(x) ?? 0) + 1); return count }
const inGroups = (list, k) => [...countsOf(list).values()].every((c) => c % k === 0)
const places = (a, b) => (a === b ? `Place ${a}` : `Places ${a} to ${b}`)
const ROWS = 3
// Three coins for each colour, for the picture. They look tossed, but tell all questions of this input apart,
// and when it can be, the first coin alone is taken in once
function tossed(shirts, orders) {
  const colours = [...new Set([...shirts, ...orders.filter((o) => o.length === 2).map(([, colour]) => colour)])]
  let first = null
  for (let seed = 1; seed < 400 || !first; seed++) {
    let x = seed * 7919
    const coins = new Map(colours.map((colour) => [colour, range(0, ROWS).map(() => { x = (x * 48271) % 2147483647; return (x >> 9) & 1 })])), now = [...shirts]
    let fits = true, fooled = !orders.some((o) => o.length === 3)
    for (const o of orders) {
      if (o.length === 2) { now[o[0]] = o[1]; continue }
      const inside = part(now, o[0], o[1]), says = range(0, ROWS).map((c) => inside.filter((colour) => coins.get(colour)[c]).length % o[2] === 0), right = inGroups(inside, o[2])
      if (says.every(Boolean) !== right) fits = false
      if (!right && says[0] && inside.some((colour) => coins.get(colour)[0])) fooled = true
    }
    if (fits && fooled) return coins
    if (fits && !first) first = coins
  }
  return first
}
// Which places are marked, one line for each coin
const marksView = (now, coins, tone = {}) => ({ rows: range(0, ROWS).map((c) => now.map((colour) => coins.get(colour)[c])), left: range(1, ROWS + 1), tone })
const cellsIn = (c, a, b) => range(a, b + 1).map((i) => [c, i])
// What the coins say about one range: the marked children, what is left over, and the first coin that says no
function verdict(now, coins, [a, b, k]) {
  const marked = range(0, ROWS).map((c) => part(now, a, b).filter((colour) => coins.get(colour)[c]).length), no = marked.findIndex((m) => m % k)
  return { marked, no, fits: no < 0 }
}
const verdictText = ({ marked, no, fits }, k) => (fits ? `Coins 1 to 3 mark ${join(marked)}, all multiples of ${k}: true` : `${no ? `${join(marked.slice(0, no))} would fit, but coin ${no + 1}` : 'Coin 1'} marks ${marked[no]}, and ${marked[no] % k} ${marked[no] % k === 1 ? 'is' : 'are'} left over: false`)
const verdictTone = ({ no, fits }, a, b) => (fits ? { good: range(0, ROWS).flatMap((c) => cellsIn(c, a, b)) } : { now: range(0, no).flatMap((c) => cellsIn(c, a, b)), bad: cellsIn(no, a, b) })
const treeOf = (cells, tone = {}) => ({ bars: cells.map((text, k) => [k + 1 - low(k + 1), k + 1, text]), row: cells.map((_, k) => Math.log2(low(k + 1))), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((i) => i - 1)])) })
const cellsOf = (count) => { const out = []; for (let i = count; i > 0; i -= low(i)) out.push(i); return out }
const coversOf = (place, n) => { const out = []; for (let i = place + 1; i <= n; i += low(i)) out.push(i); return out }
// The true answers, by counting, with the colours as small numbers
function counted({ shirts, orders }) {
  const ids = new Map(), id = (colour) => { if (!ids.has(colour)) ids.set(colour, ids.size); return ids.get(colour) }
  const now = Int32Array.from(shirts, id), changes = orders.map((o) => (o.length === 2 ? id(o[1]) : 0)), count = new Int32Array(ids.size), out = []
  orders.forEach((o, t) => {
    if (o.length === 2) { now[o[0]] = changes[t]; return }
    const [a, b, k] = o
    let fits = (b - a + 1) % k === 0
    if (fits && k > 1) {
      for (let i = a; i <= b; i++) count[now[i]]++
      for (let i = a; i <= b; i++) { if (count[now[i]] % k) fits = false; count[now[i]] = 0 }
    }
    out.push(fits)
  })
  return out
}
// n children in teams of k, each team in one colour, mixed up
const inTeams = (r, n, k, colour) => r.shuffle(range(0, n).map((i) => colour(Math.floor(i / k))))
const LONG = 50000

export default {
  rank: 2024,
  title: 'Does everything in a range come in groups of k',
  also: ['every value occurs a multiple of k times in a range', 'range frequency divisible by k with updates', 'random subsets and fenwick trees'],
  level: 'very hard',
  sections: ['range-queries', 'offline-methods'],
  parts: { hashing: 'random-fingerprints', 'range-queries': 'several-facts' },
  tags: ['randomness', 'fenwick tree', 'hash map', 'counting', 'remainders'],
  topics: ['hash-tables', 'fenwick-trees'],
  about: 'Can these children form teams of k, each team in one shirt colour? Answer it 50,000 times while shirts are changed.',

  task: [
    'For a game children stand in a row. `shirts` says for each child the colour of the shirt, as a number. The places count from 0.',
    'Then come `orders`, one after the other. An order with two numbers, `[place, colour]`, means that the child at this place puts on a shirt of this colour. An order with three numbers, `[a, b, k]`, asks a question: can the children at the places `a` to `b` form teams of exactly `k`, so that everybody in a team wears the same colour and no child is left over?',
    'Return true or false for each question. Both ends belong to the range, and each question has its own `k`.',
  ],
  call: {
    name: 'teamsFit',
    takes: {
      shirts: { type: 'int[]', label: 'Shirt colours', min: 1, max: 1000000000, least: 1, upTo: LONG, most: 8 },
      orders: { type: 'int[][]', label: 'Orders', min: 0, max: 1000000000, least: 1, upTo: LONG, most: 5 },
    },
    gives: 'bool[]',
    valid: ({ shirts, orders }) => {
      const n = shirts.length
      for (const o of orders) {
        if (o.length !== 2 && o.length !== 3) return 'An order has two numbers, place and colour, or three, the two ends and the size of a team.'
        if (o[0] >= n || (o.length === 3 && o[1] >= n)) return `The places go from 0 to ${n - 1}.`
        if (o.length === 2 && o[1] < 1) return 'The colours begin with 1.'
        if (o.length === 3 && o[0] > o[1]) return 'A range begins at its smaller end.'
        if (o.length === 3 && (o[2] < 1 || o[2] > LONG)) return 'A team has 1 to 50,000 children.'
      }
    },
  },
  examples: [
    { in: { shirts: [4, 9, 4, 4, 9, 9, 2, 9], orders: [[0, 5, 2], [0, 5, 3], [6, 9], [4, 7, 2]] }, out: [false, true, true], why: 'In the first six places 4 and 9 occur three times each. That does not make teams of 2, but it makes two teams of 3. Then the 2 becomes a 9, and the last four children all wear a 9.' },
    { in: { shirts: [1, 7, 7, 1], orders: [[0, 3, 2], [0, 2, 1], [1, 2, 4]] }, out: [true, true, false], why: 'The two children in colour 1 stand apart, and that does no harm. Teams of 1 always work. And two children are too few for a team of 4.' },
  ],
  limits: [
    { is: '1 to 50,000 children and 1 to 50,000 orders', so: 'Counting the colours of a range anew for each question can take 2.5 billion steps.' },
    { is: 'Colours from 1 to 1,000,000,000, teams of 1 to 50,000', so: 'Each question has its own k. So nothing can be counted in remainders of k beforehand.' },
  ],
  hints: [
    'If every colour comes in groups of k, then the children in colours 4 and 7 together are a multiple of k as well. That holds for any choice of colours. What does it tell you when the number for some choice is no multiple?',
    'Toss a coin for each colour and count only the children whose colour shows heads. If one colour does not come in groups of k, how often does that stay hidden?',
    'At most every second time. So use 40 coins for each colour, which makes 40 counts for a range. To count over a range while single children change there is a tree with 16 levels.',
  ],
  asks: {
    views: { shirts: { type: 'row', label: 'shirts' } },
    *steps({ shirts, orders }) {
      const now = [...shirts], of = (colour) => range(0, 6).filter((i) => now[i] === colour)
      const draw = (say, tone = {}, span = {}) => ({ say, shirts: { cells: [...now], tone, span } })
      yield draw('Eight children. The numbers are the colours of their shirts, and the places count from 0.')
      yield draw('Teams of 2 at the places 0 to 5? Three children wear a 4. Two of them make a team, one is left over: false.', { good: of(4).slice(0, 2), bad: of(4).slice(2) }, { asked: [0, 5] })
      yield draw('Teams of 3 at the same places: three children in colour 4, three in colour 9. That is true.', { good: of(4), pair: of(9) }, { asked: [0, 5] })
      now[orders[2][0]] = orders[2][1]
      yield draw('An order with two numbers: the child at place 6 puts on a 9.', { now: [6] })
      yield draw('Teams of 2 at the places 4 to 7: four children in colour 9 make two teams. True.', { good: range(4, 8) }, { asked: [4, 7] })
    },
  },
  hidden: [
    { name: 'One child', in: { shirts: [6], orders: [[0, 0, 1]] }, breaks: 'A range of one place. One child is a full team of 1.', catches: ['Joins the random numbers with XOR'] },
    { name: 'Three and three', in: { shirts: [8, 3, 8, 3, 3, 8], orders: [[0, 5, 6], [0, 5, 2], [0, 5, 3]] }, breaks: 'Asking only whether the number of children fits. Six is a multiple of 6 and of 2, but each colour comes three times.', catches: ['Only asks whether the number of children fits'] },
    { name: 'Enough, but one too many', in: { shirts: [5, 2, 5, 2, 5], orders: [[0, 4, 2], [0, 3, 2]] }, breaks: 'Asking whether each colour comes at least k times. The third child in colour 5 is left over.', catches: ['Asks for at least one team of each colour'] },
    { name: 'Colours that add up', in: { shirts: [1, 5, 7, 4, 10, 8, 15, 9, 14, 10, 13], orders: [[0, 1, 2], [2, 4, 3], [5, 10, 3]] }, breaks: 'Adding up the colours. 1 + 5 is a multiple of 2, and 7 + 4 + 10 one of 3, but all colours are different.', catches: ['Adds up the colours', 'Chooses the colours by their bits'] },
    { name: 'Four different children', in: { shirts: [1, 2, 4, 7, 9, 10, 12, 15], orders: [[0, 3, 2], [4, 7, 2]] }, breaks: 'A fixed choice of colours instead of a random one. Each bit is set in 7 and in one other colour of 1, 2 and 4.', catches: ['Chooses the colours by their bits'] },
    { name: 'Three times the same', in: { shirts: [6, 6, 6, 1, 1, 1], orders: [[0, 5, 3], [0, 2, 3], [1, 4, 2]] }, breaks: 'Joining random numbers with XOR. That only tells odd from even, so it is no help for teams of 3.', catches: ['Joins the random numbers with XOR'] },
    { name: 'Changed and changed back', in: { shirts: [3, 3, 3, 3], orders: [[0, 3, 2], [1, 8], [0, 3, 2], [1, 3], [0, 3, 4]] }, breaks: 'Forgetting that a shirt was changed. One 8 between three children in colour 3 leaves nobody in a full set of teams.', catches: ['Forgets the changes'] },
    { name: 'A colour that comes late', in: { shirts: [999999999, 1], orders: [[1, 1000000000], [0, 1, 2], [0, 1000000000], [0, 1, 2]] }, breaks: 'Tossing coins only for the colours that are there at the start. 1,000,000,000 arrives with an order.', catches: ['Forgets the changes'] },
    { name: 'All colours different', in: { shirts: range(1, 13), orders: [...range(0, 11).map((i) => [i, i + 1, 2]), [3, 6, 2]] }, breaks: 'Trusting a single coin. Two different colours both show heads or both show tails in half of all cases.', catches: ['Tosses a single coin', 'Chooses the colours by their bits'] },
    { name: 'Largest size, by chance', size: LONG, make: 'random', want: counted, breaks: 'Counting the colours of the range for each question, and adding up all totals again after each change.', catches: ['count-the-colours', 'totals-anew'] },
    { name: 'Largest size, nobody changes', size: LONG, make: (r, n) => {
      const shirts = range(0, Math.ceil(n / 60)).flatMap((i) => inTeams(r, 60, 6, (team) => 1 + ((i * 7 + team) % 1000))).slice(0, n), last = Math.floor(n / 60)
      return { shirts, orders: r.list(n, () => { if (last < 1) return [0, n - 1, r.int(1, 6)]; const a = r.int(0, last - 1), b = r.int(a, last - 1), off = r.chance(0.2) ? 1 : 0; return [60 * a + off, 60 * b + 59, r.pick([1, 2, 3, 6, 4, 12])] }) }
    }, breaks: 'Walking through the range for each question. On average that is a third of the row, 50,000 times.', catches: ['count-the-colours'] },
    { name: 'Largest size, one wrong shirt', size: LONG, make: (r, n) => {
      const k = Math.min(100, n), full = n - (n % k), shirts = [...inTeams(r, full, k, (team) => 1000 + team), ...range(0, n % k).map(() => 7)], orders = []
      while (orders.length + 4 <= n) { const p = r.int(0, full - 1); orders.push([p, 999999999 - (orders.length % 1000)], [0, full - 1, k], [p, shirts[p]], [0, full - 1, k]) }
      return { shirts, orders }
    }, want: ({ orders }) => orders.filter((o) => o.length === 3).map((_, i) => i % 2 === 1), breaks: 'Working anything out anew after a change. 25,000 times a shirt is changed, and each time all children are asked for.', catches: ['count-the-colours', 'totals-anew', 'Only asks whether the number of children fits'] },
    { name: 'Largest size, always two alone', size: LONG, make: (r, n) => {
      const long = n - (n % 2), shirts = range(0, n).map((i) => 1 + (i % 2)), orders = []
      while (orders.length < n) { const a = 2 * r.int(0, Math.floor(long / 80)), b = long - 1 - 2 * r.int(0, Math.floor(long / 80)); orders.push([a, b, ((b - a + 1) / 2) % 2 ? 2 : 4 * ((b - a + 1) / 4)]) }
      return { shirts, orders }
    }, want: counted, breaks: 'Trusting one coin. Two colours come equally often here, and heads for both or for none hides what is left over.', catches: ['count-the-colours', 'Only asks whether the number of children fits'] },
    { name: 'Largest size, one colour', size: LONG, make: (r, n) => ({ shirts: Array(n).fill(1000000000), orders: r.list(n, (i) => { const a = r.int(0, n >> 3), long = r.int(1, n - a), k = i ? r.int(1, 9) : n; return i ? [a, a + long - 1, k] : [0, n - 1, k] }) }), want: ({ orders }) => orders.map(([a, b, k]) => (b - a + 1) % k === 0), breaks: 'Keeping the counts in fields that are too small. All 50,000 children wear the same colour.', catches: ['count-the-colours'] },
  ],
  random: (r, n = 0) => {
    if (!n) {
      const size = r.int(1, 8), kinds = r.pick([[1, 2], [3, 5, 6], [1, 2, 4, 7]])
      const question = () => { const a = r.int(0, size - 1), b = r.int(a, size - 1); return [a, b, r.pick([1, 2, 2, 2, 3, 3, 4])] }
      return { shirts: r.list(size, () => r.pick(kinds)), orders: r.list(r.int(1, 5), () => (r.chance(0.3) ? [r.int(0, size - 1), r.pick(kinds)] : question())) }
    }
    const k = Math.min(20, n), shirts = range(0, Math.ceil(n / k)).flatMap(() => { const colour = r.int(1, 1000000000); return Array(k).fill(colour) }).slice(0, n), groups = Math.floor(n / k)
    return { shirts, orders: r.list(n, () => {
      if (r.chance(0.5)) { const p = r.int(0, n - 1); return [p, r.chance(0.98) ? shirts[p] : r.int(1, 1000000000)] }
      const a = r.int(0, groups - 1), b = r.int(a, groups - 1)
      return [a * k, b * k + k - 1, r.pick([1, 2, 4, 5, 10, 20, 7])]
    }) }
  },

  approaches: [
    {
      id: 'count-the-colours',
      name: 'Count the colours for each question',
      time: 'O(q · n)', space: 'O(n)',
      growth: false,
      cost: 'Each of the q questions walks through up to n children and then through the counts. A change is one step. 1,000 questions over 1,000 children are a million steps, 50,000 over 50,000 are 2.5 billion.',
      idea: [
        'Keep the row of shirts as it is now. A change writes one new number into it.',
        'For a question count in a map how often each colour comes between the two ends. Every count has to be a multiple of `k`.',
      ],
      right: 'Teams never mix colours, so each colour stands for itself. A colour with a multiple of k children can be cut into teams, and with any other number some child is left over.',
      use: 'For few questions or short ranges. It is exact, and it needs no chance at all.',
      views: { shirts: { type: 'row', label: 'shirts' }, count: { type: 'map', label: 'colour → how often in the range' } },
      *steps({ shirts, orders }) {
        const now = [...shirts], answers = []
        yield { at: 'begin', say: 'Nothing is prepared. Each question is counted on its own. The places count from 0.', vars: {}, shirts: { cells: [...now] }, count: { pairs: [] } }
        for (const o of orders) {
          if (o.length === 2) {
            now[o[0]] = o[1]
            yield { at: 'change', say: `The child at place ${o[0]} puts on colour ${o[1]}.`, vars: { place: o[0], colour: o[1] }, shirts: { cells: [...now], tone: { now: [o[0]] } }, count: { pairs: [] } }
            continue
          }
          const [a, b, k] = o, count = countsOf(part(now, a, b)), odd = [...count].find(([, c]) => c % k), fits = !odd
          answers.push(fits)
          yield {
            at: ['count', 'check'], vars: { a, b, k, fits }, count: { pairs: [...count], tone: { good: [...count].filter(([, c]) => c % k === 0).map(([x]) => x), bad: [...count].filter(([, c]) => c % k).map(([x]) => x) } },
            say: `${places(a, b)}, teams of ${k}: ${fits ? `${count.size === 1 ? 'the count is a multiple' : 'all counts are multiples'} of ${k}. True` : `colour ${odd[0]} comes ${odd[1] === 1 ? 'once' : `${odd[1]} times`}, so ${odd[1] % k === 1 ? '1 child is' : `${odd[1] % k} children are`} left over. False`}.`,
            shirts: { cells: [...now], span: { asked: [a, b] }, tone: fits ? { good: range(a, b + 1) } : { bad: range(a, b + 1).filter((i) => now[i] === odd[0]) } },
          }
        }
        yield { at: 'end', say: `All orders are done. There ${answers.length === 1 ? 'was 1 question' : `were ${answers.length} questions`}.`, vars: {}, shirts: { cells: [...now] }, count: { pairs: [] } }
        return answers
      },
      code: {
        python: `
def teams_fit(shirts, orders):
    now, answers = list(shirts), []                #@ begin
    for order in orders:
        if len(order) == 2:
            place, colour = order                  #@ change
            now[place] = colour                    #@ change
        else:
            a, b, k = order                        #@ count
            count = {}                             #@ count
            for i in range(a, b + 1):              #@ count
                count[now[i]] = count.get(now[i], 0) + 1   #@ count
            fits = all(c % k == 0 for c in count.values())         #@ check
            answers.append(fits)                   #@ check
    return answers                                 #@ end
`,
        js: `
function teamsFit(shirts, orders) {
  const now = [...shirts], answers = [];           //@ begin
  for (const order of orders) {
    if (order.length === 2) {
      const [place, colour] = order;               //@ change
      now[place] = colour;                         //@ change
    } else {
      const [a, b, k] = order, count = new Map();  //@ count
      for (let i = a; i <= b; i++) {               //@ count
        count.set(now[i], (count.get(now[i]) ?? 0) + 1);   //@ count
      }
      const fits = [...count.values()].every((c) => c % k === 0);  //@ check
      answers.push(fits);                          //@ check
    }
  }
  return answers;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] teamsFit(int[] shirts, int[][] orders) {
    int[] now = shirts.clone();                    //@ begin
    boolean[] answers = new boolean[orders.length];        //@ begin
    int asked = 0;                                 //@ begin
    for (int[] order : orders) {
      if (order.length == 2) {
        int place = order[0], colour = order[1];   //@ change
        now[place] = colour;                       //@ change
      } else {
        int a = order[0], b = order[1], k = order[2];      //@ count
        Map<Integer, Integer> count = new HashMap<>();     //@ count
        for (int i = a; i <= b; i++) {             //@ count
          count.merge(now[i], 1, Integer::sum);    //@ count
        }
        boolean fits = true;                       //@ check
        for (int c : count.values()) {             //@ check
          if (c % k != 0) fits = false;            //@ check
        }
        answers[asked++] = fits;                   //@ check
      }
    }
    return Arrays.copyOf(answers, asked);          //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<bool> teamsFit(const vector<int>& shirts, const vector<vector<int>>& orders) {
  vector<int> now = shirts;                        //@ begin
  vector<bool> answers;                            //@ begin
  for (const auto& order : orders) {
    if (order.size() == 2) {
      int place = order[0], colour = order[1];     //@ change
      now[place] = colour;                         //@ change
    } else {
      int a = order[0], b = order[1], k = order[2];        //@ count
      unordered_map<int, int> count;               //@ count
      for (int i = a; i <= b; i++) {               //@ count
        count[now[i]]++;                           //@ count
      }
      bool fits = true;                            //@ check
      for (const auto& entry : count) {            //@ check
        if (entry.second % k != 0) fits = false;   //@ check
      }
      answers.push_back(fits);                     //@ check
    }
  }
  return answers;                                  //@ end
}
`,
      },
    },
    {
      id: 'totals-anew',
      name: 'Toss coins for the colours and keep totals',
      time: 'O(t · (q + c · n))', space: 'O(t · n)',
      growth: false,
      cost: 't is the number of coins, 40 in the code. A question takes two looks and one division for each coin, however long the range is. But each of the c changes touches the totals of up to n places for all coins, and with 25,000 changes that is 25 billion steps.',
      idea: [
        'Take any choice of colours and count the children in them. If every colour comes in groups of `k`, this count is a multiple of `k` too. If it is not, the answer is no, and nobody had to look at single colours.',
        'Which choice? Let chance decide. Each colour tosses a coin, and heads means that it is counted. For the next coin toss again. With 40 coins there are 40 choices, and all of them have to agree before the answer is yes.',
        'How many marked children stand in a range follows from running totals: those up to its end minus those in front of it.',
      ],
      right: 'A yes is never lost, as sums of multiples of k are multiples of k. Now let colour x come c times, and let c be no multiple of k. Whatever the other colours toss, the count with x and the count without x differ by c, so they cannot both be multiples of k. At least one side of the coin of x shows the mistake. So a wrong range gets through one coin in at most half of all cases, and through 40 coins once in a trillion.',
      use: 'When nothing or nearly nothing changes. Then no tree is needed, and each question takes the same short time.',
      views: { shirts: { type: 'row', label: 'shirts' }, marks: { type: 'grid', label: 'is this colour marked? By coin 1, 2 and 3' }, totals: { type: 'grid', label: 'marked among the first 0, 1, 2 … children' } },
      *steps({ shirts, orders }) {
        const now = [...shirts], coins = tossed(shirts, orders), answers = []
        const sums = () => range(0, ROWS).map((c) => now.reduce((list, colour) => [...list, list.at(-1) + coins.get(colour)[c]], [0]))
        const totals = (tone = {}) => ({ rows: sums(), top: range(0, now.length + 1), left: range(1, ROWS + 1), tone })
        const sides = [...coins].slice(0, 3).map(([colour, list]) => { const heads = list.flatMap((x, c) => (x ? [c + 1] : [])); return `${colour} has ${heads.length ? `${heads.length > 1 ? 'coins' : 'coin'} ${join(heads)}` : 'none'}` })
        yield { at: 'toss', say: `Each colour tosses three coins here, 40 in the code. Heads is a 1 and marks the colour: ${sides.join(', ')}${coins.size > 3 ? ', and so on' : ''}.`, vars: {}, shirts: { cells: [...now] }, marks: marksView(now, coins), totals: { rows: range(0, ROWS).map(() => range(0, now.length + 1).map((i) => (i ? '' : 0))), top: range(0, now.length + 1), left: range(1, ROWS + 1) } }
        yield { at: 'build', say: 'Add up the ones of each coin from the left. The places count from 0.', vars: {}, totals: totals({ now: range(0, ROWS).flatMap((c) => cellsIn(c, 1, now.length)) }) }
        for (const o of orders) {
          if (o.length === 2) {
            const [place, colour] = o, behind = now.length - place
            now[place] = colour
            yield { at: ['change', 'build'], say: `Place ${place} gets colour ${colour} and its coins. For each coin ${behind === 1 ? 'the last total has' : `the ${behind} totals behind it have`} to be added up again.`, vars: { place, colour }, shirts: { cells: [...now], tone: { now: [place] } }, marks: marksView(now, coins, { now: range(0, ROWS).map((c) => [c, place]) }), totals: totals({ bad: range(0, ROWS).flatMap((c) => cellsIn(c, place + 1, now.length)) }) }
            continue
          }
          const [a, b, k] = o, v = verdict(now, coins, o)
          answers.push(v.fits)
          yield {
            at: ['ask', 'check'], say: `${places(a, b)}, teams of ${k}. ${verdictText(v, k)}.`, vars: { a, b, k, fits: v.fits },
            shirts: { cells: [...now], span: { asked: [a, b] } }, marks: marksView(now, coins, verdictTone(v, a, b)), totals: totals({ pair: range(0, ROWS).map((c) => [c, a]), now: range(0, ROWS).map((c) => [c, b + 1]) }),
          }
        }
        yield { at: 'end', say: 'All orders are done. A question never walked through the children.', vars: {}, shirts: { cells: [...now] }, marks: marksView(now, coins), totals: totals() }
        return answers
      },
      code: {
        python: `
import random

COINS = 40

def toss():
    sides = f"{random.getrandbits(COINS):b}"       # a field of 16 bits for each coin
    return int(sides.replace("0", "0000").replace("1", "0001"), 16)

def teams_fit(shirts, orders):
    coins, answers = {}, []                        #@ toss
    for colour in shirts:
        if colour not in coins:
            coins[colour] = toss()                 #@ toss
    now = list(shirts)                             #@ toss
    totals = [0] * (len(now) + 1)                  #@ toss

    def add_up(start):
        for i in range(start, len(now)):
            totals[i + 1] = totals[i] + coins[now[i]]      #@ build

    add_up(0)
    for order in orders:
        if len(order) == 2:
            place, colour = order                  #@ change
            if colour not in coins:
                coins[colour] = toss()
            now[place] = colour                    #@ change
            add_up(place)
        else:
            a, b, k = order                        #@ ask
            marked = totals[b + 1] - totals[a]     #@ ask
            fits = True                            #@ check
            while marked > 0 and fits:             #@ check
                fits = (marked & 65535) % k == 0
                marked >>= 16
            answers.append(fits)                   #@ check
    return answers                                 #@ end
`,
        js: `
const COINS = 40;

function teamsFit(shirts, orders) {
  const n = shirts.length, coins = new Map(), answers = [];        //@ toss
  const toss = (colour) => {
    if (!coins.has(colour)) {
      coins.set(colour, Array.from({ length: COINS }, () => (Math.random() < 0.5 ? 1 : 0)));
    }
    return colour;
  };
  const now = shirts.map(toss);                    //@ toss
  const totals = Array.from({ length: n + 1 }, () => new Int32Array(COINS));       //@ toss
  const addUp = (start) => {
    for (let i = start; i < n; i++) {
      const sides = coins.get(now[i]);             //@ build
      for (let c = 0; c < COINS; c++) {            //@ build
        totals[i + 1][c] = totals[i][c] + sides[c];        //@ build
      }
    }
  };
  addUp(0);
  for (const order of orders) {
    if (order.length === 2) {
      const [place, colour] = order;               //@ change
      now[place] = toss(colour);                   //@ change
      addUp(place);
    } else {
      const [a, b, k] = order;                     //@ ask
      const front = totals[a], end = totals[b + 1];        //@ ask
      let fits = true;                             //@ check
      for (let c = 0; c < COINS && fits; c++) {    //@ check
        fits = (end[c] - front[c]) % k === 0;      //@ check
      }
      answers.push(fits);                          //@ check
    }
  }
  return answers;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int COINS = 40;

  static int[] toss(SplittableRandom random) {
    int[] sides = new int[COINS];
    for (int c = 0; c < COINS; c++) sides[c] = random.nextInt(2);
    return sides;
  }

  static void addUp(int[][] totals, int[][] marks, int start) {
    for (int i = start; i < marks.length; i++) {
      for (int c = 0; c < COINS; c++) {            //@ build
        totals[i + 1][c] = totals[i][c] + marks[i][c];     //@ build
      }
    }
  }

  static boolean[] teamsFit(int[] shirts, int[][] orders) {
    SplittableRandom random = new SplittableRandom();      //@ toss
    Map<Integer, int[]> coins = new HashMap<>();   //@ toss
    int n = shirts.length, asked = 0;              //@ toss
    int[][] marks = new int[n][], totals = new int[n + 1][COINS];  //@ toss
    boolean[] answers = new boolean[orders.length];
    for (int i = 0; i < n; i++) {
      marks[i] = coins.computeIfAbsent(shirts[i], colour -> toss(random));         //@ toss
    }
    addUp(totals, marks, 0);
    for (int[] order : orders) {
      if (order.length == 2) {
        int place = order[0];                      //@ change
        marks[place] = coins.computeIfAbsent(order[1], colour -> toss(random));    //@ change
        addUp(totals, marks, place);
      } else {
        int k = order[2];                          //@ ask
        int[] front = totals[order[0]], end = totals[order[1] + 1];        //@ ask
        boolean fits = true;                       //@ check
        for (int c = 0; c < COINS && fits; c++) {  //@ check
          fits = (end[c] - front[c]) % k == 0;     //@ check
        }
        answers[asked++] = fits;                   //@ check
      }
    }
    return Arrays.copyOf(answers, asked);          //@ end
  }
}
`,
        cpp: `
#include <array>
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;

const int COINS = 40;

vector<bool> teamsFit(const vector<int>& shirts, const vector<vector<int>>& orders) {
  mt19937_64 random(random_device{}());            //@ toss
  unordered_map<int, array<int, COINS>> coins;     //@ toss
  auto toss = [&](int colour) {
    if (!coins.count(colour)) {
      unsigned long long bits = random();
      for (int c = 0; c < COINS; c++) coins[colour][c] = bits >> c & 1;
    }
    return colour;
  };
  int n = shirts.size();                           //@ toss
  vector<int> now = shirts;                        //@ toss
  for (int colour : now) toss(colour);             //@ toss
  vector<array<int, COINS>> totals(n + 1);         //@ toss
  auto addUp = [&](int start) {
    for (int i = start; i < n; i++) {
      const auto& sides = coins[now[i]];           //@ build
      for (int c = 0; c < COINS; c++) {            //@ build
        totals[i + 1][c] = totals[i][c] + sides[c];        //@ build
      }
    }
  };
  addUp(0);
  vector<bool> answers;
  for (const auto& order : orders) {
    if (order.size() == 2) {
      now[order[0]] = toss(order[1]);              //@ change
      addUp(order[0]);
    } else {
      int k = order[2];                            //@ ask
      const auto &front = totals[order[0]], &end = totals[order[1] + 1];   //@ ask
      bool fits = true;                            //@ check
      for (int c = 0; c < COINS && fits; c++) {    //@ check
        fits = (end[c] - front[c]) % k == 0;       //@ check
      }
      answers.push_back(fits);                     //@ check
    }
  }
  return answers;                                  //@ end
}
`,
      },
    },
    {
      id: 'coins-in-a-tree',
      name: 'Forty coins in one Fenwick tree',
      time: 'O((n + q) · t · log n)', space: 'O(t · n)',
      growth: false,
      cost: 'With 50,000 places a way through the tree has at most 16 cells, and each cell holds t = 40 counts. A change takes one such way and a question two. So 50,000 orders are at most 64 million small additions.',
      idea: [
        'The coins and the reason behind them stay the same. Only the running totals have to go, because one change spoils all totals behind it.',
        'A Fenwick tree keeps the counts of stretches of 1, 2, 4, 8 … places. Each cell holds one number for every coin. The first places of the row are put together from a few cells, at most one of each length.',
        'A change passes the new coins minus the old ones to the cells that cover the place. A question puts together the counts up to its end and takes away those in front of it.',
      ],
      right: 'Every cell always holds the exact counts for its stretch, as each change reaches all cells that cover the place. So the 40 numbers of a question are the true counts of marked children. They are all multiples of k when the teams fit. When they do not fit, each coin hides it in at most half of all cases, on its own and apart from the others: once in 2⁴⁰ questions, which is once in a trillion.',
      use: 'The best way here, for questions and changes in any mixture and with any k. It works for every question about counts that a random choice can spoil.',
      views: { shirts: { type: 'row', label: 'shirts' }, marks: { type: 'grid', label: 'is this colour marked? By coin 1, 2 and 3' }, tree: { type: 'intervals', label: 'the tree for one of the coins' } },
      *steps({ shirts, orders }) {
        const now = [...shirts], n = now.length, coins = tossed(shirts, orders), answers = []
        // The tree is drawn for one coin: the first that says no to a question
        const then = [...shirts], nos = orders.flatMap((o) => { if (o.length === 2) { then[o[0]] = o[1]; return [] } return [verdict(then, coins, o).no] }), shownCoin = nos.find((c) => c >= 0) ?? 0
        const cell = (i) => part(now, i - low(i), i - 1).filter((colour) => coins.get(colour)[shownCoin]).length, cells = () => range(1, n + 1).map(cell)
        const adds = (plus, minus) => (plus.length + minus.length > 1 ? ` Coin ${shownCoin + 1} takes ${plus.map(cell).join(' + ')}${minus.length ? ` minus ${minus.map(cell).join(' + ')}` : ''}.` : '')
        yield { at: 'toss', say: 'Each colour has tossed three coins, 40 in the code. A 1 is heads and marks the child. The places count from 0.', vars: { n }, shirts: { cells: [...now] }, marks: marksView(now, coins), tree: treeOf(range(1, n + 1).map(() => 0)) }
        yield { at: 'build', say: `Put all children into the tree. Each cell counts the marked ones below its bar. Here are the numbers of coin ${shownCoin + 1}, and every other coin has its own.`, vars: { n }, tree: treeOf(cells(), { now: range(1, n + 1) }) }
        for (const o of orders) {
          if (o.length === 2) {
            const [place, colour] = o, old = now[place], touched = coversOf(place, n)
            now[place] = colour
            yield { at: 'change', say: old === colour ? `Place ${place} gets colour ${colour} again. The coins cancel out, and nothing changes.` : `Place ${place} changes from ${old} to ${colour}. ${touched.length === 1 ? 'Only the one cell that covers it learns' : `Only the ${touched.length} cells that cover it learn`} the difference between the coins.`, vars: { place, colour }, shirts: { cells: [...now], tone: { now: [place] } }, marks: marksView(now, coins, { now: range(0, ROWS).map((c) => [c, place]) }), tree: treeOf(cells(), { now: touched }) }
            continue
          }
          const [a, b, k] = o, v = verdict(now, coins, o), plus = cellsOf(b + 1), minus = cellsOf(a), both = plus.filter((i) => minus.includes(i))
          answers.push(v.fits)
          yield {
            at: ['ask', 'check'], say: `${places(a, b)}, teams of ${k}. ${verdictText(v, k)}.${adds(plus.filter((i) => !both.includes(i)), minus.filter((i) => !both.includes(i)))}`, vars: { a, b, k, fits: v.fits }, shirts: { cells: [...now], span: { asked: [a, b] } },
            marks: marksView(now, coins, verdictTone(v, a, b)), tree: treeOf(cells(), { pair: plus.filter((i) => !both.includes(i)), gone: minus.filter((i) => !both.includes(i)) }),
          }
        }
        yield { at: 'end', say: 'All orders are done. Each of them touched only a few cells of the tree.', vars: {}, shirts: { cells: [...now] }, marks: marksView(now, coins), tree: treeOf(cells()) }
        return answers
      },
      code: {
        python: `
import random

COINS = 40

def toss():
    sides = f"{random.getrandbits(COINS):b}"       # a field of 16 bits for each coin
    return int(sides.replace("0", "0000").replace("1", "0001"), 16)

def teams_fit(shirts, orders):
    n, now = len(shirts), list(shirts)             #@ toss
    coins, answers, tree = {}, [], [0] * (n + 1)   #@ toss

    def coins_of(colour):
        if colour not in coins:
            coins[colour] = toss()
        return coins[colour]

    def add(place, change):
        i = place + 1
        while i <= n:
            tree[i] += change
            i += i & -i

    def count_of(places):
        total = 0
        while places > 0:
            total += tree[places]
            places -= places & -places
        return total

    for place, colour in enumerate(now):
        add(place, coins_of(colour))               #@ build
    for order in orders:
        if len(order) == 2:
            place, colour = order                  #@ change
            add(place, coins_of(colour) - coins_of(now[place]))    #@ change
            now[place] = colour                    #@ change
        else:
            a, b, k = order                        #@ ask
            marked = count_of(b + 1) - count_of(a) #@ ask
            fits = True                            #@ check
            while marked > 0 and fits:             #@ check
                fits = (marked & 65535) % k == 0
                marked >>= 16
            answers.append(fits)                   #@ check
    return answers                                 #@ end
`,
        js: `
const COINS = 40;

function teamsFit(shirts, orders) {
  const n = shirts.length, now = [...shirts];      //@ toss
  const coins = new Map(), answers = [];           //@ toss
  const tree = new Int32Array((n + 1) * COINS);    //@ toss
  const coinsOf = (colour) => {
    if (!coins.has(colour)) {
      coins.set(colour, Array.from({ length: COINS }, () => (Math.random() < 0.5 ? 1 : 0)));
    }
    return coins.get(colour);
  };
  const add = (place, colour, times) => {
    const sides = coinsOf(colour);
    for (let i = place + 1; i <= n; i += i & -i) {
      for (let c = 0; c < COINS; c++) tree[i * COINS + c] += times * sides[c];
    }
  };
  const addCounts = (marked, places, times) => {
    for (let i = places; i > 0; i -= i & -i) {
      for (let c = 0; c < COINS; c++) marked[c] += times * tree[i * COINS + c];
    }
  };
  for (let i = 0; i < n; i++) add(i, now[i], 1);   //@ build
  for (const order of orders) {
    if (order.length === 2) {
      const [place, colour] = order;               //@ change
      add(place, now[place], -1);                  //@ change
      add(place, colour, 1);                       //@ change
      now[place] = colour;                         //@ change
    } else {
      const [a, b, k] = order, marked = new Int32Array(COINS);     //@ ask
      addCounts(marked, b + 1, 1);                 //@ ask
      addCounts(marked, a, -1);                    //@ ask
      const fits = marked.every((m) => m % k === 0);       //@ check
      answers.push(fits);                          //@ check
    }
  }
  return answers;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int COINS = 40;

  static int[] toss(SplittableRandom random) {
    int[] sides = new int[COINS];
    for (int c = 0; c < COINS; c++) sides[c] = random.nextInt(2);
    return sides;
  }

  static void add(int[][] tree, int place, int[] sides, int times) {
    for (int i = place + 1; i < tree.length; i += i & -i) {
      for (int c = 0; c < COINS; c++) tree[i][c] += times * sides[c];
    }
  }

  static void addCounts(int[][] tree, int[] marked, int places, int times) {
    for (int i = places; i > 0; i -= i & -i) {
      for (int c = 0; c < COINS; c++) marked[c] += times * tree[i][c];
    }
  }

  static boolean[] teamsFit(int[] shirts, int[][] orders) {
    SplittableRandom random = new SplittableRandom();      //@ toss
    Map<Integer, int[]> coins = new HashMap<>();   //@ toss
    int n = shirts.length, asked = 0;              //@ toss
    int[][] marks = new int[n][], tree = new int[n + 1][COINS];    //@ toss
    boolean[] answers = new boolean[orders.length];
    for (int i = 0; i < n; i++) {
      marks[i] = coins.computeIfAbsent(shirts[i], colour -> toss(random));
      add(tree, i, marks[i], 1);                   //@ build
    }
    for (int[] order : orders) {
      if (order.length == 2) {
        int place = order[0];                      //@ change
        add(tree, place, marks[place], -1);        //@ change
        marks[place] = coins.computeIfAbsent(order[1], colour -> toss(random));    //@ change
        add(tree, place, marks[place], 1);         //@ change
      } else {
        int a = order[0], b = order[1], k = order[2];      //@ ask
        int[] marked = new int[COINS];             //@ ask
        addCounts(tree, marked, b + 1, 1);         //@ ask
        addCounts(tree, marked, a, -1);            //@ ask
        boolean fits = true;                       //@ check
        for (int m : marked) {                     //@ check
          if (m % k != 0) fits = false;            //@ check
        }
        answers[asked++] = fits;                   //@ check
      }
    }
    return Arrays.copyOf(answers, asked);          //@ end
  }
}
`,
        cpp: `
#include <array>
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;

const int COINS = 40;
using Row = array<int, COINS>;

vector<bool> teamsFit(const vector<int>& shirts, const vector<vector<int>>& orders) {
  mt19937_64 random(random_device{}());            //@ toss
  unordered_map<int, Row> coins;                   //@ toss
  int n = shirts.size();                           //@ toss
  vector<int> now = shirts;                        //@ toss
  vector<Row> tree(n + 1);                         //@ toss
  auto coinsOf = [&](int colour) {
    if (!coins.count(colour)) {
      unsigned long long bits = random();
      for (int c = 0; c < COINS; c++) coins[colour][c] = bits >> c & 1;
    }
    return coins[colour];
  };
  auto add = [&](int place, int colour, int times) {
    Row sides = coinsOf(colour);
    for (int i = place + 1; i <= n; i += i & -i) {
      for (int c = 0; c < COINS; c++) tree[i][c] += times * sides[c];
    }
  };
  auto addCounts = [&](Row& marked, int places, int times) {
    for (int i = places; i > 0; i -= i & -i) {
      for (int c = 0; c < COINS; c++) marked[c] += times * tree[i][c];
    }
  };
  for (int i = 0; i < n; i++) add(i, now[i], 1);   //@ build
  vector<bool> answers;
  for (const auto& order : orders) {
    if (order.size() == 2) {
      int place = order[0], colour = order[1];     //@ change
      add(place, now[place], -1);                  //@ change
      add(place, colour, 1);                       //@ change
      now[place] = colour;                         //@ change
    } else {
      int a = order[0], b = order[1], k = order[2];        //@ ask
      Row marked{};                                //@ ask
      addCounts(marked, b + 1, 1);                 //@ ask
      addCounts(marked, a, -1);                    //@ ask
      bool fits = true;                            //@ check
      for (int m : marked) {                       //@ check
        if (m % k != 0) fits = false;              //@ check
      }
      answers.push_back(fits);                     //@ check
    }
  }
  return answers;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only asks whether the number of children fits',
      js: `
function teamsFit(shirts, orders) {
  return orders.filter((order) => order.length === 3).map(([a, b, k]) => (b - a + 1) % k === 0);
}
`,
    },
    {
      name: 'Asks for at least one team of each colour',
      js: `
function teamsFit(shirts, orders) {
  const now = [...shirts], answers = [];
  for (const order of orders) {
    if (order.length === 2) {
      now[order[0]] = order[1];
      continue;
    }
    const [a, b, k] = order, count = new Map();
    for (let i = a; i <= b; i++) count.set(now[i], (count.get(now[i]) ?? 0) + 1);
    answers.push([...count.values()].every((c) => c >= k));
  }
  return answers;
}
`,
    },
    {
      name: 'Adds up the colours',
      js: `
function teamsFit(shirts, orders) {
  const now = [...shirts], answers = [];
  for (const order of orders) {
    if (order.length === 2) {
      now[order[0]] = order[1];
      continue;
    }
    const [a, b, k] = order;
    let sum = 0;
    for (let i = a; i <= b; i++) sum += now[i];
    answers.push((b - a + 1) % k === 0 && sum % k === 0);
  }
  return answers;
}
`,
    },
    {
      name: 'Tosses a single coin',
      js: `
function teamsFit(shirts, orders) {
  const now = [...shirts], answers = [];
  const heads = (colour) => (Math.imul(colour, 0x9E3779B1) >>> 30) & 1;
  for (const order of orders) {
    if (order.length === 2) {
      now[order[0]] = order[1];
      continue;
    }
    const [a, b, k] = order;
    let marked = 0;
    for (let i = a; i <= b; i++) marked += heads(now[i]);
    answers.push((b - a + 1) % k === 0 && marked % k === 0);
  }
  return answers;
}
`,
    },
    {
      name: 'Chooses the colours by their bits',
      js: `
function teamsFit(shirts, orders) {
  const now = [...shirts], answers = [];
  for (const order of orders) {
    if (order.length === 2) {
      now[order[0]] = order[1];
      continue;
    }
    const [a, b, k] = order;
    let fits = (b - a + 1) % k === 0;
    for (let bit = 0; bit < 30 && fits; bit++) {
      let marked = 0;
      for (let i = a; i <= b; i++) marked += (now[i] >> bit) & 1;
      fits = marked % k === 0;
    }
    answers.push(fits);
  }
  return answers;
}
`,
    },
    {
      name: 'Joins the random numbers with XOR',
      js: `
function teamsFit(shirts, orders) {
  const now = [...shirts], answers = [], number = new Map();
  for (const order of orders) {
    if (order.length === 2) {
      now[order[0]] = order[1];
      continue;
    }
    const [a, b, k] = order;
    let all = 0;
    for (let i = a; i <= b; i++) {
      if (!number.has(now[i])) number.set(now[i], 1 + Math.floor(Math.random() * 2 ** 30));
      all ^= number.get(now[i]);
    }
    answers.push((b - a + 1) % k === 0 && all === 0);
  }
  return answers;
}
`,
    },
    {
      name: 'Forgets the changes',
      js: `
function teamsFit(shirts, orders) {
  const answers = [];
  for (const [a, b, k] of orders) {
    if (k === undefined) continue;
    const count = new Map();
    for (let i = a; i <= b; i++) count.set(shirts[i], (count.get(shirts[i]) ?? 0) + 1);
    answers.push([...count.values()].every((c) => c % k === 0));
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at how many there are', text: 'The number of children must be a multiple of k, but that is not enough. Each colour has to be one on its own.', wrong: 'Only asks whether the number of children fits', shows: { shirts: [5, 8, 8, 8], orders: [[0, 3, 2]] } },
    { title: 'One coin for each colour', text: 'A single random choice finds a wrong range only every second time. When both colours that do not fit show the same side, their leftovers hide each other. It takes many coins that know nothing of each other.', wrong: 'Tosses a single coin', shows: { shirts: [1, 2, 3, 4, 5, 6], orders: [[0, 1, 2], [1, 2, 2], [2, 3, 2], [3, 4, 2], [4, 5, 2]] } },
    { title: 'A choice that anybody can work out', text: 'The bits of the colour numbers look like thirty coins for free. But then somebody can pick colours that fool all of them at once. Only a toss inside the program is safe from that.', wrong: 'Chooses the colours by their bits', shows: { shirts: [3, 5, 9, 15], orders: [[0, 3, 2]] } },
    { title: 'XOR for groups of any size', text: 'XOR cancels pairs. That answers the question for k = 2 and for no other k. For groups of any size the children have to be counted.', wrong: 'Joins the random numbers with XOR', shows: { shirts: [4, 4, 4], orders: [[0, 2, 3]] } },
  ],
  questions: [
    { q: 'How often will an answer be wrong?', a: 'Only a false true can happen, and for one question its chance is at most 1 in 2⁴⁰, about a trillion. With 50,000 questions in a run that is one wrong run in 22 million.' },
    { q: 'Is there a way without chance that is fast enough?', a: 'One can sort the questions by blocks of the row and of time and move the range bit by bit, with a counter for each colour. That takes about n to the power of 5/3 steps, 70 million for these limits, each with several looks into memory. It is exact, but much longer to write and too slow in Python.' },
    { q: 'Why not give each colour one large random number and look at the sum?', a: 'For large k that works well, since a wrong sum is a multiple of k only once in k times. But for k = 2 only the last bit of the sum matters, and that is a single coin again.' },
    { q: 'Why does Python use one long number?', a: 'Forty counts of up to 50,000 fit into forty fields of 16 bits. Python adds such a number of 640 bits in one step, which is much quicker than a loop over forty small ones.' },
  ],
  related: ['do-two-ranges-hold-the-same-things', 'stretches-in-which-each-value-occurs-exactly-three-times', 'build-a-fenwick-tree', 'different-values-in-a-range'],
}
