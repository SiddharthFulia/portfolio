const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const legsOf = (n) => (n === 1 ? '1 leg' : `${n} legs`)
const pointsOf = (n) => (n === 1 ? '1 point' : `${n} points`)
const capital = (text) => text[0].toUpperCase() + text.slice(1)
const NAMES = ['mill', 'bridge', 'church', 'castle']
const widthOf = (legs) => Math.max(4, Math.max(...legs).toString(2).length)
const digits = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const placesOf = (x) => range(0, 31).filter((p) => Math.floor(x / 2 ** p) % 2).reverse()
const worth = (places) => places.reduce((sum, p) => sum + 2 ** p, 0)
// “the castle and the mill”, and only the number of them when the list would get long
const sights = (places) => (places.length > 2 || (places.length > 1 && places[0] >= NAMES.length) ? `${places.length} sights` : listed(places.map((p) => (NAMES[p] ? `the ${NAMES[p]}` : `the sight ${2 ** p}`))))
const isAre = (places) => (places.length > 1 ? 'are' : 'is')

// One line for each leg, the last one for the stretch: what was seen, or how often. cells(r, places) are the squares of these sights in line r
function trip(legs, name) {
  const width = widthOf(legs), n = legs.length
  const top = ['points', ...range(0, width).map((c) => (width > 4 ? `${2 ** (width - 1 - c)}` : NAMES[width - 1 - c]))]
  const line = (r) => range(0, width + 1).map((c) => [r, c])
  const cells = (r, places) => places.map((p) => [r, width - p])
  return {
    width, line, cells, ones: (r) => cells(r, placesOf(legs[r])),
    draw: (last, tone) => ({ rows: [...legs.map((x) => [x, ...digits(x, width)]), ...(last ? [last] : [])], top, left: [...range(0, n).map((i) => `leg ${i}`), ...(last ? [name] : [])], tone }),
  }
}

