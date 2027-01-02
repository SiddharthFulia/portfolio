const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const quoted = (s) => (s ? `“${s}”` : 'nothing')
const YES = '✓', NO = '·'
// The plan in its parts: a bead or a point, with its star if it has one
const partsOf = (plan) => plan.match(/[^*]\*?/g) ?? []
const takes = (part, bead) => bead !== undefined && (part[0] === '.' || part[0] === bead)
const tableOf = (chain, parts) => {
  const fits = [upTo(chain.length + 1).map((c) => !c)]
  for (const [r, part] of parts.entries()) {
    const row = []
    for (const c of upTo(chain.length + 1)) row.push(part[1] ? fits[r][c] || (c > 0 && takes(part, chain[c - 1]) && row[c - 1]) : c > 0 && takes(part, chain[c - 1]) && fits[r][c - 1])
    fits.push(row)
  }
  return fits
}
// Which beads each part takes, and the cells of the table that lead there
const readBack = (chain, parts) => {
  const fits = tableOf(chain, parts), got = [], way = [[parts.length, chain.length]]
  let c = chain.length
  for (let r = parts.length; r; r--) {
    const to = c
    if (parts[r - 1][1]) while (!fits[r - 1][c]) way.push([r, --c])
    else c--
    got.unshift(chain.slice(c, to))
    way.push([r - 1, c])
  }
  return { got, way }
}
// A part as it is called in a sentence: the point, the second r*
const called = (parts, r) => {
  const same = upTo(parts.length).filter((k) => parts[k] === parts[r]), what = parts[r] === '.' ? 'point' : parts[r]
  return same.length > 1 ? `the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][same.indexOf(r)] ?? 'next'} ${what}` : parts[r] === '.' ? 'the point' : what
}
const large = (s) => `${s[0] === 't' ? 'T' : s[0]}${s.slice(1)}`
const meaning = (chain, parts) => `${large(spoken(readBack(chain, parts).got.map((p, r) => `${called(parts, r)} is ${quoted(p)}`)))}.`

