const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`
const cell = (p) => `${p[0]}, ${p[1]}`
const from = (c, p) => [p[0] - c[0], p[1] - c[1]]
const far = (c, p) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2
const clock = (c, p) => { const w = Math.atan2(p[0] - c[0], p[1] - c[1]); return w < 0 ? w + 2 * Math.PI : w }
const degrees = (c, p) => Math.round((clock(c, p) * 180) / Math.PI)
const half = ([x, y]) => (x > 0 || (x === 0 && y > 0) ? 0 : 1)
const swing = (a, b) => a[0] * b[1] - a[1] * b[0] || 0
const byClock = (c) => (p, q) => (Math.abs(clock(c, p) - clock(c, q)) > 1e-10 ? clock(c, p) - clock(c, q) : far(c, p) - far(c, q))
const put = (v) => (v < 0 ? `(${v})` : v)
// Point 0 of the picture is the centre, ship i is point i + 1
const hands = (list, look) => list.map((i) => [0, i + 1, look])
const radar = (centre, ships, { lines = [], tone = {}, shape } = {}) => ({
  points: [centre, ...ships], lines, ...(shape ? { shape } : {}),
  tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((i) => i + 1)])),
})

export default {
  rank: 424,
  title: 'Sort points around a centre',
  known: ['polar angle sort', 'cross product'],
  also: ['sort points by angle', 'clockwise order of points', 'angular sort without atan2'],
  level: 'medium',
  sections: ['sorting'],
  tags: ['geometry', 'sorting', 'maths'],
  topics: ['convex-hull', 'sorting'],
  about: 'Bring points into the order in which a turning hand meets them, without rounded angles.',

  task: [
    'On a radar screen a hand turns around the `centre`, clockwise like the hand of a clock. It starts at twelve, straight up, and makes one full turn. Each ship lights up at the moment the hand points at it.',
    '`centre` is a place `[x, y]`, and `ships` holds the places of the ships in any order. Return the ships in the order in which they light up. If several lie in exactly the same direction, the nearer one comes first. No ship is in the centre itself.',
  ],
  call: {
    name: 'radarOrder',
    takes: {
      centre: { type: 'int[]', label: 'Centre of the radar', min: -10000, max: 10000, least: 2, upTo: 2, most: 2 },
      ships: { type: 'int[][]', label: 'Places of the ships', min: -10000, max: 10000, least: 1, upTo: 20000, wide: 2, most: 7 },
    },
    gives: 'int[][]',
    valid({ centre, ships }) {
      if (ships.some((p) => p.length !== 2)) return 'Every ship needs exactly two numbers, x and y.'
      if (ships.some((p) => p[0] === centre[0] && p[1] === centre[1])) return 'No ship may be in the centre, because it would have no direction.'
    },
  },
  examples: [
    { in: { centre: [5, 5], ships: [[9, 7], [2, 8], [8, 2], [7, 6], [1, 3], [5, 8]] }, out: [[5, 8], [7, 6], [9, 7], [8, 2], [1, 3], [2, 8]], why: 'The ship at (5, 8) is at twelve o’clock. (7, 6) and (9, 7) lie in one direction, and (7, 6) is nearer.' },
    { in: { centre: [0, 0], ships: [[0, -3], [0, 5], [4, 0], [-2, 0]] }, out: [[0, 5], [4, 0], [0, -3], [-2, 0]], why: 'Twelve, three, six and nine o’clock.' },
    { in: { centre: [4, 4], ships: [[3, 9], [5, 9]] }, out: [[5, 9], [3, 9]], why: 'Both are close to twelve. The hand has just passed (3, 9) when it starts, so it meets this ship last.' },
  ],
  limits: [
    { is: '1 to 20,000 ships', so: 'Searching all of them for the next one again and again takes 200 million looks. A sort needs about 300,000 comparisons.' },
    { is: 'x and y from -10,000 to 10,000', so: 'Seen from the centre a ship is at most 20,000 away in x and in y. Two products of such numbers fit into 32 bits.' },
  ],
  hints: [
    'A sort only needs to know one thing: which of two ships lights up first?',
    'Draw the ways from the centre to two ships. When do you turn right to get from the first to the second?',
    'Turning right from three to nine o’clock is as far as turning left. What helps against that? Cut the screen in two halves first.',
  ],
  asks: {
    views: { screen: { type: 'plane', label: 'the radar screen, with the centre at (5, 5)' }, order: { type: 'items', label: 'lit up so far' } },
    *steps({ centre: c, ships }) {
      const show = (list, say) => ({ say, screen: radar(c, ships, { lines: [...hands(list.slice(0, -1), 'kept'), ...hands(list.slice(-1), 'now')], tone: { kept: list.slice(0, -1), now: list.slice(-1) } }), order: { cells: list.map((i) => cell(ships[i])) } })
      yield { say: 'Six ships lie around the centre at (5, 5). In which order does a hand meet them that starts at twelve and turns clockwise?', screen: radar(c, ships), order: { cells: [] } }
      yield show([5], 'The hand starts straight up. There it points at the ship at (5, 8), so this one is the first.')
      yield show([5, 3, 0], 'Further to the right two ships lie in one direction. The nearer one, (7, 6), comes first, then (9, 7).')
      yield show([5, 3, 0, 2], 'The hand goes on downwards and meets (8, 2).')
      yield show([5, 3, 0, 2, 4, 1], 'On the left side it comes up again. It meets (1, 3) and at last (2, 8). This is the order to return.')
    },
  },
  cases: [
    { name: 'A single ship', in: { centre: [3, 3], ships: [[1, 1]] } },
    { name: 'Straight up and straight down', in: { centre: [4, 4], ships: [[4, 3], [4, 9], [4, 0], [4, 6]] } },
    { name: 'Only one direction', in: { centre: [0, 0], ships: [[6, 3], [2, 1], [8, 4], [4, 2]] } },
    { name: 'Two opposite directions', in: { centre: [5, 5], ships: [[8, 6], [2, 4], [-1, 3], [11, 7]] } },
    { name: 'Eight directions of a compass', in: { centre: [0, 0], ships: [[-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1]] } },
    { name: 'Just before and just after twelve', in: { centre: [0, 0], ships: [[-1, 10000], [1, 10000], [0, 10000]] } },
    { name: 'Just before and just after six', in: { centre: [2, 9], ships: [[1, 0], [2, 1], [3, 0], [2, 7]] } },
    { name: 'Two directions that hardly differ', in: { centre: [-10000, -10000], ships: [[9999, 9998], [10000, 9999], [9998, 9997]] } },
    { name: 'Two ships at the same place', in: { centre: [1, 1], ships: [[4, 0], [0, 3], [4, 0], [1, 5]] } },
    { name: 'The centre in the far corner', in: { centre: [10000, 10000], ships: [[9999, 10000], [10000, 9999]] } },
  ],
  large: [1000, 20000],
  random(r, n) {
    const top = n ? 10000 : 9, centre = n ? [r.int(-50, 50), r.int(-50, 50)] : [r.int(3, 6), r.int(3, 6)]
    const one = () => { for (;;) { const p = [r.int(n ? -top : 0, top), r.int(n ? -top : 0, top)]; if (p[0] !== centre[0] || p[1] !== centre[1]) return p } }
    const ships = r.list(n || r.int(2, 7), one)
    // Some ships move into the direction of another one, or straight up or down
    return { centre, ships: ships.map((p) => {
      if (r.chance(0.7)) return p
      if (r.chance(0.4)) return [centre[0], centre[1] + (r.chance(0.5) ? 1 : -1) * r.int(1, 3)]
      const q = r.pick(ships), k = r.pick([-1, 2, 3]), moved = [centre[0] + (q[0] - centre[0]) * k, centre[1] + (q[1] - centre[1]) * k]
      return moved.every((v) => Math.abs(v) <= top && (n || v >= 0)) ? moved : p
    }) }
  },
  worst: (n) => ({ centre: [0, 0], ships: range(0, n).map((i) => [((i * 7919) % 20001) - 10000, ((i * 4099) % 19997) - 9998 || 1]) }),

  approaches: [
    {
      id: 'take-the-next-one',
      name: 'Look for the next ship again and again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n places in the answer, all n ships are looked at once.',
      idea: [
        'First note for each ship how far the hand has to turn from twelve until it points there. This is its angle. The function `atan2(x, y)` gives it, where x is how far the ship lies to the right of the centre and y how far above it. On the left side the result is below 0, and one full turn is added.',
        'Then do what the hand does. Of all ships that have not lit up yet, take the one with the smallest angle, and of equal angles the nearer ship. Repeat this until none is left.',
      ],
      right: [
        'The hand starts at angle 0 and grows from there, so the ship with the smallest angle is met first. The same holds for the ones that are left.',
        'Angles are rounded numbers, so equal directions could differ in the last digit. The code measures angles in radians, where a full turn is 2π. There, two different directions are at least 1.25 billionths apart. So everything closer than a tenth of a billionth counts as equal.',
      ],
      use: 'When only the first few ships are asked for. For the whole order each search begins from scratch and forgets what the one before has seen.',
      views: { screen: { type: 'plane', label: 'the hand at the next ship' }, angles: { type: 'grid', label: 'each ship, and below it its angle in degrees' }, order: { type: 'items', label: 'lit up so far' } },
      *steps({ centre: c, ships }) {
        const n = ships.length, order = [], comes = byClock(c)
        const draw = (now) => {
          const done = order.filter((i) => i !== now)
          return {
            screen: radar(c, ships, { lines: [...hands(done, 'kept'), ...(now === undefined ? [] : hands([now], 'now'))], tone: { kept: done, now: now === undefined ? [] : [now] } }),
            angles: { rows: [ships.map(cell), ships.map((p) => `${degrees(c, p)}°`)], tone: { gone: done.flatMap((i) => [[0, i], [1, i]]), now: now === undefined ? [] : [[0, now], [1, now]] } },
            order: { cells: order.map((i) => cell(ships[i])) },
          }
        }
        yield { at: 'angle', say: `Note for each ship how far the hand turns until it gets there. For ${name(ships[0])} that is ${degrees(c, ships[0])} degrees.`, vars: { n }, ...draw() }
        while (order.length < n) {
          let next = -1
          for (let i = 0; i < n; i++) if (!order.includes(i) && (next < 0 || comes(ships[i], ships[next]) < 0)) next = i
          const twin = ships.some((p, i) => i !== next && !order.includes(i) && Math.abs(clock(c, p) - clock(c, ships[next])) < 1e-10), left = n - order.length
          order.push(next)
          yield { at: ['search', 'take'], say: left === 1 ? `Only ${name(ships[next])} is left. It lights up last.` : `Look at ${left === 2 ? 'both' : `all ${left}`} ships that are left. The smallest angle is ${degrees(c, ships[next])} degrees, ${twin ? `and of the ships there ${name(ships[next])} is the nearest` : `at ${name(ships[next])}`}.`, vars: { left: left - 1 }, ...draw(next) }
        }
        yield { at: 'end', say: 'The hand is back at twelve, and every ship has lit up once.', vars: { left: 0 }, ...draw() }
        return order.map((i) => ships[i])
      },
      code: {
        python: `
