const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const num = (x, places = 2) => `${+x.toFixed(places) || 0}`.replace('-', '−')
const hours = (t) => (t === 0 ? 'At the beginning' : `After ${num(t)} ${num(t) === '1' ? 'hour' : 'hours'}`)
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

// from where to where the boats lie after t hours: along x (k = 0) or along y (k = 1)
function ends(boats, t, k) {
  let first = boats[0], last = boats[0]
  const at = (b) => b[k] + b[k + 2] * t
  for (const b of boats) { if (at(b) < at(first)) first = b; if (at(b) > at(last)) last = b }
  return { from: at(first), to: at(last), long: at(last) - at(first), change: last[k + 2] - first[k + 2] }
}
const side = (boats, t) => Math.max(ends(boats, t, 0).long, ends(boats, t, 1).long)
// the photo after t hours: width and height as two bars
const shadow = (boats, t, tone = {}) => {
  const [w, h] = [0, 1].map((k) => ends(boats, t, k))
  return { bars: [[w.from, w.to, `${num(w.long)} wide`], [h.from, h.to, `${num(h.long)} high`]], row: [0, 1], tone: { [w.long >= h.long ? 'now' : 'kept']: [0], [w.long >= h.long ? 'kept' : 'now']: [1], ...tone } }
}
const sea = (boats, t, tone = {}) => ({ points: boats.map(([x, y, east, north]) => [+(x + east * t).toFixed(2), +(y + north * t).toFixed(2)]), lines: [], tone })
// the moments looked at so far, as a curve: hours to the right, the side of the photo upwards
const curve = (tried, now, tone = 'now') => {
  // only the corners and the moment in question: what lies on a straight line between them needs no name
  const all = [...new Map(tried.map((p) => [num(p[0]), p])).values()].sort((a, b) => a[0] - b[0])
  const corner = (p, i) => { const a = all[i - 1], b = all[i + 1]; return !a || !b || num(p[0]) === num(now) || Math.abs(a[1] + ((b[1] - a[1]) * (p[0] - a[0])) / (b[0] - a[0]) - p[1]) > 1e-6 }
  const points = all.filter(corner).map(([t, s]) => [+t.toFixed(2), +s.toFixed(2)])
  return { points, lines: range(1, points.length).map((i) => [i - 1, i]), tone: now === undefined ? {} : { [tone]: [points.findIndex((p) => num(p[0]) === num(now))] } }
}

