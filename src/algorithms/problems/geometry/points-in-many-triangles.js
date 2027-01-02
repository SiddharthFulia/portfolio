const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`.replaceAll('-', '−')
const some = (n) => `${n} ${n === 1 ? 'find' : 'finds'}`
const two = (v) => Math.round(v * 100) / 100
// Above 0 when r lies to the left of the way from p to q
const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
const inside = (p, q, r, f) => { const s = side(p, q, f) > 0; return side(q, r, f) > 0 === s && side(r, p, f) > 0 === s }
const fromLeft = (pegs) => [...pegs].sort((a, b) => a[0] - b[0] || a[1] - b[1])
const rankOf = (pegs) => { const order = pegs.map((_, i) => i).sort((i, j) => pegs[i][0] - pegs[j][0] || pegs[i][1] - pegs[j][1]), rank = []; order.forEach((i, k) => { rank[i] = k }); return rank }
// The finds in the curtain that hangs from the string between p and q, where p is not right of q
const curtain = (p, q, finds) => finds.flatMap((f, i) => (f[0] > p[0] && f[0] <= q[0] && side(p, q, f) < 0 ? [i] : []))
// Pegs first, then the finds. `hang` names two pegs and adds the two places below them on the ground
function site(pegs, finds, { lines = [], shape, hang, tone = {} } = {}) {
  const n = pegs.length, m = finds.length, low = Math.min(0, ...pegs.map((p) => p[1] - 1), ...finds.map((f) => f[1] - 1)), ground = hang ? hang.map((i) => [pegs[i][0], low]) : []
  return {
    points: [...pegs, ...finds, ...ground], lines,
    ...(hang && pegs[hang[0]][0] !== pegs[hang[1]][0] ? { shape: { of: [hang[0], hang[1], n + m + 1, n + m], tone: 'pair' } } : shape ? { shape } : {}),
    tone: { kept: range(0, n), ...(hang ? { gone: [n + m, n + m + 1] } : {}), ...tone },
  }
}
// Three different numbers below n
const trio = (r, n) => {
  const a = r.int(0, n - 1), b = (a + r.int(1, n - 1)) % n
  let c = r.int(0, n - 3)
  for (const taken of [Math.min(a, b), Math.max(a, b)]) if (c >= taken) c++
  return [a, b, c]
}
const few = (n) => Math.max(3, Math.min(400, n >> 1))
const SITE = { type: 'plane', label: 'pegs and finds' }
const TABLE = { type: 'grid', look: 'table', label: 'finds below the string from row to column' }

export default {
  rank: 30030,
  title: 'Points in many triangles',
  known: ['inclusion and exclusion'],
  also: ['count points inside triangles', 'triangle queries with precomputation', 'points below each segment', 'triangle counting offline'],
  level: 'very hard',
  sections: ['arrays', 'offline-methods'],
  parts: { geometry: 'point-in-polygon', arrays: 'prefix-sums', 'offline-methods': 'many-questions-at-once' },
  tags: ['geometry', 'prefix sums', 'sorting', 'binary search', 'counting'],
  topics: [],
  about: 'Thousands of triangles between the same pegs: tell for each one how many of 10,000 points lie inside it.',

  task: [
    'On a dig, wooden pegs stand in the ground at the places `pegs`, and everything that was found is noted in `finds`. Both are lists of places `[x, y]`.',
    'For the report many areas are looked at. Each entry `[a, b, c]` of `areas` names three different pegs, counted from 0 and in any order. A string around these three makes a triangle.',
    'Return a list with the number of finds inside the triangle for each area. Other pegs inside do not count.',
    'No three pegs stand on one line, and no find lies on the straight line through two pegs. So a find is always clearly inside or outside.',
  ],
  call: {
    name: 'findsInside',
    takes: {
      pegs: { type: 'int[][]', label: 'Places of the pegs', min: -1000000, max: 1000000, least: 3, upTo: 400, wide: 2, most: 5 },
      finds: { type: 'int[][]', label: 'Places of the finds', min: -1000000, max: 1000000, least: 1, upTo: 10000, wide: 2, most: 7 },
      areas: { type: 'int[][]', label: 'Three pegs for each area', min: 0, max: 399, least: 1, upTo: 200000, wide: 3, most: 4 },
    },
    gives: 'int[]',
    valid({ pegs, finds, areas }) {
      if (pegs.some((p) => p.length !== 2) || finds.some((p) => p.length !== 2)) return 'Every peg and every find needs exactly two numbers, x and y.'
      if (areas.some((t) => t.length !== 3 || t[0] === t[1] || t[1] === t[2] || t[0] === t[2])) return 'Every area needs three different pegs.'
      if (areas.some((t) => t.some((i) => i >= pegs.length))) return `The pegs are counted from 0 to ${pegs.length - 1}.`
      if (pegs.length * pegs.length * finds.length > 40000) return
      for (let i = 0; i < pegs.length; i++) for (let j = 0; j < i; j++) {
        if (range(0, j).some((k) => side(pegs[i], pegs[j], pegs[k]) === 0)) return 'Three pegs stand on one line.'
        if (finds.some((f) => side(pegs[i], pegs[j], f) === 0)) return 'A find lies on the line through two pegs.'
      }
    },
  },
  examples: [
    { in: { pegs: [[1, 4], [9, 6], [5, 9], [6, 1]], finds: [[5, 6], [4, 2], [7, 5], [6, 7], [6, 3]], areas: [[0, 2, 1], [1, 3, 0], [2, 3, 0]] }, out: [2, 2, 1], why: 'The first triangle holds (5, 6) and (6, 7), the second one (7, 5) and (6, 3), the third one only (5, 6). The find (4, 2) is in none of them.' },
    { in: { pegs: [[-3, 0], [2, 7], [2, -4]], finds: [[1, 1], [3, 1], [-4, 0]], areas: [[1, 0, 2]] }, out: [1], why: 'Only (1, 1) is inside. One side of this triangle runs straight up and down, and (3, 1) lies just right of it.' },
  ],
  limits: [
    { is: '3 to 400 pegs', so: 'There are only 79,800 pairs of pegs, but more than 10 million triangles.' },
    { is: 'Up to 10,000 finds and 200,000 areas', so: 'Looking at every find for every area makes 2 billion looks with up to three checks each.' },
    { is: 'x and y from -1,000,000 to 1,000,000', so: 'The products in a test for left or right reach 8 trillion. They need 64 bits.' },
  ],
  hints: [
    'There are far fewer pairs of pegs than areas. What could you count for each pair, so that a triangle can be put together from its three sides?',
    'Let a curtain hang from each string down to the ground and count the finds in it. Lay the three curtains of a triangle over each other. Which finds are covered how often?',
    'To fill the table quickly, take one peg and sort everything right of it by steepness. Then a binary search tells how many finds lie below a line from this peg. What is too much, if the line should end at the second peg?',
  ],
  asks: {
    views: { site: SITE },
    *steps({ pegs, finds, areas }) {
      const n = pegs.length
      yield { say: 'Four pegs and five finds. The pegs are counted from 0 in the order of the list.', site: site(pegs, finds) }
      for (const [q, t] of areas.slice(0, 2).entries()) {
        const got = finds.flatMap((f, i) => (inside(...t.map((i) => pegs[i]), f) ? [n + i] : [])), third = pegs.findIndex((_, i) => !t.includes(i))
        yield { say: `Area ${q + 1} is a string around the pegs ${t.map((i) => name(pegs[i])).join(', ')}. It holds ${some(got.length)}${q ? '. The direction of the string does not matter.' : `, and the peg ${name(pegs[third])} has nothing to do with it.`}`, site: site(pegs, finds, { shape: { of: t, tone: 'good' }, tone: { good: got } }) }
      }
      yield { say: 'All areas use the same pegs and the same finds. The answer is [2, 2, 1].', site: site(pegs, finds) }
    },
  },
  hidden: [
    { name: 'The middle peg is the lowest', in: { pegs: [[-2, 6], [7, 5], [3, -1]], finds: [[2, 3]], areas: [[0, 1, 2]] }, breaks: 'Always taking the long curtain away from the two short ones. Here the middle peg is below the long string, and that gives −1.', catches: ['Takes the middle peg always above'] },
    { name: 'Straight below the middle peg', in: { pegs: [[0, 3], [8, 4], [4, 9]], finds: [[4, 1], [4, -3]], areas: [[1, 2, 0]] }, breaks: 'Hanging both curtains at the middle peg, or none. The two finds straight below it then count twice or not at all, and something is left over.', catches: ['Counts finds straight below the middle peg twice', 'Leaves out finds at the x of a peg'] },
    { name: 'Straight below the last peg', in: { pegs: [[1, 8], [9, 7], [5, 2]], finds: [[9, 3], [9, -1], [5, 4]], areas: [[0, 2, 1]] }, breaks: 'Finds behind the triangle or at its very end. Two of them lie straight below the peg farthest right, and only (5, 4) is inside.' },
    { name: 'Everything lies behind', in: { pegs: [[0, 0], [6, 2], [3, 7]], finds: [[9, 1], [12, -5], [20, 2], [7, 4]], areas: [[0, 1, 2]] }, breaks: 'Counting below a line that never ends. All four finds are right of the last peg, and still some lie below one line and not below another.', catches: ['Counts on behind the second peg'] },
    { name: 'Two pegs above each other', in: { pegs: [[4, 1], [4, 8], [-3, 5], [11, 4]], finds: [[3, 5], [5, 5], [-5, 5], [12, 1]], areas: [[0, 1, 2], [1, 3, 0]] }, breaks: 'Dividing by 0. The string between the first two pegs runs straight up, and its curtain holds nothing.' },
    { name: 'One triangle in all six orders', in: { pegs: [[2, 9], [8, 7], [5, 1]], finds: [[5, 6], [6, 4], [4, 1], [3, 2], [7, 0]], areas: [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]] }, breaks: 'Expecting an order of the pegs. The same triangle is named in six ways, three with the clock and three against it.', catches: ['Asks only for left of all three strings', 'Expects the pegs of an area from left to right'] },
    { name: 'Pegs inside the triangle', in: { pegs: [[0, 0], [12, 1], [5, 11], [5, 4], [7, 3]], finds: [[4, 2], [1, 9]], areas: [[0, 1, 2], [3, 1, 2]] }, breaks: 'Taking pegs for finds. Two other pegs stand in the first triangle, but only one find lies there.', catches: ['Counts pegs as finds'] },
    { name: 'The corners of the map', in: { pegs: [[-1000000, -1000000], [1000000, -999999], [1, 1000000]], finds: [[3, 4], [-1000000, 1000000], [1000000, -1000000], [-400000, 300000], [-600000, -500000], [200000, 100000], [600000, -300000]], areas: [[0, 2, 1]] }, breaks: 'Products in 32 bits. The differences go up to 2 million, and a product of two such numbers needs 42 bits.', catches: ['Products in 32 bits'] },
    { name: 'Just beyond 32 bits', in: { pegs: [[0, 0], [70000, 1000], [20000, 66000]], finds: [[5001, 4502], [2501, 7002], [5001, 12002], [60001, 50002]], areas: [[0, 1, 2], [2, 1, 0]] }, breaks: 'The same with smaller numbers. 70,000 times 66,000 is already more than 32 bits can hold.', catches: ['Products in 32 bits'] },
    { name: 'Thirty pegs', size: 60, make: 'random', breaks: 'Mixing up the numbers of the pegs after sorting them. The areas use the numbers from the list, the table those from left to right.', catches: ['Takes the middle peg always above', 'Products in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Looking at all finds for each area. Together that is 2 billion tests.', catches: ['every-find', 'curtains: python'], near: ['curtains: js, java, cpp'] },
    { name: 'Largest size, pegs on both sides', size: 200000, make: (r, n) => { const k = few(n); return { pegs: range(0, k).map((i) => [(i % 2 ? 1 : -1) * r.int(900000, 1000000), r.int(-1000000, 1000000)]), finds: r.list(Math.min(10000, n), () => [r.int(-800000, 800000), r.int(-1000000, 1000000)]), areas: r.list(n, () => trio(r, k)) } }, breaks: 'Counting each curtain find by find. Half of the strings run from one side to the other, and below or above each of them lie all 10,000.', catches: ['every-find', 'curtains: python'], near: ['curtains: js, java, cpp'] },
    { name: 'Largest size, finds above and below pegs', size: 200000, make: (r, n) => { const k = few(n), pegs = range(0, k).map((i) => [Math.floor((2000000 / k) * i) - 1000000 + r.int(0, 400), r.int(-500000, 500000)]); return { pegs: r.shuffle(pegs), finds: r.list(Math.min(10000, n), () => [r.pick(pegs)[0], r.int(-1000000, 1000000)]), areas: r.list(n, () => trio(r, k)) } }, breaks: 'The x of a peg in both curtains or in none. Here every single find lies straight above or below some peg.', catches: ['every-find', 'curtains: python'], near: ['curtains: js, java, cpp'] },
  ],
  random(r, n) {
    if (n) {
      const all = new Set(), far = () => { for (;;) { const p = [r.int(-1000000, 1000000), r.int(-1000000, 1000000)]; if (!all.has(String(p))) { all.add(String(p)); return p } } }
      const pegs = r.list(few(n), far), finds = r.list(Math.min(10000, n), far)
      return { pegs, finds, areas: r.list(n, () => trio(r, pegs.length)) }
    }
    const pegs = [], finds = [], many = r.int(3, 5), m = r.int(1, 7)
    for (let t = 0; t < 60 && pegs.length < many; t++) { const p = [r.int(0, 9), r.int(1, 9)]; if (!pegs.some((a, i) => String(a) === String(p) || pegs.some((b, j) => j < i && side(a, b, p) === 0))) pegs.push(p) }
    if (pegs.length < 3) pegs.splice(0, pegs.length, [1, 2], [7, 3], [4, 9])
    for (let t = 0; t < 90 && finds.length < m; t++) { const p = r.chance(0.4) ? [r.pick(pegs)[0], r.int(0, 9)] : [r.int(0, 9), r.int(0, 9)]; if (!pegs.some((a, i) => pegs.some((b, j) => j < i && side(a, b, p) === 0))) finds.push(p) }
    if (!finds.length) finds.push([-1000, 1])
    return { pegs, finds, areas: r.list(r.int(1, 4), () => r.shuffle(range(0, pegs.length)).slice(0, 3)) }
  },
  worst: (n) => ({ pegs: range(0, few(n)).map((i) => [i * 2 - 400, i * i * 3 - 200000]), finds: range(0, Math.min(10000, n)).map((i) => [(i * 7919) % 801 - 400, ((i * 104729) % 400000) * 2 + 1]), areas: range(0, n).map((i) => [0, 1, 2].map((k) => (i * 7 + k) % few(n))) }),

  approaches: [
    {
      id: 'every-find',
      name: 'Look at every find for every area',
      time: 'O(q · m)', space: 'O(1)', growth: false,
      cost: 'With q areas and m finds that is q · m tests, each with up to three products of differences. 200,000 areas and 10,000 finds make 2 billion tests.',
      idea: [
        'Walk once around the triangle. A find is inside if it lies on the same side of all three strings, always left or always right.',
        'For the string from p to q the sign of `(q.x − p.x) · (f.y − p.y) − (q.y − p.y) · (f.x − p.x)` tells the side of the find f. It is never 0 here.',
        'The direction of the walk depends on the order in which the pegs were named. So do not ask for “left”, ask whether all three signs are equal.',
      ],
      right: 'The inside of a triangle is what its three lines have in common on their inner sides. When you walk around it, the inner side is always on the same hand. And no place lies on the outer side of all three strings, so three equal signs can only mean inside.',
      use: 'For a few areas, or when the finds change all the time.',
      views: { site: SITE },
      *steps({ pegs, finds, areas }) {
        const n = pegs.length, answer = []
        yield { at: [], say: `${areas.length} ${areas.length === 1 ? 'area' : 'areas'} and ${some(finds.length)}: that makes ${areas.length * finds.length} tests.`, vars: {}, site: site(pegs, finds) }
        for (const t of areas) {
          const c = t.map((i) => pegs[i]), got = range(0, finds.length).filter((i) => inside(...c, finds[i])), out = range(0, finds.length).filter((i) => !got.includes(i)), left = side(...c) > 0
          answer.push(got.length)
          yield { at: ['sides', ...(got.length ? ['count'] : [])], say: `Around ${c.map(name).join(', ')} the inside is on the ${left ? 'left' : 'right'}. ${some(got.length)} ${got.length === 1 ? 'lies' : 'lie'} there for all three strings.`, vars: { answer: [...answer] }, site: site(pegs, finds, { shape: { of: t, tone: 'pair' }, tone: { good: got.map((i) => n + i), bad: out.map((i) => n + i) } }) }
        }
        yield { at: 'done', say: `All areas are done. The answer is [${answer.join(', ')}].`, vars: { answer: [...answer] }, site: site(pegs, finds) }
        return answer
      },
      code: {
        python: `
