const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (items, word = 'and') => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}`)
const quote = (piece) => (piece ? `“${piece}”` : 'the empty round')
const plain = (js) => js.replace(/ *\/\/@.*$/gm, '')
const size = (rounds) => rounds.reduce((sum, walk) => sum + walk.length, 0)

// Where each sign stands in the picture: the sides of a bracket below each other, its star under it, the outer brackets above and below
const spots = (signs) => {
  let i = 1
  const row = () => {
    const put = []
    let x = 0, up = 0, down = 0
    while (!'|)'.includes(signs[i])) {
      if (signs[i] !== '(') { put.push([i++, x++, 0]); continue }
      const first = i, sides = [], bars = []
      do { i++; sides.push(row()); if (signs[i] === '|') bars.push(i) } while (signs[i] === '|')
      const wide = Math.max(...sides.map((side, k) => side.wide + (k < bars.length ? 1 : 0)))
      const half = (sides.reduce((sum, side) => sum + side.up + side.down, 0) + bars.length) / 2
      let top = -half
      for (const [k, side] of sides.entries()) {
        const line = top + side.up
        for (const [sign, a, b] of side.put) put.push([sign, x + 1 + a, line + b])
        if (k < bars.length) put.push([bars[k], x + 1 + side.wide, line])
        top = line + side.down + 1
      }
      put.push([first, x, 0], [i++, x + 1 + wide, 0])
      up = Math.max(up, half)
      down = Math.max(down, half)
      if (signs[i] === '*') { put.push([i++, x + (wide + 1) / 2, half + 1.6]); down = Math.max(down, half + 1.6) }
      x += wide + 2
    }
    return { put, wide: x, up, down }
  }
  const pos = []
  let low = 0, goal = 0
  do {
    const side = row()
    for (const [sign, x, y] of side.put) pos[sign] = [x, low + side.up + y]
    if (signs[i] === '|') pos[i] = [side.wide, low + side.up]
    goal = Math.max(goal, side.wide)
    low += side.up + side.down + 1
  } while (signs[i++] === '|')
  const end = signs.length - 1, many = pos.some((_, k) => signs[k] === '|' && pos[k][0] >= goal - 1 && !signs.slice(1, k).includes('('))
  const last = pos[end - 2] ?? [0, 0]
  pos[0] = many ? [-1, 0] : [0, -1]
  pos[end - 1] = many || '*)'.includes(signs[end - 2]) ? [goal + (many ? 1 : 0), low / 2] : [last[0], last[1] + 1]
  pos[end] = [pos[end - 1][0], pos[end - 1][1] + 1]
  return pos
}

// A rule by chance with at most `room` signs, as a tree: a letter, or { sides, star }. And a round that keeps to it.
const written = (row) => row.map((part) => (typeof part === 'string' ? part : `${part.sides ? `(${part.sides.map(written).join('|')})` : part.letter}${part.star ? '*' : ''}`)).join('')
const grow = (r, room, letters) => {
  const row = []
  while (room > 0 && (!row.length || r.chance(0.85))) {
    const star = room > 1 && r.chance(0.35)
    let part = { letter: r.pick([...letters]), star }
    if (room > 5 && r.chance(0.5)) {
      let left = room - 2 - star
      const sides = []
      for (let k = r.int(1, 3); k > 0 && left > 0; k--) { const side = r.chance(0.12) && sides.length ? [] : grow(r, r.int(1, Math.min(left, 60)), letters); sides.push(side); left -= written(side).length + 1 }
      part = { sides, star }
    }
    row.push(part)
    room -= written([part]).length
  }
  return row
}
const walked = (r, row, copies = 2) => row.map((part) => range(0, part.star ? r.int(0, copies) : 1).map(() => part.letter ?? walked(r, r.pick(part.sides), copies)).join('')).join('')
const spoiled = (r, walk, letters) => { const i = r.int(0, walk.length); return walk.slice(0, i) + r.pick([...letters, '']) + walk.slice(i + r.int(0, 1)) }

const SLOW = `
function roundsKeepToRule(rule, rounds) {
  let at = 0, walk = '';                                  //@ begin

  const either = (starts) => {
    const ends = row(starts);
    while (rule[at] === '|') {
      at++;                                               //@ bar
      for (const end of row(starts)) ends.add(end);       //@ bar
    }
    return ends;
  };
  const row = (starts) => {
    while (at < rule.length && rule[at] !== '|' && rule[at] !== ')') {
      const first = at;
      let ends = part(starts);
      if (rule[at] === '*') {
        const seen = new Set(starts);
        while (true) {
          const fresh = [...ends].filter((end) => !seen.has(end));  //@ again stop
          if (!fresh.length) break;                       //@ stop
          for (const end of fresh) seen.add(end);         //@ again
          at = first;                                     //@ again
          ends = part(new Set(fresh));                    //@ again
        }
        at++;                                             //@ stop
        ends = seen;                                      //@ stop
      }
      starts = ends;
    }
    return new Set(starts);
  };
  const part = (starts) => {
    const sign = rule[at++];
    if (sign === '(') {
      const ends = either(starts);
      at++;
      return ends;
    }
    const ends = new Set();                               //@ letter
    for (const i of starts) if (walk[i] === sign) ends.add(i + 1);  //@ letter
    return ends;                                          //@ letter
  };

  return rounds.map((one) => {
    walk = one;                                           //@ round
    at = 0;                                               //@ round
    return either(new Set([0])).has(walk.length);         //@ end
  });
}
`
const QUICK = `
function roundsKeepToRule(rule, rounds) {
  const signs = '(' + rule + ').', end = signs.length - 1;  //@ begin
  const doors = Array.from(signs, () => []), open = [];   //@ begin
  for (let i = 0; i < end; i++) {
    let first = i;
    if (signs[i] === '(') {                               //@ open
      open.push([i]);                                     //@ open
      doors[i].push(i + 1);                               //@ open
    } else if (signs[i] === '|') {                        //@ bar
      const group = open[open.length - 1];                //@ bar
      doors[group[0]].push(i + 1);                        //@ bar
      group.push(i);                                      //@ bar
    } else if (signs[i] === ')') {                        //@ close
      const group = open.pop();                           //@ close
      first = group[0];                                   //@ close
      for (const bar of group.slice(1)) doors[bar].push(i);  //@ close
      doors[i].push(i + 1);                               //@ close
    }
    if (signs[i + 1] === '*') {                           //@ star
      doors[first].push(i + 1);                           //@ star
      doors[i + 1].push(first, i + 2);                    //@ star
    }
  }

  const spread = (spots) => {                             //@ start step
    const seen = new Uint8Array(end + 1);                 //@ start step
    for (const p of spots) seen[p] = 1;                   //@ start step
    for (const p of spots) {                              //@ start step
      for (const q of doors[p]) {                         //@ start step
        if (!seen[q]) { seen[q] = 1; spots.push(q); }     //@ start step
      }
    }
    return spots;                                         //@ start step
  };

  return rounds.map((walk) => {
    let now = spread([0]);                                //@ start
    for (const room of walk) {
      const there = now.filter((p) => signs[p] === room);  //@ step
      now = spread(there.map((p) => p + 1));              //@ step
    }
    return now.includes(end);                             //@ end
  });
}
`

export default {
  rank: 6029,
  title: 'Does a text fit a pattern with brackets and bars',
  known: ['regular expression matching', "Thompson's construction", 'simulating an NFA'],
  also: ['regex engine with groups and alternation', 'nondeterministic finite automaton', 'pattern with or and star'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'design'],
  parts: { 'advanced-strings': 'string-automata', 'stacks-and-queues': 'brackets-and-expressions', design: 'small-machines' },
  tags: ['string matching', 'stack', 'graph', 'breadth-first search'],
  topics: ['stacks', 'graph-traversal', 'graphs'],
  about: 'A watchman has a rule for his rounds: one room or the other, this part as often as he likes. Which of his rounds keep to it?',

  task: [
    'Each room of a museum has a small letter, and the night watchman writes down the rooms he walks through. The `rule` for his rounds is read like this: a letter stands for this room, and what stands side by side comes one after the other. `x|y` means the left side or the right side. A star behind a letter or behind a bracket means this part any number of times, also not at all.',
    'The star belongs only to the one letter or bracket before it. A bar reaches to the brackets around it, or to the ends of the rule. A side with nothing in it stands for no room at all.',
    'Return for each of the `rounds` whether the whole round keeps to the rule. A round may be empty.',
  ],
  call: {
    name: 'roundsKeepToRule',
    takes: {
      rule: { type: 'string', label: 'Rule', least: 1, upTo: 300, most: 11, letters: 'a-z()|*', lettersSay: 'only small letters, brackets, bars and stars' },
      rounds: { type: 'string[]', label: 'Rounds', least: 1, upTo: 50, most: 5 },
    },
    gives: 'bool[]',
    valid({ rule, rounds }) {
      let open = 0
      for (let i = 0; i < rule.length; i++) {
        if (rule[i] === '(') open++
        if (rule[i] === ')' && --open < 0) return 'Rule: a bracket is closed that was never opened.'
        if (rule[i] === '*' && !/[a-z)]/.test(rule[i - 1] ?? '')) return 'Rule: a star needs a letter or a closed bracket before it.'
      }
      if (open) return 'Rule: a bracket is not closed.'
      if (rounds.some((walk) => !/^[a-z]*$/.test(walk))) return 'Rounds: only small letters from a to z.'
      if (size(rounds) > 20000) return 'Rounds: all together may have at most 20,000 letters.'
    },
  },
  examples: [
    { in: { rule: '(g|ck)*h', rounds: ['gckh', 'h', 'gcg'] }, out: [true, true, false], why: 'First g, then ck, then the h at the end. The star also allows no copy, so h alone is right. In the third round a g follows the c, where only k may come.' },
    { in: { rule: 'ab*|cd', rounds: ['abb', 'abab', 'cd', 'abd', 'a'] }, out: [true, false, true, false, true], why: 'The bar parts the whole rule: an a with any number of b, or c and d. The star repeats the b and not “ab”.' },
    { in: { rule: '(e|)x(yz*)*', rounds: ['x', 'exyzzy', 'eex', ''] }, out: [true, true, false, false], why: 'The empty side makes one e possible, but not two. Then yzz and y are two copies of the last bracket. The x must be there.' },
  ],
  limits: [
    { is: 'A rule of 1 to 300 signs', so: 'Brackets and stars can stand in each other about 100 deep.' },
    { is: '1 to 50 rounds, together at most 20,000 letters', so: 'For each letter there is time to look at the whole rule once, but not to try all the ways a star could go.', met: ({ rounds }) => rounds.length === 50 && size(rounds) === 20000 },
  ],
  hints: [
    'After a few rooms you cannot know which copy or which side he is in. Do not decide: what are all the spots in the rule at which he may be now?',
    'Put a spot at each sign of the rule. From a letter he gets to the next spot by walking through this room. From a bracket, a bar or a star he gets on without a room. Which spots does a star join, and which a bar?',
    'A pile of open brackets tells you the partner of each closing one. Then keep the set of possible spots: for each letter of the round move all of them on at once, and after that follow the free ways until no new spot comes.',
  ],
  asks: {
    views: { rule: { type: 'row', label: 'rule', index: false }, round: { type: 'row', label: 'round', index: false }, answer: { type: 'items', label: 'keeps to the rule' } },
    *steps() {
      const rule = '(g|ck)*h'
      yield { say: 'Any number of times the garden g, or cellar and kitchen ck. Then the hall h.', rule: { cells: rule, span: { 'again and again': [0, 6] } }, round: { cells: 'gckh' }, answer: { cells: [] } }
      yield { say: 'The first round: one copy is g, the next one is ck.', rule: { cells: rule, tone: { pair: [1, 3, 4] } }, round: { cells: 'gckh', tone: { pair: [0, 1, 2] }, span: { copy: [0, 0], 'copy 2': [1, 2] } }, answer: { cells: [] } }
      yield { say: 'Then the h, and the round is over. It keeps to the rule.', rule: { cells: rule, tone: { good: [7] } }, round: { cells: 'gckh', tone: { good: [0, 1, 2, 3] } }, answer: { cells: ['true'] } }
      yield { say: 'The second round has no copy at all. The star allows that.', rule: { cells: rule, tone: { gone: range(0, 7), good: [7] } }, round: { cells: 'h', tone: { good: [0] } }, answer: { cells: ['true', 'true'] } }
      yield { say: 'The third round goes from c to g. After c only k is allowed, so this is false.', rule: { cells: rule, tone: { pair: [3], now: [4] } }, round: { cells: 'gcg', tone: { good: [0], pair: [1], bad: [2] } }, answer: { cells: ['true', 'true', 'false'] } }
    },
  },
  hidden: [
    { name: 'A single room', in: { rule: 'm', rounds: ['m', '', 'mm', 'n'] }, breaks: 'Forgetting the empty round, or being content with the first m of two.', catches: ['Is content with a beginning that fits'] },
    { name: 'A star behind a letter', in: { rule: 'tu*', rounds: ['t', 'tuu', 'tutu'] }, breaks: 'Wanting at least one copy, or repeating “tu” as a whole.', catches: ['Wants at least one copy'] },
    { name: 'A star behind a bracket', in: { rule: '(pq)*r', rounds: ['pqpqr', 'r', 'pqqr', 'pqr'] }, breaks: 'Not knowing where the bracket began. Two copies of pq need the way back to the p.', catches: ['Forgets where the bracket began', 'Wants at least one copy'] },
    { name: 'A bar without brackets', in: { rule: 'kl|mn', rounds: ['kl', 'mn', 'kln', 'kmn'] }, breaks: 'Letting the bar choose between l and m only. It parts the whole rule.', catches: ['Lets the bar part only its neighbours'] },
    { name: 'Three sides', in: { rule: 'v(a|e|o)w', rounds: ['vaw', 'vew', 'vow', 'vw'] }, breaks: 'Losing the side in the middle. With e the round is right as well.', catches: ['Loses a side between two bars'] },
    { name: 'Nothing on one side', in: { rule: 'f(|oo|u)l', rounds: ['fl', 'fool', 'ful', 'fol'] }, breaks: 'Taking an empty side for a mistake, or leaving it out.', catches: ['Loses a side between two bars'] },
    { name: 'The star must give something back', in: { rule: 's*(st|s)', rounds: ['ssst', 'ss', 's', 'st', 't'] }, breaks: 'Letting the star take every s. Then none is left for the last part.', catches: ['Lets the star take all it can'] },
    { name: 'A star over something empty', in: { rule: '(a*|b)*c', rounds: ['aabac', 'c', 'bb'] }, breaks: 'Going round for ever: a copy of the bracket can be empty, and then another one, and another one.', catches: ['Follows only one door'] },
    { name: 'Stars inside stars', in: { rule: '((ab*)*c)*', rounds: ['abbacc', '', 'ababb', 'cabc'] }, breaks: 'Going back to the wrong bracket. The inner star repeats ab*, the outer one all of it with the c.', catches: ['Forgets where the bracket began'] },
    { name: '60 signs by chance', size: 60, make(r, n) { const row = grow(r, n, 'abc'); return { rule: written(row), rounds: range(0, 20).map((k) => { const walk = walked(r, row).slice(0, 60); return k % 3 ? walk : spoiled(r, walk, 'abc') }) } }, breaks: 'Any slip with brackets in brackets, bars in brackets or stars over both.' },
    { name: 'Largest size, two equal sides', size: 20000, make: (r, n) => ({ rule: '(a|a)*b', rounds: ['a'.repeat(n - (n >> 1)), `${'a'.repeat(Math.max(0, (n >> 1) - 1))}b`] }), breaks: 'Trying one way after the other. For each a there are two sides, and no choice of them helps, because the b is missing.' },
    { name: 'Largest size, 99 stars in each other', size: 20000, make: (r, n) => { const deep = Math.min(99, n); return { rule: `${'('.repeat(deep)}a${')*'.repeat(deep)}`, rounds: ['a'.repeat(n - (n >> 1)), `${'a'.repeat(Math.max(0, (n >> 1) - 1))}b`, ''] } }, want: ({ rounds }) => rounds.map((walk) => !walk.includes('b')), breaks: 'Following the doors without marking the spots. 99 stars lead into each other and back again, so without marks the walk never ends.', near: ['where-each-part-may-end: python, js, cpp'] },
    { name: 'Largest size, three stars, one letter', size: 20000, make: (r, n) => ({ rule: '((a*b|a)*c|a)*', rounds: ['a'.repeat(n - (n >> 1)), `${'a'.repeat(Math.max(0, (n >> 1) - 1))}b`] }), want: ({ rounds }) => rounds.map((walk) => !walk.slice(walk.lastIndexOf('c') + 1).includes('b')), breaks: 'Beginning a new copy at every place for each star. Three of them in each other make a third power of 10,000.', catches: ['where-each-part-may-end'] },
    { name: 'Largest size, 150 stars in a row', size: 20000, make: (r, n) => ({ rule: 'a*'.repeat(Math.min(150, n)), rounds: [`${'a'.repeat(n - 1)}b`] }), breaks: 'Following the doors from each spot anew for every star before it. Every one of the 150 stars is possible all the time.', near: ['where-each-part-may-end: cpp'] },
    { name: 'Largest size, 50 rounds', size: 20000, make(r, n) { const long = Math.max(1, Math.floor(n / 50)), rule = `(a|b)*a${'(a|b)'.repeat(Math.min(58, long >> 1))}`; return { rule, rounds: range(0, Math.min(50, n)).map(() => r.word(long, 'ab')) } }, breaks: 'Writing down beforehand what every set of spots leads to. Here the 59th letter from the end has to be an a, and there are 2 to the power of 59 sets.' },
  ],
  random(r, n = r.int(1, 10)) {
    const letters = r.pick(['ab', 'ab', 'abc']), row = grow(r, Math.min(n, 300), letters), most = n > 10 ? 400 : 7
    return { rule: written(row), rounds: range(0, r.int(1, 5)).map(() => { const walk = walked(r, row).slice(0, most); return r.chance(0.4) ? spoiled(r, walk, letters).slice(0, most) : walk }) }
  },

  approaches: [
    {
      id: 'where-each-part-may-end',
      name: 'Ask of each part where it may end',
      time: 'O(n^d · m)', space: 'O(n · m)', growth: false,
      cost: 'A star reads its part again for every new place, so up to n times, and a star around it does that for each place of its own. With d stars in each other that can be n to the power of d: for three of them and 10,000 rooms more than 100 billion readings.',
      idea: [
        'Count places between the rooms of a round, from 0 before the first one. Ask every part of the rule the same question: if it may begin at these places, where may it end?',
        'A letter gives the place behind each place at which this room comes next. In a row the ends of one part are the beginnings of the next one. For a bar the ends of both sides are taken together.',
        'For a star, no copy means that it ends where it began. Then go through the part again from all ends that are new, until there is no new one. The round keeps to the rule if the whole rule may end behind the last room.',
      ],
      right: 'Each answer is exactly the set of all ends, for a letter at once and for larger parts because it is put together from the sets of their parts. A star needs each place as a beginning only once: what can be reached from there has been found the first time. There are at most n + 1 places, so every star comes to an end.',
      use: 'When the rule is short and its stars hardly stand in each other. It reads the rule directly and needs no second picture of it.',
      views: { rule: { type: 'row', label: 'rule, this part is read', index: false }, round: { type: 'row', label: 'round, place 0 is before its first room' }, answer: { type: 'items', label: 'keeps to the rule' } },
      *steps({ rule, rounds }) {
        const answer = []
        let at = 0, walk = '', bar = []
        const sorted = (set) => [...set].sort((a, b) => a - b)
        const said = (set) => (set.size ? list(sorted(set)) : 'nowhere')
        const draw = (from, to, tone) => ({ rule: { cells: rule, tone: { now: range(from, to) } }, round: { cells: [...walk, ''], tone }, answer: { cells: answer.map(String) } })
        function* either(starts) {
          const ends = yield* row(starts)
          bar = []
          while (rule[at] === '|') { at++; for (const end of yield* row(starts)) ends.add(end); bar = ['bar'] }
          return ends
        }
        function* row(starts) {
          while (at < rule.length && rule[at] !== '|' && rule[at] !== ')') {
            const first = at, bracket = rule[at] === '('
            let ends = yield* part(starts)
            const sides = bracket ? bar : []
            if (rule[at] === '*') {
              const seen = new Set(starts)
              for (;;) {
                const fresh = new Set([...ends].filter((end) => !seen.has(end))), behind = at + 1
                if (!fresh.size) { if (seen.size) yield { at: [...sides, 'stop'], say: `No new end. So the part with the star may end at ${said(seen)}.`, vars: {}, ...draw(first, behind, { good: sorted(seen) }) }; break }
                for (const end of fresh) seen.add(end)
                yield { at: [...sides, 'again'], say: `One copy may end at ${said(fresh)}. That is new, so the next copy may begin there.`, vars: {}, ...draw(first, behind, { kept: sorted(seen).filter((x) => !fresh.has(x)), now: sorted(fresh) }) }
                at = first
                ends = yield* part(fresh)
              }
              at++
              ends = seen
            } else if (sides.length && starts.size) yield { at: sides, say: `All sides together may end at ${said(ends)}.`, vars: {}, ...draw(first, at, { good: sorted(ends) }) }
            starts = ends
          }
          return new Set(starts)
        }
        function* part(starts) {
          const sign = rule[at++]
          if (sign === '(') { const ends = yield* either(starts); at++; return ends }
          const ends = new Set([...starts].filter((i) => walk[i] === sign).map((i) => i + 1))
          if (starts.size) yield { at: 'letter', say: `${sign} may begin at ${said(starts)}. ${ends.size ? `So it may end at ${said(ends)}.` : `No ${sign} comes there, so it ends nowhere.`}`, vars: { sign }, ...draw(at - 1, at, { pair: sorted(starts).filter((i) => !ends.has(i)), good: sorted(ends) }) }
          return ends
        }
        for (const one of rounds) {
          walk = one
          at = 0
          yield { at: [...(answer.length ? [] : ['begin']), 'round'], say: `${answer.length ? 'The next round is' : 'The first round is'} ${quote(walk)}. The whole rule has to begin at place 0.`, vars: {}, ...draw(0, 0, { now: [0] }) }
          const ends = yield* either(new Set([0])), fits = ends.has(walk.length), last = bar
          answer.push(fits)
          yield { at: [...last, 'end'], say: `The whole rule may end ${ends.size ? `at ${said(ends)}` : 'nowhere'}. ${quote(walk)} ends at ${walk.length}: ${fits}.`.replace(' the empty', ' The empty'), vars: {}, ...draw(0, 0, fits ? { good: [walk.length] } : { bad: [walk.length] }) }
        }
        return answer
      },
      code: {
        python: `
