const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (q) => 'ABCDEFGH'[q]
const fans = (k, club) => `${k === 1 ? 'one fan' : `${k} fans`} of club ${club}`
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const seat = (a, b) => (a === b ? `seat ${a}` : `seats ${a} to ${b}`)
const LABELS = { row: 'the club of the fan on each seat', parts: 'who stays: club, number of its fans', pictures: 'the pictures, and the club that rules' }
// The pictures as a table, one column each
function table(pictures, answer, tone = {}) {
  const at = (list = [], rows) => list.flatMap((q) => rows.map((r) => [r, q]))
  return { rows: [pictures.map(([a, b]) => `${a}–${b}`), answer], top: pictures.map((_, q) => name(q)), left: ['seats', 'club'], tone: { now: at(tone.now, tone.good ? [0] : [0, 1]), good: at((tone.good ?? []).filter((q) => answer[q]), [1]), bad: at((tone.good ?? []).filter((q) => answer[q] === 0), [1]) } }
}
const join = (a, b) => (a[0] === b[0] ? [a[0], a[1] + b[1]] : a[1] >= b[1] ? [a[0], a[1] - b[1]] : [b[0], b[1] - a[1]])
const ruler = (list) => { const x = [...list].sort((p, q) => p - q)[list.length >> 1]; return 2 * list.filter((c) => c === x).length > list.length ? x : 0 }

