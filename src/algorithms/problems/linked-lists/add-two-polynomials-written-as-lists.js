const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pairs = (list) => range(0, Math.floor(list.length / 2)).map((i) => [list[2 * i], list[2 * i + 1]])
/** A term as people write it: 4x^7, -x, 5. */
const term = ([f, e]) => (e === 0 ? `${f}` : `${Math.abs(f) === 1 ? (f < 0 ? '-' : '') : f}x${e === 1 ? '' : `^${e}`}`)
const whole = (terms) => (terms.length ? terms.map((t, i) => (i && t[0] > 0 ? `+ ${term(t)}` : i ? `- ${term([-t[0], t[1]])}` : term(t))).join(' ') : 'nothing')
const falls = (terms) => terms.every(([f, e], i) => f !== 0 && e >= 0 && (!i || terms[i - 1][1] > e))

/** Both lists for the pictures, a above and b below. `i` and `j` say how many terms are used up. */
function both(a, b, i = 0, j = 0, now = [], at = {}) {
  const n = a.length, cells = [...a, ...b], next = [...range(0, n).map((k) => (k + 1 < n ? k + 1 : null)), ...range(0, b.length).map((k) => (k + 1 < b.length ? n + k + 1 : null))]
  const nodes = ([list, k]) => (list === 'a' ? [2 * k, 2 * k + 1] : [n + 2 * k, n + 2 * k + 1]), lit = now.flatMap(nodes)
  const gone = [...range(0, 2 * i), ...range(n, n + 2 * j)].filter((k) => !lit.includes(k))
  return { cells, next, row: cells.map((_, k) => (k < n ? 0 : 1)), tone: { now: lit, gone }, at }
}
const LISTS = { type: 'list', label: 'a above, b below: factor, exponent, factor …' }
const SUM = { type: 'row', label: 'the terms of the sum', index: false }
const sum = (terms, tone = {}) => ({ cells: terms.length ? terms.map(term) : ['–'], tone })
/** Falling exponents for both lists, out of one pool, so that many of them are equal. */
function rolled(r, n, top, factor) {
  const pool = [], a = [], b = []
  for (let e = r.int(0, Math.max(1, Math.floor(top / (2 * n + 1)))); pool.length < Math.ceil(1.3 * n); e += r.int(1, Math.max(1, Math.floor(top / (2 * n + 1))))) pool.push(e)
  for (const e of pool.reverse()) {
    const f = factor()
    if (a.length < 2 * n && r.chance(0.7)) a.push(f, e)
    if (b.length < 2 * n && r.chance(0.7)) b.push(r.chance(0.3) && a[a.length - 1] === e ? -f : factor(), e)
  }
  return { a, b }
}