export default {
  rank: 351,
  title: 'Match with repeated letters',
  known: ['regular expression matching'],
  also: ['regular expression with point and star'],
  level: 'hard',
  sections: ['strings'],
  tags: ['dynamic programming', 'string matching', 'recursion', 'breadth-first search'],
  topics: ['dp-lcs'],
  about: 'In a pattern, a point is any letter, and x* is the letter x any number of times. Does the pattern describe the whole text?',

  task: [
    'A workshop strings beads: r is a red one, g green, b blue, y yellow and w white. A `plan` says what the chain may look like. A letter is one bead of this colour, a point is one bead of any colour. A star behind one of them says that this bead may come any number of times, also not at all.',
    'Return true if the finished `chain` keeps to the plan from the first bead to the last, and false if not. A star never stands for beads of its own, it only says how often the sign before it may be repeated.',
  ],
  call: {
    name: 'chainFits',
    takes: {
      chain: { type: 'string', label: 'Chain', least: 1, upTo: 1000, most: 6, letters: 'rgbyw', lettersSay: 'only the beads r, g, b, y and w' },
      plan: { type: 'string', label: 'Plan', least: 1, upTo: 1000, most: 8, letters: 'rgbyw.*', lettersSay: 'only r, g, b, y, w, the point and the star' },
    },
    gives: 'bool',
    valid: ({ plan }) => (plan[0] === '*' || plan.includes('**') ? 'Plan: in front of a star there has to be a bead or a point.' : undefined),
  },
  examples: [
    { in: { chain: 'rrgb', plan: 'r*.r*b' }, out: true, why: 'Two red beads for the first r*, the green one for the point, no red bead for the second r*, and a blue one at the end.' },
    { in: { chain: 'yyy', plan: 'y*y' }, out: true, why: 'The star may take only two of the yellow beads, so that one is left for the last y.' },
    { in: { chain: 'wgw', plan: 'w*' }, out: false, why: 'The star repeats the white bead. It does not stand for a green one.' },
  ],
  limits: [
    { is: 'The chain has 1 to 1,000 beads, the plan 1 to 1,000 signs', so: 'So there are about a million pairs of a rest of the chain and a rest of the plan.' },
  ],
  hints: [
    'Read a letter and the star behind it as one part of the plan. What are the two things you can do when such a part is next?',
    'After each decision a rest of the chain and a rest of the plan are left. Do you ever get the same two rests in different ways?',
    'If you go through the chain only once: at which places in the plan can you be after the first few beads?',
  ],
  asks: {
    views: { chain: { type: 'row', label: 'chain', index: false }, plan: { type: 'row', label: 'parts of the plan', index: false } },
    *steps({ chain, plan }) {
      const parts = partsOf(plan), draw = (say, a = {}, b = {}) => ({ say, chain: { cells: chain, tone: a }, plan: { cells: parts, tone: b } })
      yield draw('Two red beads, a green one and a blue one. Does this chain keep to the plan?')
      yield draw('A star belongs to the sign before it. So the plan has four parts, and two of them may be repeated.', {}, { pair: [0, 2] })
      yield draw('Here r* is two red beads. It could also be one, or five, or none.', { good: [0, 1] }, { good: [0] })
      yield draw('The point is exactly one bead of any colour. Here it is the green one.', { now: [2] }, { now: [1] })
      yield draw('The second r* is no bead at all. That is allowed.', {}, { gone: [2] })
      yield draw('The last bead is blue, as the plan says. Nothing is left over on either side, so return true.', { good: upTo(4) }, { good: [0, 1, 3], gone: [2] })
    },
  },
  hidden: [
    { name: 'A star for no bead', in: { chain: 'w', plan: 'g*w' }, breaks: 'Code that wants the bead before a star at least once.', catches: ['Lets the star stand for any beads', 'Wants the bead before a star at least once'] },
    { name: 'One star too few', in: { chain: 'yyb', plan: 'y*' }, breaks: 'Code that lets the star stand for any beads.', catches: ['Lets the star stand for any beads', 'Is content when the plan is at its end'] },
    { name: 'The point needs a bead', in: { chain: 'b', plan: 'b.' }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Any chain at all', in: { chain: 'gybw', plan: '.*' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two beads must stay', in: { chain: 'ggg', plan: 'g*gg' }, breaks: 'Code that takes as many beads as possible and never gives one back.', catches: ['Takes as many beads as possible and never gives one back'] },
    { name: 'One bead is missing', in: { chain: 'gg', plan: 'ggg*g' }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Anything between two red ones', in: { chain: 'rbgbr', plan: 'r.*r' }, breaks: 'Code that takes as many beads as possible and never gives one back.', catches: ['Takes as many beads as possible and never gives one back'] },
    { name: 'Two stars with the same colour', in: { chain: 'yy', plan: 'y*y*' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The end is wrong', in: { chain: 'wgw', plan: '.*g' }, breaks: 'Code that is content when the plan is at its end.', catches: ['Is content when the plan is at its end'] },
    { name: 'Every part may be left out', in: { chain: 'b', plan: 'r*g*b*y*' }, breaks: 'Code that wants the bead before a star at least once, or that lets the star stand for any beads.', catches: ['Lets the star stand for any beads', 'Wants the bead before a star at least once'] },
    { name: 'Only a point', in: { chain: 'r', plan: '.' }, breaks: 'Code that looks for a star behind a sign although the plan ends there.' },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Without and with, at each star” runs out of time here.', catches: ['without-and-with-each-star', 'Is content when the plan is at its end'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Without and with, at each star” runs out of time here.', catches: ['without-and-with-each-star'] },
  ],
  random: (r, n) => {
    const chain = r.word(n ?? r.int(1, 6), n ? 'rgb' : r.pick(['rg', 'rgb'])), size = n ?? 8
    let plan = ''
    for (let i = 0; i < chain.length;) {
      if (r.chance(0.15)) plan += `${r.pick(['r', 'g', 'b'])}*`
      const x = r.chance(0.2) ? '.' : r.chance(n ? 0.0005 : 0.1) ? 'y' : chain[i]
      if (r.chance(0.35)) { plan += `${x}*`; const most = r.int(0, 3); for (let k = 0; k < most && (x === '.' || chain[i] === x); k++) i++ } else { plan += x; i++ }
    }
    plan = plan.slice(0, size)
    return { chain: n && plan.length === size ? chain.slice(0, Math.floor(n * 0.7)) : chain, plan }
  },
  worst: (n) => ({ chain: 'r'.repeat(n), plan: `${'r*'.repeat(Math.max(1, Math.floor(n / 2) - 1))}rg` }),

  approaches: [
    {
      id: 'without-and-with-each-star',
      name: 'Without and with, at each star',
      time: 'O(2ⁿ⁺ᵐ)', space: 'O(n + m)', growth: false,
      cost: 'n is the number of beads and m the length of the plan. At each star the question splits in two. But it is only about a rest of the chain and a rest of the plan, and there are at most (n + 1) · (m + 1) such pairs.',
      idea: [
        'Look at the first part of the plan. If it has no star, the next bead must have the right colour. Then go on behind both.',
        'If it has a star, there are two possibilities. Leave the whole part out and go on with the plan. Or, if the colour is right, let it take one bead and keep the part, for it may take more.',
        'If the plan is at its end, the chain must be too.',
      ],
      right: 'A part with a star takes no bead, or it takes a first one. There is no third case, and both are tried. After the first bead the same part stands in front again, so every number of repetitions can come out. If the chain keeps to the plan, one of these ways follows it.',
      use: 'For short plans. In the tree two ways meet when a red bead was taken once by the point and once by the star: the rests are the same, and everything is asked twice.',
      views: { chain: { type: 'row', label: 'chain', index: false }, plan: { type: 'row', label: 'parts of the plan', index: false }, calls: { type: 'tree', label: 'beads left, below them the plan left' } },
      *steps({ chain, plan }) {
        const parts = partsOf(plan), n = chain.length, m = parts.length, nodes = [], ROOM = 40, LEAVES = 5
        let calls = 0, budget = 200000
        const build = (i, j, parent, how) => {
          const id = nodes.length < ROOM ? nodes.push({ i, j, parent, how, kids: [] }) - 1 : -1, part = parts[j]
          calls++; budget--
          const go = (a, b, way) => { const kid = nodes.length, ok = build(a, b, id, way); if (id >= 0 && kid < ROOM) nodes[id].kids.push(kid); return ok }
          const can = j < m && takes(part, chain[i])
          const ok = budget < 0 ? false : j === m ? i === n : part[1] ? go(i, j + 1, 'without') || (can && go(i + 1, j, 'with')) : can && go(i + 1, j + 1, 'one')
          if (id >= 0) nodes[id].ok = ok
          return ok
        }
        const answer = build(0, 0, -1, 'start')
        let leaves = 0
        const shown = nodes.findIndex((x) => !x.kids.length && ++leaves > LEAVES)
        if (shown > 0) nodes.length = shown
        for (const x of nodes) x.kids = x.kids.filter((k) => k < nodes.length)
        const full = calls > nodes.length, cells = nodes.map(() => ''), kids = nodes.map((x) => x.kids), notes = {}, first = new Map(), again = [], done = { good: [], gone: [] }
        const draw = (at, say, i, j, a = {}, b = {}, tone = {}) => ({ at, say, vars: {}, chain: { cells: chain, tone: { gone: upTo(i), ...a } }, plan: { cells: parts, tone: { gone: upTo(j), ...b } }, calls: { cells, kids, notes, tone: { ...done, ...tone } } })
        for (const [id, { i, j, parent, how, ok }] of nodes.entries()) {
          const part = parts[j], bead = chain[i], key = `${i},${j}`, twin = first.get(key), leaf = !nodes[id].kids.length
          if (twin === undefined) first.set(key, id); else again.push(twin, id)
          cells[id] = chain.slice(i) || '–'
          notes[id] = parts.slice(j).join('') || '–'
          const old = nodes[parent] && parts[nodes[parent].j]
          const from = how === 'without' ? `Without ${old}. ` : how === 'with' ? `Now with one ${old[0] === '.' ? 'bead' : old[0]} for ${old}, and the part stays. ` : ''
          const same = twin === undefined ? '' : ' The marked call asked the same.'
          if (leaf) {
            // A no goes up as long as there is no other try
            let up = id, closed = 0
            for (;;) {
              done[nodes[up].ok ? 'good' : 'gone'].push(up)
              const above = nodes[up].parent
              if (above < 0 || nodes[above].ok !== nodes[up].ok) break
              if (!ok && nodes[above].kids.at(-1) !== up) break
              if (!ok && nodes[up].how === 'without' && takes(parts[nodes[above].j], chain[nodes[above].i])) break
              if (nodes[up].how === 'without' && !ok) closed = above
              up = above
            }
            const say = j === m ? (ok ? 'The plan is at its end, and so is the chain. Yes.' : `The plan is at its end, but ${quoted(chain.slice(i))} is left. No.`)
              : bead === undefined ? `The plan wants ${part[0] === '.' ? 'one more bead' : `one more bead, ${part}`}, but the chain is at its end. No.` : `The plan wants ${part}, but the next bead is ${bead}. No.`
            const stuck = !ok && how === 'without' && done.gone.includes(parent) ? ` And ${old} cannot take ${chain[nodes[parent].i] ?? 'a bead that is not there'}.` : ''
            yield draw(j === m ? 'last' : ['takes', 'one'], `${from}${say}${stuck}${same}`, i, j, ok || bead === undefined ? {} : { bad: [i] }, j < m ? { bad: [j] } : {}, { [ok ? 'good' : 'bad']: ok ? [...done.good] : [id], ...(twin !== undefined && { pair: [twin] }) })
            if (ok) break
            continue
          }
          const say = part[1] ? `${n - i ? quoted(chain.slice(i)) : 'No bead'} is left, and ${part} is next. First try it without any ${part[0] === '.' ? 'bead' : part[0]}.` : `${part[0] === '.' ? `The point takes any bead, here ${bead}` : `${part} is the next bead, as planned`}. Go on behind both.`
          yield draw(part[1] ? (how === 'with' ? ['more', 'none'] : 'none') : ['takes', 'one'], `${from}${say}${same}`, i, j, part[1] ? {} : { good: [i] }, { [part[1] ? 'now' : 'good']: [j] }, { now: [id], ...(twin !== undefined && { pair: [twin] }) })
        }
        if (full) yield draw('none', `There is no room for more calls in the drawing. ${answer ? 'One of the later ones reaches both ends' : 'They go on like this, and none of them reaches both ends'}.`, 0, 0)
        yield draw('end', `${answer ? `The chain keeps to the plan. ${m < 6 ? meaning(chain, parts) : ''}` : 'Every way ends with a no, so the answer is false.'}${again.length ? ` The calls in blue were made more than once.` : ''}`.trim(), 0, 0, {}, {}, { pair: [...new Set(again)] })
        return answer
      },
      code: {
        python: `
def chain_fits(chain, plan):
    def fits(i, j):
        if j == len(plan):
            return i == len(chain)                       #@ last
        takes = i < len(chain) and plan[j] in (".", chain[i])   #@ takes
        if j + 1 < len(plan) and plan[j + 1] == "*":
            if fits(i, j + 2):                           #@ none
                return True
            return takes and fits(i + 1, j)              #@ more
        return takes and fits(i + 1, j + 1)              #@ one

    return fits(0, 0)                                    #@ end
`,
        js: `
function chainFits(chain, plan) {
  function fits(i, j) {
    if (j === plan.length) return i === chain.length;    //@ last
    const takes = i < chain.length && (plan[j] === '.' || plan[j] === chain[i]);   //@ takes
    if (plan[j + 1] === '*') {
      if (fits(i, j + 2)) return true;                   //@ none
      return takes && fits(i + 1, j);                    //@ more
    }
    return takes && fits(i + 1, j + 1);                  //@ one
  }
  return fits(0, 0);                                     //@ end
}
`,
        java: `
class Solution {
  static boolean chainFits(String chain, String plan) {
    return fits(chain, plan, 0, 0);                      //@ end
  }

  static boolean fits(String chain, String plan, int i, int j) {
    if (j == plan.length()) return i == chain.length();  //@ last
    char x = plan.charAt(j);
    boolean takes = i < chain.length() && (x == '.' || x == chain.charAt(i));   //@ takes
    if (j + 1 < plan.length() && plan.charAt(j + 1) == '*') {
      if (fits(chain, plan, i, j + 2)) return true;      //@ none
      return takes && fits(chain, plan, i + 1, j);       //@ more
    }
    return takes && fits(chain, plan, i + 1, j + 1);     //@ one
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool fits(const string& chain, const string& plan, size_t i, size_t j) {
  if (j == plan.size()) return i == chain.size();        //@ last
  bool takes = i < chain.size() && (plan[j] == '.' || plan[j] == chain[i]);   //@ takes
  if (j + 1 < plan.size() && plan[j + 1] == '*') {
    if (fits(chain, plan, i, j + 2)) return true;        //@ none
    return takes && fits(chain, plan, i + 1, j);         //@ more
  }
  return takes && fits(chain, plan, i + 1, j + 1);       //@ one
}

bool chainFits(const string& chain, const string& plan) {
  return fits(chain, plan, 0, 0);                        //@ end
}
`,
      },
    },
    {
      id: 'parts-of-the-plan-and-beads',
      name: 'A table for parts of the plan and beads',
      time: 'O(n · m)', space: 'O(n)', growth: false,
      cost: 'n is the number of beads and m the length of the plan. There is one entry for each part and each beginning of the chain, and it needs a look at two others at most. The code keeps only one row at a time.',
      idea: [
        'One entry says yes or no: do the first parts of the plan, up to this row, describe the first beads, up to this column? A bead or point together with its star is one part and gets one row.',
        'A part without a star takes exactly one bead. So the bead of the column must have the right colour, and the entry diagonally above must be yes.',
        'A part with a star takes no bead, then the entry above counts. Or it takes the bead of the column as its last one. For that the colour must be right, and the entry on the left must be yes, for there the same part has taken one bead less.',
      ],
      right: 'The last part is used for nothing, for one bead or for more. Nothing: the parts before have to describe the same beads. More: take the last bead away, and the same parts still describe the rest. That covers every number of repetitions, so no other entry has to be asked.',
      use: 'When the time has to be certain. If you keep all rows, going back through them shows which beads each part took.',
      views: { fits: { type: 'grid', label: 'do the parts so far describe the beads so far' } },
      *steps({ chain, plan }) {
        const parts = partsOf(plan), n = chain.length, m = parts.length, all = upTo(n + 1), full = tableOf(chain, parts), rows = upTo(m + 1).map(() => Array(n + 1).fill(''))
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, fits: { rows, left: ['–', ...parts], top: ['–', ...chain], tone, arrows } })
        const set = (r, cs) => cs.forEach((c) => { rows[r][c] = full[r][c] ? YES : NO }), cell = (r) => (c) => [r, c], close = m * n < 21, beads = (c) => (c ? quoted(chain.slice(0, c)) : 'no bead')
        yield draw('begin', `An entry says if the parts up to this row describe the beads up to this column: ${YES} for yes, ${NO} for no.`, {})
        set(0, all)
        yield draw('begin', 'First row: a plan without any part describes only a chain without any bead.', {}, { good: [[0, 0]], gone: all.slice(1).map(cell(0)) })
        let left = false, refused = false
        for (let r = 1; r <= m; r++) {
          const part = parts[r - 1], x = part[0], what = x === '.' ? 'any bead' : x, yes = all.filter((c) => full[r][c])
          if (!part[1]) {
            set(r, all)
            yield draw('one', `${large(called(parts, r - 1))} takes exactly one bead, ${x === '.' ? 'of any colour. So only the entry diagonally above decides' : `and it must be ${x}. The entry diagonally above must be yes too`}. ${yes.length ? `Yes ${yes.length > 4 ? `${yes.length} times` : `for ${spoken(yes.map(beads))}`}.` : 'That never happens in this row.'}`, { r }, { good: yes.map(cell(r)), pair: yes.map((c) => [r - 1, c - 1]), gone: all.filter((c) => !full[r][c]).map(cell(r)) }, yes.map((c) => [[r - 1, c - 1], [r, c]]))
            continue
          }
          const above = all.filter((c) => full[r - 1][c]), more = yes.filter((c) => !full[r - 1][c]), no = all.filter((c) => !full[r][c])
          if (!above.length) { set(r, all); yield draw('none', `${part}: the parts before it describe no beginning of the chain. Then there is nothing it could go on from, and the whole row is no.`, { r }, { gone: all.map(cell(r)) }); continue }
          set(r, above)
          yield draw('none', `${large(called(parts, r - 1))} may take no bead. Then the parts before it have to describe the same beads, and that is the entry above: yes ${above.length > 4 ? `${above.length} times` : `for ${spoken(above.map(beads))}`}.`, { r }, { good: above.map(cell(r)), pair: above.map(cell(r - 1)) }, above.map((c) => [[r - 1, c], [r, c]]))
          if (close && !left) for (const c of more) {
            set(r, [c])
            yield draw('more', `${part} for ${beads(c)}: the last bead is ${chain[c - 1]}${x === '.' ? '' : ', the right colour'}. With one bead less the entry on the left says yes, so this one is yes too.`, { r, c }, { good: [[r, c]], pair: [[r, c - 1]] }, [[[r, c - 1], [r, c]]])
          } else if (more.length) {
            set(r, more)
            yield draw('more', `${large(called(parts, r - 1))} takes ${what} once more, as long as the entry on the left is yes. That adds ${more.length > 4 ? `${more.length} times yes` : spoken(more.map(beads))}.`, { r }, { good: more.map(cell(r)), pair: [[r, more[0] - 1]] }, more.map((c) => [[r, c - 1], [r, c]]))
          }
          if (more.length) left = true
          set(r, no)
          const stop = no.find((c) => c && full[r][c - 1] && !takes(part, chain[c - 1]))
          const tests = [...(no.some((c) => c && !takes(part, chain[c - 1])) ? ['skip'] : []), ...(no.some((c) => c && takes(part, chain[c - 1])) ? ['more'] : [])]
          if (close && no.length) yield draw(stop !== undefined && !refused ? 'skip' : tests.length ? tests : 'none', stop !== undefined && !refused ? `Column ${chain[stop - 1]}: the entry on the left is yes, but ${part} only repeats ${x} and cannot take a ${chain[stop - 1]}. So no. A star that takes everything would go on here.` : `The others in the row of ${called(parts, r - 1)} have a no above, and on the left a no or the wrong bead. So they are no.`, { r }, { [stop !== undefined && !refused ? 'bad' : 'gone']: stop !== undefined && !refused ? [[r, stop]] : no.map(cell(r)), pair: stop !== undefined && !refused ? [[r, stop - 1]] : [] })
          if (stop !== undefined) refused = true
        }
        const answer = full[m][n]
        yield draw('end', `The last entry is for the whole plan and the whole chain: ${answer ? 'yes, return true' : 'no, return false'}.`, {}, { [answer ? 'good' : 'bad']: [[m, n]] })
        if (answer) yield draw('end', `With all rows kept, the way back shows what each part took. ${m < 6 ? meaning(chain, parts) : 'Each step to the left is one bead, each step straight up a part that takes no more.'}`, {}, { good: readBack(chain, parts).way })
        return answer
      },
      code: {
        python: `
def chain_fits(chain, plan):
    n = len(chain)
    above = [True] + [False] * n                         #@ begin
    for j, x in enumerate(plan):
        if x == "*":
            continue
        star = j + 1 < len(plan) and plan[j + 1] == "*"
        row = above[:] if star else [False] * (n + 1)    #@ none
        for c in range(1, n + 1):
            if x != "." and x != chain[c - 1]:           #@ skip
                continue                             #@ skip
            if star:
                row[c] = row[c] or row[c - 1]            #@ more
            else:
                row[c] = above[c - 1]                    #@ one
        above = row
    return above[n]                                      #@ end
`,
        js: `
function chainFits(chain, plan) {
  const n = chain.length;
  let above = new Array(n + 1).fill(false);
  above[0] = true;                                       //@ begin
  for (let j = 0; j < plan.length; j++) {
    if (plan[j] === '*') continue;
    const star = plan[j + 1] === '*';
    const row = star ? [...above] : new Array(n + 1).fill(false);   //@ none
    for (let c = 1; c <= n; c++) {
      if (plan[j] !== '.' && plan[j] !== chain[c - 1]) continue;   //@ skip
      if (star) row[c] = row[c] || row[c - 1];           //@ more
      else row[c] = above[c - 1];                        //@ one
    }
    above = row;
  }
  return above[n];                                       //@ end
}
`,
        java: `
class Solution {
  static boolean chainFits(String chain, String plan) {
    int n = chain.length();
    boolean[] above = new boolean[n + 1];
    above[0] = true;                                     //@ begin
    for (int j = 0; j < plan.length(); j++) {
      char x = plan.charAt(j);
      if (x == '*') continue;
      boolean star = j + 1 < plan.length() && plan.charAt(j + 1) == '*';
      boolean[] row = star ? above.clone() : new boolean[n + 1];   //@ none
      for (int c = 1; c <= n; c++) {
        if (x != '.' && x != chain.charAt(c - 1)) continue;   //@ skip
        if (star) row[c] = row[c] || row[c - 1];         //@ more
        else row[c] = above[c - 1];                      //@ one
      }
      above = row;
    }
    return above[n];                                     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool chainFits(const string& chain, const string& plan) {
  int n = chain.size(), m = plan.size();
  vector<bool> above(n + 1, false);
  above[0] = true;                                       //@ begin
  for (int j = 0; j < m; j++) {
    if (plan[j] == '*') continue;
    bool star = j + 1 < m && plan[j + 1] == '*';
    vector<bool> row = star ? above : vector<bool>(n + 1, false);   //@ none
    for (int c = 1; c <= n; c++) {
      if (plan[j] != '.' && plan[j] != chain[c - 1]) continue;   //@ skip
      if (star) row[c] = row[c] || row[c - 1];           //@ more
      else row[c] = above[c - 1];                        //@ one
    }
    above = row;
  }
  return above[n];                                       //@ end
}
`,
      },
    },
    {
      id: 'all-places-at-once',
      name: 'Keep all possible places in the plan',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'n is the number of beads and m the length of the plan. For each bead every place in the set is looked at once, and a place is put into the new set only once.',
      idea: [
        'Go through the chain bead by bead and ask: which part of the plan can be next now? Often there are several possibilities. Keep them all in a set, as if you had a finger on each of these places.',
        'A new bead moves every finger. If the part takes this colour, the finger goes behind it, or stays if the part has a star. If it does not take it, the finger is lifted.',
        'A part with a star may be left out. So whenever a finger is put on one, another one is put behind it.',
        'At the end one finger has to stand behind the last part.',
      ],
      right: 'The set holds exactly the places that some way through the plan can have reached with the beads so far. The next bead can only be taken by the part a finger is on, so the new set follows from the old one alone. Two ways that reach the same place go on alike, and one finger is enough for both.',
      use: 'When the chain is long or arrives bead by bead. Many tools that search with regular expressions work in this way.',
      views: { chain: { type: 'row', label: 'chain', index: false }, before: { type: 'row', label: 'fingers before this bead', index: false }, after: { type: 'row', label: 'fingers after it', index: false } },
      *steps({ chain, plan }) {
        const parts = partsOf(plan), n = chain.length, m = parts.length, cells = [...parts, 'end'], name = (p) => (p === m ? 'the end' : called(parts, p))
        const put = (places, p) => { const fresh = []; while (!places.has(p)) { places.add(p); fresh.push(p); if (p < m && parts[p][1]) p++ } return fresh }
        const draw = (at, say, vars, i, old, next, a = {}, b = {}) => ({ at, say, vars, chain: { cells: chain, tone: { gone: upTo(i), now: i >= 0 && i < n ? [i] : [] } }, before: { cells, tone: { pair: [...old], ...a } }, after: { cells, tone: { pair: [...next], ...b } } })
        let places = new Set()
        const start = put(places, 0)
        yield draw('begin', `A finger on a part says: this part can be next. At the start that is ${name(0)}.${start.length > 2 ? ` Parts with a star can be left out, so there are fingers up to ${name(start.at(-1))}.` : start.length > 1 ? ` It can be left out, so ${name(start[1])} can be next as well.` : ''}`, {}, -1, new Set(), places, {}, { pair: [], good: start })
        const close = m * n < 21 && m < 9
        for (const [i, bead] of [...chain].entries()) {
          const next = new Set(), ok = [...places].filter((p) => p < m && takes(parts[p], bead)), lost = [...places].filter((p) => !ok.includes(p))
          if (!close) {
            for (const p of ok) put(next, parts[p][1] ? p : p + 1)
            yield draw('move', `Bead ${bead}: ${ok.length ? `${ok.length} of ${places.size} fingers can go on` : 'no finger can go on'}. ${next.size ? `Now ${next.size === 1 ? 'one place is' : `${next.size} places are`} possible.` : 'No place is left.'}`, { bead }, i, places, next, { pair: ok, bad: lost }, { pair: [], good: [...next] })
          } else {
            for (const p of ok) {
              const to = parts[p][1] ? p : p + 1, fresh = put(next, to), skipped = fresh.filter((q) => q !== to)
              yield draw('move', `Bead ${bead}, finger on ${name(p)}: ${parts[p][0] === '.' ? 'a point takes any bead' : 'the colour is right'}. ${parts[p][1] ? 'It stays, for more may come' : `It goes on to ${name(to)}`}.${!fresh.length ? ' This place is taken already, one finger is enough.' : skipped.length > 1 ? ` Parts that can be left out are skipped, up to ${name(skipped.at(-1))}.` : skipped.length ? ` ${large(name(skipped[0] - 1))} can be left out, so another finger goes on ${name(skipped[0])}.` : ''}`, { bead }, i, places, next, { pair: [...places].filter((q) => q !== p), now: [p] }, { pair: [...next].filter((q) => !fresh.includes(q)), good: fresh })
            }
            if (lost.length) yield draw('lift', `Bead ${bead}: ${lost.length === 1 && lost[0] === m ? 'at the end of the plan no bead can come any more' : `${spoken(lost.map(name))} cannot take it`}. ${lost.length > 1 ? 'These fingers are' : 'This finger is'} lifted.`, { bead }, i, places, next, { pair: ok, bad: lost })
          }
          places = next
          if (!places.size) break
        }
        const answer = places.has(m)
        yield draw('end', answer ? 'All beads are used, and a finger stands behind the last part. The plan can be finished exactly here, so return true.' : places.size ? `All beads are used, but no finger stands at the end. Something would still have to come. Return false.` : 'No finger is left. The chain left the plan here, so return false.', {}, n, places, places, { pair: [], ...(places.size && { [answer ? 'good' : 'bad']: answer ? [m] : [...places] }) }, { pair: [], ...(places.size && { [answer ? 'good' : 'bad']: answer ? [m] : [...places] }) })
        return answer
      },
      code: {
        python: `
def chain_fits(chain, plan):
    def starred(j):
        return j + 1 < len(plan) and plan[j + 1] == "*"

    def put(places, j):
        while j not in places:
            places.add(j)
            if starred(j):
                j += 2

    places = set()
    put(places, 0)                               #@ begin
    for bead in chain:
        after = set()
        for j in places:
            if j == len(plan) or plan[j] not in (".", bead):
                continue                         #@ lift
            put(after, j if starred(j) else j + 1)   #@ move
        places = after
    return len(plan) in places                   #@ end
`,
        js: `
function chainFits(chain, plan) {
  const starred = (j) => plan[j + 1] === '*';

  function put(places, j) {
    while (!places.has(j)) {
      places.add(j);
      if (starred(j)) j += 2;
    }
  }

  let places = new Set();
  put(places, 0);                                //@ begin
  for (const bead of chain) {
    const after = new Set();
    for (const j of places) {
      if (plan[j] !== '.' && plan[j] !== bead) continue;   //@ lift
      put(after, starred(j) ? j : j + 1);        //@ move
    }
    places = after;
  }
  return places.has(plan.length);                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean starred(String plan, int j) {
    return j + 1 < plan.length() && plan.charAt(j + 1) == '*';
  }

  static void put(Set<Integer> places, String plan, int j) {
    while (places.add(j)) {
      if (starred(plan, j)) j += 2;
    }
  }

  static boolean chainFits(String chain, String plan) {
    Set<Integer> places = new HashSet<>();
    put(places, plan, 0);                        //@ begin
    for (int i = 0; i < chain.length(); i++) {
      char bead = chain.charAt(i);
      Set<Integer> after = new HashSet<>();
      for (int j : places) {
        if (j == plan.length()) continue;        //@ lift
        if (plan.charAt(j) != '.' && plan.charAt(j) != bead) continue;   //@ lift
        put(after, plan, starred(plan, j) ? j : j + 1);   //@ move
      }
      places = after;
    }
    return places.contains(plan.length());       //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
using namespace std;

bool starred(const string& plan, int j) {
  return j + 1 < (int) plan.size() && plan[j + 1] == '*';
}

void put(unordered_set<int>& places, const string& plan, int j) {
  while (places.insert(j).second) {
    if (starred(plan, j)) j += 2;
  }
}

bool chainFits(const string& chain, const string& plan) {
  int m = plan.size();
  unordered_set<int> places;
  put(places, plan, 0);                          //@ begin
  for (char bead : chain) {
    unordered_set<int> after;
    for (int j : places) {
      if (j == m || (plan[j] != '.' && plan[j] != bead)) continue;   //@ lift
      put(after, plan, starred(plan, j) ? j : j + 1);   //@ move
    }
    places = after;
  }
  return places.count(m) > 0;                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the star stand for any beads',
      js: `
function chainFits(chain, plan) {
  const n = chain.length;
  let above = new Array(n + 1).fill(false);
  above[0] = true;
  for (const x of plan) {
    const row = new Array(n + 1).fill(false);
    for (let c = 0; c <= n; c++) {
      if (x === '*') row[c] = above[c] || (c > 0 && row[c - 1]);
      else if (c > 0 && (x === '.' || x === chain[c - 1])) row[c] = above[c - 1];
    }
    above = row;
  }
  return above[n];
}
`,
    },
    {
      name: 'Takes as many beads as possible and never gives one back',
      js: `
function chainFits(chain, plan) {
  let i = 0;
  for (let j = 0; j < plan.length; j++) {
    const takes = () => i < chain.length && (plan[j] === '.' || plan[j] === chain[i]);
    if (plan[j + 1] === '*') {
      while (takes()) i++;
      j++;
    } else if (takes()) i++;
    else return false;
  }
  return i === chain.length;
}
`,
    },
    {
      name: 'Wants the bead before a star at least once',
      js: `
function chainFits(chain, plan) {
  function fits(i, j) {
    if (j === plan.length) return i === chain.length;
    const takes = i < chain.length && (plan[j] === '.' || plan[j] === chain[i]);
    if (!takes) return false;
    if (plan[j + 1] === '*') return fits(i + 1, j + 2) || fits(i + 1, j);
    return fits(i + 1, j + 1);
  }
  return fits(0, 0);
}
`,
    },
    {
      name: 'Is content when the plan is at its end',
      js: `
function chainFits(chain, plan) {
  function fits(i, j) {
    if (j === plan.length) return true;
    const takes = i < chain.length && (plan[j] === '.' || plan[j] === chain[i]);
    if (plan[j + 1] === '*') return fits(i, j + 2) || (takes && fits(i + 1, j));
    return takes && fits(i + 1, j + 1);
  }
  return fits(0, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Another kind of star', text: 'In file names a star is any piece of text. Here it means nothing without the sign before it. If you want any beads at all, the plan has to say `.*`.', wrong: 'Lets the star stand for any beads', shows: { chain: 'rg', plan: 'r*' } },
    { title: 'Keeping all beads', text: 'A star that swallows every red bead leaves none for a red one that comes later in the plan. So all numbers of repetitions have to stay possible.', wrong: 'Takes as many beads as possible and never gives one back', shows: { chain: 'rr', plan: 'r*r' } },
    { title: 'Forgetting zero times', text: 'Any number of times includes not at all. Then the part is left out together with its star, also if the next bead has another colour.', wrong: 'Wants the bead before a star at least once', shows: { chain: 'b', plan: 'r*b' } },
    { title: 'Beads left over', text: 'The plan describes the whole chain. If beads are left when the plan is at its end, only a part of the chain was checked.', wrong: 'Is content when the plan is at its end', shows: { chain: 'gb', plan: 'g' } },
  ],
  questions: [
    { q: 'What is different from the star in “Match with star and question mark”?', a: 'There a star stands alone and hides any letters, all of them may be different. Here a star repeats the one sign before it. The star from there would be written `.*` here, and its ? is the point.' },
    { q: 'Why is a point with a star not the same bead again and again?', a: 'The star repeats the sign, not the bead that was found. So `.*` means one point after the other, and each of them may take another colour.' },
    { q: 'Why does the second try keep the star?', a: 'Because nobody knows how many beads follow. Take one bead and ask the same question again. That way one line of code covers one, two or a thousand repetitions.' },
    { q: 'Is the time always n · m in real programs?', a: 'No. Many of them try possibilities one after the other, as in the first approach, because they allow more than a point and a star. A badly chosen expression can then take very long on a short text. Tools that keep a set of places do not have this problem.' },
    { q: 'How are other signs handled, such as a plus?', a: 'r+ means at least one, so it is the same as rr*. A question mark behind a sign means once or not at all: the finger may go on without a bead, but it does not stay.' },
  ],
  related: ['match-with-star-and-question-mark', 'fewest-edits-between-two-words', 'longest-common-subsequence'],
}
