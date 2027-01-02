const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const LANE = { type: 'row', label: 'lane in the new plan, front on the left' }
const TREE = { type: 'tree', label: 'every car under the one it stood next to' }
const JUMPS = { type: 'tree', label: 'the same tree, below each car its shortcut' }

/** The tree of all plans, for drawings and tests. Node 0 stands for the empty lane. */
function newTree() {
  const t = { car: [0], up: [0], depth: [0], jump: [0], plans: [[0, 0, 0]], walked: [] }
  const hang = (car, up) => {
    const far = t.jump[up], same = t.depth[up] - t.depth[far] === t.depth[far] - t.depth[t.jump[far]]
    t.car.push(car); t.up.push(up); t.depth.push(t.depth[up] + 1); t.jump.push(same ? t.jump[far] : up)
    return t.car.length - 1
  }
  t.call = ([verb, plan, car], quick = true) => {
    const [front, back, size] = t.plans[plan], first = verb.endsWith('Front')
    t.walked = []
    t.way = ''
    if (verb.startsWith('board')) {
      const node = hang(car, first ? front : back)
      t.plans.push(!size ? [node, node, 1] : first ? [node, back, size + 1] : [front, node, size + 1])
      return size + 1
    }
    if (size < 2) { t.plans.push([0, 0, 0]); return size ? t.car[front] : -1 }
    const [end, other] = first ? [front, back] : [back, front]
    let next = t.up[end]
    t.way = 'up'
    if (t.depth[other] - t.depth[end] === size - 1) {
      t.way = 'down'
      next = other
      while (t.depth[next] > t.depth[end] + 1) { t.walked.push(next); next = quick && t.depth[t.jump[next]] > t.depth[end] ? t.jump[next] : t.up[next] }
    }
    t.next = next
    t.plans.push(first ? [next, back, size - 1] : [front, next, size - 1])
    return t.car[end]
  }
  t.lane = (plan) => { let [a, b, size] = t.plans[plan]; const left = [], right = []; if (!size) return []; while (a !== b) if (t.depth[a] >= t.depth[b]) { left.push(a); a = t.up[a] } else { right.push(b); b = t.up[b] } return [...left, a, ...right.reverse()] }
  return t
}
const draw = (t, plan, tone = {}) => {
  const lane = t.lane(plan), [front, back, size] = t.plans[plan], marked = new Set(Object.values(tone).flat())
  return {
    lane: { cells: size ? lane.map((i) => t.car[i]) : ['–'], tone: size ? Object.fromEntries(Object.entries(tone).map(([c, list]) => [c, list.flatMap((i) => { const k = lane.indexOf(i); return k < 0 ? [] : [k] })])) : { gone: [0] } },
    tree: { cells: t.car.map((c, i) => (i ? c : '·')), kids: t.car.map((_, i) => range(1, t.car.length).filter((j) => t.up[j] === i)), root: 0, at: !size ? {} : front === back ? { 'F B': front } : { F: front, B: back }, tone: { ...tone, kept: lane.filter((i) => !marked.has(i)) } },
  }
}
const nameOf = ([verb, ...a]) => `\`${verb}(${a.join(', ')})\``

const TREE_TEXT = {
  board: (c, t) => { const [, plan, car] = c, first = c[0].endsWith('Front'), [f, b, size] = t.plans[plan]; return `${nameOf(c)}: ${size ? `hang ${car} under ${t.car[first ? f : b]}, the ${first ? 'front' : 'back'} of plan ${plan}` : `the lane is empty, so ${car} begins a new branch at the top`}.` },
}
function* treeSteps({ calls }, quick) {
  const t = newTree(), out = [], name = (i) => (i ? t.car[i] : 'the top')
  const show = (...a) => { const d = draw(t, ...a); if (quick) d.tree.notes = Object.fromEntries(range(1, t.car.length).map((i) => [i, `to ${t.jump[i] ? t.car[t.jump[i]] : 'top'}`])); return d }
  yield { at: 'begin', say: 'Plan 0 is the empty lane. The point at the top stands for it.', vars: {}, ...show(0) }
  for (const c of calls) {
    const [verb, plan] = c, made = t.plans.length
    if (verb.startsWith('board')) {
      const text = TREE_TEXT.board(c, t)
      out.push(t.call(c))
      yield { at: 'board', say: `${text} Plan ${made} has ${some(out.at(-1), 'car')}.${quick ? ` The shortcut of ${c[2]} leads to ${name(t.jump.at(-1))}.` : ''}`, vars: {}, ...show(made, { now: [t.car.length - 1] }) }
      continue
    }
    const first = verb.endsWith('Front'), [f, b, size] = t.plans[plan], end = first ? f : b
    out.push(t.call(c, quick))
    if (size < 2) { yield { at: 'last', say: size ? `${nameOf(c)}: ${t.car[end]} is the only car of plan ${plan}. Plan ${made} is empty.` : `${nameOf(c)}: plan ${plan} is empty, so the answer is -1. Plan ${made} is empty as well.`, vars: {}, ...show(made) }; continue }
    if (t.way === 'up') { yield { at: ['leave', 'up', 'save'], say: `${nameOf(c)}: ${t.car[end]} leaves. The other end does not stand below it, so the ${first ? 'front' : 'back'} goes one step up, to ${t.car[t.next]}.`, vars: {}, ...show(made, { now: [t.next], bad: [end] }) }; continue }
    const way = t.walked
    yield { at: ['leave', 'down'], say: `${nameOf(c)}: ${t.car[end]} leaves, and the other end stands below it. Who is next on the way down? Look for it from the other end.`, vars: {}, ...show(plan, { bad: [end], now: [first ? b : f] }) }
    yield { at: way.length ? ['walk', 'save'] : 'save', say: `${way.length ? `${quick ? 'Jump' : 'Walk'} up from ${t.car[first ? b : f]} in ${some(way.length, 'step')} to` : 'It is the other end itself,'} ${t.car[t.next]}. That is the new ${first ? 'front' : 'back'} in plan ${made}.`, vars: {}, ...show(made, { now: [t.next], pair: way.filter((i) => i !== t.next), bad: [end] }) }
  }
  yield { at: [], say: `All calls are answered. ${some(t.plans.length, 'plan')} share ${some(t.car.length - 1, 'node')}.`, vars: {}, ...show(t.plans.length - 1) }
  return out
}