/** A right answer as a text, and the wrong ones are this text with one place changed. */
const MERGE = `
function addPolynomials(a, b) {
  const start = new ListNode(0);
  let last = start;
  while (a || b) {
    let factor, power;
    if (!b || (a && a.next.value > b.next.value)) {
      factor = a.value; power = a.next.value; a = a.next.next;
    } else if (!a || b.next.value > a.next.value) {
      factor = b.value; power = b.next.value; b = b.next.next;
    } else {
      factor = a.value + b.value; power = a.next.value;
      a = a.next.next; b = b.next.next;
    }
    if (factor !== 0) {
      last.next = new ListNode(factor, new ListNode(power));
      last = last.next.next;
    }
  }
  return start.next;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), MERGE)

export default {
  rank: 9011,
  title: 'Add two polynomials written as lists',
  known: ['merge step of merge sort', 'sparse polynomials'],
  also: ['polynomial addition with linked lists', 'add two polynomials represented as linked lists', 'merge two lists and combine equal keys'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'linked-lists': 'two-lists', numbers: 'powers-and-sequences' },
  tags: ['linked list', 'two pointers'],
  topics: ['linked-lists'],
  about: 'Two polynomials are kept as linked lists of factors and exponents. Add them, and leave out every term that vanishes.',

  task: [
    'A pocket calculator keeps a polynomial as a linked list. Each term takes **two nodes**: first its factor, then its exponent. So 4x^7 - 2x^3 + 5 is the list 4, 7, -2, 3, 5, 0. The exponents fall from term to term, and no factor is 0. A polynomial without any term is an empty list.',
    'You get the first nodes `a` and `b` of two such lists. Add the two polynomials and return the first node of the sum, written in the same way: exponents that fall, each of them at most once, and no term with the factor 0.',
  ],
  call: {
    name: 'addPolynomials',
    takes: {
      a: { type: 'list', label: 'First polynomial', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 8 },
      b: { type: 'list', label: 'Second polynomial', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'list',
    valid({ a, b }) {
      for (const [name, list] of [['first', a], ['second', b]]) {
        if (list.length % 2) return `Each term needs two numbers, but the ${name} list has ${list.length}.`
        if (!falls(pairs(list))) return `In the ${name} list a factor is 0, or the exponents do not fall, or one is negative.`
      }
    },
  },
  examples: [
    { in: { a: [4, 7, -2, 3, 5, 0], b: [6, 4, 2, 3, 1, 1] }, out: [4, 7, 6, 4, 1, 1, 5, 0], why: '4x^7 - 2x^3 + 5 and 6x^4 + 2x^3 + x. The two terms with x^3 add up to 0 and vanish. The sum is 4x^7 + 6x^4 + x + 5.' },
    { in: { a: [3, 8, -1, 2], b: [-3, 8, 1, 2] }, out: [], why: 'Both terms vanish, so the sum has no term at all.' },
    { in: { a: [], b: [-7, 60, 9, 12] }, out: [-7, 60, 9, 12], why: 'The first polynomial is empty, so the sum is the second one.' },
  ],
  limits: [
    { is: '0 to 50,000 terms in each polynomial', so: 'Looking for the place of each term from the front costs billions of steps.', met: ({ a, b }) => a.length === 100000 && b.length === 100000 },
    { is: 'Exponents up to 1,000,000,000', so: 'An array with a place for each exponent does not fit into memory.' },
    { is: 'Factors from -1,000,000,000 to 1,000,000,000', so: 'Two of them add up to 2,000,000,000 at most, which still fits into 32 bits.' },
  ],
  hints: [
    'Which terms can be the first one of the sum? Look at the first exponents of both lists.',
    'What do you do with the two terms if their exponents are equal? And how far do you go on in each list then?',
    'When one list is used up, what is left of the other one belongs to the sum as it is.',
  ],
  asks: {
    views: { lists: LISTS, sum: SUM },
    *steps({ a, b }) {
      const [p, q] = [pairs(a), pairs(b)], powers = [...new Set([...p, ...q].map(([, e]) => e))].sort((x, y) => y - x), out = []
      yield { say: `The first list says ${whole(p)}, the second one ${whole(q)}.`, lists: both(a, b), sum: sum(out) }
      const some = powers.slice(0, 5)
      for (const e of some) {
        const i = p.findIndex((t) => t[1] === e), j = q.findIndex((t) => t[1] === e), now = [...(i < 0 ? [] : [['a', i]]), ...(j < 0 ? [] : [['b', j]])], f = (p[i]?.[0] ?? 0) + (q[j]?.[0] ?? 0)
        if (f) out.push([f, e])
        yield { say: now.length > 1 ? `Exponent ${e} stands in both: ${p[i][0]} and ${q[j][0]} make ${f}.${f ? '' : ' The term vanishes.'}` : `Exponent ${e} stands only in the ${i < 0 ? 'second' : 'first'} list, so ${term([f, e])} is taken as it is.`, lists: both(a, b, 0, 0, now), sum: sum(out, f ? { now: [out.length - 1] } : {}) }
      }
      for (const e of powers.slice(5)) { const f = (p.find((t) => t[1] === e)?.[0] ?? 0) + (q.find((t) => t[1] === e)?.[0] ?? 0); if (f) out.push([f, e]) }
      yield { say: `The sum is ${whole(out)}. ${out.length ? 'Return it as a list of factors and exponents.' : 'Return an empty list.'}`, lists: both(a, b), sum: sum(out, { good: range(0, out.length) }) }
    },
  },
  hidden: [
    { name: 'Nothing and nothing', in: { a: [], b: [] }, breaks: 'Reading the exponent of a term that does not exist. The sum of two empty lists is empty.' },
    { name: 'A zero in the middle', in: { a: [5, 9, 8, 6, 2, 1], b: [1, 9, -8, 6, 3, 1] }, breaks: 'Keeping 0x^6 in the sum. It is not a term, and the terms around it have to be tied together.', catches: ['Keeps terms with the factor 0'] },
    { name: 'One ends long before the other', in: { a: [2, 30], b: [7, 21, 4, 15, -6, 8, 1, 0] }, breaks: 'Stopping when one of the lists is used up. Four more terms wait in the second one.', catches: ['Stops when one list is used up'] },
    { name: 'A sum below zero', in: { a: [-5, 4, 3, 2], b: [2, 4, -9, 2] }, breaks: 'Keeping only terms with a factor above 0. Here the sum is -3x^4 - 6x^2.', catches: ['Keeps only factors above 0'] },
    { name: 'Equal, and then one goes on', in: { a: [1, 5, 1, 4], b: [1, 5, 1, 3] }, breaks: 'Going on in one list only after two terms were added. Then the other x^5 is taken once more.', catches: ['Goes on in only one list after adding'] },
    { name: 'The ends of the range', in: { a: [1000000000, 1000000000, -1000000000, 7, 1, 0], b: [1000000000, 1000000000, -1000000000, 7, -1, 0] }, breaks: 'An array with a place for each exponent, or a 0 as exponent that is taken for the end of the list.' },
    { name: 'A thousand terms by chance', size: 1000, make: 'random', breaks: 'Any slip in two long lists in which about a third of the exponents are equal.', catches: ['Keeps terms with the factor 0', 'Hangs equal exponents side by side'] },
    { name: 'Largest size, one behind the other', size: 50000, make: 'worst', want: ({ a, b }) => [...a, ...b], breaks: 'Walking from the front for each term. All terms of the second list belong behind the whole first one.', catches: ['put-each-term-in-from-the-front', 'Stops when one list is used up'] },
    { name: 'Largest size, exact opposites', size: 50000, make(r, n) {
      const a = range(0, n).flatMap((i) => [r.int(1, 1000000000) * r.pick([1, -1]), 3 * (n - i) - r.int(0, 2)])
      return { a, b: a.map((x, i) => (i % 2 ? x : -x)) }
    }, want: () => [], breaks: 'Nodes with the factor 0 that stay in the list. Every single term vanishes here.', catches: ['Keeps terms with the factor 0', 'Hangs equal exponents side by side'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Walking from the front for each term, in lists whose exponents lie far apart and mix with each other.', catches: ['put-each-term-in-from-the-front', 'Takes the smaller exponent first'] },
  ],
  random: (r, n = r.int(1, 4)) => (n > 4 ? rolled(r, n, 1000000000, () => r.int(1, 1000000000) * r.pick([1, -1])) : rolled(r, n, 9, () => r.int(1, 4) * r.pick([1, -1]))),
  worst: (n) => ({ a: range(0, n).flatMap((i) => [1 + (i % 9), 2 * n - i]), b: range(0, n).flatMap((i) => [1 + (i % 7), n - i]) }),

  approaches: [
    {
      id: 'put-each-term-in-from-the-front',
      name: 'Put each term of b into the list a',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each term of b walks along a from the front. If all its exponents are smaller, 50,000 terms pass more than 50,000 others each time, about 3.7 billion steps.',
      idea: [
        'The first list becomes the sum. Take the terms of b one after the other, and walk from the front over all terms with a larger exponent.',
        'If the next term has the same exponent, add the factor to it. If that makes 0, take the term out of the list. Otherwise hang the two nodes of b in at this place. A node in front of the list, the **dummy**, makes the front a place like any other.',
      ],
      right: 'After each term the list is in order again and holds the sum of a and the terms used so far. Only the place behind the larger exponents can keep the order, and equal exponents never stand side by side, because they are added at once.',
      use: 'When only a few terms are to be added to a long polynomial.',
      views: { rest: { type: 'row', label: 'the terms of b', index: false }, sum: { type: 'row', label: 'the list a, which becomes the sum', index: false } },
      *steps({ a, b }) {
        const list = pairs(a), rest = pairs(b)
        const draw = (j, tone = {}) => ({ rest: { ...sum(rest), tone: { gone: range(0, Math.min(j, rest.length)), now: j < rest.length && j >= 0 ? [j] : [] } }, sum: sum(list, tone) })
        yield { at: 'begin', say: `The sum begins as ${whole(list)}.`, ...draw(-1) }
        for (const [j, t] of rest.entries()) {
          const place = list.findIndex(([, e]) => e <= t[1]), at = place < 0 ? list.length : place, walk = at ? [`Walk over ${list.slice(0, at).map(term).join(', ')}.`] : []
          if (list[at]?.[1] === t[1]) {
            const was = list[at][0]
            list[at] = [was + t[0], t[1]]
            const gone = list[at][0] === 0
            if (gone) list.splice(at, 1)
            yield { at: [...(at ? ['walk'] : []), 'add', ...(gone ? ['out'] : [])], say: [...walk, `Exponent ${t[1]} is there: ${was} and ${t[0]} make ${was + t[0]}.`, ...(gone ? ['Take the term out.'] : [])].join(' '), ...draw(j, gone ? {} : { now: [at] }) }
          } else {
            list.splice(at, 0, t)
            yield { at: [...(at ? ['walk'] : []), 'hang'], say: [...walk, `${at ? 'Then hang' : 'Hang'} ${term(t)} in ${at === list.length - 1 ? 'at the end' : `before ${term(list[at + 1])}`}.`].join(' '), ...draw(j, { now: [at] }) }
          }
        }
        yield { at: 'end', say: `All terms of b are used. The sum is ${whole(list)}.`, ...draw(rest.length, { good: range(0, list.length) }) }
        return list.flat()
      },
      code: {
        python: `
