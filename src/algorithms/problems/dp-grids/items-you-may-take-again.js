const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const min = (n) => (n === 1 ? '1 minute' : `${n} minutes`)
// The most euros for each time from 0 up, and the kind that is folded last there
const bestOf = (kinds, time) => {
  const best = Array(time + 1).fill(0), last = Array(time + 1).fill(-1)
  for (let t = 1; t <= time; t++) kinds.forEach(([m, e], k) => { if (m <= t && best[t - m] + e > best[t]) { best[t] = best[t - m] + e; last[t] = k } })
  return { best, last }
}
// A name for each kind, also when two of them take the same time
const named = (kinds) => kinds.map(([m], k) => (kinds.some(([x], i) => i < k && x === m) ? `${m} min, no. ${k + 1}` : `${m} min`))
// The calls as a tree, level by level, as far as it fits into the picture
const callsFor = (kinds, time, room = 24) => {
  const calls = [{ left: time, kids: [] }]
  for (let i = 0; i < calls.length; i++) {
    const next = kinds.filter(([m]) => m <= calls[i].left).map(([m]) => ({ left: calls[i].left - m, kids: [] }))
    if (calls.length + next.length > room) { calls[i].cut = next.length > 0; continue }
    calls[i].kids = next.map((c) => calls.push(c) - 1)
  }
  return calls
}