def rounds_keep_to_rule(rule, rounds):
    at, walk = 0, ""                                      #@ begin

    def either(starts):
        nonlocal at
        ends = row(starts)
        while rule[at:at + 1] == "|":
            at += 1                                       #@ bar
            ends = ends | row(starts)                     #@ bar
        return ends

    def row(starts):
        nonlocal at
        while at < len(rule) and rule[at] not in "|)":
            first = at
            ends = part(starts)
            if rule[at:at + 1] == "*":
                seen = set(starts)
                while True:
                    fresh = ends - seen                   #@ again stop
                    if not fresh:                         #@ stop
                        break                             #@ stop
                    seen |= fresh                         #@ again
                    at = first                            #@ again
                    ends = part(fresh)                    #@ again
                at += 1                                   #@ stop
                ends = seen                               #@ stop
            starts = ends
        return starts

    def part(starts):
        nonlocal at
        sign = rule[at]
        at += 1
        if sign == "(":
            ends = either(starts)
            at += 1
            return ends
        return {i + 1 for i in starts if walk[i:i + 1] == sign}  #@ letter

    answer = []
    for walk in rounds:                                   #@ round
        at = 0                                            #@ round
        answer.append(len(walk) in either({0}))           #@ end
    return answer
`,
        js: SLOW,
        java: `