def add_polynomials(a, b):
    dummy = ListNode(0, a)                     #@ begin
    while b:
        node, rest = dummy, b.next.next
        while node.next and node.next.next.value > b.next.value:
            node = node.next.next              #@ walk
        after = node.next
        if after and after.next.value == b.next.value:
            after.value += b.value             #@ add
            if after.value == 0:
                node.next = after.next.next    #@ out
        else:
            node.next = b                      #@ hang
            b.next.next = after                #@ hang
        b = rest
    return dummy.next                          #@ end
`,
        js: `
function addPolynomials(a, b) {
  const dummy = new ListNode(0, a);            //@ begin
  while (b) {
    const rest = b.next.next;
    let node = dummy;
    while (node.next && node.next.next.value > b.next.value) {
      node = node.next.next;                   //@ walk
    }
    const after = node.next;
    if (after && after.next.value === b.next.value) {
      after.value += b.value;                  //@ add
      if (after.value === 0) node.next = after.next.next;   //@ out
    } else {
      node.next = b;                           //@ hang
      b.next.next = after;                     //@ hang
    }
    b = rest;
  }
  return dummy.next;                           //@ end
}
`,
        java: `
class Solution {
  static ListNode addPolynomials(ListNode a, ListNode b) {
    ListNode dummy = new ListNode(0, a);       //@ begin
    while (b != null) {
      ListNode node = dummy, rest = b.next.next;
      while (node.next != null && node.next.next.value > b.next.value) {
        node = node.next.next;                 //@ walk
      }
      ListNode after = node.next;
      if (after != null && after.next.value == b.next.value) {
        after.value += b.value;                //@ add
        if (after.value == 0) node.next = after.next.next;   //@ out
      } else {
        node.next = b;                         //@ hang
        b.next.next = after;                   //@ hang
      }
      b = rest;
    }
    return dummy.next;                         //@ end
  }
}
`,
        cpp: `