export default {
  rank: 345,
  title: 'Items you may take again and again',
  known: ['unbounded knapsack problem'],
  also: ['rod cutting', 'complete knapsack', 'knapsack with repetition'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'Each item has a weight and a value, and there are as many of it as you like. Fill a limited space with the largest value.',

  task: [
    'At a craft fair you fold paper animals for the visitors. `kinds` lists what you can fold: a pair `[minutes, euros]` says how long one animal of this kind takes and how much it brings. You may fold the same kind again and again, one animal after the other.',
    'The fair closes in `time` minutes. Return the most euros you can still earn. Only a finished animal brings money, and it does no harm if some minutes are left over.',
  ],
  call: {
    name: 'mostEuros',
    takes: {
      kinds: { type: 'int[][]', label: 'Kinds [minutes, euros]', min: 1, max: 10000, least: 1, upTo: 100, most: 4, width: 2 },
      time: { type: 'int', label: 'Minutes left', min: 0, max: 10000, most: 9 },
    },
    gives: 'int',
    valid: ({ kinds }) => (kinds.some(([, euros]) => euros > 1000) ? 'Kinds: an animal brings at most 1,000 euros.' : undefined),
  },
  examples: [
    { in: { kinds: [[2, 5], [3, 8], [6, 17]], time: 7 }, out: 18, why: 'Two animals of 2 minutes and one of 3 bring 5 + 5 + 8 = 18. The one of 6 minutes earns most per minute, but it leaves a minute that is good for nothing.' },
    { in: { kinds: [[4, 9]], time: 9 }, out: 18, why: 'Two animals in 8 minutes. The last minute is left over, and that is allowed.' },
    { in: { kinds: [[5, 30], [8, 50]], time: 4 }, out: 0, why: 'Nothing can be finished in 4 minutes.' },
  ],
  limits: [
    { is: '1 to 100 kinds', so: 'Together with the time that makes a million comparisons, which is quickly done.', met: ({ kinds }) => kinds.length === 100 },
    { is: 'A time from 0 to 10,000 minutes', so: 'With an animal of one minute the plan can have 10,000 animals. Nobody can try all plans of that length.' },
    { is: '1 to 1,000 euros for each animal', so: 'So the answer is never above ten million.', met: ({ kinds }) => kinds.some(([, euros]) => euros === 1000) },
  ],
  hints: [
    'Think of one animal that belongs to the best plan. When it is done, which question is left?',
    'The question that is left differs from the first one in a single number. How many different questions can there be in all?',
    'You may keep one number for each time from 0 up. If you go through the kinds one by one, think about the direction in which you change the numbers.',
  ],
  asks: {
    views: { kinds: { type: 'map', label: 'minutes and euros for each kind' }, plan: { type: 'row', label: 'plan, minute by minute', index: false } },
    *steps({ kinds, time }) {
      const draw = (say, plan = [], tone = 'good', used = plan) => {
        const cells = plan.flatMap((m) => Array(m).fill(m)), free = Array(Math.max(0, time - cells.length)).fill('')
        return { say, kinds: { pairs: kinds.map(([m, e]) => [`${m} min`, e]), tone: { pair: [...new Set(used)].map((m) => `${m} min`) } }, plan: { cells: [...cells, ...free], tone: { [tone]: upTo(cells.length) } } }
      }
      yield draw('Three kinds of animals and 7 minutes until the fair closes. One cell is one minute.')
      yield draw('The one of 6 minutes brings 17 euros. After it one minute is left, and nothing can be folded in it.', [6], 'pair')
      yield draw('Two of 3 minutes bring 8 + 8 = 16. The same kind may be folded again.', [3, 3], 'pair')
      yield draw('6 and 2 minutes together would take 8. The last animal is not finished in time and brings nothing.', [6, 1], 'bad', [6, 2])
      yield draw('Two of 2 minutes and one of 3: 5 + 5 + 8 = 18. That is the most. Return 18.', [2, 2, 3])
    },
  },
  hidden: [
    { name: 'No time left', in: { kinds: [[1, 7], [2, 9]], time: 0 }, breaks: 'Code that takes an item before it looks whether there is time for it.' },
    { name: 'One minute, one kind', in: { kinds: [[1, 1]], time: 9 }, breaks: 'Code that goes from right to left and uses each kind once.', catches: ['Goes from right to left and uses each kind once'] },
    { name: 'The same kind three times', in: { kinds: [[3, 4], [7, 9]], time: 9 }, breaks: 'Code that goes from right to left and uses each kind once.', catches: ['Goes from right to left and uses each kind once'] },
    { name: 'Time is left over at the end', in: { kinds: [[4, 10], [6, 13]], time: 9 }, breaks: 'Code that only counts plans that end exactly at closing time.', catches: ['Goes from right to left and uses each kind once', 'Only counts plans that end exactly at closing time'] },
    { name: 'The largest kind fills it exactly', in: { kinds: [[2, 3], [8, 13]], time: 8 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All three kinds together', in: { kinds: [[2, 5], [3, 9], [4, 13]], time: 9 }, breaks: 'Code that takes the kind with the most euros per minute first.', catches: ['Takes the kind with the most euros per minute first'] },
    { name: 'The better one stands last', in: { kinds: [[3, 5], [3, 8]], time: 7 }, breaks: 'Code that only counts plans that end exactly at closing time, or that goes from right to left and uses each kind once.', catches: ['Goes from right to left and uses each kind once', 'Only counts plans that end exactly at closing time'] },
    { name: 'Long and dear, but the time is short', in: { kinds: [[9, 100], [2, 3]], time: 7 }, breaks: 'Code that only counts plans that end exactly at closing time, or that goes from right to left and uses each kind once.', catches: ['Goes from right to left and uses each kind once', 'Only counts plans that end exactly at closing time'] },
    { name: 'One dear minute', in: { kinds: [[1, 1000], [10000, 1]], time: 8 }, breaks: 'Code that goes from right to left and uses each kind once.', catches: ['Goes from right to left and uses each kind once'] },
    { name: 'Two kinds that fit together', in: { kinds: [[5, 14], [4, 11]], time: 9 }, breaks: 'Code that folds only one kind all the time.', catches: ['Folds only one kind all the time'] },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Ways that are right but too slow. “Try every kind as the next one” runs out of time here.', catches: ['every-kind-every-time', 'Goes from right to left and uses each kind once', 'Folds only one kind all the time'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every kind as the next one” runs out of time here.', catches: ['every-kind-every-time', 'Takes the kind with the most euros per minute first', 'Goes from right to left and uses each kind once', 'Folds only one kind all the time'] },
  ],
  random: (r, n) => (n
    ? { kinds: r.list(100, () => { const m = r.int(2, Math.floor(n / 4)); return [m, Math.min(1000, Math.max(1, Math.floor((m * 400) / n) + r.int(1, 40)))] }), time: n }
    : { kinds: r.list(r.int(1, 4), () => { const m = r.int(1, 6); return [m, Math.max(1, m * 3 + r.int(-3, 3))] }), time: r.int(2, 9) }),
  worst: (n) => ({ kinds: upTo(100).map((i) => [i + 1, i * 9 + 2 + ((i * 7) % 5)]), time: n }),

  approaches: [
    {
      id: 'every-kind-every-time',
      name: 'Try every kind as the next one',
      time: 'O(n^W)', space: 'O(W)',
      cost: 'n is the number of kinds and W the time. After each animal up to n kinds can follow, and with short ones a plan has W animals. Three kinds of 1, 2 and 3 minutes already make 117,897,840 calls for half an hour.',
      idea: [
        'Fold one animal and ask the same question for the minutes that are left. Do that with each kind that can still be finished, add its euros, and keep the largest result.',
        'If no kind fits any more, nothing can be earned, and the answer for this rest is 0.',
      ],
      right: 'Every plan has a first animal, and what follows is a plan for the remaining minutes. If that part were not the best possible one, a better one could take its place and the whole plan would earn more. So it is enough to know the best for the rest, and each kind has its turn as the first one.',
      use: 'To find the rule, or for very few minutes. In the tree the same rest stands in several places, and each time everything below it is worked out again.',
      views: { calls: { type: 'tree', label: 'minutes left in each call, most euros below' } },
      *steps({ kinds, time }) {
        const tree = callsFor(kinds, time), { best } = bestOf(kinds, time), cells = tree.map(() => ''), kids = tree.map((c) => c.kids), notes = {}, done = [], asked = new Map()
        const size = [1], fits = (left) => kinds.filter(([m]) => m <= left)
        for (let t = 1; t <= time; t++) size.push(1 + fits(t).reduce((s, [m]) => s + size[t - m], 0))
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, calls: { cells, kids, notes, tone: { kept: [...done], ...tone } } })
        const show = (id) => { cells[id] = tree[id].left; notes[id] = best[tree[id].left]; done.push(id) }
        function* fold(id) {
          const { left, cut } = tree[id], can = fits(left), twin = asked.get(left)
          cells[id] = left
          if (twin === undefined) asked.set(left, id)
          const back = twin !== undefined && can.length ? ' That was asked before, in the marked call, and nobody kept the answer.' : '', mark = back ? { pair: [twin] } : {}
          if (!can.length) {
            show(id)
            yield draw('none', left ? `${min(left)} left. That is too short for every kind, so 0 euros.` : 'No time is left, so 0 euros.', { now: [id] })
            return
          }
          if (cut) {
            show(id)
            yield draw('fold', `${min(left)} left.${back} The ${size[left] - 1} calls below are not drawn, there is no room. They find ${best[left]} euros.`, { now: [id], ...mark })
            return
          }
          const sums = can.map(([m, e]) => `${e} + ${best[left - m]}`)
          if (kids[id].every((k) => !fits(tree[k].left).length)) {
            kids[id].forEach((k) => { if (!asked.has(tree[k].left)) asked.set(tree[k].left, k); show(k) })
            show(id)
            yield draw(['fold', 'none', 'most'], `${min(left)} left.${back} After one of ${spoken(can.map(([m]) => m), 'or')} nothing more fits: ${can.length > 1 ? `the best of ${spoken(sums, 'and')} is` : `${sums[0]} makes`} ${best[left]}.`, { good: [id], ...mark })
            return
          }
          yield draw('fold', `${min(left)} left.${back} Fold one of ${spoken(can.map(([m]) => m), 'or')} minutes, that leaves ${spoken(can.map(([m]) => left - m), 'or')}. Ask for each.`, { now: [id], ...mark })
          for (const k of kids[id]) yield* fold(k)
          show(id)
          yield draw('most', `${min(left)}: ${can.length > 1 ? `the best of ${spoken(sums, 'and')} is` : `${sums[0]} makes`} ${best[left]} euros.`, { now: kids[id], good: [id] })
        }
        yield* fold(0)
        const again = upTo(tree.length).filter((i) => tree.some((c, k) => k !== i && c.left === tree[i].left)), rests = new Set([time])
        for (const t of rests) for (const [m] of fits(t)) rests.add(t - m)
        yield draw('end', `${best[time]} euros after ${size[time]} ${size[time] === 1 ? 'call' : 'calls'}. ${again.length ? `But only ${rests.size} different rests were asked for. The blue ones were asked for more than once.` : ''}`.trim(), { pair: again, good: [0] })
        return best[time]
      },
      code: {
        python: `
def most_euros(kinds, time):
    def best(left):
        most = 0                                         #@ none
        for minutes, euros in kinds:
            if minutes <= left:
                most = max(most, euros + best(left - minutes))   #@ fold
        return most                                      #@ most

    return best(time)                                    #@ end
`,
        js: `
function mostEuros(kinds, time) {
  function best(left) {
    let most = 0;                                        //@ none
    for (const [minutes, euros] of kinds) {
      if (minutes <= left) most = Math.max(most, euros + best(left - minutes));   //@ fold
    }
    return most;                                         //@ most
  }
  return best(time);                                     //@ end
}
`,
        java: `
class Solution {
  static int mostEuros(int[][] kinds, int time) {
    return best(kinds, time);                            //@ end
  }

  static int best(int[][] kinds, int left) {
    int most = 0;                                        //@ none
    for (int[] kind : kinds) {
      int minutes = kind[0], euros = kind[1];
      if (minutes <= left) most = Math.max(most, euros + best(kinds, left - minutes));   //@ fold
    }
    return most;                                         //@ most
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int best(const vector<vector<int>>& kinds, int left) {
  int most = 0;                                          //@ none
  for (const auto& kind : kinds) {
    int minutes = kind[0], euros = kind[1];
    if (minutes <= left) most = max(most, euros + best(kinds, left - minutes));   //@ fold
  }
  return most;                                           //@ most
}

int mostEuros(const vector<vector<int>>& kinds, int time) {
  return best(kinds, time);                              //@ end
}
`,
      },
    },
    {
      id: 'one-entry-for-each-rest',
      name: 'Work out each rest once, from 0 upwards',
      time: 'O(n · W)', space: 'O(W)', growth: false,
      cost: 'n is the number of kinds and W the time. There are W + 1 rests, and for each of them every kind is tried once, as the last animal.',
      idea: [
        'The calls only ever ask: how much can be earned in `t` minutes? Write that number down for every `t` from 0 up to `time`. One entry says the most euros for that many minutes.',
        'For a new entry try each kind as the last animal. Before it there were as many minutes less as it takes, and that entry is finished already. Add the euros of the animal and keep the largest sum. If no kind fits, the entry is 0.',
      ],
      right: 'The best plan for `t` minutes ends with some kind, or it is empty. What comes before that last animal has to be the best plan for the shorter time. So only the entries that lie exactly one animal further left can matter. All of them are smaller times and were finished before.',
      use: 'The shortest way to the answer when every kind may be repeated. Note the last kind for each entry too, and the plan can be read off at the end.',
      views: { kinds: { type: 'map', label: 'minutes and euros for each kind' }, best: { type: 'row', label: 'best: most euros in so many minutes' } },
      *steps({ kinds, time }) {
        const { best: full, last } = bestOf(kinds, time), best = [0], names = named(kinds), pairs = kinds.map(([, e], k) => [names[k], e])
        const draw = (at, say, vars, tone = {}, used = [], how = 'pair') => ({ at, say, vars, kinds: { pairs, tone: { [how]: used } }, best: { cells: best, tone } })
        yield draw('begin', 'An entry says how many euros can be earned in so many minutes at best. In 0 minutes that is 0.', {}, { good: [0] })
        for (let t = 1; t <= time; t++) {
          const can = upTo(kinds.length).filter((k) => kinds[k][0] <= t)
          best.push(full[t])
          const from = can.map((k) => t - kinds[k][0]), sums = can.map((k) => `${full[t - kinds[k][0]]} + ${kinds[k][1]}`)
          yield draw(can.length ? 'look' : 'begin', !can.length ? `${min(t)}: no kind can be finished, so 0.`
            : can.length === 1 ? `${min(t)}: only the one of ${kinds[can[0]][0]} fits. Before it there ${from[0] === 1 ? 'was' : 'were'} ${from[0]}: ${sums[0]} = ${full[t]}.`
              : `${min(t)}: with the last animal taken off, ${spoken(from, 'or')} ${from.at(-1) === 1 ? 'is' : 'are'} left. ${spoken(sums.map((s, i) => `${s} = ${full[from[i]] + kinds[can[i]][1]}`))}. The most is ${full[t]}.`, { t }, { pair: from, [can.length ? 'good' : 'now']: [t] }, last[t] >= 0 ? [names[last[t]]] : [])
        }
        yield draw('end', `The last entry is the answer: ${full[time]} euros in ${min(time)}.`, {}, { good: [time] })
        if (full[time]) {
          const way = [time], used = []
          for (let t = time; last[t] >= 0;) { used.push(last[t]); t -= kinds[last[t]][0]; way.push(t) }
          if (used.length < 7) yield draw('end', `Which animals? Go back from ${time}, each time by the kind that gave the most: ${way.join(', ')}. That is ${used.map((k) => kinds[k][1]).join(' + ')} = ${full[time]} euros.`, {}, { pair: way.slice(1), good: [time] }, [...new Set(used.map((k) => names[k]))], 'good')
        }
        return full[time]
      },
      code: {
        python: `
def most_euros(kinds, time):
    best = [0] * (time + 1)                              #@ begin
    for t in range(1, time + 1):
        for minutes, euros in kinds:
            if minutes <= t and best[t - minutes] + euros > best[t]:   #@ look
                best[t] = best[t - minutes] + euros      #@ look
    return best[time]                                    #@ end
`,
        js: `
function mostEuros(kinds, time) {
  const best = new Array(time + 1).fill(0);              //@ begin
  for (let t = 1; t <= time; t++) {
    for (const [minutes, euros] of kinds) {
      if (minutes <= t) best[t] = Math.max(best[t], best[t - minutes] + euros);   //@ look
    }
  }
  return best[time];                                     //@ end
}
`,
        java: `
class Solution {
  static int mostEuros(int[][] kinds, int time) {
    int[] best = new int[time + 1];                      //@ begin
    for (int t = 1; t <= time; t++) {
      for (int[] kind : kinds) {
        int minutes = kind[0], euros = kind[1];
        if (minutes <= t) best[t] = Math.max(best[t], best[t - minutes] + euros);   //@ look
      }
    }
    return best[time];                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostEuros(const vector<vector<int>>& kinds, int time) {
  vector<int> best(time + 1, 0);                         //@ begin
  for (int t = 1; t <= time; t++) {
    for (const auto& kind : kinds) {
      int minutes = kind[0], euros = kind[1];
      if (minutes <= t) best[t] = max(best[t], best[t - minutes] + euros);   //@ look
    }
  }
  return best[time];                                     //@ end
}
`,
      },
    },
    {
      id: 'kind-after-kind-from-the-left',
      name: 'Kind after kind, filled from the left',
      time: 'O(n · W)', space: 'O(W)', growth: false,
      cost: 'n is the number of kinds and W the time. The two loops have changed places, so it is the same number of comparisons, each kind once for each time.',
      idea: [
        'Now the kinds take their turns one after the other. An entry says the most euros in so many minutes with the kinds that had their turn so far. For a new kind each entry compares: without it, that is the number that stands there, or one more of it on top of the entry further left.',
        'This is the loop for packing a bag with single items, with one difference: there it runs from right to left, here from left to right. Coming from the left, the entry you build on may already have this kind in it. So the kind is taken again.',
      ],
      right: 'When it is the turn of `t`, all entries on its left are finished for this kind: they hold the best plans in which it occurs any number of times. A best plan for `t` with this kind is one more of it added to such a plan. A best plan without it stands in the entry itself. So both possibilities are compared, and there is no other.',
      use: 'When some things exist only once and others without limit. Take them one by one in the same row, and choose the direction of the loop for each of them.',
      views: { best: { type: 'row', label: 'best: from the left, as often as you like' }, once: { type: 'row', label: 'from the right: each kind only once' } },
      *steps({ kinds, time }) {
        const best = Array(time + 1).fill(0), once = Array(time + 1).fill(0)
        let compared = false
        const all = upTo(time + 1)
        const draw = (at, say, vars, tone = {}, below) => ({ at, say, vars, best: { cells: best, tone }, ...(below && { once: { cells: once, tone: below } }) })
        yield draw('begin', 'An entry says how many euros so many minutes bring at best, with the kinds used so far. No kind yet, so all are 0.', {}, { good: all })
        for (const [i, [minutes, euros]] of kinds.entries()) {
          yield draw('kind', minutes > time ? `Next kind: ${min(minutes)}, ${euros} euros. It cannot be finished in time, so nothing changes.` : `Next kind: ${min(minutes)}, ${euros} euros. Go from ${minutes} to the right. Below ${minutes} it does not fit.`, { minutes, euros }, { now: all.slice(minutes), gone: all.slice(0, minutes) })
          for (let t = time; t >= minutes; t--) once[t] = Math.max(once[t], once[t - minutes] + euros)
          const mine = Array(time + 1).fill(0)
          for (let t = minutes; t <= time; t++) {
            const old = best[t], from = t - minutes, sum = best[from] + euros, take = sum > old, twice = mine[from] > 0
            if (take) { best[t] = sum; mine[t] = mine[from] + 1 }
            if (!i && t > 2 * minutes) continue
            yield draw(take ? ['again', 'write'] : 'again', take ? `${min(t)}: ${old} without this kind. With one more of it ${from} ${from === 1 ? 'is' : 'are'} left, ${best[from]} + ${euros} = ${sum}.${twice ? ` That ${best[from]} already holds ${mine[from]} of this kind, so now there ${mine[t] === 1 ? 'is' : 'are'} ${mine[t]}.` : ` Write ${sum}.`}` : `${min(t)}: ${old} without this kind. With one more of it, ${best[from]} + ${euros} = ${sum}. ${sum === old ? 'That is the same' : 'That is less'}, so ${old} stays.`, { t }, { kept: all.slice(minutes, t), pair: [from], [take ? 'good' : 'now']: [t] }, compared && t === time ? { bad: all.filter((x) => once[x] !== best[x]) } : undefined)
          }
          if (!i && time > 2 * minutes) yield draw(['again', 'write'], `The rest of the row goes the same way. Every ${minutes === 1 ? 'minute' : min(minutes)} one more animal and ${euros} euros more.`, { minutes }, { good: all.slice(2 * minutes + 1), kept: all.slice(minutes, 2 * minutes + 1) })
          const other = all.filter((t) => once[t] !== best[t])
          if (!compared && other.length) {
            compared = true
            const t = other[0]
            yield draw('again', `And from the right? Then the entry for ${t - minutes} is still old when ${t} builds on it. The kind is taken only once, ${once[t]} instead of ${best[t]}. That is the bag with single items.`, { minutes }, { good: other, pair: [t - minutes] }, { bad: other, pair: [t - minutes] })
          }
        }
        yield draw('end', `Every kind had its turn: ${best[time]} euros in ${min(time)}.${compared && once[time] !== best[time] ? ` If each kind could be folded only once, it would be ${once[time]}.` : ''}`, {}, { good: [time] }, compared ? { bad: once[time] !== best[time] ? [time] : [] } : undefined)
        return best[time]
      },
      code: {
        python: `
def most_euros(kinds, time):
    best = [0] * (time + 1)                              #@ begin
    for minutes, euros in kinds:                         #@ kind
        for t in range(minutes, time + 1):
            with_it = best[t - minutes] + euros          #@ again
            if with_it > best[t]:                        #@ again
                best[t] = with_it                        #@ write
    return best[time]                                    #@ end
`,
        js: `
function mostEuros(kinds, time) {
  const best = new Array(time + 1).fill(0);              //@ begin
  for (const [minutes, euros] of kinds) {                //@ kind
    for (let t = minutes; t <= time; t++) {
      best[t] = Math.max(best[t], best[t - minutes] + euros);   //@ again write
    }
  }
  return best[time];                                     //@ end
}
`,
        java: `
class Solution {
  static int mostEuros(int[][] kinds, int time) {
    int[] best = new int[time + 1];                      //@ begin
    for (int[] kind : kinds) {
      int minutes = kind[0], euros = kind[1];            //@ kind
      for (int t = minutes; t <= time; t++) {
        best[t] = Math.max(best[t], best[t - minutes] + euros);   //@ again write
      }
    }
    return best[time];                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostEuros(const vector<vector<int>>& kinds, int time) {
  vector<int> best(time + 1, 0);                         //@ begin
  for (const auto& kind : kinds) {
    int minutes = kind[0], euros = kind[1];              //@ kind
    for (int t = minutes; t <= time; t++) {
      best[t] = max(best[t], best[t - minutes] + euros); //@ again write
    }
  }
  return best[time];                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the kind with the most euros per minute first',
      js: `
function mostEuros(kinds, time) {
  let sum = 0;
  for (const [minutes, euros] of [...kinds].sort((a, b) => b[1] / b[0] - a[1] / a[0])) {
    sum += Math.floor(time / minutes) * euros;
    time %= minutes;
  }
  return sum;
}
`,
    },
    {
      name: 'Goes from right to left and uses each kind once',
      js: `
function mostEuros(kinds, time) {
  const best = new Array(time + 1).fill(0);
  for (const [minutes, euros] of kinds) {
    for (let t = time; t >= minutes; t--) best[t] = Math.max(best[t], best[t - minutes] + euros);
  }
  return best[time];
}
`,
    },
    {
      name: 'Folds only one kind all the time',
      js: `
function mostEuros(kinds, time) {
  return Math.max(...kinds.map(([minutes, euros]) => Math.floor(time / minutes) * euros));
}
`,
    },
    {
      name: 'Only counts plans that end exactly at closing time',
      js: `
function mostEuros(kinds, time) {
  const best = new Array(time + 1).fill(-Infinity);
  best[0] = 0;
  for (const [minutes, euros] of kinds) {
    for (let t = minutes; t <= time; t++) best[t] = Math.max(best[t], best[t - minutes] + euros);
  }
  return Math.max(0, best[time]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Folding what earns most per minute', text: 'That would be right if half an animal brought half the money. With whole ones the best kind can leave a gap at the end that two other kinds would fill.', wrong: 'Takes the kind with the most euros per minute first', shows: { kinds: [[4, 13], [3, 9]], time: 6 } },
    { title: 'Copying the loop for single items', text: 'From right to left each entry builds on one that has not seen this kind yet. So every kind is used once at most. One small word in the loop decides which of the two questions you answer.', wrong: 'Goes from right to left and uses each kind once', shows: { kinds: [[2, 5]], time: 4 } },
    { title: 'Staying with one kind', text: 'Dividing the time by the minutes of each kind only compares plans with a single kind. The best plan often mixes them to use up the last minutes.', wrong: 'Folds only one kind all the time', shows: { kinds: [[2, 5], [3, 8]], time: 5 } },
    { title: 'Demanding that all minutes are used', text: 'If all entries but the first begin with “not possible”, the last one stays that way when the kinds do not fill the time. Begin with 0 everywhere: unused minutes are allowed.', wrong: 'Only counts plans that end exactly at closing time', shows: { kinds: [[4, 9]], time: 6 } },
  ],
  questions: [
    { q: 'What is the difference to the bag with single items?', a: 'In the code only the direction of the inner loop. From left to right an entry builds on numbers that already contain the current item, so it can be taken again. From right to left it builds on the numbers from before, and the item is used once at most.' },
    { q: 'Does it matter which of the two loops is outside?', a: 'Not here. With the times outside each entry tries all kinds as the last one, with the kinds outside each kind goes through all times. Both find the same largest sum. It does matter when plans are counted instead of compared.' },
    { q: 'How do I find out what to fold?', a: 'Note for each time the kind that gave the largest sum. At the end look up the kind for the full time, subtract its minutes, and look up the next one, until no kind is noted any more.' },
    { q: 'What has this to do with cutting a rod?', a: 'It is the same question. The rod has a length, and each piece of a certain length sells for a certain price. You may cut as many pieces of one length as you like, and the pieces should bring as much as possible.' },
    { q: 'Is it fast for a very long time?', a: 'The work grows with the number of minutes, not with its digits. For ten thousand minutes that is nothing, for ten billion there would be no room for the row. No method is known that is fast for all such inputs.' },
  ],
  related: ['pack-a-bag-with-single-items', 'pay-with-the-fewest-coins', 'ways-to-pay-an-amount', 'fill-a-bag-with-parts-of-items'],
}