import java.util.*;

class Solution {
  static String rule, walk;
  static int at;

  static boolean next(char sign) {
    return at < rule.length() && rule.charAt(at) == sign;
  }

  static BitSet either(BitSet starts) {
    BitSet ends = row(starts);
    while (next('|')) {
      at++;                                               //@ bar
      ends.or(row(starts));                               //@ bar
    }
    return ends;
  }

  static BitSet row(BitSet starts) {
    starts = (BitSet) starts.clone();
    while (at < rule.length() && !next('|') && !next(')')) {
      int first = at;
      BitSet ends = part(starts);
      if (next('*')) {
        BitSet seen = (BitSet) starts.clone();
        while (true) {
          ends.andNot(seen);                              //@ again stop
          if (ends.isEmpty()) break;                      //@ stop
          seen.or(ends);                                  //@ again
          at = first;                                     //@ again
          ends = part(ends);                              //@ again
        }
        at++;                                             //@ stop
        ends = seen;                                      //@ stop
      }
      starts = ends;
    }
    return starts;
  }

  static BitSet part(BitSet starts) {
    char sign = rule.charAt(at++);
    if (sign == '(') {
      BitSet ends = either(starts);
      at++;
      return ends;
    }
    BitSet ends = new BitSet();                           //@ letter
    for (int i = starts.nextSetBit(0); i >= 0; i = starts.nextSetBit(i + 1)) {  //@ letter
      if (i < walk.length() && walk.charAt(i) == sign) ends.set(i + 1);  //@ letter
    }
    return ends;                                          //@ letter
  }