def side(p, q, r):                       # above 0 when r lies left of the way from p to q
    return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])

def finds_inside(pegs, finds, areas):
    answer = []
    for a, b, c in areas:
        p, q, r = pegs[a], pegs[b], pegs[c]
        count = 0
        for f in finds:
            left = side(p, q, f) > 0                         #@ sides
            if (side(q, r, f) > 0) == left and (side(r, p, f) > 0) == left:        #@ sides
                count += 1                                   #@ count
        answer.append(count)
    return answer                                            #@ done
`,
        js: `
function side(p, q, r) {                 // above 0 when r lies left of the way from p to q
  return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
}

function findsInside(pegs, finds, areas) {
  const answer = [];
  for (const [a, b, c] of areas) {
    const p = pegs[a], q = pegs[b], r = pegs[c];
    let count = 0;
    for (const f of finds) {
      const left = side(p, q, f) > 0;                        //@ sides
      if (side(q, r, f) > 0 === left && side(r, p, f) > 0 === left) {              //@ sides
        count++;                                             //@ count
      }
    }
    answer.push(count);
  }
  return answer;                                             //@ done
}
`,
        java: `
class Solution {
  static long side(int[] p, int[] q, int[] r) {    // above 0 when r lies left of p to q
    return (long) (q[0] - p[0]) * (r[1] - p[1]) - (long) (q[1] - p[1]) * (r[0] - p[0]);
  }