ListNode* addPolynomials(ListNode* a, ListNode* b) {
  ListNode* dummy = new ListNode(0, a);        //@ begin
  while (b) {
    ListNode *node = dummy, *rest = b->next->next;
    while (node->next && node->next->next->value > b->next->value) {
      node = node->next->next;                 //@ walk
    }
    ListNode* after = node->next;
    if (after && after->next->value == b->next->value) {
      after->value += b->value;                //@ add
      if (after->value == 0) node->next = after->next->next;   //@ out
    } else {
      node->next = b;                          //@ hang
      b->next->next = after;                   //@ hang
    }
    b = rest;
  }
  return dummy->next;                          //@ end
}
`,
      },
    },
    {
      id: 'walk-along-both',
      name: 'Walk along both lists at the same time',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each term of both lists is looked at once, so there are at most 100,000 rounds.',
      idea: [
        'The exponents fall in both lists. So the next term of the sum is always one of the two that stand in front, the one with the **larger exponent**. Take it and go on in its list.',
        'If both exponents are equal, add the factors and go on in both lists. Only if the factor is not 0 does the term get into the sum.',
        'If one list is used up, the terms of the other one are taken as they are, one after the other.',
      ],
      right: 'All terms that are left have smaller exponents than the one that was just taken, or the sum of two. So the exponents of the sum fall. Each term is used exactly once, and two with the same exponent always stand in front at the same moment, because everything larger has gone by then.',
      use: 'The step for putting two sorted lists together, with one more rule for equal ones. Large tables are added in the same way when most of their places are empty.',
      views: { lists: LISTS, sum: SUM },
      *steps({ a, b }) {
        const [p, q] = [pairs(a), pairs(b)], out = []
        let i = 0, j = 0
        const at = () => ({ ...(i < p.length ? { a: 2 * i } : {}), ...(j < q.length ? { b: a.length + 2 * j } : {}) })
        yield { at: 'begin', say: `Stand on the first term of each list. The sum is empty.`, lists: both(a, b, 0, 0, [], at()), sum: sum(out) }
        while (i < p.length || j < q.length) {
          const s = p[i], t = q[j]
          if (!t || (s && s[1] > t[1])) {
            out.push(s)
            i++
            yield { at: ['left', 'put'], say: t ? `${s[1]} is larger than ${t[1]}. Take ${term(s)} from a.` : `b is used up. Take ${term(s)} from a.`, lists: both(a, b, i, j, [['a', i - 1]], at()), sum: sum(out, { now: [out.length - 1] }) }
          } else if (!s || t[1] > s[1]) {
            out.push(t)
            j++
            yield { at: ['right', 'put'], say: s ? `${t[1]} is larger than ${s[1]}. Take ${term(t)} from b.` : `a is used up. Take ${term(t)} from b.`, lists: both(a, b, i, j, [['b', j - 1]], at()), sum: sum(out, { now: [out.length - 1] }) }
          } else {
            const f = s[0] + t[0]
            if (f) out.push([f, s[1]])
            i++
            j++
            yield { at: f ? ['both', 'put'] : 'both', say: `Both have the exponent ${s[1]}: ${s[0]} and ${t[0]} make ${f}. ${f ? `Put ${term([f, s[1]])} into the sum` : 'Nothing gets into the sum'}, and go on in both.`, lists: both(a, b, i, j, [['a', i - 1], ['b', j - 1]], at()), sum: sum(out, f ? { now: [out.length - 1] } : {}) }
          }
        }
        yield { at: 'end', say: `Both lists are used up. The sum is ${whole(out)}.`, lists: both(a, b, i, j), sum: sum(out, { good: range(0, out.length) }) }
        return out.flat()
      },
      code: {
        python: `