export default {
  rank: 783,
  title: 'Value that fills more than half of a range',
  known: ['Boyer-Moore majority vote', 'segment tree'],
  also: ['range majority query', 'majority element in a subarray', 'online majority element in subarray'],
  level: 'very hard',
  sections: ['binary-search', 'range-queries'],
  tags: ['segment tree', 'counting', 'binary search', 'divide and conquer'],
  topics: ['segment-trees', 'searching', 'divide-conquer'],
  about: 'Many questions about one row: does a single value fill more than half of the places from here to there? If so, name it.',

  task: [
    'In a stadium the fans of many clubs sit side by side in one long row. `clubs[i]` is the number of the club that the fan on seat `i` cheers for. The numbers of the clubs begin with 1, the seats are counted from 0.',
    'During the break a camera shows one part of the row after the other. A picture `[first, last]` shows the seats from `first` to `last`, both included. A club rules a picture if its fans sit on **more than half** of these seats.',
    'Return for each entry of `pictures` the club that rules it, or 0 if there is none. Nobody changes seats.',
  ],
  call: {
    name: 'rulingClubs',
    takes: {
      clubs: { type: 'int[]', label: 'Clubs, seat by seat', min: 1, max: 1000000, least: 1, upTo: 20000, most: 8 },
      pictures: { type: 'int[][]', label: 'Pictures: [first, last]', min: 0, max: 19999, least: 1, upTo: 20000, most: 4 },
    },
    gives: 'int[]',
    valid({ clubs, pictures }) {
      for (const p of pictures) {
        if (p.length !== 2) return 'Pictures: each one needs two seats, the first and the last.'
        if (p[0] > p[1]) return `Pictures: ${p[0]} to ${p[1]} ends before it begins.`
        if (p[1] >= clubs.length) return `Pictures: there is no seat ${p[1]}. The last one is ${clubs.length - 1}.`
      }
    },
  },
  examples: [
    { in: { clubs: [20, 20, 40, 20, 30, 20, 10, 10], pictures: [[0, 6], [2, 7], [1, 4]] }, out: [20, 0, 0], why: 'On seats 0 to 6 club 20 has 4 of 7 fans. On seats 2 to 7 no club has more than 2 of 6. On seats 1 to 4 club 20 has 2 of 4, exactly half.' },
    { in: { clubs: [3, 3, 8, 8, 8], pictures: [[0, 4], [0, 2], [0, 3], [4, 4]] }, out: [8, 3, 0, 8], why: 'A picture may show a single fan. Then the club of this fan rules it.' },
  ],
  limits: [
    { is: '1 to 20,000 seats', so: 'One picture can show the whole row. Then 10,001 fans are needed to rule it.' },
    { is: '1 to 20,000 pictures', so: 'Counting the fans of every picture takes up to 400 million steps.' },
    { is: 'Clubs from 1 to 1,000,000', so: 'There can be more clubs than seats, so most counters for clubs would stay at 0.' },
  ],
  hints: [
    'Let two fans of different clubs leave a picture together, again and again, until only one club is left. Which club can never vanish that way?',
    'Do this for the left half of a picture and for the right half on their own. What do you have to know about each half to go on with the whole?',
    'The club that stays is the only one that can rule. Whether it does is another question. Where would you look up quickly how many of its seats lie in the picture?',
  ],
  asks: {
    views: { row: { type: 'row', label: LABELS.row }, pictures: { type: 'grid', label: LABELS.pictures } },
    *steps({ clubs, pictures }) {
      const out = [20, 0, 0], draw = (say, q, tone, known = []) => ({ say, vars: {}, row: { cells: clubs, span: q === null ? {} : { picture: pictures[q] }, tone }, pictures: table(pictures, out.map((x, i) => (known.includes(i) ? x : null)), q === null ? { good: known } : { now: [q], ...(known.includes(q) ? { good: [q] } : {}) }) })
      yield draw('Eight fans in a row. The number is the club, so clubs 10, 20, 30 and 40 are there.', null, {})
      yield draw('Picture A shows seats 0 to 6, that is 7 fans. More than half of 7 is 4 or more.', 0, {})
      yield draw('Club 20 has 4 of the 7. So it rules picture A. The fans need not sit side by side.', 0, { good: [0, 1, 3, 5] }, [0])
      yield draw('In picture B club 20 has 2 of 6 fans. No other club has more, but it is less than half. So the answer is 0.', 1, { bad: [3, 5] }, [0, 1])
      yield draw('In picture C club 20 has 2 of 4 fans. Exactly half is not enough, so 0 again.', 2, { bad: [1, 3] }, [0, 1, 2])
      yield draw('Return one number for each picture, in their order: 20, 0, 0.', null, {}, [0, 1, 2])
    },
  },
  cases: [
    { name: 'One fan', in: { clubs: [7], pictures: [[0, 0]] } },
    { name: 'Two fans of two clubs', in: { clubs: [1, 2], pictures: [[0, 1], [0, 0], [1, 1]] } },
    { name: 'Everybody cheers for one club', in: { clubs: [5, 5, 5, 5, 5], pictures: [[0, 4], [1, 3], [2, 3]] } },
    { name: 'Everybody has another club', in: { clubs: [6, 2, 9, 4, 1, 8, 3], pictures: [[0, 6], [1, 5], [2, 4], [3, 3]] } },
    { name: 'Every other seat', in: { clubs: [4, 9, 4, 9, 4, 9, 4], pictures: [[0, 6], [0, 5], [1, 5], [1, 6]] } },
    { name: 'The ruling club comes late', in: { clubs: [2, 3, 1, 1, 3, 3, 3], pictures: [[1, 5], [2, 6], [0, 6], [0, 3]] } },
    { name: 'One fan more or less', in: { clubs: [1, 6, 6, 1, 6, 1, 1, 6], pictures: [[0, 7], [1, 7], [0, 6], [1, 4]] } },
    { name: 'Three clubs of the same size', in: { clubs: [1, 2, 3, 1, 2, 3], pictures: [[0, 5], [0, 3], [2, 5]] } },
    { name: 'Somebody stays, but rules nothing', in: { clubs: [2, 9, 9, 5, 1, 4], pictures: [[0, 4], [3, 5], [1, 5], [0, 2]] } },
    { name: 'The largest club number', in: { clubs: [1000000, 1, 1000000], pictures: [[0, 2], [0, 1], [2, 2]] } },
  ],
  large: [1000, 20000],
  random(r, size) {
    const n = size ?? r.int(1, 8), top = size === undefined ? 4 : 1000000, block = size === undefined ? 8 : Math.max(3, r.int(5, 400)), rulers = r.list(Math.ceil(n / block), () => r.int(1, top)), share = r.pick([0.45, 0.55, 0.65])
    return {
      clubs: r.list(n, (i) => (r.chance(share) ? rulers[Math.floor(i / block)] : r.int(1, top))),
      pictures: r.list(size ?? r.int(1, 4), () => { const a = r.int(0, n - 1), b = size !== undefined && r.chance(0.7) ? Math.min(n - 1, a + r.int(0, block)) : r.int(0, n - 1); return [Math.min(a, b), Math.max(a, b)] }),
    }
  },
  // Every other fan has the same club, and all pictures are long
  worst: (n) => ({ clubs: range(0, n).map((i) => (i % 2 ? 1 + ((i * 37) % n) : 1)), pictures: range(0, n).map((q) => [q % Math.max(1, Math.floor(n / 9)), n - 1 - (q % Math.max(1, Math.floor(n / 11)))]) }),

  approaches: [
    {
      id: 'count-every-picture',
      name: 'Count the fans in every picture',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'n is the number of seats, q the number of pictures. Each picture can show nearly the whole row, and then all its fans are counted again.',
      idea: 'Go through the seats of a picture and count in a map how many fans each club has. If one of the counts is more than half of the seats, this club rules the picture. There cannot be two such clubs, for together they would need more seats than there are.',
      right: 'Every fan in the picture is counted once, for the right club. So the counts are complete, and comparing the largest one with half of the seats is exactly what the task asks.',
      use: 'For a few pictures, or for short ones. With 20,000 seats and 20,000 long pictures it adds up to 400 million fans that have to be counted.',
      views: { row: { type: 'row', label: LABELS.row }, count: { type: 'map', label: 'club → fans in this picture' }, pictures: { type: 'grid', label: LABELS.pictures } },
      *steps({ clubs, pictures }) {
        const answer = pictures.map(() => null)
        yield { at: 'begin', say: 'Wanted is a club with more than half of the seats. Take one picture after the other and count.', vars: {}, row: { cells: clubs }, count: { pairs: [] }, pictures: table(pictures, answer) }
        for (const [q, [first, last]] of pictures.entries()) {
          const size = last - first + 1, count = new Map(), need = Math.floor(size / 2) + 1
          for (const c of clubs.slice(first, last + 1)) count.set(c, (count.get(c) ?? 0) + 1)
          const club = [...count.keys()].reduce((x, y) => (count.get(y) > count.get(x) ? y : x)), most = count.get(club), rules = most >= need
          yield { at: 'count', say: `Picture ${name(q)} shows ${seat(first, last)}: ${size === 1 ? 'one fan is' : `${size} fans are`} counted. A club needs at least ${need} of ${size}.`, vars: { first, last }, row: { cells: clubs, span: { picture: [first, last] }, tone: { now: range(first, last + 1) } }, count: { pairs: count }, pictures: table(pictures, answer, { now: [q] }) }
          answer[q] = rules ? club : 0
          yield { at: rules ? ['more', 'rules'] : 'more', say: rules ? `Club ${club} has ${most} of ${size}. That is more than half, so it rules picture ${name(q)}.` : `No club has more than ${most} of ${size}. That is ${2 * most === size ? 'exactly' : 'less than'} half, so picture ${name(q)} gets a 0.`, vars: { first, last }, row: { cells: clubs, span: { picture: [first, last] }, tone: { [rules ? 'good' : 'bad']: range(first, last + 1).filter((i) => clubs[i] === club) } }, count: { pairs: count, tone: { [rules ? 'good' : 'bad']: [club] } }, pictures: table(pictures, answer, { now: [q], good: [q] }) }
        }
        const total = pictures.reduce((s, [a, b]) => s + b - a + 1, 0)
        yield { at: 'end', say: `${total === 1 ? 'One fan was' : `${total} fans were`} counted, in a row of ${clubs.length}. Whoever is in many pictures was counted anew each time.`, vars: {}, row: { cells: clubs }, count: { pairs: [] }, pictures: table(pictures, answer, { good: range(0, pictures.length) }) }
        return answer
      },
      code: {
        python: `
def ruling_clubs(clubs, pictures):
    answer = []                                  #@ begin
    for first, last in pictures:
        count, ruler = {}, 0
        for club in clubs[first:last + 1]:
            count[club] = count.get(club, 0) + 1   #@ count
        for club, fans in count.items():
            if 2 * fans > last - first + 1:      #@ more
                ruler = club                     #@ rules
        answer.append(ruler)
    return answer                                #@ end
`,
        js: `
function rulingClubs(clubs, pictures) {
  const answer = [];                             //@ begin
  for (const [first, last] of pictures) {
    const count = new Map();
    let ruler = 0;
    for (let i = first; i <= last; i++) {
      count.set(clubs[i], (count.get(clubs[i]) ?? 0) + 1);   //@ count
    }
    for (const [club, fans] of count) {
      if (2 * fans > last - first + 1) {         //@ more
        ruler = club;                            //@ rules
      }
    }
    answer.push(ruler);
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] rulingClubs(int[] clubs, int[][] pictures) {
    int[] answer = new int[pictures.length];     //@ begin
    for (int q = 0; q < pictures.length; q++) {
      int first = pictures[q][0], last = pictures[q][1];
      Map<Integer, Integer> count = new HashMap<>();
      for (int i = first; i <= last; i++) {
        count.merge(clubs[i], 1, Integer::sum);  //@ count
      }
      for (int club : count.keySet()) {
        if (2 * count.get(club) > last - first + 1) {   //@ more
          answer[q] = club;                      //@ rules
        }
      }
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> rulingClubs(const vector<int>& clubs, const vector<vector<int>>& pictures) {
  vector<int> answer;                            //@ begin
  for (const vector<int>& p : pictures) {
    unordered_map<int, int> count;
    int ruler = 0;
    for (int i = p[0]; i <= p[1]; i++) {
      count[clubs[i]]++;                         //@ count
    }
    for (auto [club, fans] : count) {
      if (2 * fans > p[1] - p[0] + 1) {          //@ more
        ruler = club;                            //@ rules
      }
    }
    answer.push_back(ruler);
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'fans-leave-in-pairs',
      name: 'Let fans of different clubs leave in pairs',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'All parts together have fewer than 2n notes. A picture of 20,000 seats is put together from at most 26 parts, and two searches of about 14 looks count the seats of one club.',
      idea: [
        'Two fans of different clubs go off together to buy a drink, again and again, until one club is left or nobody. A club with more than half of the seats cannot vanish: **each of its fans takes one of the others along**, and there are not enough others.',
        'Who goes with whom does not matter. So let it happen in small parts of the row first, and note who stays: the club and the number of its fans. `levels` holds these notes for all parts of 1 seat, of 2, of 4 and so on, and `join` makes one note out of two.',
        'A picture is put together from a few parts. On each level parts 0 and 1 make a larger one, 2 and 3 too. If `a`, the first open part, is odd, its partner lies outside the picture, so take it alone. The same goes for `b` at the right end.',
        'Only the club that is left can rule, but it need not. `own` holds its seats in order, and two searches by halving count those in the picture.',
      ],
      right: 'Say a club has more than half of a picture. Every fan of it who leaves takes one of the others along, and there are fewer others. So somebody of this club stays, whoever goes with whom and in whichever order the parts are joined. The other way round nothing is certain: somebody can also stay because a club too small to rule came late. That is why the club that stays gets counted. If it does not have more than half, no club has, for a ruling one would have stayed.',
      use: 'When there are many long pictures. They may also come one at a time, because everything is prepared without knowing them.',
      views: { row: { type: 'row', label: LABELS.row }, parts: { type: 'intervals', label: LABELS.parts }, pictures: { type: 'grid', label: LABELS.pictures } },
      *steps({ clubs, pictures }) {
        const n = clubs.length, answer = pictures.map(() => null), levels = [clubs.map((c) => [c, 1])], all = []
        while (levels.at(-1).length > 1) { const below = levels.at(-1); levels.push(range(0, below.length >> 1).map((i) => join(below[2 * i], below[2 * i + 1]))) }
        levels.forEach((level, k) => { if (k) level.forEach((_, i) => all.push([k, i])) })
        const key = (k, i) => all.findIndex((p) => p[0] === k && p[1] === i), stays = ([club, left]) => (left ? `${club}: ${left}` : 'none')
        let ready = 0
        const draw = (at, say, more = {}) => {
          const shown = all.filter(([k]) => k <= ready)
          return { at, say, vars: more.vars ?? {}, row: { cells: clubs, span: more.picture ? { picture: more.picture } : {}, tone: more.tone ?? {} }, parts: { bars: shown.map(([k, i]) => [i << k, (i + 1) << k, stays(levels[k][i])]), row: shown.map(([k]) => k - 1), tone: more.parts ?? {} }, pictures: table(pictures, answer, more.look) }
        }
        // The first picture seat by seat: always the largest club with somebody else
        const [from, to] = pictures[0], there = range(from, to + 1), gone = [], couples = []
        for (;;) {
          const count = new Map()
          for (const i of there) count.set(clubs[i], (count.get(clubs[i]) ?? 0) + 1)
          if (count.size < 2) break
          const top = [...count.keys()].reduce((x, y) => (count.get(y) > count.get(x) ? y : x)), other = there.find((i) => clubs[i] !== top), one = there.find((i) => clubs[i] === top)
          for (const i of [other, one]) { there.splice(there.indexOf(i), 1); gone.push(i) }
          couples.push([clubs[other], clubs[one]])
        }
        const couple = ([x, y]) => `one of club ${x} with one of club ${y}`, few = (k) => (k === 1 ? 'one' : k), size0 = to - from + 1, rules0 = ruler(clubs.slice(from, to + 1)), own0 = clubs.slice(from, to + 1).filter((c) => c === rules0).length
        const demo = (say, out, tone) => draw([], say, { picture: [from, to], tone: { gone: out, ...tone }, look: { now: [0] } })
        yield demo(`Wanted is a club with more than half of the seats. Instead of counting, let fans leave picture A in pairs, always two of different clubs.`, [], {})
        if (couples.length) yield demo(`A fan of club ${couples[0][0]} and a fan of club ${couples[0][1]} go off together to buy a drink.`, [], { pair: gone.slice(0, 2) })
        if (couples.length > 1) yield demo(`${couples.length === 2 ? 'One more pair goes' : `${couples.length - 1} more pairs go`}: ${couples.slice(1).map(couple).join(', ')}.`, gone.slice(0, 2), { pair: gone.slice(2) })
        yield demo(there.length ? `${big(fans(there.length, clubs[there[0]]))} ${there.length === 1 ? 'is' : 'are'} left. ${rules0 ? `The club had ${own0} of ${size0} seats, so there ${size0 - own0 === 0 ? 'was nobody' : size0 - own0 === 1 ? 'was only one other' : `were only ${size0 - own0} others`} to leave with. More than half never vanishes.` : 'If another club had more than half, somebody of it would still be here.'}` : 'Nobody is left. If a club had more than half, somebody of it would still be here. So there is no such club.', gone, { good: there })
        yield draw(['seats', 'alone'], 'That is no quicker than counting. But it can be prepared for parts of the row. In a part of one seat, the fan who sits there stays.', { tone: { now: range(0, n) } })
        for (let k = 1; k < levels.length; k++) {
          ready = k
          const wide = 1 << k, own = levels[k], below = levels[k - 1], now = own.map((_, i) => key(k, i))
          if (k === 1) {
            const same = own.findIndex((x) => x[1]), other = own.findIndex((x) => !x[1]), both = (j) => big(seat(2 * j, 2 * j + 1)), tones = (j) => ({ tone: { pair: [2 * j, 2 * j + 1] }, parts: { now: now.filter((x) => x !== key(1, j)), good: [key(1, j)] } })
            if (same >= 0) yield draw('part', `Note for each part of 2 seats who stays. ${both(same)} both belong to club ${own[same][0]}. Both fans stay, and the note is “${stays(own[same])}”.`, tones(same))
            if (other >= 0) yield draw('part', `${same < 0 ? 'Note for each part of 2 seats who stays. ' : ''}${both(other)} belong to clubs ${below[2 * other][0]} and ${below[2 * other + 1][0]}. These two leave together, and the note is “none”.`, tones(other))
            continue
          }
          const i = Math.max(0, own.findIndex((_, j) => below[2 * j][0] !== below[2 * j + 1][0] && (below[2 * j][1] || below[2 * j + 1][1]))), [a, b] = [below[2 * i], below[2 * i + 1]], [club, left] = own[i]
          const how = `${big(seat(i << k, ((i + 1) << k) - 1))}: ${!a[1] && !b[1] ? 'nobody stayed in either half, so nobody is there.' : !a[1] || !b[1] ? `nobody stayed in one half, ${fans(a[1] + b[1], a[1] ? a[0] : b[0])} in the other. So ${a[1] + b[1] === 1 ? 'that one stays' : 'these stay'}.` : a[0] === b[0] ? `${a[1]} and ${b[1]} of club ${club} make ${left}.` : `${fans(a[1], a[0])} and ${fans(b[1], b[0])} leave in pairs${left ? `, and ${few(left)} of club ${club} ${left === 1 ? 'stays' : 'stay'}` : '. Nobody stays'}.`}`
          yield draw('part', `A part of ${wide} seats comes from the two notes above it. ${how}`, { tone: { pair: range(i << k, (i + 1) << k) }, parts: { now: now.filter((x) => x !== key(k, i)), good: [key(k, i)], pair: [key(k - 1, 2 * i), key(k - 1, 2 * i + 1)] } })
        }
        for (const [q, [first, last]] of pictures.entries()) {
          const size = last - first + 1, taken = []
          let note = [0, 0]
          for (let a = first, b = last + 1, k = 0; a < b; a >>= 1, b >>= 1, k++) { if (a % 2) taken.push([k, a++, 'left']); if (b % 2) taken.push([k, --b, 'right']) }
          const mark = (list) => ({ row: list.filter(([k]) => !k).map(([, i]) => i), bars: list.filter(([k]) => k).map(([k, i]) => key(k, i)) }), whole = mark(taken)
          const inOrder = [...taken].sort((x, y) => (x[1] << x[0]) - (y[1] << y[0])).map(([k, i]) => (k ? `${i << k} to ${((i + 1) << k) - 1}` : String(i)))
          yield draw('start', `Picture ${name(q)}, ${seat(first, last)}, is ${taken.length === 1 ? 'one ready part' : `made of ${taken.length} ready parts: ${words(inOrder)}`}. ${q ? 'Join their notes, the small parts first.' : `${taken.length > 1 ? 'Larger ones would reach outside. ' : ''}Begin with an empty note: club 0, no fans.`}`, { vars: { note: 'none' }, picture: [first, last], tone: { pair: whole.row }, parts: { pair: whole.bars }, look: { now: [q] } })
          for (const [t, [k, i, side]] of taken.entries()) {
            const [club, stay] = levels[k][i], old = note, here = mark([taken[t]]), [m, rest] = [Math.min(stay, old[1]), Math.abs(stay - old[1])], where = big(seat(i << k, ((i + 1) << k) - 1))
            note = join(note, levels[k][i])
            const what = !stay ? `nobody stays there${old[1] ? `, so it is still ${fans(old[1], old[0])}` : t ? ' either' : ''}.` : !old[1] ? `${fans(stay, club)} ${stay === 1 ? 'stays' : 'stay'}.`
              : old[0] === club ? `${few(stay)} more of club ${club}. That makes ${note[1]}.`
                : stay > old[1] ? `${fans(stay, club)}. ${m === 1 ? 'One of them leaves with the fan' : `${m} of them leave with the ${m}`} of club ${old[0]}, ${rest === 1 ? 'one stays' : `${rest} stay`}.`
                  : `${fans(stay, club)}, who ${stay === 1 ? 'leaves' : 'leave'} with ${rest ? `${few(m)} of club ${old[0]}. ${big(fans(rest, old[0]))} ${rest === 1 ? 'stays' : 'stay'}.` : `the ${m === 1 ? 'fan' : m} of club ${old[0]}. Nobody stays.`}`
            yield draw(side, `${where}: ${what}`, { vars: { note: stays(note) }, picture: [first, last], tone: { pair: whole.row.filter((x) => !here.row.includes(x)), now: here.row }, parts: { pair: whole.bars.filter((x) => !here.bars.includes(x)), now: here.bars }, look: { now: [q] } })
          }
          const club = note[0], own = range(first, last + 1).filter((i) => clubs[i] === club), rules = 2 * own.length > size
          answer[q] = rules ? club : 0
          const text = !note[1] ? `Nobody is left. So no club has more than half of picture ${name(q)}, and the answer is 0.`
            : `Club ${club} is left, so no other club can rule. Count it: ${seat(own[0], own[0]).replace(/ .*/, own.length === 1 ? '' : 's')} ${words(own)} ${own.length === 1 ? 'is' : 'are'} ${rules ? '' : 'only '}${own.length} of ${size}. ${rules ? `More than half, so it rules picture ${name(q)}.` : `So nobody rules picture ${name(q)}: 0.`}`
          yield draw(['count', 'save'], text, { vars: { note: stays(note), count: note[1] ? own.length : 0 }, picture: [first, last], tone: note[1] ? { [rules ? 'good' : 'bad']: own } : {}, look: { now: [q], good: [q] } })
        }
        yield draw('end', 'No picture was counted seat by seat. A few ready notes named one club, and only this club was looked up.', { look: { good: range(0, pictures.length) } })
        return answer
      },
      code: {
        python: `
from bisect import bisect_left, bisect_right

def join(a, b):
    if a[0] == b[0]:
        return a[0], a[1] + b[1]
    if a[1] >= b[1]:
        return a[0], a[1] - b[1]
    return b[0], b[1] - a[1]

def ruling_clubs(clubs, pictures):
    seats = {}
    for seat, club in enumerate(clubs):
        seats.setdefault(club, []).append(seat)  #@ seats
    levels = [[(club, 1) for club in clubs]]     #@ alone
    while len(levels[-1]) > 1:
        half = levels[-1]
        levels.append([join(half[i - 1], half[i]) for i in range(1, len(half), 2)])   #@ part

    answer = []
    for first, last in pictures:
        note, a, b = (0, 0), first, last + 1     #@ start
        for level in levels:
            if a % 2 == 1 and a < b:
                note = join(note, level[a])      #@ left
                a += 1
            if b % 2 == 1 and a < b:
                b -= 1
                note = join(note, level[b])      #@ right
            a, b = a // 2, b // 2
        club, own = note[0], seats.get(note[0], [])
        count = bisect_right(own, last) - bisect_left(own, first)   #@ count
        answer.append(club if 2 * count > last - first + 1 else 0)   #@ save
    return answer                                #@ end
`,
        js: `
function join(a, b) {
  if (a[0] === b[0]) return [a[0], a[1] + b[1]];
  return a[1] >= b[1] ? [a[0], a[1] - b[1]] : [b[0], b[1] - a[1]];
}

function seatsBefore(own, seat) {
  let lo = 0, hi = own.length;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (own[middle] < seat) lo = middle + 1;
    else hi = middle;
  }
  return lo;
}

function rulingClubs(clubs, pictures) {
  const seats = new Map(clubs.map((club) => [club, []]));
  clubs.forEach((club, seat) => seats.get(club).push(seat));   //@ seats
  const levels = [clubs.map((club) => [club, 1])];   //@ alone
  while (levels.at(-1).length > 1) {
    const half = levels.at(-1), whole = [];
    for (let i = 1; i < half.length; i += 2) whole.push(join(half[i - 1], half[i]));   //@ part
    levels.push(whole);
  }

  return pictures.map(([first, last]) => {       //@ end
    let note = [0, 0], a = first, b = last + 1;   //@ start
    for (let k = 0; a < b; k++) {
      if (a % 2 === 1) note = join(note, levels[k][a++]);   //@ left
      if (b % 2 === 1) note = join(note, levels[k][--b]);   //@ right
      a >>= 1;
      b >>= 1;
    }
    const own = seats.get(note[0]) ?? [];
    const count = seatsBefore(own, last + 1) - seatsBefore(own, first);   //@ count
    return 2 * count > last - first + 1 ? note[0] : 0;   //@ save
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] join(int[] a, int[] b) {
    if (a[0] == b[0]) return new int[] {a[0], a[1] + b[1]};
    return a[1] >= b[1] ? new int[] {a[0], a[1] - b[1]} : new int[] {b[0], b[1] - a[1]};
  }

  static int seatsBefore(List<Integer> own, int seat) {
    int lo = 0, hi = own.size();
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (own.get(middle) < seat) lo = middle + 1;
      else hi = middle;
    }
    return lo;
  }

  static int[] rulingClubs(int[] clubs, int[][] pictures) {
    Map<Integer, List<Integer>> seats = new HashMap<>();
    int[][] alone = new int[clubs.length][];
    for (int i = 0; i < clubs.length; i++) {
      seats.computeIfAbsent(clubs[i], c -> new ArrayList<>()).add(i);   //@ seats
      alone[i] = new int[] {clubs[i], 1};        //@ alone
    }
    List<int[][]> levels = new ArrayList<>();
    levels.add(alone);
    for (int[][] half = alone; half.length > 1; ) {
      int[][] whole = new int[half.length / 2][];
      for (int i = 0; i < whole.length; i++) whole[i] = join(half[2 * i], half[2 * i + 1]);   //@ part
      levels.add(whole);
      half = whole;
    }

    int[] answer = new int[pictures.length];
    for (int q = 0; q < answer.length; q++) {
      int first = pictures[q][0], last = pictures[q][1], a = first, b = last + 1;
      int[] note = {0, 0};                       //@ start
      for (int k = 0; a < b; k++) {
        if (a % 2 == 1) note = join(note, levels.get(k)[a++]);   //@ left
        if (b % 2 == 1) note = join(note, levels.get(k)[--b]);   //@ right
        a /= 2;
        b /= 2;
      }
      List<Integer> own = seats.getOrDefault(note[0], List.of());
      int count = seatsBefore(own, last + 1) - seatsBefore(own, first);   //@ count
      answer[q] = 2 * count > last - first + 1 ? note[0] : 0;   //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

using Note = pair<int, int>;

Note join(Note a, Note b) {
  if (a.first == b.first) return {a.first, a.second + b.second};
  if (a.second >= b.second) return {a.first, a.second - b.second};
  return {b.first, b.second - a.second};
}

vector<int> rulingClubs(const vector<int>& clubs, const vector<vector<int>>& pictures) {
  unordered_map<int, vector<int>> seats;
  vector<vector<Note>> levels(1);
  for (int i = 0; i < (int)clubs.size(); i++) {
    seats[clubs[i]].push_back(i);                //@ seats
    levels[0].push_back({clubs[i], 1});          //@ alone
  }
  while (levels.back().size() > 1) {
    const vector<Note>& half = levels.back();
    vector<Note> whole;
    for (size_t i = 1; i < half.size(); i += 2) whole.push_back(join(half[i - 1], half[i]));   //@ part
    levels.push_back(whole);
  }

  vector<int> answer;
  for (const vector<int>& p : pictures) {
    int first = p[0], last = p[1], a = first, b = last + 1;
    Note note = {0, 0};                          //@ start
    for (int k = 0; a < b; k++) {
      if (a % 2 == 1) note = join(note, levels[k][a++]);   //@ left
      if (b % 2 == 1) note = join(note, levels[k][--b]);   //@ right
      a /= 2;
      b /= 2;
    }
    const vector<int>& own = seats[note.first];
    int count = upper_bound(own.begin(), own.end(), last) -
                lower_bound(own.begin(), own.end(), first);   //@ count
    answer.push_back(2 * count > last - first + 1 ? note.first : 0);   //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Names the most frequent club, even without more than half',
      js: `
function rulingClubs(clubs, pictures) {
  return pictures.map(([first, last]) => {
    const count = new Map();
    let best = 0;
    for (const c of clubs.slice(first, last + 1)) { count.set(c, (count.get(c) ?? 0) + 1); if (!best || count.get(c) > count.get(best)) best = c; }
    return best;
  });
}
`,
    },
    {
      name: 'Is content with exactly half of the seats',
      js: `
function rulingClubs(clubs, pictures) {
  return pictures.map(([first, last]) => {
    const count = new Map();
    for (const c of clubs.slice(first, last + 1)) count.set(c, (count.get(c) ?? 0) + 1);
    for (const [club, fans] of count) if (2 * fans >= last - first + 1) return club;
    return 0;
  });
}
`,
    },
    {
      name: 'Does not count the club that stays',
      js: `
function rulingClubs(clubs, pictures) {
  return pictures.map(([first, last]) => {
    let club = 0, stay = 0;
    for (let i = first; i <= last; i++) { if (!stay) { club = clubs[i]; stay = 1; } else stay += clubs[i] === club ? 1 : -1; }
    return stay ? club : 0;
  });
}
`,
    },
    {
      name: 'Looks only for fans of one club who sit side by side',
      js: `
function rulingClubs(clubs, pictures) {
  return pictures.map(([first, last]) => {
    for (let i = first, run = 0; i <= last; i++) { run = i > first && clubs[i] === clubs[i - 1] ? run + 1 : 1; if (2 * run > last - first + 1) return clubs[i]; }
    return 0;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the club that stays', text: 'In the input below two different fans leave, and the third one is still there. This club has 1 of 3 seats. That somebody stays proves nothing, it only leaves one club to be counted.', wrong: 'Does not count the club that stays', shows: { clubs: [1, 2, 3], pictures: [[0, 2]] } },
    { title: 'Taking the most frequent club', text: 'The most fans of all and more than half are two different things. With many clubs in the picture 2 of 5 can be the most.', wrong: 'Names the most frequent club, even without more than half', shows: { clubs: [4, 4, 1, 2, 3], pictures: [[0, 4]] } },
    { title: 'Being content with half', text: 'With 2 of 4 seats a club has as many fans as all others together, not more. Compare `2 * count > size`. Whoever divides first gets into trouble with odd sizes: 5 / 2 is 2 in whole numbers.', wrong: 'Is content with exactly half of the seats', shows: { clubs: [6, 9], pictures: [[0, 1]] } },
    { title: 'Looking for neighbours', text: 'The fans of a ruling club may sit apart from each other. On five seats 7, 1, 7, 2, 7 nobody has a neighbour of the same club, and still club 7 rules.', wrong: 'Looks only for fans of one club who sit side by side', shows: { clubs: [7, 1, 7, 2, 7], pictures: [[0, 4]] } },
    { title: 'Adding both notes when the clubs differ', text: '3 fans of one club and 2 of another do not make 5. They leave in pairs, and 1 of the first club stays. Only fans of the same club are added.' },
  ],
  questions: [
    { q: 'Why does it not matter which two fans leave together?', a: 'Because every pair takes away at most one fan of a ruling club, and always one fan of another. Fewer others are there from the beginning, so they run out first. In which order this happens changes nothing. If no club rules, it can change who stays, and that is one more reason to count.' },
    { q: 'Can I find the most frequent value of a range in this way?', a: 'No. If a value has less than half, it can vanish while others leave, and a rarer one stays. For the most frequent value two notes of parts are not enough to make the note of the whole. It takes other means, such as blocks of the list.' },
    { q: 'What if a value only has to fill more than a third?', a: 'Then let three fans of three different clubs leave together. Up to two clubs stay, so each note holds two clubs with their numbers. At the end both are counted, and both can be right.' },
    { q: 'Could I pick some seats at random instead?', a: 'Yes. A random seat belongs to a ruling club with a chance of more than one half. After 20 seats the chance to have missed it each time is less than one in a million. Every club you hit is counted by its list of seats.' },
    { q: 'What has this to do with the middle value?', a: 'Sort the numbers of a range. A value that fills more than half of the places also covers the place in the middle. So it is enough to find the middle value of the range and to count it.' },
  ],
  related: ['value-that-fills-more-than-half', 'most-frequent-value-in-a-range', 'parts-of-a-segment-tree-for-a-range', 'most-values-above-a-third'],
}