  static int[] findsInside(int[][] pegs, int[][] finds, int[][] areas) {
    int[] answer = new int[areas.length];
    for (int i = 0; i < areas.length; i++) {
      int[] p = pegs[areas[i][0]], q = pegs[areas[i][1]], r = pegs[areas[i][2]];
      int count = 0;
      for (int[] f : finds) {
        boolean left = side(p, q, f) > 0;                    //@ sides
        if (side(q, r, f) > 0 == left && side(r, p, f) > 0 == left) {              //@ sides
          count++;                                           //@ count
        }
      }
      answer[i] = count;
    }
    return answer;                                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long side(const vector<int>& p, const vector<int>& q, const vector<int>& r) {
  return 1LL * (q[0] - p[0]) * (r[1] - p[1]) - 1LL * (q[1] - p[1]) * (r[0] - p[0]);
}

vector<int> findsInside(const vector<vector<int>>& pegs, const vector<vector<int>>& finds,
                        const vector<vector<int>>& areas) {
  vector<int> answer;
  for (const auto& t : areas) {
    const auto &p = pegs[t[0]], &q = pegs[t[1]], &r = pegs[t[2]];
    int count = 0;
    for (const auto& f : finds) {
      bool left = side(p, q, f) > 0;                         //@ sides
      if (side(q, r, f) > 0 == left && side(r, p, f) > 0 == left) {                //@ sides
        count++;                                             //@ count
      }
    }
    answer.push_back(count);
  }
  return answer;                                             //@ done
}
`,
      },
    },
    {
      id: 'curtains',
      name: 'Count below every string, then add and subtract',
      time: 'O(n² · m + q)', space: 'O(n² + m)', growth: false,
      cost: 'n pegs make about n² / 2 pairs, and each pair looks at the finds between its two pegs. 400 pegs and 10,000 finds make up to 798 million looks. An area then only needs three entries.',
      idea: [
        'Let a curtain hang from the string between two pegs straight down to the ground. Count the finds in it, for every pair of pegs, and keep the numbers in a table.',
        'Now name the pegs of an area a, b, c from left to right. The curtains of a to b and of b to c hang side by side and are together as wide as the one of a to c. If b stands above the long string, the two short curtains cover the triangle and everything below it. Take away the curtain of a to c, and the triangle is left.',
        'If b stands below the long string, it is the other way round: a to c covers more, and the difference is negative. So the answer is always `|ab + bc − ac|`.',
        'A curtain holds the finds right of its left peg, up to and including the x of its right peg. So a find straight below b hangs in only one of the two.',
      ],
      right: 'Take any find. Left of a or right of c it is in no curtain. In between it is in exactly one of the two short curtains if it lies below their string, and in the long one if it lies below that string. Below both it counts 1 − 1 = 0, above both 0. Only between the strings one of them is left, always with the same sign. And between the strings means inside the triangle.',
      use: 'When there are many areas but few pegs. The same sums work for any shape between the pegs, one curtain for each side.',
      views: { site: SITE, below: TABLE },
      *steps({ pegs, finds, areas }) {
        const p = fromLeft(pegs), n = p.length, rank = rankOf(pegs), below = range(0, n).map(() => range(0, n).map(() => '·')), answer = []
        const table = (tone = {}) => ({ rows: below.map((r) => [...r]), top: range(0, n), left: range(0, n), tone })
        yield { at: 'order', say: `Name the pegs from left to right: ${p.map((q, i) => `${i} is ${name(q)}`).join(', ')}.`, vars: {}, site: site(p, finds), below: table() }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const got = curtain(p[i], p[j], finds)
          below[i][j] = got.length
          yield { at: ['pair', ...(got.length ? ['count'] : [])], say: `The curtain from ${name(p[i])} to ${name(p[j])} holds ${some(got.length)}.${finds.some((f) => f[0] === p[i][0] && side(p[i], p[j], f) < 0) ? ` The x of its left peg, ${p[i][0]}, does not belong to it.` : finds.some((f) => f[0] === p[j][0] && side(p[i], p[j], f) < 0) ? ` The x of its right peg, ${p[j][0]}, belongs to it.` : ''}`, vars: { i, j }, site: site(p, finds, { hang: [i, j], tone: { now: [i, j], good: got.map((k) => n + k) } }), below: table({ now: [[i, j]] }) }
        }
        for (const t of areas) {
          const [i, j, k] = t.map((v) => rank[v]).sort((a, b) => a - b), sum = below[i][j] + below[j][k] - below[i][k], got = range(0, finds.length).filter((f) => inside(p[i], p[j], p[k], finds[f]))
          answer.push(Math.abs(sum))
          yield { at: 'combine', say: `Area ${name(pegs[t[0]])}, ${name(pegs[t[1]])}, ${name(pegs[t[2]])}: two short curtains minus the long one, ${below[i][j]} + ${below[j][k]} − ${below[i][k]} = ${String(sum).replace('-', '−')}. ${sum < 0 ? `The middle peg is below, so drop the sign: ${-sum}.` : `So ${sum}.`}`, vars: { answer: [...answer] }, site: site(p, finds, { shape: { of: [i, j, k], tone: 'good' }, tone: { good: got.map((f) => n + f) } }), below: table({ good: [[i, j], [j, k]], bad: [[i, k]] }) }
        }
        yield { at: 'done', say: `Every area took three looks into the table. The answer is [${answer.join(', ')}].`, vars: { answer: [...answer] }, site: site(p, finds), below: table() }
        return answer
      },
      code: {
        python: `
from bisect import bisect_right

def finds_inside(pegs, finds, areas):
    n = len(pegs)
    order = sorted(range(n), key=lambda i: pegs[i])          #@ order
    rank = [0] * n
    for k, i in enumerate(order):
        rank[i] = k                                          #@ order
    p, f = [pegs[i] for i in order], sorted(finds)
    xs = [x for x, y in f]
    first = [bisect_right(xs, x) for x, y in p]              # the first find right of each peg
    below = [[0] * n for _ in p]
    for i in range(n):
        for j in range(i + 1, n):
            (x, y), dx, dy = p[i], p[j][0] - p[i][0], p[j][1] - p[i][1]            #@ pair
            for u, v in f[first[i]:first[j]]:                #@ pair
                if dx * (v - y) < dy * (u - x):
                    below[i][j] += 1                         #@ count
    answer = []
    for area in areas:
        a, b, c = sorted(rank[v] for v in area)              #@ combine
        answer.append(abs(below[a][b] + below[b][c] - below[a][c]))                #@ combine
    return answer                                            #@ done
`,
        js: `
function findsInside(pegs, finds, areas) {
  const n = pegs.length;
  const order = pegs.map((_, i) => i);
  order.sort((i, j) => pegs[i][0] - pegs[j][0] || pegs[i][1] - pegs[j][1]);        //@ order
  const rank = [], p = order.map((i) => pegs[i]);
  order.forEach((i, k) => { rank[i] = k; });                 //@ order
  const f = [...finds].sort((a, b) => a[0] - b[0]);
  const first = p.map(() => 0);          // the first find right of each peg
  for (let i = 0; i < n; i++) {
    while (first[i] < f.length && f[first[i]][0] <= p[i][0]) first[i]++;
  }
  const below = p.map(() => new Int32Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const [x, y] = p[i], dx = p[j][0] - x, dy = p[j][1] - y;                     //@ pair
      let count = 0;
      for (let k = first[i]; k < first[j]; k++) {            //@ pair
        if (dx * (f[k][1] - y) < dy * (f[k][0] - x)) {
          count++;                                           //@ count
        }
      }
      below[i][j] = count;
    }
  }
  return areas.map((area) => {                               //@ done
    const [a, b, c] = area.map((v) => rank[v]).sort((u, v) => u - v);              //@ combine
    return Math.abs(below[a][b] + below[b][c] - below[a][c]);                      //@ combine
  });
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] findsInside(int[][] pegs, int[][] finds, int[][] areas) {
    int n = pegs.length;
    int[][] p = new int[n][], f = finds.clone();
    for (int i = 0; i < n; i++) p[i] = new int[] {pegs[i][0], pegs[i][1], i};
    Arrays.sort(p, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);            //@ order
    Arrays.sort(f, (a, b) -> Integer.compare(a[0], b[0]));
    int[] rank = new int[n], first = new int[n];   // first: the first find right of a peg
    for (int k = 0; k < n; k++) {
      rank[p[k][2]] = k;                                     //@ order
      while (first[k] < f.length && f[first[k]][0] <= p[k][0]) first[k]++;
    }
    int[][] below = new int[n][n];
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        long x = p[i][0], y = p[i][1], dx = p[j][0] - x, dy = p[j][1] - y;         //@ pair
        int count = 0;
        for (int k = first[i]; k < first[j]; k++) {          //@ pair
          if (dx * (f[k][1] - y) < dy * (f[k][0] - x)) {
            count++;                                         //@ count
          }
        }
        below[i][j] = count;
      }
    }
    int[] answer = new int[areas.length];
    for (int i = 0; i < areas.length; i++) {
      int[] t = {rank[areas[i][0]], rank[areas[i][1]], rank[areas[i][2]]};         //@ combine
      Arrays.sort(t);                                        //@ combine
      answer[i] = Math.abs(below[t[0]][t[1]] + below[t[1]][t[2]] - below[t[0]][t[2]]);
    }
    return answer;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