from math import atan2, pi

def radar_order(centre, ships):
    left = []
    for x, y in ships:
        dx, dy = x - centre[0], y - centre[1]
        angle = atan2(dx, dy) % (2 * pi)     #@ angle
        left.append((angle, dx * dx + dy * dy, [x, y]))
    order = []
    while left:
        best = 0
        for i in range(1, len(left)):        #@ search
            gap = left[i][0] - left[best][0]
            if gap < -1e-10 or gap < 1e-10 and left[i][1] < left[best][1]:
                best = i
        order.append(left.pop(best)[2])      #@ take
    return order                             #@ end
`,
        js: `
function radarOrder(centre, ships) {
  const left = ships.map(([x, y]) => {
    const dx = x - centre[0], dy = y - centre[1];
    let angle = Math.atan2(dx, dy);          //@ angle
    if (angle < 0) angle += 2 * Math.PI;
    return { angle, far: dx * dx + dy * dy, ship: [x, y] };
  });
  const order = [];
  while (left.length > 0) {
    let best = 0;
    for (let i = 1; i < left.length; i++) {  //@ search
      const gap = left[i].angle - left[best].angle;
      if (gap < -1e-10 || (gap < 1e-10 && left[i].far < left[best].far)) best = i;
    }
    order.push(left[best].ship);             //@ take
    left.splice(best, 1);
  }
  return order;                              //@ end
}
`,
        java: `