def add_polynomials(a, b):
    start = last = ListNode(0)                 #@ begin
    while a or b:
        if not b or (a and a.next.value > b.next.value):
            factor, power = a.value, a.next.value      #@ left
            a = a.next.next                    #@ left
        elif not a or b.next.value > a.next.value:
            factor, power = b.value, b.next.value      #@ right
            b = b.next.next                    #@ right
        else:
            factor, power = a.value + b.value, a.next.value   #@ both
            a, b = a.next.next, b.next.next    #@ both
        if factor != 0:
            last.next = ListNode(factor, ListNode(power))     #@ put
            last = last.next.next              #@ put
    return start.next                          #@ end
`,
        js: `
function addPolynomials(a, b) {
  const start = new ListNode(0);               //@ begin
  let last = start;                            //@ begin
  while (a || b) {
    let factor, power;
    if (!b || (a && a.next.value > b.next.value)) {
      [factor, power] = [a.value, a.next.value];   //@ left
      a = a.next.next;                         //@ left
    } else if (!a || b.next.value > a.next.value) {
      [factor, power] = [b.value, b.next.value];   //@ right
      b = b.next.next;                         //@ right
    } else {
      [factor, power] = [a.value + b.value, a.next.value];   //@ both
      a = a.next.next;                         //@ both
      b = b.next.next;                         //@ both
    }
    if (factor !== 0) {
      last.next = new ListNode(factor, new ListNode(power));   //@ put
      last = last.next.next;                   //@ put
    }
  }
  return start.next;                           //@ end
}
`,
        java: `