vector<int> findsInside(const vector<vector<int>>& pegs, vector<vector<int>> finds,
                        const vector<vector<int>>& areas) {
  int n = pegs.size(), m = finds.size();
  vector<int> order(n), rank(n), first(n);   // first: the first find right of a peg
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int i, int j) { return pegs[i] < pegs[j]; });  //@ order
  sort(finds.begin(), finds.end());
  for (int k = 0; k < n; k++) {
    rank[order[k]] = k;                                      //@ order
    while (first[k] < m && finds[first[k]][0] <= pegs[order[k]][0]) first[k]++;
  }
  vector<vector<int>> below(n, vector<int>(n));
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      const auto &p = pegs[order[i]], &q = pegs[order[j]];   //@ pair
      long long x = p[0], y = p[1], dx = q[0] - x, dy = q[1] - y;                  //@ pair
      int count = 0;
      for (int k = first[i]; k < first[j]; k++) {            //@ pair
        if (dx * (finds[k][1] - y) < dy * (finds[k][0] - x)) {
          count++;                                           //@ count
        }
      }
      below[i][j] = count;
    }
  }
  vector<int> answer;
  for (const auto& area : areas) {
    int t[] = {rank[area[0]], rank[area[1]], rank[area[2]]}; //@ combine
    sort(t, t + 3);                                          //@ combine
    answer.push_back(abs(below[t[0]][t[1]] + below[t[1]][t[2]] - below[t[0]][t[2]]));
  }
  return answer;                                             //@ done
}
`,
      },
    },
    {
      id: 'sorted-by-steepness',
      name: 'Two binary searches for each string',
      time: 'O(n · m · log m + q)', space: 'O(n · m)', growth: false,
      cost: 'Each of the n pegs sorts the finds to its right, and every pair of pegs needs two binary searches. 400 lists with up to 10,000 entries are sorted in a fraction of a second.',
      idea: [
        'The areas are answered with curtains as before. What is slow is counting the finds in each of them.',
        'For every peg sort the finds to its right by their steepness, which is the way up divided by the way across. A find lies below a line from this peg if it is less steep than the line. So one binary search counts all finds below the line, however far it goes.',
        'But the curtain ends at the second peg. The same line also runs through that one, so its own list tells how many finds behind it lie below the line. Take them away: `below[a][b] = (less steep, right of a) − (less steep, right of b)`.',
        'If b stands left of a, this gives the curtain with a minus. That is a gift: walk once around the triangle, add the three numbers, and drop the sign.',
      ],
      right: 'The finds right of the left peg and below the line are those in the curtain and those behind the right peg. The second group is what the list of the right peg counts, because both use the same line. On a walk around a triangle the long curtain always gets the other sign than the two short ones, so the sum is the same difference as before. The steepness is rounded, but two different ones differ by at least one part in 4 trillion here, and a `double` is a thousand times finer.',
      use: 'When both the finds and the areas are many. The lists need memory for n · m numbers.',
      views: { site: SITE, lists: { type: 'grid', look: 'table', label: 'steepness of the finds right of each peg' }, below: { type: 'grid', look: 'table', label: 'below: from the row to the column' } },
      *steps({ pegs, finds, areas }) {
        const n = pegs.length, below = range(0, n).map((i) => range(0, n).map((j) => (i === j ? '' : '·'))), answer = [], sign = (v) => String(v).replace('-', '−'), plus = (v) => ` ${v < 0 ? '−' : '+'} ${Math.abs(v)}`
        const slope = (a, b) => (b[1] - a[1]) / (b[0] - a[0]), full = pegs.map((a) => finds.flatMap((f, i) => (f[0] > a[0] ? [[slope(a, f), i]] : [])).sort((u, v) => u[0] - v[0]))
        const wide = Math.max(1, ...full.map((l) => l.length)), table = (tone = {}) => ({ rows: below.map((r) => [...r]), top: range(0, n), left: range(0, n), tone })
        const lists = (upTo, tone = {}) => ({ rows: full.map((l, i) => range(0, wide).map((k) => (i < upTo && k < l.length ? two(l[k][0]) : '·'))), left: range(0, n), tone })
        for (let i = 0; i < n; i++) yield { at: 'sort', say: full[i].length ? `Right of peg ${i} at ${name(pegs[i])} ${full[i].length === 1 ? 'there is 1 find' : `there are ${full[i].length} finds`}. Sorted by steepness: ${full[i].map((l) => sign(two(l[0]))).join(', ')}.` : `Right of peg ${i} at ${name(pegs[i])} there is no find, so this list is empty.`, vars: { a: i }, site: site(pegs, finds, { lines: full[i].map(([, k]) => [i, n + k, 'pair']), tone: { now: [i] } }), lists: lists(i + 1, { now: full[i].map((_, k) => [i, k]) }), below: table() }
        for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) {
          if (pegs[a][0] === pegs[b][0]) { below[a][b] = below[b][a] = 0; yield { at: 'upright', say: `The pegs ${a} and ${b} have the same x. This curtain has no width, so it holds nothing.`, vars: { a, b }, site: site(pegs, finds, { lines: [[a, b, 'now']] }), lists: lists(n), below: table({ now: [[a, b], [b, a]] }) }; continue }
          const s = slope(pegs[a], pegs[b]), one = full[a].filter((l) => l[0] < s), other = full[b].filter((l) => l[0] < s), swap = pegs[b][0] < pegs[a][0]
          below[a][b] = one.length - other.length; below[b][a] = other.length - one.length
          yield { at: 'pair', say: `Pegs ${a} and ${b}, steepness ${sign(two(s))}. Less steep: ${one.length} in list ${a}, ${other.length} in list ${b}. So ${one.length} − ${other.length} = ${sign(below[a][b])}${swap ? `. The way goes to the left, so it is ${below[a][b] ? 'below 0' : 'turned round'}` : ''}.`, vars: { a, b, s: two(s) }, site: site(pegs, finds, { hang: [a, b], tone: { now: [a, b], good: (swap ? curtain(pegs[b], pegs[a], finds) : curtain(pegs[a], pegs[b], finds)).map((k) => n + k), bad: (swap ? one : other).map(([, k]) => n + k) } }), lists: lists(n, { [swap ? 'bad' : 'good']: one.map((_, k) => [a, k]), [swap ? 'good' : 'bad']: other.map((_, k) => [b, k]) }), below: table({ now: [[a, b], [b, a]] }) }
        }
        for (const [a, b, c] of areas) {
          const sum = below[a][b] + below[b][c] + below[c][a]
          answer.push(Math.abs(sum))
          yield { at: 'combine', say: `Around the pegs ${a}, ${b}, ${c}: ${sign(below[a][b])}${plus(below[b][c])}${plus(below[c][a])} = ${sign(sum)}, so ${some(Math.abs(sum))}.`, vars: { answer: [...answer] }, site: site(pegs, finds, { shape: { of: [a, b, c], tone: 'good' }, tone: { good: range(0, finds.length).filter((f) => inside(pegs[a], pegs[b], pegs[c], finds[f])).map((f) => n + f) } }), lists: lists(n), below: table({ good: [[a, b], [b, c], [c, a]] }) }
        }
        yield { at: 'done', say: `The answer is [${answer.join(', ')}].`, vars: { answer: [...answer] }, site: site(pegs, finds), lists: lists(n), below: table() }
        return answer
      },
      code: {
        python: `