  static boolean[] roundsKeepToRule(String text, String[] rounds) {
    rule = text;                                          //@ begin
    boolean[] answer = new boolean[rounds.length];        //@ begin
    for (int k = 0; k < rounds.length; k++) {
      walk = rounds[k];                                   //@ round
      at = 0;                                             //@ round
      BitSet start = new BitSet();
      start.set(0);
      answer[k] = either(start).get(walk.length());       //@ end
    }
    return answer;
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

typedef unordered_set<int> Places;

struct Reader {
  const string& rule;
  const string& walk;
  size_t at = 0;

  bool next(char sign) { return at < rule.size() && rule[at] == sign; }

  Places either(const Places& starts) {
    Places ends = row(starts);
    while (next('|')) {
      at++;                                               //@ bar
      for (int end : row(starts)) ends.insert(end);       //@ bar
    }
    return ends;
  }

  Places row(Places starts) {
    while (at < rule.size() && !next('|') && !next(')')) {
      const size_t first = at;
      Places ends = part(starts);
      if (next('*')) {
        Places seen = starts;
        while (true) {
          Places fresh;                                   //@ again stop
          for (int end : ends) if (!seen.count(end)) fresh.insert(end);  //@ again stop
          if (fresh.empty()) break;                       //@ stop
          seen.insert(fresh.begin(), fresh.end());        //@ again
          at = first;                                     //@ again
          ends = part(fresh);                             //@ again
        }
        at++;                                             //@ stop
        ends = seen;                                      //@ stop
      }
      starts = ends;
    }
    return starts;
  }

  Places part(const Places& starts) {
    const char sign = rule[at++];
    if (sign == '(') {
      Places ends = either(starts);
      at++;
      return ends;
    }
    Places ends;                                          //@ letter
    for (int i : starts) {                                //@ letter
      if (i < (int)walk.size() && walk[i] == sign) ends.insert(i + 1);  //@ letter
    }
    return ends;                                          //@ letter
  }
};

vector<bool> roundsKeepToRule(const string& rule, const vector<string>& rounds) {
  vector<bool> answer;                                    //@ begin
  for (const string& walk : rounds) {                     //@ round
    Reader reader{rule, walk};                            //@ round
    answer.push_back(reader.either({0}).count(walk.size()) > 0);  //@ end
  }
  return answer;
}
`,
      },
    },
    {
      id: 'all-spots-at-once',
      name: 'A plan of doors, and all spots at once',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'The plan is drawn in one walk over the m signs. Each letter of a round moves at most m spots, and each of them has at most a few doors. Together that is about 6 million spots at the largest size.',
      idea: [
        'Put the rule into brackets and a full stop behind it. Every sign is a spot, and the full stop is the end. From a letter he comes to the next spot by walking through this room. All the other ways are doors that cost no room.',
        'Draw the doors with a pile of open brackets. From a bracket a door leads to the beginning of each of its sides, and from each bar one to the closing bracket. A star gets a door to it past its part, one back to the beginning of the part, and one on to the next spot.',
        'Now keep **all** spots at which he may be. For each room of the round take the spots with this letter, move them on by one, and then go through all doors until no new spot comes. At the end look whether the full stop is among them.',
      ],
      right: 'Every way through the plan from the first bracket to the full stop is one way to read the rule, with a side chosen at each bar and a number of copies at each star. The set holds exactly the spots that can be reached with the rooms walked so far. How he came to a spot is of no importance for what may follow, so equal spots count once. That is why the set never has more than m + 3 spots, however many ways there are.',
      use: 'Whenever something has many ways to go on and only the present state counts: patterns in texts, games with several possible positions, machines that are not sure where they are.',
      views: { plan: { type: 'graph', label: 'plan: from letters by walking, else by doors', directed: true }, round: { type: 'row', label: 'round', index: false }, answer: { type: 'items', label: 'keeps to the rule' } },
      *steps({ rule, rounds }) {
        const signs = `(${rule}).`, end = signs.length - 1, doors = Array.from(signs, () => []), open = [], answer = []
        const nodes = [...signs.slice(0, end), 'end'], pos = spots(signs), walks = range(0, end).filter((p) => /[a-z]/.test(signs[p])).map((p) => [p, p + 1])
        const draw = (tone = {}, fresh = []) => ({ plan: { nodes, pos, edges: [...walks, ...doors.flatMap((to, p) => to.map((q) => [p, q]))].filter(([p, q], i, all) => all.findIndex(([x, y]) => x === p && y === q) === i), tone, paths: { now: fresh } }, answer: { cells: answer.map(String) } })
        const may = (now) => { const next = [...new Set(now.filter((p) => /[a-z]/.test(signs[p])).sort((a, b) => a - b).map((p) => signs[p]))], over = now.includes(end); return next.length ? `Next may come ${list(next, 'or')}${over ? ', or nothing more' : ''}.` : over ? 'Nothing more may come.' : 'There is no way on.' }
        yield { at: 'begin', say: 'Brackets around the rule and an end behind it. Each sign is a spot, and each letter leads to the next one.', vars: {}, ...draw(), round: { cells: rounds[0] || [''] } }
        for (let i = 0; i < end; i++) {
          let first = i
          const at = [], fresh = [], said = [], door = (p, q) => { doors[p].push(q); fresh.push([p, q]) }
          if (signs[i] === '(') { open.push([i]); door(i, i + 1); at.push('open'); said.push(i ? 'A bracket opens: a door to its first side.' : 'The outer bracket: a door to the beginning of the rule.') }
          else if (signs[i] === '|') { const group = open.at(-1); door(group[0], i + 1); group.push(i); at.push('bar'); said.push('A bar: a door from the bracket to the side behind it.') }
          else if (signs[i] === ')') { const group = open.pop(); first = group[0]; for (const bar of group.slice(1)) door(bar, i); door(i, i + 1); at.push('close'); said.push(`The bracket closes: ${group.length > 1 ? 'its bars lead here, and ' : ''}a door leads on.`) }
          if (signs[i + 1] === '*') { door(first, i + 1); door(i + 1, first); door(i + 1, i + 2); at.push('star'); said.push('The star: doors past it, back, and on.') }
          if (at.length) yield { at, say: said.join(' '), vars: { i }, ...draw({ now: [i, ...(at.includes('star') ? [i + 1] : [])] }, fresh) }
        }
        const spread = (list) => { const seen = new Set(list); for (const p of seen) for (const q of doors[p]) seen.add(q); return [...seen] }
        for (const walk of rounds) {
          let now = spread([0])
          yield { at: 'start', say: `${quote(walk)}: before the first room he may be at all these spots. ${may(now)}`.replace(/^t/, 'T'), vars: {}, ...draw({ pair: now }), round: { cells: walk || [''], tone: {} } }
          for (let k = 0; k < walk.length; k++) {
            const there = now.filter((p) => signs[p] === walk[k])
            now = spread(there.map((p) => p + 1))
            yield { at: 'step', say: there.length ? `Room ${walk[k]}, and then through the doors. ${may(now)}` : `Room ${walk[k]}: he was at no spot with this letter. No spot is left.`, vars: { room: walk[k] }, ...draw({ pair: now }, there.map((p) => [p, p + 1])), round: { cells: walk, tone: { kept: range(0, k), [there.length ? 'now' : 'bad']: [k] } } }
          }
          const fits = now.includes(end)
          answer.push(fits)
          yield { at: 'end', say: fits ? 'The round is over and the end is among the spots: true.' : 'The round is over and the end is not among the spots: false.', vars: {}, ...draw(fits ? { good: [end], pair: now.filter((p) => p !== end) } : { pair: now, bad: [end] }), round: { cells: walk || [''], tone: { [fits ? 'good' : 'bad']: range(0, walk.length) } } }
        }
        return answer
      },
      code: {
        python: `
def rounds_keep_to_rule(rule, rounds):
    signs, end = f"({rule}).", len(rule) + 2              #@ begin
    doors, open_ = [[] for _ in signs], []                #@ begin
    for i in range(end):
        first = i
        if signs[i] == "(":                               #@ open
            open_.append([i])                             #@ open
            doors[i].append(i + 1)                        #@ open
        elif signs[i] == "|":                             #@ bar
            group = open_[-1]                             #@ bar
            doors[group[0]].append(i + 1)                 #@ bar
            group.append(i)                               #@ bar
        elif signs[i] == ")":                             #@ close
            first, *bars = open_.pop()                    #@ close
            for bar in bars:                              #@ close
                doors[bar].append(i)                      #@ close
            doors[i].append(i + 1)                        #@ close
        if signs[i + 1] == "*":                           #@ star
            doors[first].append(i + 1)                    #@ star
            doors[i + 1] += [first, i + 2]                #@ star

    def spread(spots):                                    #@ start step
        seen = bytearray(end + 1)                         #@ start step
        for p in spots:                                   #@ start step
            seen[p] = 1                                   #@ start step
        for p in spots:                                   #@ start step
            for q in doors[p]:                            #@ start step
                if not seen[q]:                           #@ start step
                    seen[q] = 1                           #@ start step
                    spots.append(q)                       #@ start step
        return spots                                      #@ start step

    answer = []
    for walk in rounds:
        now = spread([0])                                 #@ start
        for room in walk:
            there = [p for p in now if signs[p] == room]  #@ step
            now = spread([p + 1 for p in there])          #@ step
        answer.append(end in now)                         #@ end
    return answer
`,
        js: QUICK,
        java: `
import java.util.*;

class Solution {
  static List<Integer> spread(List<Integer> spots, List<List<Integer>> doors) {  //@ start step
    boolean[] seen = new boolean[doors.size()];           //@ start step
    for (int p : spots) seen[p] = true;                   //@ start step
    for (int k = 0; k < spots.size(); k++) {              //@ start step
      for (int q : doors.get(spots.get(k))) {             //@ start step
        if (seen[q]) continue;                            //@ start step
        seen[q] = true;                                   //@ start step
        spots.add(q);                                     //@ start step
      }
    }
    return spots;                                         //@ start step
  }

  static boolean[] roundsKeepToRule(String rule, String[] rounds) {
    String signs = "(" + rule + ").";                     //@ begin
    int end = signs.length() - 1;                         //@ begin
    List<List<Integer>> doors = new ArrayList<>();        //@ begin
    for (int i = 0; i <= end; i++) doors.add(new ArrayList<>());  //@ begin
    Deque<List<Integer>> open = new ArrayDeque<>();       //@ begin
    for (int i = 0; i < end; i++) {
      int first = i;
      if (signs.charAt(i) == '(') {                       //@ open
        open.push(new ArrayList<>(List.of(i)));           //@ open
        doors.get(i).add(i + 1);                          //@ open
      } else if (signs.charAt(i) == '|') {                //@ bar
        List<Integer> group = open.peek();                //@ bar
        doors.get(group.get(0)).add(i + 1);               //@ bar
        group.add(i);                                     //@ bar
      } else if (signs.charAt(i) == ')') {                //@ close
        List<Integer> group = open.pop();                 //@ close
        first = group.get(0);                             //@ close
        for (int k = 1; k < group.size(); k++) doors.get(group.get(k)).add(i);  //@ close
        doors.get(i).add(i + 1);                          //@ close
      }
      if (signs.charAt(i + 1) == '*') {                   //@ star
        doors.get(first).add(i + 1);                      //@ star
        doors.get(i + 1).addAll(List.of(first, i + 2));   //@ star
      }
    }

    boolean[] answer = new boolean[rounds.length];
    for (int k = 0; k < rounds.length; k++) {
      List<Integer> now = spread(new ArrayList<>(List.of(0)), doors);  //@ start
      for (char room : rounds[k].toCharArray()) {
        List<Integer> there = new ArrayList<>();          //@ step
        for (int p : now) if (signs.charAt(p) == room) there.add(p + 1);  //@ step
        now = spread(there, doors);                       //@ step
      }
      answer[k] = now.contains(end);                      //@ end
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<bool> roundsKeepToRule(const string& rule, const vector<string>& rounds) {
  const string signs = "(" + rule + ").";                 //@ begin
  const int end = signs.size() - 1;                       //@ begin
  vector<vector<int>> doors(end + 1), open;               //@ begin
  for (int i = 0; i < end; i++) {
    int first = i;
    if (signs[i] == '(') {                                //@ open
      open.push_back({i});                                //@ open
      doors[i].push_back(i + 1);                          //@ open
    } else if (signs[i] == '|') {                         //@ bar
      vector<int>& group = open.back();                   //@ bar
      doors[group[0]].push_back(i + 1);                   //@ bar
      group.push_back(i);                                 //@ bar
    } else if (signs[i] == ')') {                         //@ close
      const vector<int> group = open.back();              //@ close
      open.pop_back();                                    //@ close
      first = group[0];                                   //@ close
      for (size_t k = 1; k < group.size(); k++) doors[group[k]].push_back(i);  //@ close
      doors[i].push_back(i + 1);                          //@ close
    }
    if (signs[i + 1] == '*') {                            //@ star
      doors[first].push_back(i + 1);                      //@ star
      doors[i + 1].insert(doors[i + 1].end(), {first, i + 2});  //@ star
    }
  }

  auto spread = [&](vector<int> spots) {                  //@ start step
    vector<char> seen(end + 1, 0);                        //@ start step
    for (int p : spots) seen[p] = 1;                      //@ start step
    for (size_t k = 0; k < spots.size(); k++) {           //@ start step
      for (int q : doors[spots[k]]) {                     //@ start step
        if (seen[q]) continue;                            //@ start step
        seen[q] = 1;                                      //@ start step
        spots.push_back(q);                               //@ start step
      }
    }
    return spots;                                         //@ start step
  };

  vector<bool> answer;
  for (const string& walk : rounds) {
    vector<int> now = spread({0});                        //@ start
    for (char room : walk) {
      vector<int> there;                                  //@ step
      for (int p : now) if (signs[p] == room) there.push_back(p + 1);  //@ step
      now = spread(there);                                //@ step
    }
    answer.push_back(count(now.begin(), now.end(), end) > 0);  //@ end
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Lets the bar part only its neighbours', js: plain(QUICK).replace("const signs = '(' + rule + ').'", "rule = rule.replace(/[a-z]\\*?(\\|[a-z]\\*?)+/g, (x) => '(' + x + ')');\n  const signs = '(' + rule + ').'") },
    { name: 'Is content with a beginning that fits', js: plain(QUICK).replace('for (const room of walk) {', 'for (const room of walk) {\n      if (now.includes(end)) return true;') },
    { name: 'Forgets where the bracket began', js: plain(QUICK).replace('first = group[0];', '') },
    { name: 'Wants at least one copy', js: plain(QUICK).replace('doors[first].push(i + 1);', '') },
    { name: 'Lets the star take all it can', js: plain(SLOW).replace('ends = seen;', 'ends = new Set(seen.size ? [Math.max(...seen)] : []);') },
    { name: 'Loses a side between two bars', js: plain(QUICK).replace('doors[group[0]].push(i + 1);', 'group.side = i + 1;').replace('first = group[0];', 'first = group[0];\n      if (group.side) doors[first].push(group.side);') },
    { name: 'Follows only one door', js: plain(QUICK).replace('for (const p of spots) {', 'for (const p of [...spots]) {') },
  ],
  mistakes: [
    { title: 'A bar that chooses between two letters', text: 'In `kl|mn` the bar does not choose between l and m. It reaches to the next bracket on both sides, or to the ends of the rule, so the choice is between kl and mn. Brackets around the whole rule make the outermost bar a case like all others.', wrong: 'Lets the bar part only its neighbours', shows: { rule: 'kl|mn', rounds: ['kl', 'kln'] } },
    { title: 'Trying one way after the other', text: 'Choose a side, go on, and come back when it did not work: with `(a|a)*b` and a round of 30 times a there are more than a billion ways, and all of them fail. The ready-made patterns of Python and JavaScript work like this too. Keep the set of spots instead, where equal spots count once.' },
    { title: 'A star that takes all it can', text: 'With `s*s` and the round ss the star has to leave one s for the letter behind it. How many copies are right shows only later. So keep all possible numbers of copies open instead of taking the largest one.', wrong: 'Lets the star take all it can', shows: { rule: 's*s', rounds: ['ss'] } },
    { title: 'Running in circles without a room', text: 'In `(a*)*` a copy of the bracket can be empty. Doors then lead from the inner star to the outer one and back again, and a program that follows them without marks never comes back. Mark each spot when it is reached, and go on from it only once per room.' },
    { title: 'Going through one door only', text: 'Behind a room several doors can follow each other: out of the inner bracket, back over the star, into the next side. New spots have to be looked through as well, until none is added.', wrong: 'Follows only one door', shows: { rule: '(ab*)*', rounds: ['aba', ''] } },
  ],
  questions: [
    { q: 'Can I use the patterns that my language already has?', a: 'For short rounds the answers are the same. But in many languages, Python and JavaScript among them, they try one way after the other. With two equal sides under a star, a few dozen letters are enough to keep them busy for years.' },
    { q: 'Why is the plan called a machine without a fixed state?', a: 'A machine with a table is in exactly one state after each letter. Here several spots are possible at the same time, because a letter does not tell which side was meant. The usual name is nondeterministic finite automaton, NFA for short.' },
    { q: 'Could each set of spots become one state of a table?', a: 'Yes, and then each letter costs only one look-up. But there can be very many sets: for the rule that the 59th room from the end must be an a there are 2 to the power of 59. What is often done is to write down only the sets that really occur, as they occur.' },
    { q: 'What do I need the pile for?', a: 'A closing bracket has to know where its opening one stood, because a star behind it leads back there. Brackets inside have been closed before, so it is always the one that was opened last. The bars wait on the pile as well, for the closing bracket they lead to.' },
    { q: 'How would a point for any room or a plus sign be added?', a: 'A point is a letter that agrees with every room. A plus is a star without the door past its part: one copy has to be there, and the door back stays.' },
  ],
  related: ['match-with-repeated-letters', 'calculator-with-brackets', 'points-that-behave-the-same', 'table-that-never-looks-back', 'how-many-texts-avoid-a-word'],
}