const WRONG_TREE = (after, last = 'this.plans.push([0, 0, 0])') => `
class Ferry {
  constructor() { this.car = [0]; this.up = [0]; this.depth = [0]; this.jump = [0]; this.plans = [[0, 0, 0]]; }
  hang(car, up) {
    const far = this.jump[up], d = this.depth;
    this.jump.push(d[up] - d[far] === d[far] - d[this.jump[far]] ? this.jump[far] : up);
    this.car.push(car);
    this.up.push(up);
    return d.push(d[up] + 1) - 1;
  }
  boardFront(plan, car) { const [front, back, size] = this.plans[plan], x = this.hang(car, front); this.plans.push([x, size ? back : x, size + 1]); return size + 1; }
  boardBack(plan, car) { const [front, back, size] = this.plans[plan], x = this.hang(car, back); this.plans.push([size ? front : x, x, size + 1]); return size + 1; }
  above(car, depth) { while (this.depth[car] > depth) car = this.depth[this.jump[car]] >= depth ? this.jump[car] : this.up[car]; return car; }
  after(end, other, size) { ${after} }
  leaveFront(plan) {
    const [front, back, size] = this.plans[plan], car = size ? this.car[front] : -1;
    if (size < 2) ${last};
    else this.plans.push([this.after(front, back, size), back, size - 1]);
    return car;
  }
  leaveBack(plan) {
    const [front, back, size] = this.plans[plan], car = size ? this.car[back] : -1;
    if (size < 2) ${last};
    else this.plans.push([front, this.after(back, front, size), size - 1]);
    return car;
  }
}
`
const RIGHT = 'return this.depth[other] - this.depth[end] === size - 1 ? this.above(other, this.depth[end] + 1) : this.up[end];'