from bisect import bisect_left

def finds_inside(pegs, finds, areas):
    steep = []                           # for each peg: how steep it goes to the finds right of it
    for x, y in pegs:
        steep.append(sorted([(v - y) / (u - x) for u, v in finds if u > x]))       #@ sort
    below = [[0] * len(pegs) for _ in pegs]
    for a, (x, y) in enumerate(pegs):
        for b, (u, v) in enumerate(pegs[:a]):
            if u == x:
                continue                                     #@ upright
            s = (v - y) / (u - x)                            #@ pair
            k = bisect_left(steep[a], s) - bisect_left(steep[b], s)                #@ pair
            below[a][b], below[b][a] = k, -k                 #@ pair
    return [abs(below[a][b] + below[b][c] + below[c][a]) for a, b, c in areas]     #@ combine done
`,
        js: `
function smaller(sorted, s) {            // how many entries are below s
  let low = 0, high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid] < s) low = mid + 1;
    else high = mid;
  }
  return low;
}

function findsInside(pegs, finds, areas) {
  const steep = [];                      // for each peg: how steep it goes to the finds right of it
  for (const [x, y] of pegs) {
    const list = [];
    for (const f of finds) if (f[0] > x) list.push((f[1] - y) / (f[0] - x));
    steep.push(Float64Array.from(list).sort());              //@ sort
  }
  const below = pegs.map(() => new Int32Array(pegs.length));
  for (let a = 0; a < pegs.length; a++) {
    for (let b = 0; b < a; b++) {
      const dx = pegs[b][0] - pegs[a][0], dy = pegs[b][1] - pegs[a][1];
      if (dx === 0) continue;                                //@ upright
      const k = smaller(steep[a], dy / dx) - smaller(steep[b], dy / dx);           //@ pair
      below[a][b] = k;                                       //@ pair
      below[b][a] = -k;                                      //@ pair
    }
  }
  return areas.map(([a, b, c]) => {                          //@ done
    return Math.abs(below[a][b] + below[b][c] + below[c][a]);                      //@ combine
  });
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int smaller(double[] sorted, double s) {  // how many entries are below s
    int low = 0, high = sorted.length;
    while (low < high) {
      int mid = (low + high) / 2;
      if (sorted[mid] < s) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static int[] findsInside(int[][] pegs, int[][] finds, int[][] areas) {
    int n = pegs.length;
    double[][] steep = new double[n][];  // for each peg: how steep it goes to the finds
    for (int a = 0; a < n; a++) {
      int x = pegs[a][0], y = pegs[a][1], size = 0;
      double[] list = new double[finds.length];
      for (int[] f : finds) if (f[0] > x) list[size++] = (double) (f[1] - y) / (f[0] - x);
      steep[a] = Arrays.copyOf(list, size);
      Arrays.sort(steep[a]);                                 //@ sort
    }
    int[][] below = new int[n][n];
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < a; b++) {
        double dx = pegs[b][0] - pegs[a][0], dy = pegs[b][1] - pegs[a][1];
        if (dx == 0) continue;                               //@ upright
        int k = smaller(steep[a], dy / dx) - smaller(steep[b], dy / dx);           //@ pair
        below[a][b] = k;                                     //@ pair
        below[b][a] = -k;                                    //@ pair
      }
    }
    int[] answer = new int[areas.length];
    for (int i = 0; i < areas.length; i++) {
      int a = areas[i][0], b = areas[i][1], c = areas[i][2];
      answer[i] = Math.abs(below[a][b] + below[b][c] + below[c][a]);               //@ combine
    }
    return answer;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int smaller(const vector<double>& sorted, double s) {        // how many entries are below s
  return lower_bound(sorted.begin(), sorted.end(), s) - sorted.begin();
}

vector<int> findsInside(const vector<vector<int>>& pegs, const vector<vector<int>>& finds,
                        const vector<vector<int>>& areas) {
  int n = pegs.size();
  vector<vector<double>> steep(n);       // for each peg: how steep it goes to the finds
  for (int a = 0; a < n; a++) {
    int x = pegs[a][0], y = pegs[a][1];
    for (const auto& f : finds) {
      if (f[0] > x) steep[a].push_back(double(f[1] - y) / (f[0] - x));
    }
    sort(steep[a].begin(), steep[a].end());                  //@ sort
  }
  vector<vector<int>> below(n, vector<int>(n));
  for (int a = 0; a < n; a++) {
    for (int b = 0; b < a; b++) {
      double dx = pegs[b][0] - pegs[a][0], dy = pegs[b][1] - pegs[a][1];
      if (dx == 0) continue;                                 //@ upright
      int k = smaller(steep[a], dy / dx) - smaller(steep[b], dy / dx);             //@ pair
      below[a][b] = k;                                       //@ pair
      below[b][a] = -k;                                      //@ pair
    }
  }
  vector<int> answer;
  for (const auto& t : areas) {
    answer.push_back(abs(below[t[0]][t[1]] + below[t[1]][t[2]] + below[t[2]][t[0]]));  //@ combine
  }
  return answer;                                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the middle peg always above',
      js: `
function findsInside(pegs, finds, areas) {
  const less = (p, q) => p[0] - q[0] || p[1] - q[1];
  const below = (p, q) => finds.filter((f) => f[0] > p[0] && f[0] <= q[0] && (q[0] - p[0]) * (f[1] - p[1]) < (q[1] - p[1]) * (f[0] - p[0])).length;
  return areas.map((t) => { const [a, b, c] = t.map((i) => pegs[i]).sort(less); return below(a, b) + below(b, c) - below(a, c); });
}
`,
    },
    {
      name: 'Counts finds straight below the middle peg twice',
      js: `
function findsInside(pegs, finds, areas) {
  const less = (p, q) => p[0] - q[0] || p[1] - q[1];
  const below = (p, q) => finds.filter((f) => f[0] >= p[0] && f[0] <= q[0] && (q[0] - p[0]) * (f[1] - p[1]) < (q[1] - p[1]) * (f[0] - p[0])).length;
  return areas.map((t) => { const [a, b, c] = t.map((i) => pegs[i]).sort(less); return Math.abs(below(a, b) + below(b, c) - below(a, c)); });
}
`,
    },
    {
      name: 'Leaves out finds at the x of a peg',
      js: `
function findsInside(pegs, finds, areas) {
  const less = (p, q) => p[0] - q[0] || p[1] - q[1];
  const below = (p, q) => finds.filter((f) => f[0] > p[0] && f[0] < q[0] && (q[0] - p[0]) * (f[1] - p[1]) < (q[1] - p[1]) * (f[0] - p[0])).length;
  return areas.map((t) => { const [a, b, c] = t.map((i) => pegs[i]).sort(less); return Math.abs(below(a, b) + below(b, c) - below(a, c)); });
}
`,
    },
    {
      name: 'Counts on behind the second peg',
      js: `
function findsInside(pegs, finds, areas) {
  const less = (p, q) => p[0] - q[0] || p[1] - q[1];
  const below = (p, q) => finds.filter((f) => f[0] > p[0] && (q[0] - p[0]) * (f[1] - p[1]) < (q[1] - p[1]) * (f[0] - p[0])).length;
  return areas.map((t) => { const [a, b, c] = t.map((i) => pegs[i]).sort(less); return Math.abs(below(a, b) + below(b, c) - below(a, c)); });
}
`,
    },
    {
      name: 'Expects the pegs of an area from left to right',
      js: `
function findsInside(pegs, finds, areas) {
  const below = (p, q) => {
    if (p[0] > q[0]) return below(q, p);
    return finds.filter((f) => f[0] > p[0] && f[0] <= q[0] && (q[0] - p[0]) * (f[1] - p[1]) < (q[1] - p[1]) * (f[0] - p[0])).length;
  };
  return areas.map(([a, b, c]) => Math.abs(below(pegs[a], pegs[b]) + below(pegs[b], pegs[c]) - below(pegs[a], pegs[c])));
}
`,
    },
    {
      name: 'Asks only for left of all three strings',
      js: `
function findsInside(pegs, finds, areas) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return areas.map(([a, b, c]) => finds.filter((f) => side(pegs[a], pegs[b], f) > 0 && side(pegs[b], pegs[c], f) > 0 && side(pegs[c], pegs[a], f) > 0).length);
}
`,
    },
    {
      name: 'Counts pegs as finds',
      js: `
function findsInside(pegs, finds, areas) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return areas.map(([a, b, c]) => [...finds, ...pegs].filter((f) => {
    const s = [side(pegs[a], pegs[b], f), side(pegs[b], pegs[c], f), side(pegs[c], pegs[a], f)];
    return s.every((v) => v > 0) || s.every((v) => v < 0);
  }).length);
}
`,
    },
    {
      name: 'Products in 32 bits',
      js: `
function findsInside(pegs, finds, areas) {
  const side = (p, q, r) => (Math.imul(q[0] - p[0], r[1] - p[1]) - Math.imul(q[1] - p[1], r[0] - p[0])) | 0;
  return areas.map(([a, b, c]) => finds.filter((f) => {
    const s = [side(pegs[a], pegs[b], f) > 0, side(pegs[b], pegs[c], f) > 0, side(pegs[c], pegs[a], f) > 0];
    return s[0] === s[1] && s[1] === s[2];
  }).length);
}
`,
    },
  ],
  mistakes: [
    { title: 'The middle peg can stand below', text: 'If the middle peg is under the long string, the long curtain covers more than the two short ones together. Then the sum is negative. Without its sign it is the right number.', wrong: 'Takes the middle peg always above', shows: { pegs: [[-2, 6], [7, 5], [3, -1]], finds: [[2, 3]], areas: [[0, 1, 2]] } },
    { title: 'Who owns the edge between two curtains', text: 'Two curtains meet at the middle peg. A find straight below it has to hang in exactly one of them. Let each curtain have its right edge and not its left one, and do so everywhere.', wrong: 'Counts finds straight below the middle peg twice', shows: { pegs: [[0, 3], [8, 4], [4, 9]], finds: [[4, 1]], areas: [[1, 2, 0]] } },
    { title: 'A line has no end, a curtain has', text: 'One binary search in the sorted list counts everything below the line, also far behind the second peg. That part has to be taken away again.', wrong: 'Counts on behind the second peg', shows: { pegs: [[0, 0], [6, 2], [3, 7]], finds: [[9, 1], [12, -5], [7, 4]], areas: [[0, 1, 2]] } },
    { title: 'With the clock or against it', text: 'The pegs of an area come in any order. Whoever only accepts “left of all three” misses every second triangle.', wrong: 'Asks only for left of all three strings', shows: { pegs: [[2, 9], [8, 7], [5, 1]], finds: [[5, 6]], areas: [[0, 1, 2], [0, 2, 1]] } },
  ],
  questions: [
    { q: 'Why is a triangle the sum of three curtains?', a: 'It is the same idea as the sum for the area of a polygon. Each side stands for everything between itself and the ground, with plus in one direction and minus in the other. What lies below the shape is added once and taken away once, and only the inside is left.' },
    { q: 'Does this work for shapes with more corners?', a: 'Yes. Walk once around the shape and add the curtain of each side, with plus when you go to the right and minus when you go to the left. The result without its sign is the number of points inside, as long as the sides do not cross.' },
    { q: 'What if a point lies exactly on a string?', a: 'Then you have to decide whether it counts, and the two searches must treat it differently: “less steep” for strings above the triangle, “not steeper” for strings below it. Points at the place of a peg need care as well, which is why this task leaves them out.' },
    { q: 'Could the steepness be compared without decimals?', a: 'Yes, by multiplying crosswise: `dy1 · dx2` against `dy2 · dx1`, both with positive ways across. That is exact as long as the products fit, but sorting with such a comparison takes several times as long as sorting plain numbers.' },
  ],
  related: ['does-a-triangle-contain-a-point', 'points-inside-many-rectangles', 'area-of-a-polygon', 'sum-of-a-range-many-questions', 'triangles-around-the-centre'],
}