export default {
  rank: 805,
  title: 'Shortest stretch with a large OR',
  also: ['shortest subarray with or at least k', 'minimum length subarray bitwise or', 'or sliding window'],
  level: 'hard',
  sections: ['sliding-window'],
  tags: ['bit tricks', 'sliding window', 'counting'],
  topics: ['arrays'],
  about: 'Combine neighbours in a list with OR. How few of them are enough to reach a given number?',

  task: [
    'A boat goes down a river in several legs. From the deck you can see sights. The mill is worth 1 point, the bridge 2, the church 4, the castle 8, the next sight 16 and so on. `legs` holds one number for each leg: the points of all sights that can be seen there, added up. A castle on a hill can be seen on several legs.',
    'You may get on anywhere, and then you stay on board for some legs in a row. Every sight you have seen brings its points once, however often it comes into view. How few legs are enough for at least `goal` points? Return their number, or 0 if even the whole trip is not enough. In numbers: combine the legs of a stretch with OR, written `|`. A place becomes 1 if at least one of them has a 1 there.',
  ],
  call: {
    name: 'fewestLegs',
    takes: {
      legs: { type: 'int[]', label: 'Legs', min: 0, max: 1000000, least: 1, upTo: 50000, most: 7 },
      goal: { type: 'int', label: 'Goal', min: 1, max: 1000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { legs: [5, 6, 4, 2, 8, 9], goal: 13 }, out: 3, why: 'The legs 2 to 4 show church, bridge and castle, 4 + 2 + 8 = 14 points. The last two legs have only 9 together, because both show the castle.' },
    { in: { legs: [3, 1, 2], goal: 4 }, out: 0, why: 'The whole trip shows only the bridge and the mill. That makes 3 points, although the numbers add up to 6.' },
    { in: { legs: [4, 12, 3], goal: 10 }, out: 1, why: 'Leg 1 has 12 points by itself. The goal need not be met exactly.' },
  ],
  limits: [
    { is: '1 to 50,000 legs', so: 'There are 1.25 billion stretches. Trying them all takes too long.' },
    { is: 'Points and goal up to 1,000,000', so: 'That is 20 sights at most. So a counter for each sight costs at most 40 steps for every leg.' },
  ],
  hints: [
    'If a stretch is enough, is it worth looking at a longer one that begins with the same leg?',
    'So take legs at the end until it is enough, and then take legs off at the beginning. The question is what you still have seen when the first leg is gone.',
    'A sight is lost only if no other leg of the stretch shows it. What do you have to know about each sight to say that at once?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'the sights on each leg' } },
    *steps({ legs }) {
      const { ones, draw } = trip(legs), show = (say, tone) => ({ say, vars: { goal: 13 }, bits: draw(null, tone) })
      yield show('A trip with six legs. A 1 means that the sight can be seen there. Leg 0 shows the church and the mill, 4 + 1 = 5 points.', { now: ones(0) })
      yield show('The first five legs show all four sights. 8 + 4 + 2 + 1 = 15 points, so this is enough. But it takes five legs.', { pair: range(0, 5).flatMap(ones) })
      yield show('The legs 4 and 5 have 8 and 9. That does not make 17: the castle counts only once. 9 points are not enough.', { pair: [[5, 4]], bad: [[4, 1], [5, 1]] })
      yield show('The legs 2 to 4 show church, bridge and castle. 4 + 2 + 8 = 14 points are enough, more than 13 does no harm.', { good: [2, 3, 4].flatMap(ones) })
      yield show('Two legs are not enough: 13 points need castle and church, and no two legs side by side show both. So return 3.', { good: [2, 3, 4].flatMap(ones) })
    },
  },
  hidden: [
    { name: 'One leg that is enough', in: { legs: [7], goal: 7 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One leg that is not enough', in: { legs: [6], goal: 7 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A leg without sights', in: { legs: [0, 0, 1, 0], goal: 1 }, breaks: 'Code that takes only one leg off when it is enough.', catches: ['Takes only one leg off when it is enough'] },
    { name: 'Only the whole trip is enough', in: { legs: [8, 4, 2, 1], goal: 15 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Every leg shows the same', in: { legs: [6, 6, 6, 6], goal: 8 }, breaks: 'Code that adds the numbers up, so a sight counts again and again.', catches: ['Adds the numbers up, so a sight counts again and again'] },
    { name: 'The first and the last sight are needed', in: { legs: [8, 0, 0, 8, 0, 4], goal: 12 }, breaks: 'Code that takes a leg off with XOR, also what others still show.', catches: ['Takes a leg off with XOR, also what others still show', 'Takes only one leg off when it is enough'] },
    { name: 'The same sight on two legs in between', in: { legs: [1, 5, 4, 5, 8, 3], goal: 13 }, breaks: 'Code that takes a leg off with XOR, also what others still show.', catches: ['Takes a leg off with XOR, also what others still show', 'Takes only one leg off when it is enough'] },
    { name: 'The largest numbers', in: { legs: [475712, 524288, 1000000, 48575], goal: 1000000 }, breaks: 'Code that takes only one leg off when it is enough.', catches: ['Takes a leg off with XOR, also what others still show', 'Takes only one leg off when it is enough'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that wants exactly the goal.', catches: ['Takes a leg off with XOR, also what others still show', 'Wants exactly the goal', 'Takes only one leg off when it is enough'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Get on at every leg” runs out of time here in Python.', catches: ['every-start: python', 'Takes a leg off with XOR, also what others still show', 'Wants exactly the goal', 'Takes only one leg off when it is enough'], near: ['every-start: js, cpp'] },
  ],
  random: (r, n) => {
    const top = n ? 20 : 4, leg = () => { let x = 0; for (let k = r.int(0, n ? 3 : 2); k > 0; k--) x |= 1 << r.int(0, top - 1); return Math.min(x, 1000000) }
    return { legs: r.list(n ?? r.int(1, 7), leg), goal: n ? r.int(900000, 1000000) : r.int(3, 15) }
  },
  // Only the last leg shows the highest sight, so every start has to go on to the end
  worst: (n) => ({ legs: range(0, n).map((i) => (i === n - 1 ? 524288 : 262143)), goal: 524289 }),

  approaches: [
    {
      id: 'every-start',
      name: 'Get on at every leg',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each leg you may have to stay on board up to the end of the trip. With 50,000 legs that can be 1.25 billion steps.',
      idea: [
        'Get on at leg 0 and stay on board until there are enough points. Then do the same from leg 1, from leg 2, and so on. The smallest number of legs is the answer.',
        '`points | legs[end]` adds the sights of the next leg to those seen before. A sight that is there already changes nothing. `start` is the first leg of the stretch, `end` its last one, and `best` the fewest legs so far. It begins with one more than there are legs. If it still has this value at the end, no stretch was enough.',
      ],
      right: 'For a fixed first leg, the first moment with enough points gives the shortest stretch. Staying on board longer only makes it longer. And every leg has its turn as the first one.',
      use: 'For short lists, and to check the faster way. No thought about taking legs off is needed.',
      views: { bits: { type: 'grid', label: 'legs and sights, below: what was seen' } },
      *steps({ legs, goal }) {
        const { ones, cells, line, width, draw } = trip(legs, 'seen'), n = legs.length
        const seen = (points) => [points, ...digits(points, width)]
        let best = n + 1, from = 0
        const shown = () => (best > n ? 'none' : best)
        yield { at: 'begin', say: `${pointsOf(goal)} are wanted. Get on at every leg in turn, and stay on board until that is enough.`.replace('1 point are', '1 point is'), vars: { goal, best: 'none' }, bits: draw(seen(0), {}) }
        for (let start = 0; start < n; start++) {
          let points = 0, end = start
          const row = []
          for (; end < n; end++) { points |= legs[end]; row.push(points); if (points >= goal) break }
          const enough = end < n, length = end - start + 1, better = enough && length < best, last = enough ? end : n - 1
          if (better) { best = length; from = start }
          const grow = row.length > 1 ? `From leg ${start} on, the points are ${row.length > 5 ? `${row.slice(0, 2).join(', ')} and so on up to ${row.at(-1)}` : listed(row)}` : `Leg ${start} has ${pointsOf(points)}`
          yield {
            at: ['see', ...(better ? ['best'] : enough ? ['enough'] : [])],
            say: enough ? `${grow}. That is enough after ${legsOf(length)}, ${better ? 'the fewest so far' : `the best stays ${best}`}.` : `${grow}. Then the trip is over, and it was not enough.`,
            vars: { goal, start, end: last, points, best: shown() },
            bits: draw(seen(points), { gone: range(0, start).flatMap(line), [better ? 'good' : enough ? 'pair' : 'bad']: [...range(start, last + 1).flatMap(ones), ...cells(n, placesOf(points))] }),
          }
        }
        const run = best > n ? [] : range(from, from + best), all = run.reduce((a, i) => a | legs[i], 0)
        yield { at: 'done', say: best > n ? 'Not even the whole trip was enough. The answer is 0.' : `Every leg was the first one once. The fewest legs are ${best}${best > 1 ? `, from leg ${from} to leg ${from + best - 1}` : `, leg ${from} alone`}.`, vars: { best: best > n ? 0 : best }, bits: draw(seen(all), { good: [...run.flatMap(ones), ...cells(n, placesOf(all))] }) }
        return best > n ? 0 : best
      },
      code: {
        python: `
def fewest_legs(legs, goal):
    best = len(legs) + 1                      #@ begin
    for start in range(len(legs)):
        points = 0
        for end in range(start, len(legs)):
            points |= legs[end]               #@ see
            if points >= goal:                #@ enough
                best = min(best, end - start + 1)   #@ best
                break
    return best if best <= len(legs) else 0   #@ done
`,
        js: `
function fewestLegs(legs, goal) {
  let best = legs.length + 1;                 //@ begin
  for (let start = 0; start < legs.length; start++) {
    let points = 0;
    for (let end = start; end < legs.length; end++) {
      points |= legs[end];                    //@ see
      if (points >= goal) {                   //@ enough
        best = Math.min(best, end - start + 1);   //@ best
        break;
      }
    }
  }
  return best <= legs.length ? best : 0;      //@ done
}
`,
        java: `
class Solution {
  static int fewestLegs(int[] legs, int goal) {
    int best = legs.length + 1;               //@ begin
    for (int start = 0; start < legs.length; start++) {
      int points = 0;
      for (int end = start; end < legs.length; end++) {
        points |= legs[end];                  //@ see
        if (points >= goal) {                 //@ enough
          best = Math.min(best, end - start + 1);   //@ best
          break;
        }
      }
    }
    return best <= legs.length ? best : 0;    //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestLegs(const vector<int>& legs, int goal) {
  int n = legs.size(), best = n + 1;          //@ begin
  for (int start = 0; start < n; start++) {
    int points = 0;
    for (int end = start; end < n; end++) {
      points |= legs[end];                    //@ see
      if (points >= goal) {                   //@ enough
        best = min(best, end - start + 1);    //@ best
        break;
      }
    }
  }
  return best <= n ? best : 0;                //@ done
}
`,
      },
    },
    {
      id: 'counters',
      name: 'Take legs off, with a counter for each sight',
      time: 'O(n · b)', space: 'O(b)', growth: false,
      cost: 'b is the number of sights, 20 here. Each leg is taken once and taken off at most once, and each time all b sights are looked at. That is at most 2 million steps for 50,000 legs.',
      idea: [
        'Take one leg after the other until there are enough points. Then ask whether the first leg was needed at all: take it off. As long as the points are still enough, the stretch has become shorter. If not, take the next leg at the end.',
        'With a sum, taking off would be a minus. **OR cannot be undone like that.** If 15 points were seen and a leg with 5 goes, 10, 11, 14 or 15 may be left, and the 15 does not tell which. XOR, written `^`, looks like a way back. But it always leaves 10, even if another leg shows the same church.',
        'So count for each sight on how many legs of the stretch it is seen. `count[i]` belongs to the sight worth `1 << i`: 1, 2, 4, 8 and so on. `legs[end] >> i & 1` is 1 if this leg shows it. A new leg adds 1 for each of its sights, a leg that goes takes 1 off. A sight brings its points when its counter leaves 0, and they are lost only when it is back at 0.',
      ],
      right: 'A sight can be seen from the stretch exactly when its counter is not 0, so `points` is always right. When a leg is taken off at the beginning, the stretch from there to the present end was enough and has just been measured. Longer ones from the same leg cannot be better. A shorter one was not enough, or the leg would have been taken off earlier. So this leg is finished. And a stretch that is not enough does not become enough by losing legs, so then only a new leg can help.',
      use: 'For runs of neighbours with an operation that has no way back, as long as counters can say what is left. The same counters help with AND: there a place is 1 if all legs of the stretch have it.',
      views: { bits: { type: 'grid', label: 'legs, below: how many show each sight' } },
      *steps({ legs, goal }) {
        const { ones, cells, line, width, draw } = trip(legs, 'count'), n = legs.length, count = Array(width).fill(0)
        let points = 0, start = 0, best = n + 1, from = 0, warned = false
        const last = () => [points, ...[...count].reverse()], active = () => range(0, width).filter((p) => count[p])
        const vars = (end) => ({ goal, start, ...(end === undefined ? {} : { end }), points, best: best > n ? 'none' : best })
        yield { at: 'begin', say: `No leg is taken yet, so all counters are 0. ${pointsOf(goal)} ${goal === 1 ? 'is' : 'are'} wanted.`, vars: vars(), bits: draw(last(), {}) }
        for (let end = 0; end < n; end++) {
          const all = placesOf(legs[end]), fresh = all.filter((p) => !count[p]), known = all.filter((p) => count[p])
          for (const p of all) count[p]++
          points += worth(fresh)
          const now = points >= goal ? 'and that is enough' : 'not enough yet'
          const what = !all.length ? `Leg ${end} shows nothing`
            : !fresh.length ? `Leg ${end} shows ${sights(known)} once more. ${known.length > 1 ? 'Their counters go' : 'Its counter goes'} up, but that brings no points`
              : `Leg ${end} shows ${sights(fresh)}, worth ${pointsOf(worth(fresh))}${known.length ? `. ${capital(sights(known))} ${known.length > 1 ? 'were' : 'was'} seen before, only the ${known.length > 1 ? 'counters go' : 'counter goes'} up` : ''}`
          yield { at: ['look', ...(all.length ? ['add'] : [])], say: `${what}. ${fresh.length ? 'Now' : 'Still'} ${pointsOf(points)}, ${now}.`, vars: vars(end), bits: draw(last(), { gone: range(0, start).flatMap(line), pair: [...range(start, end).flatMap(ones), ...cells(n, active().filter((p) => !all.includes(p)))], now: [...ones(end), ...cells(n, all)] }) }
          while (points >= goal) {
            const length = end - start + 1, better = length < best
            if (better) { best = length; from = start }
            yield { at: 'enough', say: `${length > 1 ? `The legs ${start} to ${end} have` : `Leg ${end} alone has`} ${pointsOf(points)}. That takes ${legsOf(length)}, ${better ? 'the fewest so far' : `the best stays ${best}`}. Is leg ${start} needed?`, vars: vars(end), bits: draw(last(), { gone: range(0, start).flatMap(line), [better ? 'good' : 'pair']: [...range(start, end + 1).flatMap(ones), ...cells(n, active())] }) }
            const off = placesOf(legs[start]), lost = off.filter((p) => count[p] === 1), stay = off.filter((p) => count[p] > 1)
            for (const p of off) count[p]--
            const old = points, told = stay.length > 0 && !warned
            if (told) warned = true
            points -= worth(lost)
            const seen = stay.length === 1 ? `${capital(sights(stay))} is still seen on ${legsOf(count[stay[0]])}` : `${capital(sights(stay))} are seen on other legs too`
            yield {
              at: 'off', say: `Take leg ${start} off. ${stay.length ? `${seen}. ` : ''}${lost.length ? `${capital(sights(lost))} ${lost.length > 1 ? 'are at 0 now and lost' : 'is lost, its counter is 0'}. ${pointsOf(points)} ${points === 1 ? 'is' : 'are'} left` : `Nothing is lost, still ${pointsOf(points)}`}.${told ? ` XOR would leave ${old} ^ ${legs[start]} = ${old ^ legs[start]}.` : ''}`,
              vars: { ...vars(end), start: start + 1 },
              bits: draw(last(), { gone: range(0, start).flatMap(line), pair: [...range(start + 1, end + 1).flatMap(ones), ...cells(n, active().filter((p) => !stay.includes(p)))], good: [...cells(start, stay), ...cells(n, stay)], bad: [...cells(start, lost), ...cells(n, lost)] }),
            }
            start++
          }
        }
        const run = best > n ? [] : range(from, from + best), all = run.reduce((a, i) => a | legs[i], 0)
        for (let p = 0; p < width; p++) count[p] = run.filter((i) => placesOf(legs[i]).includes(p)).length
        points = all
        yield { at: 'done', say: best > n ? 'The trip is over, and there were never enough points. The answer is 0.' : `The trip is over, and no further leg can come. The fewest legs are ${best}${best > 1 ? `, from leg ${from} to leg ${from + best - 1}` : `, leg ${from} alone`}.`, vars: { best: best > n ? 0 : best }, bits: draw(last(), { good: [...run.flatMap(ones), ...cells(n, active())] }) }
        return best > n ? 0 : best
      },
      code: {
        python: `
def fewest_legs(legs, goal):
    count = [0] * 20                          #@ begin
    points = start = 0
    best = len(legs) + 1
    for end in range(len(legs)):
        for i in range(20):
            if legs[end] >> i & 1:            #@ look
                count[i] += 1                 #@ add
                if count[i] == 1:
                    points += 1 << i
        while points >= goal:
            best = min(best, end - start + 1)   #@ enough
            for i in range(20):
                if legs[start] >> i & 1:      #@ off
                    count[i] -= 1             #@ off
                    if count[i] == 0:
                        points -= 1 << i
            start += 1
    return best if best <= len(legs) else 0   #@ done
`,
        js: `
function fewestLegs(legs, goal) {
  const count = Array(20).fill(0);            //@ begin
  let points = 0, start = 0, best = legs.length + 1;
  for (let end = 0; end < legs.length; end++) {
    for (let i = 0; i < 20; i++) {
      if ((legs[end] >> i) & 1) {             //@ look
        count[i]++;                           //@ add
        if (count[i] === 1) points += 1 << i;
      }
    }
    while (points >= goal) {
      best = Math.min(best, end - start + 1);   //@ enough
      for (let i = 0; i < 20; i++) {
        if ((legs[start] >> i) & 1) {         //@ off
          count[i]--;                         //@ off
          if (count[i] === 0) points -= 1 << i;
        }
      }
      start++;
    }
  }
  return best <= legs.length ? best : 0;      //@ done
}
`,
        java: `
class Solution {
  static int fewestLegs(int[] legs, int goal) {
    int[] count = new int[20];                //@ begin
    int points = 0, start = 0, best = legs.length + 1;
    for (int end = 0; end < legs.length; end++) {
      for (int i = 0; i < 20; i++) {
        if ((legs[end] >> i & 1) == 1) {      //@ look
          count[i]++;                         //@ add
          if (count[i] == 1) points += 1 << i;
        }
      }
      while (points >= goal) {
        best = Math.min(best, end - start + 1);   //@ enough
        for (int i = 0; i < 20; i++) {
          if ((legs[start] >> i & 1) == 1) {  //@ off
            count[i]--;                       //@ off
            if (count[i] == 0) points -= 1 << i;
          }
        }
        start++;
      }
    }
    return best <= legs.length ? best : 0;    //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestLegs(const vector<int>& legs, int goal) {
  int count[20] = {};                         //@ begin
  int n = legs.size(), points = 0, start = 0, best = n + 1;
  for (int end = 0; end < n; end++) {
    for (int i = 0; i < 20; i++) {
      if (legs[end] >> i & 1) {               //@ look
        count[i]++;                           //@ add
        if (count[i] == 1) points += 1 << i;
      }
    }
    while (points >= goal) {
      best = min(best, end - start + 1);      //@ enough
      for (int i = 0; i < 20; i++) {
        if (legs[start] >> i & 1) {           //@ off
          count[i]--;                         //@ off
          if (count[i] == 0) points -= 1 << i;
        }
      }
      start++;
    }
  }
  return best <= n ? best : 0;                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the numbers up, so a sight counts again and again',
      js: `
function fewestLegs(legs, goal) {
  let points = 0, start = 0, best = legs.length + 1;
  for (let end = 0; end < legs.length; end++) {
    points += legs[end];
    while (points >= goal) {
      best = Math.min(best, end - start + 1);
      points -= legs[start++];
    }
  }
  return best <= legs.length ? best : 0;
}
`,
    },
    {
      name: 'Takes a leg off with XOR, also what others still show',
      js: `
function fewestLegs(legs, goal) {
  let points = 0, start = 0, best = legs.length + 1;
  for (let end = 0; end < legs.length; end++) {
    points |= legs[end];
    while (start <= end && points >= goal) {
      best = Math.min(best, end - start + 1);
      points ^= legs[start++];
    }
  }
  return best <= legs.length ? best : 0;
}
`,
    },
    {
      name: 'Wants exactly the goal',
      js: `
function fewestLegs(legs, goal) {
  let best = legs.length + 1;
  for (let start = 0; start < legs.length; start++) {
    let points = 0;
    for (let end = start; end < legs.length; end++) {
      points |= legs[end];
      if (points === goal) {
        best = Math.min(best, end - start + 1);
        break;
      }
    }
  }
  return best <= legs.length ? best : 0;
}
`,
    },
    {
      name: 'Takes only one leg off when it is enough',
      js: `
function fewestLegs(legs, goal) {
  let start = 0, best = legs.length + 1;
  for (let end = 0; end < legs.length; end++) {
    let points = 0;
    for (let i = start; i <= end; i++) { points |= legs[i]; }
    if (points >= goal) best = Math.min(best, end - start++ + 1);
  }
  return best <= legs.length ? best : 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up instead of combining', text: 'The castle brings its 8 points once, however often it comes into view. With + the legs 8 and 9 would make 17 points, but they show only castle and mill, and that is 9.', wrong: 'Adds the numbers up, so a sight counts again and again', shows: { legs: [4, 8, 9], goal: 13 } },
    { title: 'Taking a leg off with XOR', text: 'XOR takes away everything the leg showed, also what another leg still shows. In 5, 4, 9 the church can be seen on the legs 0 and 1. When leg 0 goes, XOR removes it although leg 1 has it. Then 8 points seem to be left instead of 13, and the stretch of 2 legs is missed.', wrong: 'Takes a leg off with XOR, also what others still show', shows: { legs: [5, 4, 9], goal: 13 } },
    { title: 'Waiting for exactly the goal', text: 'Points come in lumps of 1, 2, 4, 8, and the stretch often jumps over the goal. At least `goal` is asked for, so compare with >=.', wrong: 'Wants exactly the goal', shows: { legs: [4, 12, 3], goal: 10 } },
    { title: 'Taking off just one leg', text: 'After one leg is gone, the rest is often still enough. So ask again and again, until it is not: a `while`, not an `if`.', wrong: 'Takes only one leg off when it is enough', shows: { legs: [1, 2, 4, 8], goal: 8 } },
  ],
  questions: [
    { q: 'Can it be done without counting up and down?', a: 'Yes. Note for every sight on which leg it was seen last. When leg `start` is taken off, a sight is lost only if this was its last leg. That is one number for each sight as well, and nothing has to be counted down.' },
    { q: 'When may a leg be taken off with XOR?', a: 'When no sight comes twice within the stretch. Then each 1 belongs to one leg alone and may go with it. In the search for the longest stretch without shared bits this is the rule itself, so there a single number is enough and no counters are needed.' },
    { q: 'What is different from the shortest stretch with a given sum?', a: 'Only the way back. A sum loses exactly what the first number brought, so a minus is enough. OR forgets how many numbers brought a 1, and the counters keep just that.' },
    { q: 'What if every sight were worth 1 point?', a: 'Then `points` counts the different sights, and a counter that reaches 0 costs 1 point. With `goal` as the number of all sights this is the search for the smallest window that holds every letter.' },
    { q: 'How do I get the stretch itself?', a: 'Whenever `best` gets smaller, note `start` as well. The stretch begins there and has `best` legs. If several are equally short, this gives you the first one.' },
  ],
  related: ['longest-stretch-without-shared-bits', 'shortest-stretch-with-enough-sum', 'different-ors-of-all-stretches', 'smallest-window-with-all-letters'],
}