class Solution {
  static int[][] radarOrder(int[] centre, int[][] ships) {
    int n = ships.length;
    double[] angle = new double[n];
    long[] far = new long[n];
    for (int i = 0; i < n; i++) {
      long dx = ships[i][0] - centre[0], dy = ships[i][1] - centre[1];
      angle[i] = Math.atan2(dx, dy);         //@ angle
      if (angle[i] < 0) angle[i] += 2 * Math.PI;
      far[i] = dx * dx + dy * dy;
    }
    int[][] order = new int[n][];
    boolean[] lit = new boolean[n];
    for (int k = 0; k < n; k++) {
      int best = -1;
      for (int i = 0; i < n; i++) {          //@ search
        if (lit[i]) continue;
        double gap = best < 0 ? -1 : angle[i] - angle[best];
        if (gap < -1e-10 || (gap < 1e-10 && far[i] < far[best])) best = i;
      }
      lit[best] = true;
      order[k] = ships[best];                //@ take
    }
    return order;                            //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

vector<vector<int>> radarOrder(const vector<int>& centre,
                               const vector<vector<int>>& ships) {
  int n = ships.size();
  vector<double> angle(n);
  vector<long long> away(n);
  for (int i = 0; i < n; i++) {
    long long dx = ships[i][0] - centre[0], dy = ships[i][1] - centre[1];
    angle[i] = atan2(dx, dy);                //@ angle
    if (angle[i] < 0) angle[i] += 2 * acos(-1.0);
    away[i] = dx * dx + dy * dy;
  }
  vector<vector<int>> order;
  vector<bool> lit(n, false);
  for (int k = 0; k < n; k++) {
    int best = -1;
    for (int i = 0; i < n; i++) {            //@ search
      if (lit[i]) continue;
      double gap = best < 0 ? -1 : angle[i] - angle[best];
      if (gap < -1e-10 || (gap < 1e-10 && away[i] < away[best])) best = i;
    }
    lit[best] = true;
    order.push_back(ships[best]);            //@ take
  }
  return order;                              //@ end
}
`,
      },
    },
    {
      id: 'sort-by-angle',
      name: 'Note every angle, then sort once',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One angle for each ship, then a sort with about n · log₂ n comparisons. For 20,000 ships that is about 300,000.',
      idea: [
        'The angles stay the same all the time, so there is no need to look for the smallest one again and again. Give the whole list to the sort of your language and tell it how to compare two ships.',
        'The smaller angle comes first. If two angles are equal except for the rounding, the smaller distance decides. For the distance no root is needed, because the squares are in the same order.',
      ],
      right: 'The order of the angles is the order in which the hand gets there. Real differences are at least 1.25 billionths, the rounding stays far below a tenth of a billionth. So the limit in between separates “equal” from “different” safely, and the sort never gets answers that contradict each other.',
      use: 'When you need the angles anyway, or when the places are no whole numbers. With much larger numbers different directions come so close that a rounded angle cannot separate them any more.',
      views: { screen: { type: 'plane', label: 'one hand for each ship' }, angles: { type: 'grid', label: 'each ship, and below it its angle in degrees' } },
      *steps({ centre: c, ships }) {
        const n = ships.length, all = range(0, n), noted = []
        const table = (list, tone) => ({ rows: [list.map((i) => cell(ships[i])), list.map((i) => (noted.includes(i) ? `${degrees(c, ships[i])}°` : ''))], tone })
        for (const i of all) {
          const [x, y] = from(c, ships[i]), w = degrees(c, ships[i])
          noted.push(i)
          const side = `${Math.abs(x)} to the ${x > 0 ? 'right' : 'left'} of the centre`, up = `${Math.abs(y)} ${y > 0 ? 'above' : 'below'}`
          yield { at: 'angle', say: `${name(ships[i])} lies ${x && y ? `${side} and ${up} it` : x ? side : `${up} the centre`}. The hand turns ${w} degrees to get there${w > 180 ? ', more than half a turn' : ''}.`, vars: { i, angle: w }, screen: radar(c, ships, { lines: [...hands(all.slice(0, i), 'kept'), ...hands([i], 'now')], tone: { kept: all.slice(0, i), now: [i] } }), angles: table(all, { now: [[0, i], [1, i]] }) }
        }
        const comes = byClock(c), order = [...all].sort((i, j) => comes(ships[i], ships[j]))
        yield { at: 'sort', say: 'Now sort by the lower row. All searching is done in one go, and each ship moves together with its angle.', vars: { n }, screen: radar(c, ships, { lines: hands(all, 'kept'), tone: { kept: all } }), angles: table(order, { pair: order.map((_, k) => [1, k]) }) }
        const k = order.findIndex((i, at) => at && Math.abs(clock(c, ships[i]) - clock(c, ships[order[at - 1]])) < 1e-10)
        if (k > 0) { const [i, j] = [order[k - 1], order[k]]; yield { at: 'near', say: `${name(ships[i])} and ${name(ships[j])} have the same angle. ${far(c, ships[i]) === far(c, ships[j]) ? 'They are equally far away too, so either may come first.' : `${name(ships[i])} is nearer to the centre, so it comes first.`}`, vars: { n }, screen: radar(c, ships, { lines: hands([j], 'now'), tone: { now: [i, j] } }), angles: table(order, { now: [[0, k - 1], [0, k], [1, k - 1], [1, k]] }) } }
        yield { at: 'end', say: `Read off the upper row from left to right. The hand meets ${name(ships[order[0]])} first${n > 1 ? ` and ${name(ships[order[n - 1]])} last` : ''}.`, vars: { n }, screen: radar(c, ships, { lines: hands(all, 'good'), tone: { good: all } }), angles: table(order, { good: order.map((_, at) => [0, at]) }) }
        return order.map((i) => ships[i])
      },
      code: {
        python: `
from functools import cmp_to_key
from math import atan2, pi

def radar_order(centre, ships):
    noted = []
    for x, y in ships:
        dx, dy = x - centre[0], y - centre[1]
        angle = atan2(dx, dy) % (2 * pi)     #@ angle
        noted.append((angle, dx * dx + dy * dy, [x, y]))

    def compare(p, q):
        if abs(p[0] - q[0]) > 1e-10:
            return -1 if p[0] < q[0] else 1
        return p[1] - q[1]                   #@ near

    noted.sort(key=cmp_to_key(compare))      #@ sort
    return [ship for _, _, ship in noted]    #@ end
`,
        js: `
function radarOrder(centre, ships) {
  const noted = ships.map(([x, y]) => {
    const dx = x - centre[0], dy = y - centre[1];
    let angle = Math.atan2(dx, dy);          //@ angle
    if (angle < 0) angle += 2 * Math.PI;
    return { angle, far: dx * dx + dy * dy, ship: [x, y] };
  });
  noted.sort((p, q) => {                     //@ sort
    if (Math.abs(p.angle - q.angle) > 1e-10) return p.angle - q.angle;
    return p.far - q.far;                    //@ near
  });
  return noted.map((one) => one.ship);       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] radarOrder(int[] centre, int[][] ships) {
    int n = ships.length;
    double[][] noted = new double[n][];
    for (int i = 0; i < n; i++) {
      double dx = ships[i][0] - centre[0], dy = ships[i][1] - centre[1];
      double angle = Math.atan2(dx, dy);     //@ angle
      if (angle < 0) angle += 2 * Math.PI;
      noted[i] = new double[] {angle, dx * dx + dy * dy, i};
    }
    Arrays.sort(noted, (p, q) -> {           //@ sort
      if (Math.abs(p[0] - q[0]) > 1e-10) return Double.compare(p[0], q[0]);
      return Double.compare(p[1], q[1]);     //@ near
    });
    int[][] order = new int[n][];
    for (int k = 0; k < n; k++) order[k] = ships[(int) noted[k][2]];
    return order;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

struct Noted {
  double angle;
  long long away;
  vector<int> ship;
};

vector<vector<int>> radarOrder(const vector<int>& centre,
                               const vector<vector<int>>& ships) {
  vector<Noted> noted;
  for (const auto& p : ships) {
    long long dx = p[0] - centre[0], dy = p[1] - centre[1];
    double angle = atan2(dx, dy);            //@ angle
    if (angle < 0) angle += 2 * acos(-1.0);
    noted.push_back({angle, dx * dx + dy * dy, p});
  }
  sort(noted.begin(), noted.end(), [](const Noted& p, const Noted& q) {   //@ sort
    if (fabs(p.angle - q.angle) > 1e-10) return p.angle < q.angle;
    return p.away < q.away;                  //@ near
  });
  vector<vector<int>> order;
  for (const auto& one : noted) order.push_back(one.ship);
  return order;                              //@ end
}
`,
      },
    },
    {
      id: 'half-and-turn',
      name: 'Compare two ships by half and by turn',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The same number of comparisons as before, but each needs only two multiplications of whole numbers.',
      idea: [
        'Cut the screen from twelve to six o’clock. The hand passes the right half first, then the left one. So a ship on the right comes before every ship on the left. Straight up belongs to the right half, straight down to the left one.',
        'Within one half, stand in the centre, look at the first ship and turn to the second. If you turn right, the hand meets the first one first. The difference of two products tells the turn: with the ways (ax, ay) and (bx, by) from the centre it is `ax · by - ay · bx`. Below 0 means a turn to the right, above 0 one to the left.',
        'If it is 0, both lie in the same direction, and the nearer ship comes first.',
      ],
      right: [
        'Over the whole screen the turn is not enough. It names the shorter way round, and the hand sometimes takes the longer one. Within one half every way is shorter than half a turn, so the shorter way is the way of the hand.',
        'That is also why two ships of one half with a turn of 0 cannot lie opposite each other. All numbers are whole, nothing is rounded.',
      ],
      use: 'Whenever the places are whole numbers. The outline around a set of points is often built with this comparison.',
      views: { screen: { type: 'plane', label: 'two ships, seen from the centre' }, order: { type: 'items', label: 'in order so far' } },
      *steps({ centre: c, ships }) {
        const n = ships.length, ways = ships.map((p) => from(c, p)), all = range(0, n), order = []
        const right = all.filter((i) => !half(ways[i])), left = all.filter((i) => half(ways[i]))
        const queue = (tone = {}) => ({ cells: order.map((i) => cell(ships[i])), tone })
        yield { at: 'half', say: `Cut from twelve to six. ${right.length ? `${right.length === n ? 'All ships are' : `${right.length} ${right.length > 1 ? 'ships are' : 'ship is'}`} on the right${left.length ? `, ${left.length} on the left. The hand meets the right half first` : ''}` : 'All ships are on the left'}.`, vars: {}, screen: radar(c, ships, { lines: [...hands(right, 'pair'), ...hands(left, 'gone')], tone: { pair: right, gone: left } }), order: queue() }
        for (const i of all) {
          let at = order.length
          if (!at) { order.push(i); yield { at: 'sort', say: `The sort compares pairs. To see it, put one ship after the other into the order. ${name(ships[i])} is the first one there.`, vars: {}, screen: radar(c, ships, { lines: hands([i], 'now'), tone: { now: [i] } }), order: queue({ now: [0] }) }; continue }
          for (; at > 0; at--) {
            const j = order[at - 1], a = ways[i], b = ways[j], A = name(ships[i]), B = name(ships[j]), look = queue({ pair: [at - 1] })
            const lines = [...hands([i], 'now'), ...hands([j], 'pair')], tone = { now: [i], pair: [j] }
            if (half(a) !== half(b)) {
              const first = !half(a)
              yield { at: 'half', say: `${A} against ${B}: ${first ? A : B} belongs to the right half, ${first ? B : A} to the left. ${first ? A : B} comes first, nothing to work out.`, vars: {}, screen: radar(c, ships, { lines, tone }), order: look }
              if (!first) break
              continue
            }
            const t = swing(a, b)
            if (t) {
              yield { at: 'turn', say: `${A} against ${B}: ${a[0]} · ${put(b[1])} - ${put(a[1])} · ${put(b[0])} = ${t}. ${t < 0 ? `From ${A} you turn right to ${B}, so ${A} comes first.` : `You turn left, so ${B} comes first.`}`, vars: { turn: t }, screen: radar(c, ships, { lines, tone, shape: { of: [0, i + 1, j + 1], tone: 'now' } }), order: look }
              if (t > 0) break
              continue
            }
            const near = far(c, ships[i]) - far(c, ships[j])
            yield { at: 'near', say: `${A} against ${B}: the turn is 0, they lie in one direction. ${near < 0 ? `${A} is nearer and comes first.` : near ? `${B} is nearer and comes first.` : 'It is even the same place, so the order does not matter.'}`, vars: { turn: 0 }, screen: radar(c, ships, { lines: hands([near < 0 ? j : i], 'now'), tone }), order: look }
            if (near >= 0) break
          }
          order.splice(at, 0, i)
          yield { at: 'sort', say: `${name(ships[i])} goes to place ${at + 1} of ${order.length}.`, vars: {}, screen: radar(c, ships, { lines: hands(order, 'kept'), tone: { kept: order.filter((k) => k !== i), now: [i] } }), order: queue({ now: [at] }) }
        }
        yield { at: 'end', say: 'All ships are in the order of the hand, and no angle had to be worked out.', vars: {}, screen: radar(c, ships, { lines: hands(all, 'good'), tone: { good: all } }), order: queue({ good: range(0, n) }) }
        return order.map((i) => ships[i])
      },
      code: {
        python: `
from functools import cmp_to_key

def radar_order(centre, ships):
    cx, cy = centre

    def compare(p, q):
        ax, ay, bx, by = p[0] - cx, p[1] - cy, q[0] - cx, q[1] - cy
        left_a = ax < 0 or ax == 0 and ay < 0
        left_b = bx < 0 or bx == 0 and by < 0
        if left_a != left_b:                 #@ half
            return 1 if left_a else -1
        turn = ax * by - ay * bx             #@ turn
        if turn != 0:
            return turn
        return ax * ax + ay * ay - bx * bx - by * by   #@ near

    order = sorted(ships, key=cmp_to_key(compare))     #@ sort
    return order                             #@ end
`,
        js: `
function radarOrder(centre, ships) {
  const [cx, cy] = centre;
  const half = (x, y) => (x > 0 || (x === 0 && y > 0) ? 0 : 1);
  const order = [...ships];
  order.sort((p, q) => {                     //@ sort
    const ax = p[0] - cx, ay = p[1] - cy, bx = q[0] - cx, by = q[1] - cy;
    const side = half(ax, ay) - half(bx, by);
    if (side !== 0) return side;             //@ half
    const turn = ax * by - ay * bx;          //@ turn
    if (turn !== 0) return turn;
    return ax * ax + ay * ay - bx * bx - by * by;   //@ near
  });
  return order;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int half(int x, int y) {
    return x > 0 || (x == 0 && y > 0) ? 0 : 1;
  }

  static int[][] radarOrder(int[] centre, int[][] ships) {
    int cx = centre[0], cy = centre[1];
    int[][] order = ships.clone();
    Arrays.sort(order, (p, q) -> {           //@ sort
      int ax = p[0] - cx, ay = p[1] - cy, bx = q[0] - cx, by = q[1] - cy;
      int side = half(ax, ay) - half(bx, by);
      if (side != 0) return side;            //@ half
      int turn = ax * by - ay * bx;          //@ turn
      if (turn != 0) return turn;
      return ax * ax + ay * ay - bx * bx - by * by;   //@ near
    });
    return order;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int half(int x, int y) {
  return x > 0 || (x == 0 && y > 0) ? 0 : 1;
}

vector<vector<int>> radarOrder(const vector<int>& centre,
                               const vector<vector<int>>& ships) {
  int cx = centre[0], cy = centre[1];
  vector<vector<int>> order = ships;
  using Ship = vector<int>;
  sort(order.begin(), order.end(), [&](const Ship& p, const Ship& q) {   //@ sort
    int ax = p[0] - cx, ay = p[1] - cy, bx = q[0] - cx, by = q[1] - cy;
    int side = half(ax, ay) - half(bx, by);
    if (side != 0) return side < 0;          //@ half
    int turn = ax * by - ay * bx;            //@ turn
    if (turn != 0) return turn < 0;
    return ax * ax + ay * ay < bx * bx + by * by;   //@ near
  });
  return order;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Starts at three o’clock and turns to the left',
      js: `
function radarOrder([cx, cy], ships) {
  const angle = ([x, y]) => (Math.atan2(y - cy, x - cx) + 2 * Math.PI) % (2 * Math.PI);
  const far = ([x, y]) => (x - cx) ** 2 + (y - cy) ** 2;
  return [...ships].sort((p, q) => angle(p) - angle(q) || far(p) - far(q));
}
`,
    },
    {
      name: 'Compares by the turn alone, without halves',
      js: `
function radarOrder([cx, cy], ships) {
  const far = ([x, y]) => (x - cx) ** 2 + (y - cy) ** 2;
  return [...ships].sort((p, q) => (p[0] - cx) * (q[1] - cy) - (p[1] - cy) * (q[0] - cx) || far(p) - far(q));
}
`,
    },
    {
      name: 'Leaves ships of one direction in the order of the input',
      js: `
function radarOrder([cx, cy], ships) {
  const half = ([x, y]) => (x > cx || (x === cx && y > cy) ? 0 : 1);
  return [...ships].sort((p, q) => half(p) - half(q) || (p[0] - cx) * (q[1] - cy) - (p[1] - cy) * (q[0] - cx));
}
`,
    },
    {
      name: 'Counts straight down to the right half as well',
      js: `
function radarOrder([cx, cy], ships) {
  const half = ([x]) => (x >= cx ? 0 : 1);
  const far = ([x, y]) => (x - cx) ** 2 + (y - cy) ** 2;
  return [...ships].sort((p, q) => half(p) - half(q) || (p[0] - cx) * (q[1] - cy) - (p[1] - cy) * (q[0] - cx) || far(p) - far(q));
}
`,
    },
  ],
  mistakes: [
    { title: 'The angle of the maths lesson', text: 'There an angle starts at three o’clock and grows to the left, and that is what `atan2(y, x)` gives. For a hand that starts at twelve and turns right, exchange the two numbers: `atan2(x, y)`.', wrong: 'Starts at three o’clock and turns to the left', shows: { centre: [0, 0], ships: [[0, -3], [0, 5], [4, 0], [-2, 0]] } },
    { title: 'Trusting the turn over the whole screen', text: 'From three o’clock you turn right to seven, from seven right to eleven, and from eleven right to three. So each one would come before the next in a circle, and a sort cannot work with that. Compare the halves first.', wrong: 'Compares by the turn alone, without halves', shows: { centre: [5, 5], ships: [[9, 7], [2, 8], [8, 2], [7, 6], [1, 3], [5, 8]] } },
    { title: 'Forgetting ships behind each other', text: 'If the turn is 0, the comparison has to go on with the distance. Otherwise the order of the input decides, and it can be the wrong one.', wrong: 'Leaves ships of one direction in the order of the input', shows: { centre: [0, 0], ships: [[6, 3], [2, 1]] } },
    { title: 'Both ends of the cut in one half', text: 'Twelve and six o’clock are half a turn apart, and the turn between them is 0. If both belong to the same half, they look like one direction. Give each end of the cut to another half.', wrong: 'Counts straight down to the right half as well', shows: { centre: [4, 4], ships: [[4, 3], [4, 9], [4, 0], [4, 6]] } },
    { title: 'A comparison that answers true or false', text: 'In JavaScript, Java and Python the sort expects a number: below 0, 0 or above 0. If the function returns `a < b`, the answer is never below 0. The sort never hears “comes first”, and the list stays unsorted. Only C++ wants `true` or `false`.' },
  ],
  questions: [
    { q: 'Why does the difference of the products show the turn?', a: 'It is twice the area of the triangle between the centre and the two ships, with a sign. If the way from the first ship to the second goes round the centre with the clock, it is below 0, otherwise above. If all three are in line, the triangle has no area.' },
    { q: 'What changes if the hand turns against the clock?', a: 'Turn round the sign of the turn and take the left half first. Straight up now belongs to the left half, straight down to the right one. For a start at three o’clock cut the screen from three to nine: the upper half comes first, and straight right belongs to it.' },
    { q: 'What if there is a ship in the centre?', a: 'It has no direction. Every turn with it is 0 and its distance is 0, so it lands at the front of one half, and which half depends only on how the code is written. Take such ships out before sorting and put them where the task wants them.' },
    { q: 'What do I need this order for?', a: 'For the outline around a set of points, for counting how many points lie on each side of a line through the centre, and for finding what can be seen from a place. All of them walk through the points once in this order.' },
    { q: 'Can I sort by the slope y / x?', a: 'Within one half it works, if you treat straight up on its own. But a slope is rounded and it is not defined for an upright way. Multiplying crosswise compares the same two slopes without dividing.' },
  ],
  related: ['smallest-fence-around-points', 'left-or-right-of-a-line', 'has-a-polygon-a-dent'],
}