export default {
  rank: 8019,
  title: 'Moment when moving points are closest',
  known: ['ternary search', 'minimum of a convex function'],
  also: ['minimum bounding square of moving points', 'smallest bounding box over time', 'unimodal function minimum', 'convex function search'],
  level: 'hard',
  sections: ['geometry'],
  parts: { 'binary-search': 'with-decimals' },
  tags: ['ternary search', 'geometry', 'maths'],
  topics: ['searching'],
  about: 'Boats sail straight on, each at its own speed. When does a square photo from above have to be smallest to show all of them?',

  task: [
    'Boats sail on the open sea, each straight on and always at the same speed. `boats` lists them as `[x, y, east, north]`: a boat begins `x` metres east and `y` metres north of a buoy, and every hour it moves `east` metres to the east and `north` metres to the north. Negative numbers mean west and south.',
    'A plane is to take one photo of all boats from above, now or at any later moment, also between two full hours. The photo is a square, and its sides run from west to east and from south to north. A boat on the edge is still in it.',
    'Return the length of the shortest side with which that is possible, in metres. Boats are so small that they count as points, and two of them may be at the same place.',
  ],
  call: {
    name: 'smallestPhoto',
    takes: { boats: { type: 'int[][]', label: 'Boats: x, y, east, north', min: -10000, max: 10000, least: 1, upTo: 20000, most: 6 } },
    gives: 'double',
    valid: ({ boats }) => (boats.some((b) => b.length !== 4) ? 'Boats: each one needs four numbers, x, y, and how far it moves to the east and to the north.' : undefined),
  },
  examples: [
    { in: { boats: [[6, 6, 1, -1], [1, 0, 1, 0], [11, 4, -2, -1], [8, 4, 0, 1]] }, out: 5.5, why: 'After one and a half hours the boats are at (7.5, 4.5), (2.5, 0), (8, 2.5) and (8, 5.5). From west to east and from south to north that is 5.5 each. Earlier they lie further apart from west to east, later from south to north.' },
    { in: { boats: [[0, 0, -1, 0], [3, 7, 2, 0]] }, out: 7, why: 'These two move away from each other, but at first the 7 metres from south to north are longer. So the photo is smallest at any time up to 1 hour and 20 minutes.' },
    { in: { boats: [[-4, 2, 1, -3], [6, -28, -1, 3]] }, out: 0, why: 'After 5 hours both are at the same place, 1 metre east and 13 metres south of the buoy.' },
  ],
  limits: [
    { is: '1 to 20,000 boats', so: 'There are 200 million pairs. But the photo after a certain time needs only one look at each boat.' },
    { is: 'Places and speeds from -10,000 to 10,000, whole numbers', so: 'At first the boats lie at most 20,000 metres apart. What shrinks does so by at least 1 metre an hour, so after 20,000 hours nothing gets any smaller.' },
    { is: 'Answers count as right up to a difference of one millionth', so: 'The moment can lie anywhere between two hours. It has to be found with many decimals.', met: () => true },
  ],
  hints: [
    'Forget the moment for now. How do you get the side of the photo after exactly t hours?',
    'Draw the side over the time. The distance of two boats from west to east is a straight line over time, until they pass each other. What does the largest of many such lines look like?',
    'It falls first and rises afterwards, like a bowl, and never falls again. So compare two moments, or look at one and see whether the longer side is growing.',
  ],
  asks: {
    views: { sea: { type: 'plane', label: 'the boats from above' }, photo: { type: 'intervals', label: 'width and height of all boats together' } },
    *steps({ boats }) {
      yield { say: 'Four boats at the beginning. From west to east they take up 10 metres, from 1 to 11.', sea: sea(boats, 0), photo: shadow(boats, 0) }
      yield { say: 'From south to north it is only 6. The photo is a square, so the longer one counts: 10.', sea: sea(boats, 0), photo: shadow(boats, 0) }
      yield { say: 'After one hour each has moved on by its own way. Now a side of 7 is enough.', sea: sea(boats, 1), photo: shadow(boats, 1) }
      yield { say: 'After three hours they are 7 metres high. Some boats sail apart again.', sea: sea(boats, 3), photo: shadow(boats, 3) }
      yield { say: 'Best is the moment after 1.5 hours. Width and height are both 5.5, and that is the answer.', sea: sea(boats, 1.5), photo: shadow(boats, 1.5, { now: [], kept: [], good: [0, 1] }) }
    },
  },
  hidden: [
    { name: 'A single boat', in: { boats: [[5, -9, 3, 8]] }, breaks: 'Expecting two boats. One alone needs no room at any time.' },
    { name: 'All boats stand still', in: { boats: [[-6, 2, 0, 0], [7, 5, 0, 0], [1, -3, 0, 0]] }, breaks: 'Dividing by the difference of two speeds. It is 0 here, and the photo is the same for ever.' },
    { name: 'They sail apart from the start', in: { boats: [[0, 0, -2, -1], [4, 3, 1, 2], [2, 1, 0, -3]] }, breaks: 'Going back in time. An hour ago they were closer, but the photo can only be taken now or later.', catches: ['Goes back in time'] },
    { name: 'Never closer than now', in: { boats: [[8, 1, 5, 0], [2, 1, -5, 0], [5, 3, 0, 0]] }, breaks: 'Beginning to search after the first hour, or before the beginning.', catches: ['Goes back in time'] },
    { name: 'Others take over', in: { boats: [[0, 0, 3, 0], [20, 0, -3, 0], [5, 0, -1, 0], [12, 0, 2, 0]] }, breaks: 'Watching only the two that are outermost at the beginning. They meet, and by then others are far outside.', catches: ['Watches only the outermost boats of the start', 'Compares with the end of the search'] },
    { name: 'Narrow at one time, low at another', in: { boats: [[0, 8, 1, -2], [7, 6, -1, 0], [7, 9, -1, 2]] }, breaks: 'Taking the smallest width and the smallest height. They do not come at the same moment.', catches: ['Takes the best width and the best height'] },
    { name: 'Two that pass far apart', in: { boats: [[2, 9, 1, -1], [1, 0, -1, 1]] }, breaks: 'Taking the smallest width and the smallest height. At first they are close from west to east, later from south to north.', catches: ['Takes the best width and the best height'] },
    { name: 'A flat bottom', in: { boats: [[0, 0, 1, 0], [9, 4, -1, 0], [0, 4, 1, 0]] }, breaks: 'A search that stops as soon as two moments are equally good. From hour 2.5 on the photo stays at 4 for some time.' },
    { name: 'Slowest and farthest', in: { boats: [[-10000, 0, 0, 0], [10000, 0, -1, 0]] }, breaks: 'Ending the search too early. The two meet after 20,000 hours, and it can’t take any longer than that.', catches: ['Searches the first 1,000 hours only'] },
    { name: 'Three that take their time', in: { boats: [[0, -4000, 0, 1], [3, 5000, 0, -1], [1, 300, 0, 0]] }, breaks: 'Ending the search too early. It is 4,500 hours until two of them have come together, and then the third is 200 metres away.', catches: ['Searches the first 1,000 hours only'] },
    { name: 'A matter of seconds', in: { boats: [[-3, 0, 10000, 0], [4, 1, -9999, 0], [0, 2, 1, 10000]] }, breaks: 'Stopping when the moment is known to a thousandth of an hour. At this speed that is 20 metres.', catches: ['Stops at a thousandth of an hour', 'Looks only at full hours'] },
    { name: 'Largest size, by chance', size: 20000, make: 'random', breaks: 'Looking at every moment at which two boats are level. There are about 200 million.', catches: ['every-change'] },
    { name: 'Largest size, slow boats from afar', size: 20000, make: (r, n) => ({ boats: r.list(n, (i) => (i % 2 ? [r.int(-10000, -9000), r.int(-50, 50), 1, 0] : [r.int(9000, 10000), r.int(-50, 50), -1, 0])) }), breaks: 'Ending the search too early. Two fleets meet after about 9,500 hours.', catches: ['every-change', 'Searches the first 1,000 hours only'] },
    { name: 'Largest size, others take over', size: 20000, make: 'worst', breaks: 'Following only the boats that are outermost now. Here many of them take turns, one after the other.', catches: ['every-change', 'Watches only the outermost boats of the start'] },
    { name: 'A large fleet with one speed', size: 1500, make: (r, n) => ({ boats: r.list(n, () => [r.int(-10000, 10000), r.int(-8000, 8000), 7000, -10000]) }), want: ({ boats }) => Math.max(...boats.map((b) => b[0])) - Math.min(...boats.map((b) => b[0])), breaks: 'Losing decimals on large numbers. After thousands of hours all are far away, but the distances between them stay.' },
  ],
  random(r, n) {
    if (n > 8) return { boats: r.list(n, () => [r.int(-10000, 10000), r.int(-10000, 10000), r.int(-10000, 10000), r.int(-10000, 10000)]) }
    const wide = r.pick([5, 12, 30]), fast = r.pick([1, 3, 8])
    return { boats: r.list(n ?? r.int(1, 6), () => [r.int(-wide, wide), r.int(-wide, wide), r.int(-fast, fast), r.int(-fast, fast)]) }
  },
  // the quicker a boat comes in, the further out it begins: many are outermost, one after the other
  worst(n) { return { boats: range(0, n).map((i) => { const v = 10000 - Math.floor((i * 10000) / Math.max(1, n - 1)), x = Math.round(2 * v - (v * v) / 10000); return i % 2 ? [x, (i * 37) % 200, -v, 0] : [-x, (i * 41) % 200, v, 0] }) } },

  approaches: [
    {
      id: 'every-change',
      name: 'Look at every moment when two boats are level',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'Every pair is level at most once from west to east and once from south to north. For 100 boats that makes up to 9,900 moments, and for each of them all boats are looked at.',
      idea: [
        'The boat furthest to the east is only replaced when another one draws level with it. The same is true for the other three directions. Between two such moments the same boats are outermost, and width and height change evenly.',
        'So write down every moment at which any two boats are level, work out width and height for each, and put the moments in order.',
        'Between two neighbouring moments width and height run along straight lines. The side can only be shortest at one of the two ends, or where the two lines cross.',
      ],
      right: 'In a stretch without a change width and height are two straight lines, and the side is the larger one. The larger of two straight lines has its lowest point at an end or at their crossing. All of these are compared. After the last change no boat draws level any more, so neither line can fall: it would reach 0 one day, and there two boats would be level.',
      use: 'To check a quicker way with a few dozen boats. It gives the exact moment and does not need the bowl.',
      views: { curve: { type: 'plane', label: 'hours to the right, side of the photo upwards' }, photo: { type: 'intervals', label: 'width and height of all boats together' } },
      *steps({ boats }) {
        const times = [0], first = [ends(boats, 0, 0).long, ends(boats, 0, 1).long]
        yield { at: 'begin', say: `At the beginning the boats are ${num(first[0])} wide and ${num(first[1])} high, so the side is ${num(Math.max(...first))}.`, vars: {}, curve: curve([[0, Math.max(...first)]], 0), photo: shadow(boats, 0) }
        boats.forEach((b, i) => boats.slice(0, i).forEach((c) => { for (const k of [0, 1]) if (b[k + 2] !== c[k + 2] && (c[k] - b[k]) / (b[k + 2] - c[k + 2]) > 0) times.push((c[k] - b[k]) / (b[k + 2] - c[k + 2])) }))
        times.sort((a, b) => a - b)
        const changes = [...new Set(times.slice(1).map((t) => num(t)))]
        if (changes.length) yield { at: ['level', 'sort'], say: `Two boats are level after ${changes.length > 9 ? `${changes.slice(0, 8).join(', ')} and ${changes.length - 8} more times` : and(changes)} ${changes.at(-1) === '1' ? 'hour' : 'hours'}. Look at these moments in order.`, vars: {} }
        const tried = [[0, Math.max(...first)]]
        let best = tried[0][1], moment = 0, [w1, h1] = first
        for (const [i, t] of times.entries()) {
          if (!i) continue
          const w2 = ends(boats, t, 0).long, h2 = ends(boats, t, 1).long, cross = (w1 - h1) * (w2 - h2) < 0
          let meet = null
          if (cross) { const part = (w1 - h1) / (w1 - h1 - w2 + h2); meet = [times[i - 1] + (t - times[i - 1]) * part, w1 + (w2 - w1) * part] }
          tried.push(...(meet ? [meet] : []), [t, Math.max(w2, h2)])
          const old = best
          if (Math.max(w2, h2) < best) { best = Math.max(w2, h2); moment = t }
          if (times.length < 20 || i < 6) yield { at: 'look', say: `${hours(t)} the boats are ${num(w2)} wide and ${num(h2)} high. ${best < old ? `That is better than ${num(old)}.` : `${num(best)} stays the best.`}`, vars: { best: num(best) }, curve: curve(tried, t), photo: shadow(boats, t) }
          if (meet) {
            if (meet[1] < best) { best = meet[1]; moment = meet[0] }
            if (times.length < 20 || i < 6) yield { at: 'meet', say: `Just before, width and height changed places. They were equal after ${num(meet[0])} hours, at ${num(meet[1])}.`, vars: { best: num(best) }, curve: curve(tried, meet[0]), photo: shadow(boats, meet[0]) }
          }
          w1 = w2; h1 = h2
        }
        yield { at: 'done', say: `No other moment gives less than ${num(best)}. ${moment ? `The photo is taken after ${num(moment)} hours.` : 'So the photo is taken right at the beginning.'}`, vars: { best: num(best) }, curve: curve(tried, moment, 'good'), photo: shadow(boats, moment) }
        return best
      },
      code: {
        python: `
def smallest_photo(boats):
    moments = [(0, *spans(boats, 0))]                 #@ begin
    for i, one in enumerate(boats):
        for two in boats[:i]:
            for k in range(2):
                gap, closer = two[k] - one[k], one[k + 2] - two[k + 2]
                if gap * closer > 0:
                    t = gap / closer                  #@ level
                    moments.append((t, *spans(boats, t)))   #@ level
    moments.sort()                                    #@ sort
    best = max(moments[0][1:])
    for (_, w1, h1), (_, w2, h2) in zip(moments, moments[1:]):
        best = min(best, max(w2, h2))                 #@ look
        if (w1 - h1) * (w2 - h2) < 0:
            part = (w1 - h1) / (w1 - h1 - w2 + h2)    #@ meet
            best = min(best, w1 + (w2 - w1) * part)   #@ meet
    return best                                       #@ done

def spans(boats, t):
    xs = [x + east * t for x, _, east, _ in boats]
    ys = [y + north * t for _, y, _, north in boats]
    return max(xs) - min(xs), max(ys) - min(ys)
`,
        js: `
function smallestPhoto(boats) {
  const moments = [[0, ...spans(boats, 0)]];          //@ begin
  for (let i = 0; i < boats.length; i++) {
    for (let j = 0; j < i; j++) {
      for (let k = 0; k < 2; k++) {
        const gap = boats[j][k] - boats[i][k], closer = boats[i][k + 2] - boats[j][k + 2];
        if (gap * closer > 0) {
          const t = gap / closer;                     //@ level
          moments.push([t, ...spans(boats, t)]);      //@ level
        }
      }
    }
  }
  moments.sort((a, b) => a[0] - b[0]);                //@ sort
  let best = Math.max(moments[0][1], moments[0][2]);
  for (let i = 1; i < moments.length; i++) {
    const [, w1, h1] = moments[i - 1], [, w2, h2] = moments[i];
    best = Math.min(best, Math.max(w2, h2));          //@ look
    if ((w1 - h1) * (w2 - h2) < 0) {
      const part = (w1 - h1) / (w1 - h1 - w2 + h2);   //@ meet
      best = Math.min(best, w1 + (w2 - w1) * part);   //@ meet
    }
  }
  return best;                                        //@ done
}

function spans(boats, t) {
  let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
  for (const boat of boats) {
    const x = boat[0] + boat[2] * t, y = boat[1] + boat[3] * t;
    west = Math.min(west, x);
    east = Math.max(east, x);
    south = Math.min(south, y);
    north = Math.max(north, y);
  }
  return [east - west, north - south];
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static double smallestPhoto(int[][] boats) {
    List<double[]> moments = new ArrayList<>();
    moments.add(spans(boats, 0));                     //@ begin
    for (int i = 0; i < boats.length; i++) {
      for (int j = 0; j < i; j++) {
        for (int k = 0; k < 2; k++) {
          double gap = boats[j][k] - boats[i][k];
          double closer = boats[i][k + 2] - boats[j][k + 2];
          if (gap * closer > 0) {
            double t = gap / closer;                  //@ level
            moments.add(spans(boats, t));             //@ level
          }
        }
      }
    }
    moments.sort((a, b) -> Double.compare(a[0], b[0]));   //@ sort
    double best = Math.max(moments.get(0)[1], moments.get(0)[2]);
    for (int i = 1; i < moments.size(); i++) {
      double w1 = moments.get(i - 1)[1], h1 = moments.get(i - 1)[2];
      double w2 = moments.get(i)[1], h2 = moments.get(i)[2];
      best = Math.min(best, Math.max(w2, h2));        //@ look
      if ((w1 - h1) * (w2 - h2) < 0) {
        double part = (w1 - h1) / (w1 - h1 - w2 + h2);   //@ meet
        best = Math.min(best, w1 + (w2 - w1) * part);   //@ meet
      }
    }
    return best;                                      //@ done
  }

  static double[] spans(int[][] boats, double t) {
    double west = Double.POSITIVE_INFINITY, south = west, east = -west, north = -west;
    for (int[] boat : boats) {
      double x = boat[0] + boat[2] * t, y = boat[1] + boat[3] * t;
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, y);
      north = Math.max(north, y);
    }
    return new double[] {t, east - west, north - south};
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

array<double, 3> spans(const vector<vector<int>>& boats, double t) {
  double west = 1e18, east = -1e18, south = 1e18, north = -1e18;
  for (auto& boat : boats) {
    double x = boat[0] + boat[2] * t, y = boat[1] + boat[3] * t;
    west = min(west, x);
    east = max(east, x);
    south = min(south, y);
    north = max(north, y);
  }
  return {t, east - west, north - south};
}

double smallestPhoto(const vector<vector<int>>& boats) {
  vector<array<double, 3>> moments = {spans(boats, 0)};   //@ begin
  for (size_t i = 0; i < boats.size(); i++) {
    for (size_t j = 0; j < i; j++) {
      for (int k = 0; k < 2; k++) {
        double gap = boats[j][k] - boats[i][k], closer = boats[i][k + 2] - boats[j][k + 2];
        if (gap * closer > 0) {
          double t = gap / closer;                    //@ level
          moments.push_back(spans(boats, t));         //@ level
        }
      }
    }
  }
  sort(moments.begin(), moments.end());               //@ sort
  double best = max(moments[0][1], moments[0][2]);
  for (size_t i = 1; i < moments.size(); i++) {
    double w1 = moments[i - 1][1], h1 = moments[i - 1][2];
    double w2 = moments[i][1], h2 = moments[i][2];
    best = min(best, max(w2, h2));                    //@ look
    if ((w1 - h1) * (w2 - h2) < 0) {
      double part = (w1 - h1) / (w1 - h1 - w2 + h2);  //@ meet
      best = min(best, w1 + (w2 - w1) * part);        //@ meet
    }
  }
  return best;                                        //@ done
}
`,
      },
    },
    {
      id: 'compare-two-moments',
      name: 'Compare two moments and drop a third of the time',
      time: 'O(n · log V)', space: 'O(1)',
      cost: 'V is the length of the time divided by the accuracy. Each round keeps two thirds of the time. 100 rounds are more than enough, and with two looks each that is 200 walks over all boats.',
      idea: [
        'The distance of two boats from west to east is a straight line over time as long as neither overtakes the other. The width is the largest of all these distances, and the side is the largest of widths and heights. The largest of many straight lines bends upwards at every corner, like a bowl.',
        'So the side falls, may stay level for a while, and rises. Look at two moments, after one third and after two thirds of the time. If the earlier one is better, the lowest point can’t lie behind the later one. Cut that third off. Otherwise cut off the first third.',
        'The time to search ends after as many hours as the side has metres at the beginning. Distances that shrink do so by at least 1 metre an hour, and by then they are used up.',
      ],
      right: 'A bowl never falls again once it has risen. If the earlier moment is as good or better than the later one, the side does not fall behind the later one, so nothing better comes there. The other way round the side was still falling between the two, and before the earlier one it was even larger. So the third that is cut off never holds the only lowest point.',
      use: 'When something falls first and rises later, and you can only work out single values. It does not need to know why the value changes.',
      views: { time: { type: 'line', label: 'hours from now' }, table: { type: 'grid', label: 'the photo at two moments', look: 'table' } },
      *steps({ boats }) {
        let lo = 0, hi = side(boats, 0)
        const end = hi, rounds = 100, line = (at, tone = {}, from = lo, to = hi) => ({ from: 0, to: Math.max(1, end), points: [...new Set(Object.values(at))], at, span: to > from ? { open: [from, to] } : {}, tone })
        const table = (a, b, more = {}) => ({ rows: [a, b].map((t) => { const [w, h] = [0, 1].map((k) => ends(boats, t, k).long); return [num(t), num(w), num(h), num(Math.max(w, h))] }), top: ['hour', 'width', 'height', 'side'], left: ['early', 'late'], tone: more })
        yield { at: 'begin', say: `At the beginning the side is ${num(hi)}. So search the first ${num(hi)} hours.`, vars: { lo: num(lo), hi: num(hi) }, time: line({}), table: { rows: [['', '', '', ''], ['', '', '', '']], top: ['hour', 'width', 'height', 'side'], left: ['early', 'late'], tone: {} } }
        for (const round of range(0, rounds)) {
          const early = lo + (hi - lo) / 3, late = hi - (hi - lo) / 3, a = side(boats, early), b = side(boats, late), left = a <= b, show = round < 5 && hi - lo > 0.05
          const before = { lo, hi }
          if (show) yield { at: 'look', say: `After ${num(early)} hours the side is ${num(a)}, after ${num(late)} hours ${num(b)}. The ${left ? 'earlier' : 'later'} one is ${a === b ? 'as good' : 'better'}.`, vars: { lo: num(before.lo), hi: num(before.hi), early: num(early), late: num(late) }, time: line({ early, late }, { now: [left ? early : late] }), table: table(early, late, { now: [[left ? 0 : 1, 3]] }) }
          if (left) hi = late; else lo = early
          if (show) yield { at: left ? 'early' : 'late', say: left ? `Behind ${num(late)} it only gets worse. Cut that third off, hi is ${num(hi)}.` : `Before ${num(early)} it was worse still. Cut that third off, lo is ${num(lo)}.`, vars: { lo: num(lo), hi: num(hi) }, time: line({}), table: table(early, late, { now: [[left ? 0 : 1, 3]], gone: [0, 1, 2, 3].map((c) => [left ? 1 : 0, c]) }) }
        }
        const best = side(boats, lo)
        yield { at: 'done', say: `After ${rounds} rounds lo and hi are the same: ${num(lo)} hours. The side is ${num(best)}.`, vars: { lo: num(lo), hi: num(hi) }, time: line({ best: lo }, { good: [lo] }, 0, 0), table: table(lo, hi, { good: [[0, 3], [1, 3]] }) }
        return best
      },
      code: {
        python: `
def smallest_photo(boats):
    lo, hi = 0, side(boats, 0)                        #@ begin
    for _ in range(100):
        early = lo + (hi - lo) / 3                    #@ look
        late = hi - (hi - lo) / 3                     #@ look
        if side(boats, early) <= side(boats, late):
            hi = late                                 #@ early
        else:
            lo = early                                #@ late
    return side(boats, lo)                            #@ done

def side(boats, t):
    xs = [x + east * t for x, _, east, _ in boats]
    ys = [y + north * t for _, y, _, north in boats]
    return max(max(xs) - min(xs), max(ys) - min(ys))
`,
        js: `
function smallestPhoto(boats) {
  let lo = 0, hi = side(boats, 0);                    //@ begin
  for (let round = 0; round < 100; round++) {
    const early = lo + (hi - lo) / 3;                 //@ look
    const late = hi - (hi - lo) / 3;                  //@ look
    if (side(boats, early) <= side(boats, late)) hi = late;   //@ early
    else lo = early;                                  //@ late
  }
  return side(boats, lo);                             //@ done
}

function side(boats, t) {
  let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
  for (const boat of boats) {
    const x = boat[0] + boat[2] * t, y = boat[1] + boat[3] * t;
    west = Math.min(west, x);
    east = Math.max(east, x);
    south = Math.min(south, y);
    north = Math.max(north, y);
  }
  return Math.max(east - west, north - south);
}
`,
        java: `
class Solution {
  static double smallestPhoto(int[][] boats) {
    double lo = 0, hi = side(boats, 0);               //@ begin
    for (int round = 0; round < 100; round++) {
      double early = lo + (hi - lo) / 3;              //@ look
      double late = hi - (hi - lo) / 3;               //@ look
      if (side(boats, early) <= side(boats, late)) hi = late;   //@ early
      else lo = early;                                //@ late
    }
    return side(boats, lo);                           //@ done
  }

  static double side(int[][] boats, double t) {
    double west = Double.POSITIVE_INFINITY, south = west, east = -west, north = -west;
    for (int[] boat : boats) {
      double x = boat[0] + boat[2] * t, y = boat[1] + boat[3] * t;
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, y);
      north = Math.max(north, y);
    }
    return Math.max(east - west, north - south);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

double side(const vector<vector<int>>& boats, double t) {
  double west = 1e18, east = -1e18, south = 1e18, north = -1e18;
  for (auto& boat : boats) {
    double x = boat[0] + boat[2] * t, y = boat[1] + boat[3] * t;
    west = min(west, x);
    east = max(east, x);
    south = min(south, y);
    north = max(north, y);
  }
  return max(east - west, north - south);
}

double smallestPhoto(const vector<vector<int>>& boats) {
  double lo = 0, hi = side(boats, 0);                 //@ begin
  for (int round = 0; round < 100; round++) {
    double early = lo + (hi - lo) / 3;                //@ look
    double late = hi - (hi - lo) / 3;                 //@ look
    if (side(boats, early) <= side(boats, late)) hi = late;   //@ early
    else lo = early;                                  //@ late
  }
  return side(boats, lo);                             //@ done
}
`,
      },
    },
    {
      id: 'growing-or-shrinking',
      name: 'Ask at one moment whether the side grows',
      time: 'O(n · log V)', space: 'O(1)',
      cost: 'V is the length of the time divided by the accuracy. Each round halves the time with one walk over the boats, so 60 walks do the work of 200.',
      idea: [
        'One moment is enough if you know in which direction it gets better. Work out width and height and remember which boats are outermost. Their speeds tell how the longer of the two changes: speed of the last one minus speed of the first one.',
        'If it shrinks, the best moment comes later. If it grows or stays as it is, the best moment is now or was before. So every look halves the time.',
      ],
      right: 'The side over time is a bowl. Where it shrinks you stand on the left slope, and everything before was larger. Where it grows or is level, nothing later is smaller. When width and height are equal, or two boats are level, the code takes one of several lines. That does no harm: each of these lines touches the bowl at this moment and runs below it everywhere else, so it points to the right side as well.',
      use: 'When you can tell the slope and not only the value. Then half of the range goes with every look and not a third with two.',
      views: { time: { type: 'line', label: 'hours from now' }, table: { type: 'grid', label: 'the boats at this moment', look: 'table' }, photo: { type: 'intervals', label: 'width and height of all boats together' } },
      *steps({ boats }) {
        let lo = 0, hi = side(boats, 0)
        const end = hi, rounds = 60, line = (at, tone = {}, from = lo, to = hi) => ({ from: 0, to: Math.max(1, end), points: [...new Set(Object.values(at))], at, span: to > from ? { open: [from, to] } : {}, tone })
        const sign = (x) => (x > 0 ? `+${num(x)}` : num(x))
        const table = (t, more = {}) => { const e = [0, 1].map((k) => ends(boats, t, k)), k = e[0].long >= e[1].long ? 0 : 1; return { rows: e.map((s) => [num(s.from), num(s.to), num(s.long), sign(s.change)]), top: ['from', 'to', 'long', 'per hour'], left: ['width', 'height'], tone: { now: [[k, 2], [k, 3]], ...more } } }
        yield { at: 'begin', say: `At the beginning the side is ${num(hi)}. What shrinks loses at least 1 an hour, so ${num(hi)} hours are enough.`, vars: { lo: num(lo), hi: num(hi) }, time: line({}), table: table(0), photo: shadow(boats, 0) }
        for (const round of range(0, rounds)) {
          const guess = (lo + hi) / 2, e = [0, 1].map((k) => ends(boats, guess, k)), k = e[0].long >= e[1].long ? 0 : 1, { long, change } = e[k], show = round < 6 && hi - lo > 0.05
          if (change < 0) lo = guess; else hi = guess
          if (show) yield { at: ['guess', change < 0 ? 'later' : 'sooner'], say: `After ${num(guess)} hours the ${k ? 'height' : 'width'} counts, ${num(long)}. It ${change < 0 ? `shrinks by ${num(-change)} an hour, so go later` : change ? `grows by ${num(change)} an hour, so go back` : 'does not change, so nothing later is better'}.`, vars: { lo: num(lo), hi: num(hi), guess: num(guess) }, time: line({ guess }, { now: [guess] }), table: table(guess), photo: shadow(boats, guess) }
        }
        const best = side(boats, hi)
        yield { at: 'done', say: `After ${rounds} rounds lo and hi are the same, ${num(hi)} hours. The side is ${num(best)} then.`, vars: { lo: num(lo), hi: num(hi) }, time: line({ best: hi }, { good: [hi] }, 0, 0), table: table(hi), photo: shadow(boats, hi) }
        return best
      },
      code: {
        python: `
def smallest_photo(boats):
    lo, hi = 0, look(boats, 0)[0]                     #@ begin
    for _ in range(60):
        guess = (lo + hi) / 2                         #@ guess
        if look(boats, guess)[1] < 0:
            lo = guess                                #@ later
        else:
            hi = guess                                #@ sooner
    return look(boats, hi)[0]                         #@ done

def look(boats, t):
    side, change = -1, 0
    for k in range(2):
        along = [boat[k] + boat[k + 2] * t for boat in boats]
        first, last = min(along), max(along)
        if last - first > side:
            side = last - first
            change = boats[along.index(last)][k + 2] - boats[along.index(first)][k + 2]
    return side, change
`,
        js: `
function smallestPhoto(boats) {
  let lo = 0, hi = look(boats, 0)[0];                 //@ begin
  for (let round = 0; round < 60; round++) {
    const guess = (lo + hi) / 2;                      //@ guess
    if (look(boats, guess)[1] < 0) lo = guess;        //@ later
    else hi = guess;                                  //@ sooner
  }
  return look(boats, hi)[0];                          //@ done
}

function look(boats, t) {
  let side = -1, change = 0;
  for (let k = 0; k < 2; k++) {
    let first = Infinity, last = -Infinity, slow = 0, fast = 0;
    for (const boat of boats) {
      const at = boat[k] + boat[k + 2] * t;
      if (at < first) { first = at; slow = boat[k + 2]; }
      if (at > last) { last = at; fast = boat[k + 2]; }
    }
    if (last - first > side) { side = last - first; change = fast - slow; }
  }
  return [side, change];
}
`,
        java: `
class Solution {
  static double smallestPhoto(int[][] boats) {
    double lo = 0, hi = look(boats, 0)[0];            //@ begin
    for (int round = 0; round < 60; round++) {
      double guess = (lo + hi) / 2;                   //@ guess
      if (look(boats, guess)[1] < 0) lo = guess;      //@ later
      else hi = guess;                                //@ sooner
    }
    return look(boats, hi)[0];                        //@ done
  }

  static double[] look(int[][] boats, double t) {
    double side = -1, change = 0;
    for (int k = 0; k < 2; k++) {
      double first = Double.POSITIVE_INFINITY, last = -first, slow = 0, fast = 0;
      for (int[] boat : boats) {
        double at = boat[k] + boat[k + 2] * t;
        if (at < first) { first = at; slow = boat[k + 2]; }
        if (at > last) { last = at; fast = boat[k + 2]; }
      }
      if (last - first > side) { side = last - first; change = fast - slow; }
    }
    return new double[] {side, change};
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

pair<double, double> look(const vector<vector<int>>& boats, double t) {
  double side = -1, change = 0;
  for (int k = 0; k < 2; k++) {
    double first = 1e18, last = -1e18, slow = 0, fast = 0;
    for (auto& boat : boats) {
      double at = boat[k] + boat[k + 2] * t;
      if (at < first) { first = at; slow = boat[k + 2]; }
      if (at > last) { last = at; fast = boat[k + 2]; }
    }
    if (last - first > side) { side = last - first; change = fast - slow; }
  }
  return {side, change};
}

double smallestPhoto(const vector<vector<int>>& boats) {
  double lo = 0, hi = look(boats, 0).first;           //@ begin
  for (int round = 0; round < 60; round++) {
    double guess = (lo + hi) / 2;                     //@ guess
    if (look(boats, guess).second < 0) lo = guess;    //@ later
    else hi = guess;                                  //@ sooner
  }
  return look(boats, hi).first;                       //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks only at full hours',
      js: `
function smallestPhoto(boats) {
  const span = (t, k) => { let a = Infinity, b = -Infinity; for (const boat of boats) { const p = boat[k] + boat[k + 2] * t; a = Math.min(a, p); b = Math.max(b, p); } return b - a; };
  const side = (t) => Math.max(span(t, 0), span(t, 1));
  let lo = 0, hi = side(0);
  while (lo < hi) {
    const t = Math.floor((lo + hi) / 2);
    if (side(t) <= side(t + 1)) hi = t;
    else lo = t + 1;
  }
  return side(lo);
}
`,
    },
    {
      name: 'Takes the best width and the best height',
      js: `
function smallestPhoto(boats) {
  const span = (t, k) => { let a = Infinity, b = -Infinity; for (const boat of boats) { const p = boat[k] + boat[k + 2] * t; a = Math.min(a, p); b = Math.max(b, p); } return b - a; };
  const best = [0, 1].map((k) => {
    let lo = 0, hi = span(0, k);
    for (let round = 0; round < 100; round++) {
      const early = lo + (hi - lo) / 3, late = hi - (hi - lo) / 3;
      if (span(early, k) <= span(late, k)) hi = late;
      else lo = early;
    }
    return span(lo, k);
  });
  return Math.max(...best);
}
`,
    },
    {
      name: 'Watches only the outermost boats of the start',
      js: `
function smallestPhoto(boats) {
  const pairs = [0, 1].map((k) => [boats.reduce((a, b) => (b[k] < a[k] ? b : a)), boats.reduce((a, b) => (b[k] > a[k] ? b : a))]);
  const side = (t) => Math.max(...pairs.map(([a, b], k) => Math.abs(b[k] - a[k] + (b[k + 2] - a[k + 2]) * t)));
  let lo = 0, hi = side(0);
  for (let round = 0; round < 100; round++) {
    const early = lo + (hi - lo) / 3, late = hi - (hi - lo) / 3;
    if (side(early) <= side(late)) hi = late;
    else lo = early;
  }
  return side(lo);
}
`,
    },
    {
      name: 'Compares with the end of the search',
      js: `
function smallestPhoto(boats) {
  const span = (t, k) => { let a = Infinity, b = -Infinity; for (const boat of boats) { const p = boat[k] + boat[k + 2] * t; a = Math.min(a, p); b = Math.max(b, p); } return b - a; };
  const side = (t) => Math.max(span(t, 0), span(t, 1));
  let lo = 0, hi = side(0);
  for (let round = 0; round < 60; round++) {
    const guess = (lo + hi) / 2;
    if (side(guess) < side(hi)) hi = guess;
    else lo = guess;
  }
  return side(lo);
}
`,
    },
    {
      name: 'Goes back in time',
      js: `
function smallestPhoto(boats) {
  const span = (t, k) => { let a = Infinity, b = -Infinity; for (const boat of boats) { const p = boat[k] + boat[k + 2] * t; a = Math.min(a, p); b = Math.max(b, p); } return b - a; };
  const side = (t) => Math.max(span(t, 0), span(t, 1));
  let lo = -20000, hi = 20000;
  for (let round = 0; round < 110; round++) {
    const early = lo + (hi - lo) / 3, late = hi - (hi - lo) / 3;
    if (side(early) <= side(late)) hi = late;
    else lo = early;
  }
  return side(lo);
}
`,
    },
    {
      name: 'Searches the first 1,000 hours only',
      js: `
function smallestPhoto(boats) {
  const span = (t, k) => { let a = Infinity, b = -Infinity; for (const boat of boats) { const p = boat[k] + boat[k + 2] * t; a = Math.min(a, p); b = Math.max(b, p); } return b - a; };
  const side = (t) => Math.max(span(t, 0), span(t, 1));
  let lo = 0, hi = 1000;
  for (let round = 0; round < 100; round++) {
    const early = lo + (hi - lo) / 3, late = hi - (hi - lo) / 3;
    if (side(early) <= side(late)) hi = late;
    else lo = early;
  }
  return side(lo);
}
`,
    },
    {
      name: 'Stops at a thousandth of an hour',
      js: `
function smallestPhoto(boats) {
  const span = (t, k) => { let a = Infinity, b = -Infinity; for (const boat of boats) { const p = boat[k] + boat[k + 2] * t; a = Math.min(a, p); b = Math.max(b, p); } return b - a; };
  const side = (t) => Math.max(span(t, 0), span(t, 1));
  let lo = 0, hi = side(0);
  while (hi - lo > 0.001) {
    const early = lo + (hi - lo) / 3, late = hi - (hi - lo) / 3;
    if (side(early) <= side(late)) hi = late;
    else lo = early;
  }
  return side(lo);
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing with the end and not with a neighbour', text: 'That the middle is better than the end does not say on which side of the middle the lowest point lies. Compare two moments inside, or ask whether the side grows at this one moment.', wrong: 'Compares with the end of the search', shows: { boats: [[0, 0, 1, 0], [10, 0, -2, 0]] } },
    { title: 'Treating width and height apart', text: 'The narrowest moment and the lowest moment are two moments as a rule. The photo is taken at one of them, or at a third. So search with the larger of both.', wrong: 'Takes the best width and the best height', shows: { boats: [[0, 0, 1, 2], [6, 2, -1, 1]] } },
    { title: 'Following only the two outermost boats', text: 'When they have sailed towards each other, somebody else is outermost. All boats have to be looked at for each moment.', wrong: 'Watches only the outermost boats of the start', shows: { boats: [[0, 0, 2, 0], [10, 0, -2, 0], [7, 0, 1, 0]] } },
    { title: 'Ending the search by the time', text: 'A moment that is known to a thousandth sounds exact. But at 10,000 metres an hour a boat moves 10 metres in this time. Run a fixed number of rounds, so that the time is as exact as the numbers allow.', wrong: 'Stops at a thousandth of an hour', shows: { boats: [[0, 0, 900, 0], [5, 0, -800, 0]] } },
    { title: 'Allowing moments before the beginning', text: 'If all boats sail apart, the search runs to its lower end. That has to be 0. With a negative lower end it finds a photo that nobody can take any more.', wrong: 'Goes back in time', shows: { boats: [[1, 0, -1, 0], [5, 0, 1, 0]] } },
  ],
  questions: [
    { q: 'Why is the largest of many straight lines a bowl?', a: 'At each corner one line takes over from another because it is higher from then on, so it must be steeper. So the slope only ever gets larger. First it is negative, perhaps 0 for a while, then positive.' },
    { q: 'Does this work with a photo of the smallest area?', a: 'Not in this way. Width times height is no bowl, and it can have several low points. Then you have to go from change to change and look for the lowest point in each stretch.' },
    { q: 'And if the straight distance between boats counts?', a: 'Yes. The straight distance of two moving points is a bowl as well, and the largest of several bowls is one again. Only working it out takes longer, since all pairs count or a rim of outermost boats has to be found.' },
    { q: 'Can the exact moment be found?', a: 'Yes. Keep one line from the falling slope and one from the rising slope. Go to the moment at which they cross and take the line that holds there. When the crossing lies on the bowl itself, it is the lowest point. That takes few rounds as a rule.' },
    { q: 'Why not stop when lo and hi are equal?', a: 'With decimals they may never become equal, and the loop would run for ever. 60 halvings make 20,000 hours shorter than a billionth of a second, and that is enough.' },
  ],
  related: ['find-a-peak', 'largest-distance-walking-along-streets', 'cube-root-with-six-decimals'],
}
