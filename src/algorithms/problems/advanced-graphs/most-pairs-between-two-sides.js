const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const H = (i) => `H${i}`
const D = (i) => `D${i}`
const pairsOf = (k) => (k === 1 ? '1 pair' : `${k} pairs`)
const skillsOf = (helpers, skills) => { const can = upTo(helpers).map(() => []); for (const [h, d] of skills) can[h].push(d); return can }
// Two rows: helpers above, devices below. So no line can run through a point
function cafe(helpers, devices, skills) {
  const wide = Math.max(helpers, devices, 2) - 1, at = (i, k) => (k === 1 ? wide / 2 : (i * wide) / (k - 1))
  return {
    nodes: [...upTo(helpers).map(H), ...upTo(devices).map(D)],
    edges: skills.map(([h, d]) => [h, helpers + d]),
    pos: [...upTo(helpers).map((i) => [at(i, helpers), 0]), ...upTo(devices).map((i) => [at(i, devices), 1.9])],
  }
}
// Points and lines of some pairs [helper, device]
const lines = (helpers, pairs) => pairs.map(([h, d]) => [h, helpers + d])
const points = (helpers, pairs) => pairs.flatMap(([h, d]) => [h, helpers + d])

export default {
  rank: 319,
  title: 'Most pairs between two sides',
  known: ['maximum bipartite matching', 'Hopcroft–Karp algorithm', 'augmenting paths'],
  also: ['Kuhn’s algorithm', 'assign workers to jobs', 'marriage theorem'],
  level: 'hard',
  tags: ['matching', 'graph', 'breadth-first search', 'flow', 'backtracking'],
  topics: ['graphs', 'graph-traversal'],
  about: 'In a repair café every helper can fix some of the broken devices, but only one today. How many devices can be fixed at most?',

  task: [
    'People bring broken devices to a repair café. There are `helpers` helpers and `devices` devices, both numbered from 0. An entry `[h, d]` in `skills` says: helper `h` knows how to repair device `d`.',
    'Each helper has time for one device only, and each device needs only one helper. Who takes what is up to you, as long as the helper knows how to do it.',
    'Return the largest number of devices that can be repaired today.',
  ],
  call: {
    name: 'mostRepairs',
    takes: {
      helpers: { type: 'int', label: 'Helpers', min: 1, max: 10000, most: 6 },
      devices: { type: 'int', label: 'Devices', min: 1, max: 10000, most: 6 },
      skills: { type: 'int[][]', label: 'Skills (helper, device)', min: 0, max: 9999, least: 0, upTo: 30000, most: 12 },
    },
    gives: 'int',
    valid({ helpers, devices, skills }) {
      if (skills.some((s) => s.length !== 2)) return 'Each skill needs a helper and a device, such as [0, 3].'
      const h = skills.find(([x]) => x >= helpers), d = skills.find(([, y]) => y >= devices)
      if (h) return `There is no helper ${h[0]}. The last one is ${helpers - 1}.`
      if (d) return `There is no device ${d[1]}. The last one is ${devices - 1}.`
      if (new Set(skills.map(([x, y]) => x * 65536 + y)).size < skills.length) return 'Each skill may be in the list once.'
    },
  },
  examples: [
    { in: { helpers: 5, devices: 5, skills: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 0], [3, 0], [4, 2], [4, 3], [4, 4]] }, out: 4, why: 'For example 0 repairs 1, 1 repairs 2, 2 repairs 0 and 4 repairs 3. All five is impossible: helpers 0 to 3 know only devices 0, 1 and 2.' },
    { in: { helpers: 3, devices: 2, skills: [[0, 1], [1, 1], [2, 1]] }, out: 1, why: 'All three know the same device, and one is enough for it.' },
    { in: { helpers: 3, devices: 4, skills: [[0, 3], [0, 0], [1, 3], [2, 0], [2, 2]] }, out: 3, why: 'Helper 1 has to take device 3, so helper 0 takes device 0 and helper 2 takes device 2.' },
  ],
  limits: [
    { is: '1 to 10,000 helpers and as many devices', so: 'Trying every way to share out the devices is out of the question, even for 30 helpers.' },
    { is: '0 to 30,000 skills, each only once', so: 'One search through all skills for each helper is 300 million steps at worst. A few searches for all helpers together need far less.' },
  ],
  hints: [
    'Helper 0 has taken a device that helper 1 needs, because it is the only one helper 1 knows. What could helper 0 do?',
    'Follow this idea: the one who gives way takes another device, which may be taken too, so the next one gives way. When does such a chain end well?',
    'Suppose there is no such chain any more. Could another arrangement still be better?',
  ],
  asks: {
    views: { cafe: { type: 'graph', label: 'helpers above, devices below, lines are skills' } },
    *steps({ helpers, devices, skills }) {
      const p = cafe(helpers, devices, skills)
      const draw = (say, tone = {}, paths = {}) => ({ say, cafe: { ...p, tone: Object.fromEntries(Object.entries(tone).map(([k, xs]) => [k, xs.map((x) => p.nodes.indexOf(x))])), paths: Object.fromEntries(Object.entries(paths).map(([k, xs]) => [k, lines(helpers, xs)])) } })
      yield draw('Five helpers, H0 to H4, and five broken devices, D0 to D4. A line means: this helper knows how to repair this device.')
      yield draw('Wanted is the largest number of pairs, one helper with one device. Nobody may be in two pairs.')
      yield draw('Say H0 takes D0 and H1 takes D1. Then nothing is left for H2 and H3, who only know D0. With H4 and D2 that makes 3.', { good: ['H0', 'D0', 'H1', 'D1', 'H4', 'D2'], bad: ['H2', 'H3'] }, { good: [[0, 0], [1, 1], [4, 2]] })
      yield draw('It gets better if some move on: H0 to D1, H1 to D2 and H4 to D3. Now D0 is free for H2.', { good: ['H0', 'D1', 'H1', 'D2', 'H4', 'D3'], now: ['H2', 'D0'] }, { good: [[0, 1], [1, 2], [4, 3]], now: [[2, 0]] })
      yield draw('That makes 4 pairs. Only H3 is without a device.', { good: ['H0', 'D1', 'H1', 'D2', 'H2', 'D0', 'H4', 'D3'], bad: ['H3'] }, { good: [[0, 1], [1, 2], [2, 0], [4, 3]] })
      yield draw('5 is impossible: H0, H1, H2 and H3 know nothing but D0, D1 and D2. Of these four, one has to go away empty.', { now: ['H0', 'H1', 'H2', 'H3'], pair: ['D0', 'D1', 'D2'] }, { now: skills.filter(([h]) => h < 4) })
      yield draw('So the answer is 4.', { good: ['H0', 'D1', 'H1', 'D2', 'H2', 'D0', 'H4', 'D3'] }, { good: [[0, 1], [1, 2], [2, 0], [4, 3]] })
    },
  },
  hidden: [
    { name: 'Nobody knows anything', in: { helpers: 2, devices: 3, skills: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One helper, one device', in: { helpers: 1, devices: 1, skills: [[0, 0]] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'All know the same two devices', in: { helpers: 4, devices: 4, skills: [[0, 1], [0, 2], [1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [3, 2]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The last one makes all others move', in: { helpers: 6, devices: 6, skills: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 4], [4, 4], [4, 5], [5, 0]] }, breaks: 'Code that lets one owner move, but no further.', catches: ['Gives everybody the first free device', 'Lets one owner move, but no further'] },
    { name: 'A wrong turn before the right one', in: { helpers: 5, devices: 6, skills: [[0, 0], [1, 1], [2, 2], [2, 5], [3, 1], [3, 0], [3, 2], [4, 2]] }, breaks: 'Code that gives everybody the first free device.', catches: ['Gives everybody the first free device'] },
    { name: 'A device has changed its owner', in: { helpers: 3, devices: 4, skills: [[0, 0], [0, 1], [0, 3], [1, 0], [2, 0]] }, breaks: 'Code that counts who can be used at all and takes the smaller side.', catches: ['Gives everybody the first free device', 'Counts who can be used at all and takes the smaller side'] },
    { name: 'More helpers than devices', in: { helpers: 6, devices: 3, skills: [[0, 0], [1, 0], [2, 1], [3, 0], [3, 1], [4, 2], [5, 2], [5, 1]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two separate groups', in: { helpers: 5, devices: 5, skills: [[0, 0], [0, 1], [1, 0], [2, 3], [2, 4], [3, 3], [4, 4], [4, 3]] }, breaks: 'Code that gives everybody the first free device.', catches: ['Gives everybody the first free device'] },
    { name: 'A chain in the other direction', in: { helpers: 5, devices: 5, skills: [[4, 4], [4, 3], [3, 3], [3, 2], [2, 2], [2, 1], [1, 4], [0, 1], [0, 0]] }, breaks: 'Code that begins with those who know the fewest devices.', catches: ['Gives everybody the first free device', 'Lets one owner move, but no further', 'Begins with those who know the fewest devices'] },
    { name: 'Whoever knows few is not first', in: { helpers: 4, devices: 6, skills: [[2, 2], [1, 3], [3, 2], [0, 2], [0, 1], [2, 0], [3, 0], [1, 4]] }, breaks: 'Code that lets those with the fewest devices take theirs first.', catches: ['Gives everybody the first free device', 'Begins with those who know the fewest devices'] },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Ways that are right but too slow. “Try every choice, one helper after the other” does not get through here.', catches: ['try-every-choice', 'Gives everybody the first free device', 'Lets one owner move, but no further', 'Counts who can be used at all and takes the smaller side', 'Begins with those who know the fewest devices'], near: ['move-others-along-a-chain: java'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every choice, one helper after the other” does not get through here.', catches: ['try-every-choice', 'Gives everybody the first free device', 'Lets one owner move, but no further'] },
  ],
  random(r, n) {
    const helpers = n || r.int(1, 6), devices = n || r.int(1, 6), most = n ? 3 * n : Math.min(12, helpers * devices), used = new Map()
    const add = (h, d) => used.set(h * devices + d, [h, d])
    for (let tries = n ? most : r.int(1, most); tries > 0; tries--) add(r.int(0, helpers - 1), r.chance(0.3) ? r.int(0, Math.floor(devices / 3)) : r.int(0, devices - 1))
    while (n && used.size < most) add(r.int(0, helpers - 1), r.int(0, devices - 1))
    return { helpers, devices, skills: r.shuffle([...used.values()]) }
  },
  // First half: a long chain that ends nowhere, and many who try it. Second half: chains of every length that end well
  worst(n) {
    const skills = [], k = Math.max(1, n >> 2)
    for (let i = 0; i < k; i++) { skills.push([i, i]); if (i + 1 < k) skills.push([i, i + 1]) }
    for (let i = k; i < 2 * k; i++) skills.push([i, 0])
    for (let at = 2 * k, long = 1; at + long < n; at += long + 1, long++) {
      for (let i = 0; i < long; i++) skills.push([at + i, at + i], [at + i, at + i + 1])
      skills.push([at + long, at])
    }
    return { helpers: n, devices: n, skills }
  },

  approaches: [
    {
      id: 'try-every-choice',
      name: 'Try every choice, one helper after the other',
      time: 'O(n · 2ᵐ)', space: 'O(n + m)',
      cost: 'Each of the m skills is used or not used. In the worst case all these possibilities are walked through, for n helpers each.',
      idea: [
        'Ask the helpers in turn. Helper 0 tries each device it knows, and also the possibility of taking none. For each choice, all choices of helper 1 follow, and so on. `best` is the largest number of pairs seen so far.',
        'Much can be skipped. If even a device for **every** helper still to come would not give more than `best`, go back at once.',
      ],
      right: 'Every way to form pairs corresponds to one row of choices, and all rows are tried. What is skipped cannot be larger than `best`, because each helper adds one pair at most.',
      use: 'For up to about fifteen helpers. It is quickly changed when the pairs do not all count the same, for example when some repairs are more important.',
      views: { cafe: { type: 'graph', label: 'the pairs of this attempt' } },
      *steps({ helpers, devices, skills }) {
        const p = cafe(helpers, devices, skills), can = skillsOf(helpers, skills), pairs = []
        let best = 0, record = []
        const draw = (at, say, tone = {}, now = [], good = pairs) => ({ at, say, vars: { pairs: pairs.length, best }, cafe: { ...p, tone: { good: points(helpers, good), ...tone }, paths: { good: lines(helpers, good), now: lines(helpers, now) } } })
        yield draw('begin', 'Wanted is the largest number of pairs. Ask the helpers in turn, and try every device each of them knows. `best` is the best number so far.')
        const choose = function* (h, before = '') {
          if (h === helpers) return
          if (pairs.length + helpers - h <= best) {
            yield draw(before ? ['leave', 'skip'] : 'skip', `${before}${pairsOf(pairs.length)[0].toUpperCase()}${pairsOf(pairs.length).slice(1)} so far. Even a device for ${helpers - h === 1 ? `${H(h)}` : helpers - h === 2 ? `both ${H(h)} and ${H(h + 1)}` : `each of ${H(h)} to ${H(helpers - 1)}`} would give no more than ${pairs.length + helpers - h}. So skip this and go back.`, { gone: upTo(helpers - h).map((i) => h + i) })
            return
          }
          for (const d of can[h]) {
            if (pairs.some((q) => q[1] === d)) continue
            pairs.push([h, d])
            const more = pairs.length > best
            if (more) { best = pairs.length; record = [...pairs] }
            yield draw(more ? ['take', 'best'] : 'take', `${H(h)} takes ${D(d)}. ${more ? `That makes ${pairsOf(best)}, more than ever before, so \`best\` is ${best}.` : h === helpers - 1 ? `That makes ${pairsOf(pairs.length)}, not better than \`best\`.` : `Now ask ${H(h + 1)}.`}`, { now: [h, helpers + d] }, [[h, d]])
            yield* choose(h + 1)
            pairs.pop()
          }
          const free = can[h].some((d) => !pairs.some((q) => q[1] === d))
          const told = free || pairs.length + helpers - h - 1 > best
          if (told) yield draw('leave', free ? `${H(h)} has tried all it can. Now see what happens if it takes nothing.` : can[h].length ? `${H(h)} knows only ${list(can[h].map(D))}, and ${can[h].length === 1 ? 'that is' : 'they are'} taken. It takes nothing.` : `${H(h)} knows no device. It takes nothing.`, { now: [h] })
          yield* choose(h + 1, told ? '' : `${H(h)} finds nothing free and takes nothing. `)
        }
        yield* choose(0)
        yield draw('end', `Every choice was tried, or could not be better. The answer is ${best}${best ? ', for example with these pairs' : ''}.`, {}, [], record)
        return best
      },
      code: {
        python: `
def most_repairs(helpers, devices, skills):
    can = [[] for _ in range(helpers)]
    for helper, device in skills:
        can[helper].append(device)
    taken = [False] * devices
    best = 0

    def choose(helper, pairs):
        nonlocal best
        best = max(best, pairs)                #@ best
        if pairs + helpers - helper <= best:   #@ skip
            return                             #@ skip
        for device in can[helper]:
            if not taken[device]:
                taken[device] = True           #@ take
                choose(helper + 1, pairs + 1)  #@ take
                taken[device] = False
        choose(helper + 1, pairs)              #@ leave

    choose(0, 0)                               #@ begin
    return best                                #@ end
`,
        js: `
function mostRepairs(helpers, devices, skills) {
  const can = Array.from({ length: helpers }, () => []);
  for (const [helper, device] of skills) can[helper].push(device);
  const taken = Array(devices).fill(false);
  let best = 0;

  function choose(helper, pairs) {
    best = Math.max(best, pairs);              //@ best
    if (pairs + helpers - helper <= best) return;   //@ skip
    for (const device of can[helper]) {
      if (taken[device]) continue;
      taken[device] = true;                    //@ take
      choose(helper + 1, pairs + 1);           //@ take
      taken[device] = false;
    }
    choose(helper + 1, pairs);                 //@ leave
  }

  choose(0, 0);                                //@ begin
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> can;
  static boolean[] taken;
  static int best;

  static void choose(int helper, int pairs) {
    best = Math.max(best, pairs);              //@ best
    if (pairs + can.size() - helper <= best) return;   //@ skip
    for (int device : can.get(helper)) {
      if (taken[device]) continue;
      taken[device] = true;                    //@ take
      choose(helper + 1, pairs + 1);           //@ take
      taken[device] = false;
    }
    choose(helper + 1, pairs);                 //@ leave
  }

  static int mostRepairs(int helpers, int devices, int[][] skills) {
    can = new ArrayList<>();
    for (int i = 0; i < helpers; i++) can.add(new ArrayList<>());
    for (int[] skill : skills) can.get(skill[0]).add(skill[1]);
    taken = new boolean[devices];
    best = 0;

    choose(0, 0);                              //@ begin
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Cafe {
  vector<vector<int>> can;
  vector<bool> taken;
  int best = 0;

  void choose(int helper, int pairs) {
    int helpers = can.size();
    best = max(best, pairs);                   //@ best
    if (pairs + helpers - helper <= best) return;   //@ skip
    for (int device : can[helper]) {
      if (taken[device]) continue;
      taken[device] = true;                    //@ take
      choose(helper + 1, pairs + 1);           //@ take
      taken[device] = false;
    }
    choose(helper + 1, pairs);                 //@ leave
  }
};

int mostRepairs(int helpers, int devices, const vector<vector<int>>& skills) {
  Cafe cafe;
  cafe.can.resize(helpers);
  cafe.taken.assign(devices, false);
  for (const auto& skill : skills) cafe.can[skill[0]].push_back(skill[1]);

  cafe.choose(0, 0);                           //@ begin
  return cafe.best;                            //@ end
}
`,
      },
    },
    {
      id: 'move-others-along-a-chain',
      name: 'Let others move on along a chain',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'One search for each of the n helpers. In a search every helper stands in the line at most once, so each of the m skills is looked at once at most.',
      idea: [
        'Give the helpers a device one after the other. If all devices a helper knows are taken, that is not the end: perhaps the one who has it can **move on** to another device, and make room.',
        'Search for this step by step. The new helper stands in a line. Take the first in line and look at its devices. If one is taken, its owner joins the line, because the owner would have to move. If one is free, the chain is complete.',
        '`wants` remembers for each device who would like to have it in this search. With it, go back from the free device to the new helper, and let everybody on the way take what they want. That is one pair more, and nobody loses out.',
      ],
      right: 'A chain ends with a free device and begins with a helper without one, so it always adds exactly one pair. The other direction holds too: put any better arrangement on top of the present one, and among the lines that differ there is such a chain. So if there is none, no arrangement is better. And a helper who finds no chain once will not find one later.',
      use: 'The usual choice for up to a few thousand on each side: short to write and easy to get right.',
      views: { cafe: { type: 'graph', label: 'pairs, and the search of the new helper' }, line: { type: 'queue', label: 'helpers who would have to move' } },
      *steps({ helpers, devices, skills }) {
        const p = cafe(helpers, devices, skills), can = skillsOf(helpers, skills), ownerOf = Array(devices).fill(-1), deviceOf = Array(helpers).fill(-1), given = []
        let pairs = 0
        const have = () => upTo(helpers).filter((h) => deviceOf[h] >= 0).map((h) => [h, deviceOf[h]])
        const draw = (at, say, line = [], tone = {}, now = [], good = have()) => ({ at, say, vars: { pairs }, cafe: { ...p, tone: { gone: given, good: points(helpers, good), pair: line, ...tone }, paths: { good: lines(helpers, good), now: lines(helpers, now) } }, line: { cells: line.map(H) } })
        yield draw('begin', 'Wanted is the largest number of pairs. Give each helper a device in turn, and if it is taken, ask whether its owner can move on.')
        for (const start of upTo(helpers)) {
          const line = [start], wants = Array(devices).fill(-1)
          let free = -1
          if (!can[start].length) {
            given.push(start)
            yield draw('begin', `${H(start)} knows no device at all and goes away empty.`)
            continue
          }
          for (let k = 0; k < line.length && free < 0; k++) {
            const h = line[k], asked = [], known = []
            for (const d of can[h]) {
              if (wants[d] >= 0) { if (d !== deviceOf[h]) known.push(d); continue }
              wants[d] = h
              if (ownerOf[d] < 0) { free = d; break }
              asked.push(d)
              line.push(ownerOf[d])
            }
            const who = k === 0 ? `${H(h)} is new and has no device.` : `${H(h)} would have to give up ${D(deviceOf[h])}.`
            const taken = asked.map((d) => `${D(d)}, but ${H(ownerOf[d])} has it`)
            if (free >= 0) {
              yield draw('look', `${who} ${asked.length ? `${list(asked.map(D))} ${asked.length === 1 ? 'is' : 'are'} taken, but it also knows ${D(free)}, and that is free.` : `It knows ${D(free)}, and that is still free.`}`, line.slice(k + 1), { now: [h, helpers + free] }, [...asked.map((d) => [h, d]), [h, free]])
            } else yield draw(asked.length ? ['look', 'ask'] : 'look', `${who} ${asked.length ? `It knows ${list(taken)}. So ask ${list(asked.map((d) => H(ownerOf[d])))} next.` : known.length ? `It also knows ${list(known.map(D))}, but that was asked for before in this search. A dead end.` : 'It knows nothing else. A dead end.'}`, line.slice(k + 1), { now: [h] }, asked.map((d) => [h, d]))
          }
          if (free < 0) {
            given.push(start)
            yield draw('begin', `Nobody in the line can move to a free device. So ${H(start)} goes away empty, and it will not get one later either.`)
            continue
          }
          const chain = []
          for (let d = free; d >= 0;) { const h = wants[d], before = deviceOf[h]; chain.unshift([h, d]); deviceOf[h] = d; ownerOf[d] = h; d = before }
          pairs++
          yield draw('move', `${chain.length === 1 ? `${H(start)} takes ${D(free)}.` : `Everybody in the chain takes what they want: ${list(chain.map(([h, d]) => `${H(h)} – ${D(d)}`))}.`} That makes ${pairsOf(pairs)}.`, [], { now: points(helpers, chain) }, chain)
        }
        yield draw('end', `All helpers had their turn. The answer is ${pairs}.`)
        return pairs
      },
      code: {
        python: `
def most_repairs(helpers, devices, skills):
    can = [[] for _ in range(helpers)]
    for helper, device in skills:
        can[helper].append(device)

    owner_of = [-1] * devices
    device_of = [-1] * helpers
    pairs = 0
    for start in range(helpers):               #@ begin
        wants = {}
        line = [start]
        free = -1
        for helper in line:                    #@ look
            for device in can[helper]:         #@ look
                if device in wants:
                    continue
                wants[device] = helper
                if owner_of[device] < 0:       #@ look
                    free = device
                    break
                line.append(owner_of[device])  #@ ask
            if free >= 0:
                break

        if free >= 0:
            pairs += 1
        while free >= 0:                       #@ move
            helper = wants[free]
            owner_of[free] = helper            #@ move
            device_of[helper], free = free, device_of[helper]   #@ move
    return pairs                               #@ end
`,
        js: `
function mostRepairs(helpers, devices, skills) {
  const can = Array.from({ length: helpers }, () => []);
  for (const [helper, device] of skills) can[helper].push(device);

  const ownerOf = Array(devices).fill(-1);
  const deviceOf = Array(helpers).fill(-1);
  let pairs = 0;
  for (let start = 0; start < helpers; start++) {   //@ begin
    const wants = new Map();
    const line = [start];
    let free = -1;
    for (const helper of line) {               //@ look
      for (const device of can[helper]) {      //@ look
        if (wants.has(device)) continue;
        wants.set(device, helper);
        if (ownerOf[device] < 0) {             //@ look
          free = device;
          break;
        }
        line.push(ownerOf[device]);            //@ ask
      }
      if (free >= 0) break;
    }

    if (free >= 0) pairs++;
    while (free >= 0) {                        //@ move
      const helper = wants.get(free);
      ownerOf[free] = helper;                  //@ move
      [deviceOf[helper], free] = [free, deviceOf[helper]];   //@ move
    }
  }
  return pairs;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostRepairs(int helpers, int devices, int[][] skills) {
    List<List<Integer>> can = new ArrayList<>();
    for (int i = 0; i < helpers; i++) can.add(new ArrayList<>());
    for (int[] skill : skills) can.get(skill[0]).add(skill[1]);

    int[] ownerOf = new int[devices], deviceOf = new int[helpers];
    Arrays.fill(ownerOf, -1);
    Arrays.fill(deviceOf, -1);
    int pairs = 0;
    for (int start = 0; start < helpers; start++) {   //@ begin
      Map<Integer, Integer> wants = new HashMap<>();
      Deque<Integer> line = new ArrayDeque<>(List.of(start));
      int free = -1;
      while (!line.isEmpty() && free < 0) {
        int helper = line.poll();              //@ look
        for (int device : can.get(helper)) {   //@ look
          if (wants.containsKey(device)) continue;
          wants.put(device, helper);
          if (ownerOf[device] < 0) {           //@ look
            free = device;
            break;
          }
          line.add(ownerOf[device]);           //@ ask
        }
      }

      if (free >= 0) pairs++;
      while (free >= 0) {                      //@ move
        int helper = wants.get(free), before = deviceOf[helper];
        ownerOf[free] = helper;                //@ move
        deviceOf[helper] = free;               //@ move
        free = before;
      }
    }
    return pairs;                              //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

int mostRepairs(int helpers, int devices, const vector<vector<int>>& skills) {
  vector<vector<int>> can(helpers);
  for (const auto& skill : skills) can[skill[0]].push_back(skill[1]);

  vector<int> ownerOf(devices, -1), deviceOf(helpers, -1);
  int pairs = 0;
  for (int start = 0; start < helpers; start++) {   //@ begin
    vector<int> wants(devices, -1);
    queue<int> line;
    line.push(start);
    int free = -1;
    while (!line.empty() && free < 0) {
      int helper = line.front();               //@ look
      line.pop();
      for (int device : can[helper]) {         //@ look
        if (wants[device] >= 0) continue;
        wants[device] = helper;
        if (ownerOf[device] < 0) {             //@ look
          free = device;
          break;
        }
        line.push(ownerOf[device]);            //@ ask
      }
    }

    if (free >= 0) pairs++;
    while (free >= 0) {                        //@ move
      int helper = wants[free], before = deviceOf[helper];
      ownerOf[free] = helper;                  //@ move
      deviceOf[helper] = free;                 //@ move
      free = before;
    }
  }
  return pairs;                                //@ end
}
`,
      },
    },
    {
      id: 'all-short-chains-at-once',
      name: 'Use all short chains in the same round',
      time: 'O(m · √n)', space: 'O(n + m)',
      cost: 'A round looks at each of the m skills a few times. After √n rounds the chains are longer than √n, and there is only room for √n of them, so there are never more than about 2 · √n rounds.',
      idea: [
        'Searching anew for every helper repeats much work. So look for chains for **all** helpers without a device at the same time.',
        'First give everybody a `level`. Helpers without a device have 0. Who owns a device that a helper of level 0 knows gets 1, and so on. Stop at the first level where somebody knows a free device: the shortest chains end there.',
        'Then follow the chains, but only from a level to the next one. Every chain that ends at a free device is used right away. Each helper remembers with `turn` which devices it has tried, so nobody asks for the same one twice in a round. Then begin the next round with new levels.',
      ],
      right: 'Each chain is used on the pairs as they are at this moment, so every one adds a pair. When no level reaches a free device, there is no chain left, and then no arrangement is better. After a round all chains of this length are used up, and those of the next round are longer.',
      use: 'For tens of thousands on each side. With small numbers it is hardly faster than one search for each helper, but clearly longer to write.',
      views: { cafe: { type: 'graph', label: 'the number: level of a helper in this round' }, path: { type: 'stack', label: 'the chain that is being followed' } },
      *steps({ helpers, devices, skills }) {
        const p = cafe(helpers, devices, skills), can = skillsOf(helpers, skills), ownerOf = Array(devices).fill(-1), deviceOf = Array(helpers).fill(-1)
        let pairs = 0, round = 0, level = []
        const have = () => upTo(helpers).filter((h) => deviceOf[h] >= 0).map((h) => [h, deviceOf[h]])
        const draw = (at, say, tone = {}, now = [], path = [], good = have()) => ({ at, say, vars: { round, pairs }, cafe: { ...p, notes: Object.fromEntries(level.map((l, h) => [h, l < 0 ? '' : l])), tone: { good: points(helpers, good), ...tone }, paths: { good: lines(helpers, good), now: lines(helpers, now) } }, path: { cells: path } })
        yield draw('begin', 'Wanted is the largest number of pairs. A chain, in which one owner after the other moves on, adds a pair. In each round look for the shortest chains of all.')
        for (;;) {
          round++
          level = deviceOf.map((d) => (d < 0 ? 0 : -1))
          let ring = upTo(helpers).filter((h) => level[h] === 0), last = 0
          const looked = []
          while (ring.length && !ring.some((h) => can[h].some((d) => ownerOf[d] < 0))) {
            const next = []
            last++
            for (const h of ring) for (const d of can[h]) if (level[ownerOf[d]] < 0) { level[ownerOf[d]] = last; next.push(ownerOf[d]); looked.push([h, d]) }
            ring = next
          }
          if (!ring.length) {
            const none = upTo(helpers).filter((h) => deviceOf[h] < 0)
            yield draw(['level', 'end'], none.length ? `Round ${round}: give levels again, from ${list(none.map(H))} on. No level reaches a free device any more, so there is no chain. The answer is ${pairs}.` : `Every helper has a device, so nobody is left to look for one. The answer is ${pairs}.`, { now: none }, looked)
            return pairs
          }
          const ready = ring.filter((h) => can[h].some((d) => ownerOf[d] < 0))
          yield draw(last === 0 ? 'level' : ['level', 'further'], last === 0 ? `Round ${round}: ${pairs ? 'the helpers without a device' : 'nobody has a device yet, so all'} get level 0. ${ready.length === ring.length && ready.length > 2 ? 'All of them know' : `${list(ready.map(H))} ${ready.length === 1 ? 'knows' : 'know'}`} a free device, so the shortest chains end right here.` : `Round ${round}: ${list(upTo(helpers).filter((h) => level[h] === 0).map(H))} ${level.filter((l) => l === 0).length === 1 ? 'has' : 'have'} level 0. Go from owner to owner, until level ${last}: there ${list(ready.map(H))} ${ready.length === 1 ? 'knows' : 'know'} a free device.`, { now: ready }, looked)
          const turn = Array(helpers).fill(0)
          for (const start of upTo(helpers).filter((h) => level[h] === 0)) {
            const path = [start]
            let done = false
            while (path.length && !done) {
              const h = path.at(-1)
              if (turn[h] === can[h].length) { path.pop(); continue }
              const d = can[h][turn[h]++], owner = ownerOf[d]
              if (owner < 0) {
                const chain = path.map((x) => [x, can[x][turn[x] - 1]])
                for (const [x, y] of chain) { ownerOf[y] = x; deviceOf[x] = y }
                pairs++
                done = true
                yield draw('use', chain.length === 1 ? `${H(start)} takes ${D(d)}, which is free.${pairs === 1 ? ' That is a chain with a single line.' : ''}` : `From ${H(start)} on, each one asks a helper of the next level: ${list(path.map(H))}. ${D(d)} is free, so all move: ${list(chain.map(([x, y]) => `${H(x)} – ${D(y)}`))}.`, { now: points(helpers, chain) }, chain, path.map(H))
              } else if (level[owner] === level[h] + 1) path.push(owner)
            }
            if (!done) yield draw('fail', can[start].length ? last === 0 ? `${H(start)} comes too late: all it knows was taken a moment ago, in this same round. It has to wait for the next one.` : `${H(start)} finds no owner of the next level who can still help. It has to wait for the next round.` : `${H(start)} knows no device at all.`, { bad: [start] })
          }
        }
      },
      code: {
        python: `
def most_repairs(helpers, devices, skills):
    can = [[] for _ in range(helpers)]
    for helper, device in skills:
        can[helper].append(device)
    owner_of, device_of = [-1] * devices, [-1] * helpers
    pairs = 0
    while True:                                #@ begin
        level = [0 if device < 0 else -1 for device in device_of]   #@ level
        starts = ring = [h for h in range(helpers) if level[h] == 0]
        while ring and not any(owner_of[d] < 0 for h in ring for d in can[h]):
            wider = []
            for helper in ring:
                for device in can[helper]:
                    owner = owner_of[device]
                    if level[owner] < 0:
                        level[owner] = level[helper] + 1   #@ further
                        wider.append(owner)
            ring = wider
        if not ring:                           #@ end
            return pairs                       #@ end

        turn = [0] * helpers
        for start in starts:
            path = [start]
            while path:
                helper = path[-1]
                if turn[helper] == len(can[helper]):   #@ fail
                    path.pop()                 #@ fail
                    continue
                owner = owner_of[can[helper][turn[helper]]]
                turn[helper] += 1
                if owner < 0:
                    for one in path:           #@ use
                        device_of[one] = can[one][turn[one] - 1]   #@ use
                        owner_of[device_of[one]] = one   #@ use
                    pairs += 1
                    break
                if level[owner] == level[helper] + 1:
                    path.append(owner)
`,
        js: `
function mostRepairs(helpers, devices, skills) {
  const can = Array.from({ length: helpers }, () => []);
  for (const [helper, device] of skills) can[helper].push(device);
  const ownerOf = Array(devices).fill(-1), deviceOf = Array(helpers).fill(-1);
  const knowsFree = (helper) => can[helper].some((device) => ownerOf[device] < 0);
  let pairs = 0;
  while (true) {                               //@ begin
    const level = deviceOf.map((device) => (device < 0 ? 0 : -1));   //@ level
    const starts = [...level.keys()].filter((helper) => level[helper] === 0);
    let ring = starts;
    while (ring.length > 0 && !ring.some(knowsFree)) {
      const wider = [];
      for (const helper of ring) {
        for (const device of can[helper]) {
          const owner = ownerOf[device];
          if (level[owner] >= 0) continue;
          level[owner] = level[helper] + 1;    //@ further
          wider.push(owner);
        }
      }
      ring = wider;
    }
    if (ring.length === 0) return pairs;       //@ end

    const turn = Array(helpers).fill(0);
    for (const start of starts) {
      const path = [start];
      while (path.length > 0) {
        const helper = path.at(-1);
        if (turn[helper] === can[helper].length) {   //@ fail
          path.pop();                          //@ fail
          continue;
        }
        const owner = ownerOf[can[helper][turn[helper]++]];
        if (owner < 0) {
          for (const one of path) {            //@ use
            deviceOf[one] = can[one][turn[one] - 1];   //@ use
            ownerOf[deviceOf[one]] = one;      //@ use
          }
          pairs++;
          break;
        }
        if (level[owner] === level[helper] + 1) path.push(owner);
      }
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostRepairs(int helpers, int devices, int[][] skills) {
    List<List<Integer>> can = new ArrayList<>();
    for (int i = 0; i < helpers; i++) can.add(new ArrayList<>());
    for (int[] skill : skills) can.get(skill[0]).add(skill[1]);
    int[] ownerOf = new int[devices], deviceOf = new int[helpers];
    Arrays.fill(ownerOf, -1);
    Arrays.fill(deviceOf, -1);
    int pairs = 0;
    while (true) {                             //@ begin
      int[] level = new int[helpers];
      List<Integer> starts = new ArrayList<>();
      for (int helper = 0; helper < helpers; helper++) {
        level[helper] = deviceOf[helper] < 0 ? 0 : -1;   //@ level
        if (level[helper] == 0) starts.add(helper);
      }
      List<Integer> ring = starts;
      while (!ring.isEmpty()) {
        boolean ready = false;
        List<Integer> wider = new ArrayList<>();
        for (int helper : ring) {
          for (int device : can.get(helper)) if (ownerOf[device] < 0) ready = true;
        }
        if (ready) break;
        for (int helper : ring) {
          for (int device : can.get(helper)) {
            int owner = ownerOf[device];
            if (level[owner] >= 0) continue;
            level[owner] = level[helper] + 1;  //@ further
            wider.add(owner);
          }
        }
        ring = wider;
      }
      if (ring.isEmpty()) return pairs;        //@ end

      int[] turn = new int[helpers], path = new int[helpers];
      for (int start : starts) {
        int length = 1;
        path[0] = start;
        while (length > 0) {
          int helper = path[length - 1];
          if (turn[helper] == can.get(helper).size()) {   //@ fail
            length--;                          //@ fail
            continue;
          }
          int owner = ownerOf[can.get(helper).get(turn[helper]++)];
          if (owner < 0) {
            for (int i = 0; i < length; i++) { //@ use
              int one = path[i];
              deviceOf[one] = can.get(one).get(turn[one] - 1);   //@ use
              ownerOf[deviceOf[one]] = one;    //@ use
            }
            pairs++;
            break;
          }
          if (level[owner] == level[helper] + 1) path[length++] = owner;
        }
      }
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostRepairs(int helpers, int devices, const vector<vector<int>>& skills) {
  vector<vector<int>> can(helpers);
  for (const auto& skill : skills) can[skill[0]].push_back(skill[1]);
  vector<int> ownerOf(devices, -1), deviceOf(helpers, -1);
  int pairs = 0;
  while (true) {                               //@ begin
    vector<int> level(helpers), starts;
    for (int helper = 0; helper < helpers; helper++) {
      level[helper] = deviceOf[helper] < 0 ? 0 : -1;   //@ level
      if (level[helper] == 0) starts.push_back(helper);
    }
    vector<int> ring = starts;
    while (!ring.empty()) {
      bool ready = false;
      for (int helper : ring) {
        for (int device : can[helper]) if (ownerOf[device] < 0) ready = true;
      }
      if (ready) break;
      vector<int> wider;
      for (int helper : ring) {
        for (int device : can[helper]) {
          int owner = ownerOf[device];
          if (level[owner] >= 0) continue;
          level[owner] = level[helper] + 1;    //@ further
          wider.push_back(owner);
        }
      }
      ring = wider;
    }
    if (ring.empty()) return pairs;            //@ end

    vector<size_t> turn(helpers, 0);
    for (int start : starts) {
      vector<int> path{start};
      while (!path.empty()) {
        int helper = path.back();
        if (turn[helper] == can[helper].size()) {   //@ fail
          path.pop_back();                     //@ fail
          continue;
        }
        int owner = ownerOf[can[helper][turn[helper]++]];
        if (owner < 0) {
          for (int one : path) {               //@ use
            deviceOf[one] = can[one][turn[one] - 1];   //@ use
            ownerOf[deviceOf[one]] = one;      //@ use
          }
          pairs++;
          break;
        }
        if (level[owner] == level[helper] + 1) path.push_back(owner);
      }
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives everybody the first free device',
      js: `
function mostRepairs(helpers, devices, skills) {
  const can = Array.from({ length: helpers }, () => []), taken = new Set();
  for (const [h, d] of skills) can[h].push(d);
  for (const own of can) { const d = own.find((x) => !taken.has(x)); if (d !== undefined) taken.add(d); }
  return taken.size;
}
`,
    },
    {
      name: 'Lets one owner move, but no further',
      js: `
function mostRepairs(helpers, devices, skills) {
  const can = Array.from({ length: helpers }, () => []), owner = new Map();
  for (const [h, d] of skills) can[h].push(d);
  for (let h = 0; h < helpers; h++) {
    const free = can[h].find((d) => !owner.has(d));
    if (free !== undefined) { owner.set(free, h); continue; }
    for (const d of can[h]) {
      const o = owner.get(d), other = can[o].find((x) => !owner.has(x));
      if (other !== undefined) { owner.set(other, o); owner.set(d, h); break; }
    }
  }
  return owner.size;
}
`,
    },
    {
      name: 'Counts who can be used at all and takes the smaller side',
      js: `
function mostRepairs(helpers, devices, skills) {
  return Math.min(new Set(skills.map((s) => s[0])).size, new Set(skills.map((s) => s[1])).size);
}
`,
    },
    {
      name: 'Begins with those who know the fewest devices',
      js: `
function mostRepairs(helpers, devices, skills) {
  const can = Array.from({ length: helpers }, () => []), taken = new Set();
  for (const [h, d] of skills) can[h].push(d);
  can.sort((a, b) => a.length - b.length);
  for (const own of can) { const d = own.find((x) => !taken.has(x)); if (d !== undefined) taken.add(d); }
  return taken.size;
}
`,
    },
  ],
  mistakes: [
    { title: 'Never taking a pair back', text: 'If a pair is final once it is formed, an early helper blocks the only device of a later one. Which device is best shows only when the others have had their turn.', wrong: 'Gives everybody the first free device', shows: { helpers: 2, devices: 2, skills: [[0, 0], [0, 1], [1, 0]] } },
    { title: 'Asking only the direct owner', text: 'It may be that the owner has no free device, but the owner of the second device has one. Chains can be long, so the question has to be passed on until nobody new comes up.', wrong: 'Lets one owner move, but no further', shows: { helpers: 3, devices: 3, skills: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 0]] } },
    { title: 'Counting instead of pairing', text: 'That many helpers and many devices are usable does not mean that they fit together. Two helpers who only know the same device are in each other’s way, and one who alone knows two devices cannot take both.', wrong: 'Counts who can be used at all and takes the smaller side', shows: { helpers: 3, devices: 3, skills: [[0, 0], [1, 0], [2, 1], [2, 2]] } },
    { title: 'Relying on a clever order', text: 'To begin with those who have the least choice is a good rule and often right, but not always. As soon as several have the same choice, it depends on luck which device they take.', wrong: 'Begins with those who know the fewest devices', shows: { helpers: 3, devices: 3, skills: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 0], [2, 1]] } },
  ],
  questions: [
    { q: 'How can I prove that no better answer exists?', a: 'Take all helpers and devices that can be reached from a helper without a device by such chains. These helpers know nothing but devices from this set, and there are fewer of them than helpers. In the first sample these are helpers 2 and 3 with device 0.' },
    { q: 'What does this have to do with flows?', a: 'Think of a source with a pipe of width 1 to every helper, a pipe of width 1 for every skill, and one from every device to a drain. The largest flow is the largest number of pairs. Moving on along a chain is then nothing but sending something back.' },
    { q: 'What if some pairs are worth more than others?', a: 'Then the largest number is no longer enough, and one asks for the largest sum. For that there are other methods, for example the Hungarian algorithm, which takes about n³ steps.' },
    { q: 'Does it work if everybody can be paired with everybody, without two sides?', a: 'Not in this form. In a circle of three points a chain can come back to a helper who has already given up something. Such networks need an additional trick that pulls these circles together, found by Jack Edmonds in the 1960s.' },
    { q: 'What if a helper has time for three devices?', a: 'Put the helper in the list three times, each time with the same skills. Then everybody has time for one device again. For large numbers the flow is the better picture, as a pipe can just have the width 3.' },
  ],
  related: ['can-the-points-be-split-into-two-camps', 'walk-a-graph-in-rings'],
}