export default {
  rank: 31024,
  title: 'Line that is open at both ends, with every version',
  known: ['Persistent deque', 'Level ancestor'],
  also: ['double ended queue with versions', 'deque with full version history', 'jump pointers'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'linked-lists'],
  parts: { design: 'undo-and-versions' },
  tags: ['design', 'tree', 'binary lifting', 'lowest common ancestor'],
  topics: ['trees', 'queues'],
  about: 'Cars drive on and off a ferry at both ends of its lane. Every plan stays, and the next one may begin from any of them.',

  task: [
    'A ferry has one long lane for cars and a ramp at each end. So cars drive on and off at the front and at the back, and all between have to wait. The crew tries out many plans and wants to keep every one.',
    'Write the class `Ferry()`. Plan 0 is the empty lane. Each of the four calls names a `plan` that exists already, leaves it as it is, and makes a **new plan** from it. The new plans get the numbers 1, 2, 3 and so on.',
    '`boardFront(plan, car)` and `boardBack(plan, car)` add a car at the front or at the back, and return how many cars the new plan has. `leaveFront(plan)` and `leaveBack(plan)` take away the car at this end and return its number. If the lane is empty, they return -1, and the new plan is empty too.',
  ],
  call: {
    kind: 'class',
    name: 'Ferry',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST, least: 1, upTo: 200000, most: 10 } },
    does: {
      boardFront: { takes: { plan: 'int', car: 'int' }, gives: 'int' },
      boardBack: { takes: { plan: 'int', car: 'int' }, gives: 'int' },
      leaveFront: { takes: { plan: 'int' }, gives: 'int' },
      leaveBack: { takes: { plan: 'int' }, gives: 'int' },
    },
    valid({ calls }) {
      for (const [i, [verb, plan, car]] of calls.entries()) {
        if (plan > i) return `There is no plan ${plan} yet. Before call ${i + 1} the last one is plan ${i}.`
        if (verb.startsWith('board') && car < 1) return 'Cars have numbers from 1 on.'
      }
    },
  },
  examples: [
    { in: { calls: [['boardBack', 0, 3], ['boardBack', 1, 8], ['boardBack', 2, 5], ['boardBack', 3, 1], ['boardBack', 4, 6], ['boardBack', 5, 9], ['leaveFront', 6], ['boardFront', 7, 4], ['leaveBack', 2], ['leaveFront', 0]] }, out: [1, 2, 3, 4, 5, 6, 3, 6, 8, -1], why: 'Plan 6 is 3 8 5 1 6 9. Without the 3 it is plan 7, and with a 4 in front plan 8. Plan 2 is still 3 8, so the 8 leaves there. Plan 0 stays empty for good.' },
    { in: { calls: [['boardBack', 0, 2], ['boardFront', 1, 7], ['boardBack', 2, 7], ['leaveFront', 3], ['leaveFront', 4], ['leaveBack', 5], ['boardFront', 6, 12]] }, out: [1, 2, 3, 7, 2, 7, 1], why: 'Plan 3 is 7 2 7. Its three cars leave one after the other, plan 6 is empty, and the 12 is alone in plan 7.' },
  ],
  limits: [
    { is: '1 to 200,000 calls', so: 'If each plan is written out, 100,000 cars in 100,000 plans are 10 billion numbers. No memory here holds them.' },
    { is: 'Any earlier plan may be named, as often as you like', so: 'So a slow call can be asked for again and again on the same plan. It does not help if calls are quick only on average.', met: ({ calls }) => { const plans = calls.map((c) => c[1]); return plans.some((p, i) => p < i) && new Set(plans).size < plans.length } },
    { is: 'Cars have numbers from 1 to 1,000,000,000', so: 'The same number may stand in the lane several times, so a car cannot be found by its number.' },
  ],
  hints: [
    'With one end only, old versions are easy: each car remembers the one behind it, and a plan is just its front car. Two plans can share everything behind. What changes if the other end is open as well?',
    'Hang every new car under the car at the end where it boards. All plans together are one tree that only grows. What does a plan look like in it?',
    'The lane is the way between two nodes. When an end leaves, it goes one step towards the other end. That is the step up, unless the other end stands below. Then you need a quick way from there up to a certain depth.',
  ],
  asks: {
    views: { lane: { type: 'row', label: 'new plan, front on the left' }, plans: { type: 'map', label: 'all plans' } },
    *steps({ calls }) {
      const t = newTree(), text = (p) => t.lane(p).map((i) => t.car[i]).join(' ') || 'empty'
      const show = (say, p, tone) => ({ say, lane: draw(t, p, tone).lane, plans: { pairs: t.plans.map((_, i) => [i, text(i)]), tone: { now: [p] } } })
      yield show('Plan 0 is the empty lane.', 0)
      for (const c of calls.slice(0, 6)) t.call(c)
      yield show('Six cars board at the back. Each call makes a plan, and all six stay.', 6, { good: [6] })
      t.call(calls[6])
      yield show('At the front of plan 6 the 3 leaves. What is left is plan 7. Plan 6 stays as it was.', 7)
      t.call(calls[7])
      yield show('A 4 boards at the front of plan 7. Plan 8 has 6 cars.', 8, { good: [7] })
      t.call(calls[8])
      yield show('The next call goes back to plan 2. There the 8 leaves at the back.', 9)
      t.call(calls[9])
      yield show('Nobody can leave plan 0. The answer is -1, and the new plan is empty too.', 10)
    },
  },
  hidden: [
    { name: 'A single call', in: { calls: [['boardFront', 0, 1]] }, breaks: 'Beginning to count with the first call. Plan 0 has to be there before anybody calls.' },
    { name: 'Smallest and largest numbers', in: { calls: [['boardBack', 0, 1000000000], ['boardFront', 1, 1], ['leaveBack', 2], ['leaveFront', 2], ['leaveFront', 4]] }, breaks: 'Using numbers of cars as places in a list. A billion places would be needed for two cars.' },
    { name: 'Nobody on board', in: { calls: [['leaveFront', 0], ['leaveBack', 1], ['boardFront', 2, 5], ['leaveBack', 3], ['leaveFront', 4]] }, breaks: 'Making no plan when nobody can leave. Then plan 1 and plan 2 do not exist, and all numbers behind are wrong.', catches: ['Makes no plan when the lane is empty', 'Leaves the last car at the other end'] },
    { name: 'The only car is front and back', in: { calls: [['boardFront', 0, 6], ['leaveBack', 1], ['leaveFront', 2], ['leaveFront', 1], ['boardBack', 4, 2], ['leaveFront', 5]] }, breaks: 'Moving only one end. If the last car leaves at the back, nobody is at the front either.', catches: ['Leaves the last car at the other end'] },
    { name: 'The upper end leaves', in: { calls: [['boardBack', 0, 4], ['boardBack', 1, 7], ['boardBack', 2, 2], ['leaveFront', 3], ['leaveFront', 4], ['leaveFront', 5]] }, breaks: 'Going one step up at every end. The front car stands above all others here, and the next one is below it.', catches: ['Always goes one step up'] },
    { name: 'The same from the other side', in: { calls: [['boardFront', 0, 9], ['boardFront', 1, 3], ['boardFront', 2, 5], ['boardFront', 3, 8], ['leaveBack', 4], ['leaveBack', 5]] }, breaks: 'Making only the front end right. Whoever boards in front stands below the others, so the back is the upper end now.', catches: ['Always goes one step up'] },
    { name: 'Two ends in two branches', in: { calls: [['boardBack', 0, 1], ['boardFront', 1, 2], ['boardBack', 2, 3], ['boardBack', 3, 4], ['leaveFront', 4], ['leaveFront', 5], ['leaveFront', 6]] }, breaks: 'Comparing the depths only. The 2 is higher than the 4, but not above it. From the 2 the lane goes up first.', catches: ['Takes the higher end for the upper one'] },
    { name: 'Two plans from the same one', in: { calls: [['boardBack', 0, 3], ['boardBack', 1, 5], ['boardBack', 1, 7], ['leaveBack', 2], ['leaveBack', 3], ['leaveFront', 2]] }, breaks: 'Sharing one list between plans. The 7 has to stand behind the 3, and the 5 must not be gone in plan 2.', catches: ['One lane for all plans'] },
    { name: 'Away and back again', in: { calls: [['boardBack', 0, 6], ['boardBack', 1, 1], ['leaveFront', 2], ['boardFront', 3, 6], ['leaveBack', 4], ['leaveBack', 5]] }, breaks: 'Looking for a car by its number. Plan 4 looks like plan 2, but its 6 is another node and stands below the 1.' },
    { name: 'Empty in the middle', in: { calls: [['boardBack', 0, 8], ['boardBack', 1, 2], ['leaveBack', 2], ['leaveBack', 3], ['boardBack', 4, 5], ['boardFront', 5, 9], ['leaveBack', 6], ['leaveBack', 7], ['leaveBack', 8]] }, breaks: 'Keeping the last car as an end. After plan 4 nothing of the old lane may show up again.', catches: ['Leaves the last car at the other end'] },
    { name: 'A thousand calls, by chance', size: 1000, make: 'random', breaks: 'Any slip in a longer life: hundreds of plans, and each call may go on from any of them.', catches: ['One lane for all plans', 'Always goes one step up', 'Takes the higher end for the upper one'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Writing out the plans. Most calls go on from a late plan, and the lanes get many thousand cars long.', catches: ['copy-the-lane'], near: ['walk-from-the-other-end'] },
    { name: 'Largest size, one plan again and again', size: 200000, make: (r, n) => ({ calls: range(0, n).map((i) => (i < n >> 1 ? ['boardBack', i, r.int(1, MOST)] : ['leaveFront', (i - (n >> 1)) % 2 ? i : n >> 1])) }), want: ({ calls }) => calls.map((c, i) => (c[0] !== 'leaveFront' ? i + 1 : calls[c[1] === calls.length >> 1 ? 0 : 1][2])), breaks: 'Walking through the lane from one end to the other. It is 100,000 cars long, and the walk is asked for 100,000 times.', catches: ['copy-the-lane', 'walk-from-the-other-end', 'Always goes one step up'] },
    { name: 'Largest size, on here and off there', size: 200000, make: (r, n) => ({ calls: range(0, n).map((i) => (i < n >> 1 || i % 2 === 0 ? ['boardFront', i, r.int(1, MOST)] : ['leaveBack', i])) }), want: ({ calls }) => { const cars = calls.filter((c) => c[2]).map((c) => c[2]); let off = 0, size = 0; return calls.map((c) => { if (c[2]) return ++size; size--; return cars[off++] }) }, breaks: 'Keeping the way from the other end for the next call. Here a car boards between any two that leave, so each long walk begins at a new end.', catches: ['copy-the-lane', 'walk-from-the-other-end', 'Always goes one step up'] },
    { name: 'Largest size, through the lane and back', size: 200000, make: (r, n) => { const half = n >> 1; return { calls: range(0, n).map((i) => (i < half ? [i % 5 ? 'boardBack' : 'boardFront', i, r.int(1, MOST)] : ['leaveFront', i])) } }, want: ({ calls }) => { const lane = [], half = calls.filter((c) => c[2]), front = half.filter((c) => c[0] === 'boardFront').map((c) => c[2]).reverse(), back = half.filter((c) => c[0] === 'boardBack').map((c) => c[2]); lane.push(...front, ...back); return calls.map((c, i) => (c[2] ? i + 1 : lane[i - half.length] ?? -1)) }, breaks: 'Mixing up the two cases. The front climbs up one branch for 20,000 calls and then goes down the other one, 80,000 cars long.', catches: ['copy-the-lane', 'walk-from-the-other-end', 'Always goes one step up', 'Takes the higher end for the upper one'] },
  ],
  random(r, n = r.int(4, 10)) {
    const calls = [], size = [0], small = n <= 10
    for (let i = 0; i < n; i++) {
      const plan = small ? (r.chance(0.7) ? i : r.int(0, i)) : r.chance(n > 5000 ? 0.0001 : 0.02) ? r.int(0, i) : r.int(Math.max(0, i - 3), i)
      const verb = r.pick(i % 2000 > 1400 || (small && i > 5) ? ['boardFront', 'boardBack', 'leaveFront', 'leaveBack'] : ['boardFront', 'boardBack', 'boardBack', 'boardFront', 'leaveFront', 'leaveBack', 'boardBack'])
      const board = verb.startsWith('board')
      calls.push(board ? [verb, plan, r.int(1, small ? 9 : MOST)] : [verb, plan])
      size.push(Math.max(0, size[plan] + (board ? 1 : -1)))
    }
    return { calls }
  },
  worst: (n) => ({ calls: range(0, n).map((i) => (i < n >> 1 ? ['boardBack', i, 1 + ((i * 7919) % 1000)] : ['leaveFront', n >> 1])) }),

  approaches: [
    {
      id: 'copy-the-lane',
      name: 'Write out every plan',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'For n calls. A lane can hold up to n cars, and each call copies the whole lane of the plan it names. All plans are kept, so the memory is used up first.',
      idea: [
        'Keep a list of all plans, each one as a complete list of its cars from front to back. Plan 7 stands at place 7.',
        'For a call copy the named plan, change one end of the copy, and put it at the end of the list. Nothing old is touched.',
      ],
      right: 'Each plan is a list of its own that nobody changes after it was made. So whatever is done with a later plan, the earlier ones are still what they were.',
      use: 'For short lanes and few plans, and to check the other approaches.',
      views: { lane: LANE, plans: { type: 'map', label: 'all plans, written out' } },
      *steps({ calls }) {
        const plans = [[]], out = [], text = (p) => p.join(' ') || 'empty'
        const show = (at, say, tone = {}) => ({ at, say, vars: {}, lane: { cells: plans.at(-1).length ? [...plans.at(-1)] : ['–'], tone: plans.at(-1).length ? tone : { gone: [0] } }, plans: { pairs: plans.map((p, i) => [i, text(p)]), tone: { now: [plans.length - 1] } } })
        yield show('begin', 'Plan 0 is the empty lane.')
        for (const c of calls) {
          const [verb, plan, car] = c, lane = [...plans[plan]], first = verb.endsWith('Front')
          if (car) { first ? lane.unshift(car) : lane.push(car); out.push(lane.length) } else out.push((first ? lane.shift() : lane.pop()) ?? -1)
          plans.push(lane)
          const made = plans.length - 1
          yield show(car ? ['board', 'save'] : ['leave', 'save'], car ? `${nameOf(c)}: copy plan ${plan} and put ${car} at the ${first ? 'front' : 'back'}. Plan ${made} has ${some(lane.length, 'car')}.` : out.at(-1) < 0 ? `${nameOf(c)}: plan ${plan} is empty, so the answer is -1. Plan ${made} is empty as well.` : `${nameOf(c)}: copy plan ${plan} without the ${out.at(-1)} at the ${first ? 'front' : 'back'}. That is plan ${made}.`, car ? { good: [first ? 0 : lane.length - 1] } : {})
        }
        yield show([], `All calls are answered. ${some(plans.reduce((s, p) => s + p.length, 0), 'car')} were written for ${some(plans.length, 'plan')}.`)
        return out
      },
      code: {
        python: `
class Ferry:
    def __init__(self):
        self.plans = [[]]                        #@ begin

    def save(self, lane):
        self.plans.append(lane)                  #@ save

    def board_front(self, plan, car):
        lane = [car] + self.plans[plan]          #@ board
        self.save(lane)
        return len(lane)

    def board_back(self, plan, car):
        lane = self.plans[plan] + [car]          #@ board
        self.save(lane)
        return len(lane)

    def leave_front(self, plan):
        lane = self.plans[plan]                  #@ leave
        self.save(lane[1:])                      #@ leave
        return lane[0] if lane else -1           #@ leave

    def leave_back(self, plan):
        lane = self.plans[plan]                  #@ leave
        self.save(lane[:-1])                     #@ leave
        return lane[-1] if lane else -1          #@ leave
`,
        js: `
class Ferry {
  constructor() {
    this.plans = [[]];                           //@ begin
  }
  save(lane) {
    this.plans.push(lane);                       //@ save
  }
  boardFront(plan, car) {
    const lane = [car, ...this.plans[plan]];     //@ board
    this.save(lane);
    return lane.length;
  }
  boardBack(plan, car) {
    const lane = [...this.plans[plan], car];     //@ board
    this.save(lane);
    return lane.length;
  }
  leaveFront(plan) {
    const lane = this.plans[plan];               //@ leave
    this.save(lane.slice(1));                    //@ leave
    return lane.length ? lane[0] : -1;           //@ leave
  }
  leaveBack(plan) {
    const lane = this.plans[plan];               //@ leave
    this.save(lane.slice(0, -1));                //@ leave
    return lane.length ? lane[lane.length - 1] : -1;   //@ leave
  }
}
`,
        java: `
import java.util.*;

class Ferry {
  private final List<int[]> plans = new ArrayList<>(List.of(new int[0]));   //@ begin

  private void save(int[] lane) {
    plans.add(lane);                             //@ save
  }

  int boardFront(int plan, int car) {
    int[] old = plans.get(plan), lane = new int[old.length + 1];   //@ board
    System.arraycopy(old, 0, lane, 1, old.length);   //@ board
    lane[0] = car;                               //@ board
    save(lane);
    return lane.length;
  }

  int boardBack(int plan, int car) {
    int[] old = plans.get(plan), lane = Arrays.copyOf(old, old.length + 1);   //@ board
    lane[old.length] = car;                      //@ board
    save(lane);
    return lane.length;
  }

  int leaveFront(int plan) {
    int[] lane = plans.get(plan);                //@ leave
    save(lane.length > 0 ? Arrays.copyOfRange(lane, 1, lane.length) : lane);   //@ leave
    return lane.length > 0 ? lane[0] : -1;       //@ leave
  }

  int leaveBack(int plan) {
    int[] lane = plans.get(plan);                //@ leave
    save(lane.length > 0 ? Arrays.copyOf(lane, lane.length - 1) : lane);   //@ leave
    return lane.length > 0 ? lane[lane.length - 1] : -1;   //@ leave
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Ferry {
  vector<vector<int>> plans = {{}};              //@ begin

  int save(const vector<int>& lane) {
    plans.push_back(lane);                       //@ save
    return lane.size();
  }

 public:
  int boardFront(int plan, int car) {
    vector<int> lane = {car};                    //@ board
    lane.insert(lane.end(), plans[plan].begin(), plans[plan].end());   //@ board
    return save(lane);
  }

  int boardBack(int plan, int car) {
    vector<int> lane = plans[plan];              //@ board
    lane.push_back(car);                         //@ board
    return save(lane);
  }

  int leaveFront(int plan) {
    vector<int> lane = plans[plan];              //@ leave
    int car = lane.empty() ? -1 : lane.front();  //@ leave
    if (!lane.empty()) lane.erase(lane.begin());
    save(lane);
    return car;
  }

  int leaveBack(int plan) {
    vector<int> lane = plans[plan];              //@ leave
    int car = lane.empty() ? -1 : lane.back();   //@ leave
    if (!lane.empty()) lane.pop_back();
    save(lane);
    return car;
  }
}
`.replace(/\}\n$/, '};\n'),
      },
    },
    {
      id: 'walk-from-the-other-end',
      name: 'One tree for all plans, and walk in it',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. Boarding takes a few steps, and there is one node for each car that ever boarded. But if the upper end leaves, the walk from the other end is as long as the lane, and the same plan can be asked for n / 2 times.',
      idea: [
        'Nothing that is written down ever has to change. A new car is a **node** that hangs under the node at the end where it boards. So all plans together are one tree that only grows.',
        'In a tree there is exactly one way between two nodes. So a plan needs three numbers: its front node, its back node, and how many cars stand on the way between them.',
        'When the front car leaves, the front goes one step towards the back. Mostly that is the step up. But if the back node stands below the front node, the way leads down, and a node does not know which of its branches is meant. Then walk up from the back until one node is missing to the front.',
      ],
      right: [
        'The way between front and back is the lane. Boarding adds a new node under one end, so the way gets longer by just this node. Leaving moves an end along the way, so what is left is the rest of the lane. Old nodes never change, and so the ways of old plans do not either.',
        'The front stands above the back exactly if the back is `size` − 1 levels deeper. If it does not, the way begins with the step up, because it can only go down after the highest node.',
      ],
      use: 'When cars leave mostly at the lower ends, as in a stack. Then nearly all steps go up, and no shortcut is needed.',
      views: { lane: LANE, tree: TREE },
      steps: (input) => treeSteps(input, false),
      code: {
        python: `
class Ferry:
    def __init__(self):
        self.car, self.up, self.depth = [0], [0], [0]   #@ begin
        self.plans = [(0, 0, 0)]                 #@ begin

    def hang(self, car, up):
        depth = self.depth
        self.car.append(car)                     #@ board
        self.up.append(up)                       #@ board
        depth.append(depth[up] + 1)              #@ board
        return len(depth) - 1

    def board_front(self, plan, car):
        front, back, size = self.plans[plan]
        new = self.hang(car, front)
        self.plans.append((new, back if size else new, size + 1))   #@ board
        return size + 1

    def board_back(self, plan, car):
        front, back, size = self.plans[plan]
        new = self.hang(car, back)
        self.plans.append((front if size else new, new, size + 1))   #@ board
        return size + 1

    def above(self, car, depth):
        while self.depth[car] > depth:
            car = self.up[car]                   #@ walk
        return car

    def after(self, end, other, size):
        if self.depth[other] - self.depth[end] == size - 1:   #@ leave
            return self.above(other, self.depth[end] + 1)   #@ down
        return self.up[end]                      #@ up

    def leave_front(self, plan):
        front, back, size = self.plans[plan]
        if size < 2:
            self.plans.append((0, 0, 0))         #@ last
            return self.car[front] if size else -1   #@ last
        self.plans.append((self.after(front, back, size), back, size - 1))   #@ save
        return self.car[front]                   #@ save

    def leave_back(self, plan):
        front, back, size = self.plans[plan]
        if size < 2:
            self.plans.append((0, 0, 0))         #@ last
            return self.car[back] if size else -1   #@ last
        self.plans.append((front, self.after(back, front, size), size - 1))   #@ save
        return self.car[back]                    #@ save
`,
        js: `
class Ferry {
  constructor() {
    this.car = [0];                              //@ begin
    this.up = [0];                               //@ begin
    this.depth = [0];                            //@ begin
    this.plans = [[0, 0, 0]];                    //@ begin
  }
  hang(car, up) {
    this.car.push(car);                          //@ board
    this.up.push(up);                            //@ board
    return this.depth.push(this.depth[up] + 1) - 1;   //@ board
  }
  boardFront(plan, car) {
    const [front, back, size] = this.plans[plan];
    const fresh = this.hang(car, front);
    this.plans.push([fresh, size ? back : fresh, size + 1]);   //@ board
    return size + 1;
  }
  boardBack(plan, car) {
    const [front, back, size] = this.plans[plan];
    const fresh = this.hang(car, back);
    this.plans.push([size ? front : fresh, fresh, size + 1]);   //@ board
    return size + 1;
  }
  above(car, depth) {
    while (this.depth[car] > depth) {
      car = this.up[car];                        //@ walk
    }
    return car;
  }
  after(end, other, size) {
    if (this.depth[other] - this.depth[end] === size - 1) {   //@ leave
      return this.above(other, this.depth[end] + 1);   //@ down
    }
    return this.up[end];                         //@ up
  }
  leaveFront(plan) {
    const [front, back, size] = this.plans[plan];
    if (size < 2) {
      this.plans.push([0, 0, 0]);                //@ last
      return size ? this.car[front] : -1;        //@ last
    }
    this.plans.push([this.after(front, back, size), back, size - 1]);   //@ save
    return this.car[front];                      //@ save
  }
  leaveBack(plan) {
    const [front, back, size] = this.plans[plan];
    if (size < 2) {
      this.plans.push([0, 0, 0]);                //@ last
      return size ? this.car[back] : -1;         //@ last
    }
    this.plans.push([front, this.after(back, front, size), size - 1]);   //@ save
    return this.car[back];                       //@ save
  }
}
`,
        java: `
import java.util.*;

class Ferry {
  private static class Node {
    final int car, depth;
    Node up;

    Node(int car, Node up) {
      this.car = car;                            //@ board
      this.up = up;                              //@ board
      depth = up == null ? 0 : up.depth + 1;     //@ board
    }
  }

  private static class Plan {
    final Node front, back;
    final int size;

    Plan(Node front, Node back, int size) {
      this.front = front;
      this.back = back;
      this.size = size;
    }
  }

  private final Node top = new Node(0, null);    //@ begin
  private final List<Plan> plans = new ArrayList<>(List.of(new Plan(top, top, 0)));   //@ begin

  private int save(Node front, Node back, int size) {
    plans.add(new Plan(front, back, size));      //@ board last save
    return size;
  }

  int boardFront(int plan, int car) {
    Plan p = plans.get(plan);
    Node fresh = new Node(car, p.front);
    return save(fresh, p.size > 0 ? p.back : fresh, p.size + 1);   //@ board
  }

  int boardBack(int plan, int car) {
    Plan p = plans.get(plan);
    Node fresh = new Node(car, p.back);
    return save(p.size > 0 ? p.front : fresh, fresh, p.size + 1);   //@ board
  }

  private static Node above(Node car, int depth) {
    while (car.depth > depth) {
      car = car.up;                              //@ walk
    }
    return car;
  }

  private static Node after(Node end, Node other, int size) {
    if (other.depth - end.depth == size - 1) {   //@ leave
      return above(other, end.depth + 1);        //@ down
    }
    return end.up;                               //@ up
  }

  private int last(Plan p) {
    save(top, top, 0);                           //@ last
    return p.size > 0 ? p.front.car : -1;        //@ last
  }

  int leaveFront(int plan) {
    Plan p = plans.get(plan);
    if (p.size < 2) return last(p);
    save(after(p.front, p.back, p.size), p.back, p.size - 1);   //@ save
    return p.front.car;                          //@ save
  }

  int leaveBack(int plan) {
    Plan p = plans.get(plan);
    if (p.size < 2) return last(p);
    save(p.front, after(p.back, p.front, p.size), p.size - 1);   //@ save
    return p.back.car;                           //@ save
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Ferry {
  struct Node { int car, up, depth; };
  struct Plan { int front, back, size; };
  vector<Node> nodes = {{0, 0, 0}};              //@ begin
  vector<Plan> plans = {{0, 0, 0}};              //@ begin

  int hang(int car, int up) {
    nodes.push_back({car, up, nodes[up].depth + 1});   //@ board
    return nodes.size() - 1;
  }

  int save(int front, int back, int size) {
    plans.push_back({front, back, size});        //@ board last save
    return size;
  }

  int above(int car, int depth) {
    while (nodes[car].depth > depth) {
      car = nodes[car].up;                       //@ walk
    }
    return car;
  }

  int after(int end, int other, int size) {
    if (nodes[other].depth - nodes[end].depth == size - 1) {   //@ leave
      return above(other, nodes[end].depth + 1);   //@ down
    }
    return nodes[end].up;                        //@ up
  }

  int last(const Plan& p) {
    int car = p.size ? nodes[p.front].car : -1;  //@ last
    save(0, 0, 0);                               //@ last
    return car;                                  //@ last
  }

 public:
  int boardFront(int plan, int car) {
    Plan p = plans[plan];
    int fresh = hang(car, p.front);
    return save(fresh, p.size ? p.back : fresh, p.size + 1);   //@ board
  }

  int boardBack(int plan, int car) {
    Plan p = plans[plan];
    int fresh = hang(car, p.back);
    return save(p.size ? p.front : fresh, fresh, p.size + 1);   //@ board
  }

  int leaveFront(int plan) {
    Plan p = plans[plan];
    if (p.size < 2) return last(p);
    save(after(p.front, p.back, p.size), p.back, p.size - 1);   //@ save
    return nodes[p.front].car;                   //@ save
  }

  int leaveBack(int plan) {
    Plan p = plans[plan];
    if (p.size < 2) return last(p);
    save(p.front, after(p.back, p.front, p.size), p.size - 1);   //@ save
    return nodes[p.back].car;                    //@ save
  }
};
`,
      },
    },
    {
      id: 'jump-in-the-tree',
      name: 'Give every node one shortcut',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls. Each node gets one shortcut that is found in a few steps. A way up to any depth then takes at most about 3 · log₂ n steps, 46 for a lane of 100,000 cars.',
      idea: [
        'Only one thing is slow: to find the node a certain number of levels above another one. The tree only grows at its leaves. So each new node can get a **shortcut** to some node far above, and it is never touched again.',
        'The rule looks at the parent. If its shortcut and the shortcut of the node where that one ends are equally long, the new node jumps over both, one level more. If not, its shortcut is the step to the parent. So the lengths grow like 1, 1, 3, 1, 1, 3, 7.',
        'On the way up take the shortcut if it does not go too far, and otherwise the step to the parent.',
      ],
      right: 'Each step goes up and never beyond the depth that is looked for, so the walk ends at the right node. It is short, because the lengths follow the pattern of numbers whose steps double: after few single steps there is always a shortcut about twice as long as the last one, and behind the largest that fits they get shorter again in the same way. All else is as before.',
      use: 'For a tree that grows at its leaves while questions come in between. A table with jumps of 1, 2, 4, 8 steps is as quick, but needs 17 numbers for each node instead of one.',
      views: { lane: LANE, tree: JUMPS },
      steps: (input) => treeSteps(input, true),
      code: {
        python: `
class Ferry:
    def __init__(self):
        self.car, self.up, self.depth, self.jump = [0], [0], [0], [0]   #@ begin
        self.plans = [(0, 0, 0)]                 #@ begin

    def hang(self, car, up):
        depth = self.depth
        far = self.jump[up]                      #@ board
        same = depth[up] - depth[far] == depth[far] - depth[self.jump[far]]
        self.jump.append(self.jump[far] if same else up)   #@ board
        self.car.append(car)                     #@ board
        self.up.append(up)                       #@ board
        depth.append(depth[up] + 1)              #@ board
        return len(depth) - 1

    def board_front(self, plan, car):
        front, back, size = self.plans[plan]
        new = self.hang(car, front)
        self.plans.append((new, back if size else new, size + 1))   #@ board
        return size + 1

    def board_back(self, plan, car):
        front, back, size = self.plans[plan]
        new = self.hang(car, back)
        self.plans.append((front if size else new, new, size + 1))   #@ board
        return size + 1

    def above(self, car, depth):
        while self.depth[car] > depth:
            far = self.jump[car]                 #@ walk
            car = far if self.depth[far] >= depth else self.up[car]   #@ walk
        return car

    def after(self, end, other, size):
        if self.depth[other] - self.depth[end] == size - 1:   #@ leave
            return self.above(other, self.depth[end] + 1)   #@ down
        return self.up[end]                      #@ up

    def leave_front(self, plan):
        front, back, size = self.plans[plan]
        if size < 2:
            self.plans.append((0, 0, 0))         #@ last
            return self.car[front] if size else -1   #@ last
        self.plans.append((self.after(front, back, size), back, size - 1))   #@ save
        return self.car[front]                   #@ save

    def leave_back(self, plan):
        front, back, size = self.plans[plan]
        if size < 2:
            self.plans.append((0, 0, 0))         #@ last
            return self.car[back] if size else -1   #@ last
        self.plans.append((front, self.after(back, front, size), size - 1))   #@ save
        return self.car[back]                    #@ save
`,
        js: `
class Ferry {
  constructor() {
    this.car = [0];                              //@ begin
    this.up = [0];                               //@ begin
    this.depth = [0];                            //@ begin
    this.jump = [0];                             //@ begin
    this.plans = [[0, 0, 0]];                    //@ begin
  }
  hang(car, up) {
    const far = this.jump[up], depth = this.depth;   //@ board
    const same = depth[up] - depth[far] === depth[far] - depth[this.jump[far]];
    this.jump.push(same ? this.jump[far] : up);  //@ board
    this.car.push(car);                          //@ board
    this.up.push(up);                            //@ board
    return this.depth.push(this.depth[up] + 1) - 1;   //@ board
  }
  boardFront(plan, car) {
    const [front, back, size] = this.plans[plan];
    const fresh = this.hang(car, front);
    this.plans.push([fresh, size ? back : fresh, size + 1]);   //@ board
    return size + 1;
  }
  boardBack(plan, car) {
    const [front, back, size] = this.plans[plan];
    const fresh = this.hang(car, back);
    this.plans.push([size ? front : fresh, fresh, size + 1]);   //@ board
    return size + 1;
  }
  above(car, depth) {
    while (this.depth[car] > depth) {
      const far = this.jump[car];                //@ walk
      car = this.depth[far] >= depth ? far : this.up[car];   //@ walk
    }
    return car;
  }
  after(end, other, size) {
    if (this.depth[other] - this.depth[end] === size - 1) {   //@ leave
      return this.above(other, this.depth[end] + 1);   //@ down
    }
    return this.up[end];                         //@ up
  }
  leaveFront(plan) {
    const [front, back, size] = this.plans[plan];
    if (size < 2) {
      this.plans.push([0, 0, 0]);                //@ last
      return size ? this.car[front] : -1;        //@ last
    }
    this.plans.push([this.after(front, back, size), back, size - 1]);   //@ save
    return this.car[front];                      //@ save
  }
  leaveBack(plan) {
    const [front, back, size] = this.plans[plan];
    if (size < 2) {
      this.plans.push([0, 0, 0]);                //@ last
      return size ? this.car[back] : -1;         //@ last
    }
    this.plans.push([front, this.after(back, front, size), size - 1]);   //@ save
    return this.car[back];                       //@ save
  }
}
`,
        java: `
import java.util.*;

class Ferry {
  private static class Node {
    final int car, depth;
    Node up, jump;

    Node(int car, Node up) {
      this.car = car;                            //@ board
      this.up = up;                              //@ board
      depth = up == null ? 0 : up.depth + 1;     //@ board
      if (up == null) return;
      Node far = up.jump;                        //@ board
      boolean same = far != null && far.jump != null
          && up.depth - far.depth == far.depth - far.jump.depth;
      jump = same ? far.jump : up;               //@ board
    }
  }

  private static class Plan {
    final Node front, back;
    final int size;

    Plan(Node front, Node back, int size) {
      this.front = front;
      this.back = back;
      this.size = size;
    }
  }

  private final Node top = new Node(0, null);    //@ begin
  private final List<Plan> plans = new ArrayList<>(List.of(new Plan(top, top, 0)));   //@ begin

  private int save(Node front, Node back, int size) {
    plans.add(new Plan(front, back, size));      //@ board last save
    return size;
  }

  int boardFront(int plan, int car) {
    Plan p = plans.get(plan);
    Node fresh = new Node(car, p.front);
    return save(fresh, p.size > 0 ? p.back : fresh, p.size + 1);   //@ board
  }

  int boardBack(int plan, int car) {
    Plan p = plans.get(plan);
    Node fresh = new Node(car, p.back);
    return save(p.size > 0 ? p.front : fresh, fresh, p.size + 1);   //@ board
  }

  private static Node above(Node car, int depth) {
    while (car.depth > depth) {
      car = car.jump.depth >= depth ? car.jump : car.up;   //@ walk
    }
    return car;
  }

  private static Node after(Node end, Node other, int size) {
    if (other.depth - end.depth == size - 1) {   //@ leave
      return above(other, end.depth + 1);        //@ down
    }
    return end.up;                               //@ up
  }

  private int last(Plan p) {
    save(top, top, 0);                           //@ last
    return p.size > 0 ? p.front.car : -1;        //@ last
  }

  int leaveFront(int plan) {
    Plan p = plans.get(plan);
    if (p.size < 2) return last(p);
    save(after(p.front, p.back, p.size), p.back, p.size - 1);   //@ save
    return p.front.car;                          //@ save
  }

  int leaveBack(int plan) {
    Plan p = plans.get(plan);
    if (p.size < 2) return last(p);
    save(p.front, after(p.back, p.front, p.size), p.size - 1);   //@ save
    return p.back.car;                           //@ save
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Ferry {
  struct Node { int car, up, depth, jump; };
  struct Plan { int front, back, size; };
  vector<Node> nodes = {{0, 0, 0, 0}};              //@ begin
  vector<Plan> plans = {{0, 0, 0}};              //@ begin

  int hang(int car, int up) {
    int far = nodes[up].jump, next = nodes[far].jump;   //@ board
    bool same = nodes[up].depth - nodes[far].depth == nodes[far].depth - nodes[next].depth;
    nodes.push_back({car, up, nodes[up].depth + 1, same ? next : up});   //@ board
    return nodes.size() - 1;
  }

  int save(int front, int back, int size) {
    plans.push_back({front, back, size});        //@ board last save
    return size;
  }

  int above(int car, int depth) {
    while (nodes[car].depth > depth) {
      int far = nodes[car].jump;                 //@ walk
      car = nodes[far].depth >= depth ? far : nodes[car].up;   //@ walk
    }
    return car;
  }

  int after(int end, int other, int size) {
    if (nodes[other].depth - nodes[end].depth == size - 1) {   //@ leave
      return above(other, nodes[end].depth + 1);   //@ down
    }
    return nodes[end].up;                        //@ up
  }

  int last(const Plan& p) {
    int car = p.size ? nodes[p.front].car : -1;  //@ last
    save(0, 0, 0);                               //@ last
    return car;                                  //@ last
  }

 public:
  int boardFront(int plan, int car) {
    Plan p = plans[plan];
    int fresh = hang(car, p.front);
    return save(fresh, p.size ? p.back : fresh, p.size + 1);   //@ board
  }

  int boardBack(int plan, int car) {
    Plan p = plans[plan];
    int fresh = hang(car, p.back);
    return save(p.size ? p.front : fresh, fresh, p.size + 1);   //@ board
  }

  int leaveFront(int plan) {
    Plan p = plans[plan];
    if (p.size < 2) return last(p);
    save(after(p.front, p.back, p.size), p.back, p.size - 1);   //@ save
    return nodes[p.front].car;                   //@ save
  }

  int leaveBack(int plan) {
    Plan p = plans[plan];
    if (p.size < 2) return last(p);
    save(p.front, after(p.back, p.front, p.size), p.size - 1);   //@ save
    return nodes[p.back].car;                    //@ save
  }
};
`,
      },
    },
  ],
  wrong: [
    {
      name: 'One lane for all plans',
      js: `
class Ferry {
  constructor() { this.plans = [[]]; }
  next(plan) { const lane = this.plans[plan]; this.plans.push(lane); return lane; }
  boardFront(plan, car) { return this.next(plan).unshift(car); }
  boardBack(plan, car) { return this.next(plan).push(car); }
  leaveFront(plan) { return this.next(plan).shift() ?? -1; }
  leaveBack(plan) { return this.next(plan).pop() ?? -1; }
}
`,
    },
    {
      name: 'Makes no plan when the lane is empty',
      js: WRONG_TREE(RIGHT, 'size && this.plans.push([0, 0, 0])').replaceAll('this.plans[plan]', '(this.plans[plan] ?? [0, 0, 0])'),
    },
    {
      name: 'Always goes one step up',
      js: WRONG_TREE('return this.up[end];'),
    },
    {
      name: 'Takes the higher end for the upper one',
      js: WRONG_TREE('return this.depth[end] < this.depth[other] ? this.above(other, this.depth[end] + 1) : this.up[end];'),
    },
    {
      name: 'Leaves the last car at the other end',
      js: WRONG_TREE(RIGHT, 'this.plans.push([front, back, 0])').replaceAll('const [front, back, size] = this.plans[plan], car = size ?', 'const [front, back, size] = this.plans[plan], car = front ?'),
    },
  ],
  mistakes: [
    { title: 'Changing the plan that was named', text: 'A list in most languages is only a name for a place in the memory. If the new plan is put into the same list, the old one changes with it. Copy it first, or never change anything.', wrong: 'One lane for all plans', shows: { calls: [['boardBack', 0, 7], ['boardBack', 1, 2], ['leaveBack', 1]] } },
    { title: 'Thinking that the next car is always above', text: 'The step up is right for the lower end. But the first car of a lane that only grew at the back stands above all others. If it leaves, the next one is below it, in the branch of the other end.', wrong: 'Always goes one step up', shows: { calls: [['boardBack', 0, 5], ['boardBack', 1, 9], ['leaveFront', 2], ['leaveFront', 3]] } },
    { title: 'Telling above from higher', text: 'A node can be higher than another one and still stand in a different branch. Only if the difference of the depths is as large as the whole way, the way goes straight down.', wrong: 'Takes the higher end for the upper one', shows: { calls: [['boardBack', 0, 3], ['boardFront', 1, 6], ['boardBack', 2, 8], ['boardBack', 3, 5], ['leaveFront', 4], ['leaveFront', 5]] } },
    { title: 'Giving no number to a call without a car', text: 'If the lane is empty, the answer is -1. But the call has still made a plan, and the next calls count on its number.', wrong: 'Makes no plan when the lane is empty', shows: { calls: [['leaveBack', 0], ['boardBack', 1, 4], ['boardFront', 2, 6], ['leaveFront', 2]] } },
    { title: 'Two stacks that are evened out', text: 'A line without versions can be made of two stacks, and if one is empty, half of the other goes over. That is quick on average only. Here the plan just before this work can be named 100,000 times, and each time half the lane is moved.' },
  ],
  questions: [
    { q: 'How would you return the car in the middle, or at any place?', a: 'With the same tree. Find the highest node of the way, where the two branches meet. Up to there the places count from the front, behind it from the back. Both are ways up to a certain depth, so one answer takes O(log n).' },
    { q: 'Can two plans be put together, one behind the other?', a: 'Not with this tree. The way of the second plan would have to hang under the end of the first one, and all its nodes would be new. A balanced tree that shares its branches can do it in O(log n), but then each call costs that much.' },
    { q: 'Why not one shortcut of half the depth for each node?', a: 'From a node at depth 1,000 you would get to 500 quickly. But to get to depth 600 the shortcut goes too far, and then you need the ones of the nodes between. The lengths 1, 1, 3, 1, 1, 3, 7 are mixed so that a fitting one is always near.' },
    { q: 'What if all calls are known beforehand?', a: 'Then build the whole tree first and answer afterwards in one walk. On this walk the nodes above the present one stand in a list, so the one at a certain depth is read off at once. Each call then takes O(1).' },
    { q: 'Does the memory ever get smaller?', a: 'No, since each plan may still be asked for. If plans could be given up, a node would have to be counted: how many plans end there, and how many nodes hang under it. When both are zero, it can go.' },
  ],
  related: ['stack-that-remembers-all-its-versions', 'search-tree-with-all-its-versions', 'k-th-node-above', 'cut-copy-and-paste-with-every-version'],
}