class Solution {
  static ListNode addPolynomials(ListNode a, ListNode b) {
    ListNode start = new ListNode(0), last = start;   //@ begin
    while (a != null || b != null) {
      int factor, power;
      if (b == null || a != null && a.next.value > b.next.value) {
        factor = a.value;                      //@ left
        power = a.next.value;                  //@ left
        a = a.next.next;                       //@ left
      } else if (a == null || b.next.value > a.next.value) {
        factor = b.value;                      //@ right
        power = b.next.value;                  //@ right
        b = b.next.next;                       //@ right
      } else {
        factor = a.value + b.value;            //@ both
        power = a.next.value;                  //@ both
        a = a.next.next;                       //@ both
        b = b.next.next;                       //@ both
      }
      if (factor != 0) {
        last.next = new ListNode(factor, new ListNode(power));   //@ put
        last = last.next.next;                 //@ put
      }
    }
    return start.next;                         //@ end
  }
}
`,
        cpp: `
ListNode* addPolynomials(ListNode* a, ListNode* b) {
  ListNode *start = new ListNode(0), *last = start;   //@ begin
  while (a || b) {
    int factor, power;
    if (!b || (a && a->next->value > b->next->value)) {
      factor = a->value;                       //@ left
      power = a->next->value;                  //@ left
      a = a->next->next;                       //@ left
    } else if (!a || b->next->value > a->next->value) {
      factor = b->value;                       //@ right
      power = b->next->value;                  //@ right
      b = b->next->next;                       //@ right
    } else {
      factor = a->value + b->value;            //@ both
      power = a->next->value;                  //@ both
      a = a->next->next;                       //@ both
      b = b->next->next;                       //@ both
    }
    if (factor != 0) {
      last->next = new ListNode(factor, new ListNode(power));   //@ put
      last = last->next->next;                 //@ put
    }
  }
  return start->next;                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Keeps terms with the factor 0', js: but(['if (factor !== 0) {', 'if (true) {']) },
    { name: 'Stops when one list is used up', js: but(['while (a || b) {', 'while (a && b) {']) },
    { name: 'Keeps only factors above 0', js: but(['if (factor !== 0) {', 'if (factor > 0) {']) },
    { name: 'Hangs equal exponents side by side', js: but(['a.next.value > b.next.value', 'a.next.value >= b.next.value']) },
    { name: 'Goes on in only one list after adding', js: but(['a = a.next.next; b = b.next.next;', 'a = a.next.next;']) },
    { name: 'Takes the smaller exponent first', js: but(['a.next.value > b.next.value', 'a.next.value < b.next.value'], ['b.next.value > a.next.value', 'b.next.value < a.next.value']) },
  ],
  mistakes: [
    { title: 'A term that is no term', text: 'If 8 and -8 meet, nothing is left. Put a term into the sum only after you have looked at its factor, then nothing has to be taken out again.', wrong: 'Keeps terms with the factor 0', shows: { a: [2, 3, 8, 1], b: [-8, 1] } },
    { title: 'The rest is lost', text: 'A loop that runs while both lists have terms ends with the shorter one. The rest of the longer one belongs to the sum as well.', wrong: 'Stops when one list is used up', shows: { a: [6, 2, 3, 1, 4, 0], b: [5, 2] } },
    { title: 'Going on in one list only', text: 'When two terms are added, both are used up. Whoever goes on only in the first list finds the other term once more in the next round.', wrong: 'Goes on in only one list after adding', shows: { a: [2, 6], b: [5, 6, 1, 3] } },
    { title: 'The wrong direction', text: 'Lists are mostly merged from the smallest to the largest. Here the exponents fall, so the larger one comes first.', wrong: 'Takes the smaller exponent first', shows: { a: [1, 9], b: [1, 4] } },
  ],
  questions: [
    { q: 'Can I hang in the rest of a list at once?', a: 'Yes. When one list is used up, `last.next` can lead directly to what is left of the other one. Then the sum shares these nodes with that list, so nobody may change them later.' },
    { q: 'Would a map from exponent to factor do?', a: 'It would. Add all factors into the map, leave out those that are 0 and sort the exponents. That is slower because of the sorting, and it makes no use of the order that is there already.' },
    { q: 'How are two polynomials multiplied?', a: 'Each term of one meets each term of the other: the factors are multiplied and the exponents added. For each term of the first this gives a list that is in order, and all these lists are added as here.' },
  ],
  related: ['merge-two-sorted-linked-lists', 'add-numbers-written-as-lists'],
}
