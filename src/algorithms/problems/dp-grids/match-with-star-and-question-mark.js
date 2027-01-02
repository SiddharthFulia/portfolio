const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const quoted = (s) => (s ? `“${s}”` : 'nothing')
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const agree = (sign, letter) => sign === '?' || sign === letter
const YES = '✓', NO = '·'
// fits[r][c]: can the first r signs of the label stand for the first c letters of the name
const tableOf = (name, label) => {
  const fits = [upTo(name.length + 1).map((c) => !c)]
  for (const [r, sign] of [...label].entries()) {
    const row = []
    for (const c of upTo(name.length + 1)) row.push(sign === '*' ? fits[r][c] || (c > 0 && row[c - 1]) : c > 0 && fits[r][c - 1] && agree(sign, name[c - 1]))
    fits.push(row)
  }
  return fits
}
// What each sign of the label stands for, the last star as short as possible
const pieces = (name, label) => {
  const fits = tableOf(name, label), out = []
  let c = name.length
  if (!fits[label.length][c]) return null
  for (let r = label.length; r; r--) {
    let from = label[r - 1] === '*' ? c : c - 1
    while (!fits[r - 1][from]) from--
    out.unshift(name.slice(from, c))
    c = from
  }
  return out
}
const meaning = (name, label) => {
  const got = pieces(name, label), of = (sign) => got.filter((_, r) => label[r] === sign), stars = of('*'), marks = of('?')
  const said = [stars.length && `${stars.length > 1 ? 'the stars stand' : 'the star stands'} for ${spoken(stars.map(quoted))}`, marks.length && `${marks.length > 1 ? 'the question marks' : 'the ?'} for ${spoken(marks)}`].filter(Boolean).join(', ')
  return said ? `${said[0].toUpperCase()}${said.slice(1)}.` : 'Every letter is written out.'
}

export default {
  rank: 350,
  title: 'Match with star and question mark',
  known: ['wildcard matching'],
  also: ['glob patterns'],
  level: 'hard',
  sections: ['strings'],
  tags: ['dynamic programming', 'string matching', 'greedy', 'recursion'],
  topics: ['dp-lcs'],
  about: 'In a pattern, ? stands for exactly one letter and * for any number of letters. Does the pattern fit the whole text?',

  task: [
    'In the cellar stand boxes with old labels. Where a single letter is smudged, somebody has written a ? for it. Where a piece of the label is torn off, there is a *. Nobody knows how many letters were on that piece. It may have been a long part of the name, and it may have been empty.',
    'Return true if the whole `name` could once have stood on the `label`, and false if not. A star here stands on its own and may hide letters that are all different.',
  ],
  call: {
    name: 'couldBe',
    takes: {
      name: { type: 'string', label: 'Name', least: 1, upTo: 1000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      label: { type: 'string', label: 'Label', least: 1, upTo: 1000, most: 6, letters: 'a-z?*', lettersSay: 'only small letters, ? and *' },
    },
    gives: 'bool',
  },
  examples: [
    { in: { name: 'potato', label: '*t*?o' }, out: true, why: 'The first star hides “po”, the second one an a, and the ? is a t: po, t, a, t, o.' },
    { in: { name: 'plum', label: 'plum*' }, out: true, why: 'The torn off piece was empty.' },
    { in: { name: 'corn', label: 'co?rn' }, out: false, why: 'The ? was a letter. With it the name on the label had five letters.' },
  ],
  limits: [
    { is: 'The name and the label have 1 to 1,000 signs', so: 'A table for all pairs of beginnings has a million entries. Trying all lengths for a hundred stars would never end.' },
  ],
  hints: [
    'Without stars you would only compare sign by sign. What are the choices when you come to a star?',
    'What is left after a star is again a name and a label, both shorter. How many different pairs of rests can there be?',
    'If you know whether a star can stand for the letters up to here, what do you know about one letter more?',
  ],
  asks: {
    views: { name: { type: 'row', label: 'name', index: false }, label: { type: 'row', label: 'label', index: false } },
    *steps({ name, label }) {
      const draw = (say, a = {}, b = {}) => ({ say, name: { cells: name, tone: a }, label: { cells: label, tone: b } })
      yield draw('Can this label once have said “potato”?', {}, { pair: [0, 2], now: [3] })
      yield draw('Letters that can still be read have to be there, in this order: a t and at the end an o.', { good: [2, 5] }, { good: [1, 4] })
      yield draw('Each ? is exactly one letter, no matter which. Here it can be the second t.', { now: [4] }, { now: [3] })
      yield draw('A star is a piece of any length. The first one hides “po”, the second one only the a.', { pair: [0, 1, 3] }, { pair: [0, 2] })
      yield draw('Nothing may be left over, neither of the name nor of the label. All letters have their place, so return true.', { good: upTo(6) }, { good: upTo(5) })
    },
  },
  hidden: [
    { name: 'A star and too many ?', in: { name: 'fig', label: '*????' }, breaks: 'Code that allows a question mark for no letter at all.', catches: ['Allows a question mark for no letter at all'] },
    { name: 'More stars than letters', in: { name: 'a', label: '***' }, breaks: 'Code that lets a star hide at least one letter.', catches: ['Lets a star hide at least one letter'] },
    { name: 'A star for nothing in the middle', in: { name: 'leek', label: 'le*ek' }, breaks: 'Code that lets a star hide at least one letter.', catches: ['Lets a star hide at least one letter'] },
    { name: 'One letter too many', in: { name: 'figs', label: 'fig' }, breaks: 'Code that is content if the label fits a part of the name.', catches: ['Is content if the label fits a part of the name'] },
    { name: 'No letter left for the ?', in: { name: 'fig', label: 'fig?' }, breaks: 'Code that allows a question mark for no letter at all.', catches: ['Allows a question mark for no letter at all'] },
    { name: 'The first fitting place is wrong', in: { name: 'banana', label: 'ba*na' }, breaks: 'Code that ends each star at the first letter that fits, and never goes back.', catches: ['Ends each star at the first letter that fits, and never goes back'] },
    { name: 'The end does not fit', in: { name: 'papaya', label: 'p*p?' }, breaks: 'Code that is content if the label fits a part of the name.', catches: ['Is content if the label fits a part of the name'] },
    { name: 'Stars at both ends', in: { name: 'lettuce', label: '*tt*' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One letter cannot count twice', in: { name: 'aba', label: 'ab*ba' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Five letters and only four ?', in: { name: 'dates', label: '????' }, breaks: 'Code that is content if the label fits a part of the name.', catches: ['Is content if the label fits a part of the name'] },
    { name: 'Only a question mark', in: { name: 'ab', label: '?' }, breaks: 'Code that is content when the label is used up, although a letter of the name is left.', catches: ['Is content if the label fits a part of the name'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Code that ends each star at the first letter that fits, and never goes back.', catches: ['Ends each star at the first letter that fits, and never goes back'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.', near: ['every-length-for-each-star: python'] },
  ],
  random: (r, n) => {
    const name = r.word(n ?? r.int(1, 7), n ? 'abcde' : r.pick(['ab', 'abc']))
    if (n) { const label = [...name].map((x) => (r.chance(0.08) ? '?' : r.chance(0.04) ? '*' : x)); if (r.chance(0.5)) label[n - 1] = 'z'; return { name, label: label.join('') } }
    let label = ''
    for (let i = 0; i < name.length;) {
      if (r.chance(0.3)) { label += '*'; i += r.int(0, 3) } else { label += r.chance(0.25) ? '?' : r.chance(0.08) ? 'a' : name[i]; i++ }
    }
    return { name, label: (r.chance(0.15) ? `${label}?` : label).slice(0, 6) || '*' }
  },
  worst: (n) => ({ name: 'a'.repeat(n), label: `*${'a'.repeat(Math.floor(n / 2))}*${'a'.repeat(Math.floor(n / 4))}b` }),

  approaches: [
    {
      id: 'every-length-for-each-star',
      name: 'Try every length for each star',
      time: 'O(2ⁿ⁺ᵐ)', space: 'O(n + m)', growth: false,
      cost: 'n is the length of the name and m that of the label. Each star multiplies the possibilities by up to n + 1. But a question is only a pair of rests, and there are no more than (n + 1) · (m + 1) of them.',
      idea: [
        'Compare the name and the label sign by sign from the left. A ? fits any letter. At the first difference the answer is no, and if both end at the same time it is yes.',
        'At a star nobody knows how long the torn piece was. So try all lengths, first the longest: skip as many letters of the name and ask the same question for what is left behind the star.',
      ],
      right: 'If the name was on the label, each star hides a certain piece. This length is among those that are tried, and then the rest fits in the same way. If the function says yes, it has a length for each star, and with them the name is complete.',
      use: 'For labels with one or two stars. With more stars the same rest of the name meets the same rest of the label again and again, each time from another choice before.',
      views: { name: { type: 'row', label: 'name', index: false }, label: { type: 'row', label: 'label', index: false }, calls: { type: 'tree', label: 'rest of the name in each call' } },
      *steps({ name, label }) {
        const n = name.length, m = label.length, ROOM = 60, LEAVES = 8
        const walk = (i, j) => { while (j < m && label[j] !== '*') { if (i === n || !agree(label[j], name[i])) return { i, j, bad: true }; i++; j++ } return { i, j, bad: false } }
        // The calls in the order in which they are made. The code itself needs no more than that
        const nodes = [], known = new Map()
        let calls = 0, budget = 100000
        const build = (i, j, parent = -1) => {
          const stop = walk(i, j), id = nodes.length < ROOM ? nodes.push({ i, j, parent, stop, kids: [] }) - 1 : -1
          calls++; budget--
          known.set(`${i},${j}`, true)
          let ok = !stop.bad && stop.j === m && stop.i === n
          if (!stop.bad && stop.j < m && budget > 0) for (let end = n; end >= stop.i && !ok; end--) { const kid = nodes.length; ok = build(end, stop.j + 1, id); if (id >= 0 && kid < ROOM) nodes[id].kids.push(kid) }
          if (id >= 0) nodes[id].ok = ok
          return ok
        }
        const answer = build(0, 0)
        // Only as many calls as fit side by side
        let leaves = 0
        const shown = nodes.findIndex((x) => !x.kids.length && ++leaves > LEAVES)
        if (shown > 0) nodes.length = shown
        for (const x of nodes) x.kids = x.kids.filter((k) => k < nodes.length)
        const full = calls > nodes.length
        const cells = nodes.map(() => ''), kids = nodes.map((x) => x.kids), notes = {}, first = new Map(), again = [], done = { good: [], gone: [] }
        const draw = (at, say, a = {}, b = {}, tone = {}) => ({ at, say, vars: {}, name: { cells: name, tone: a }, label: { cells: label, tone: b }, calls: { cells, kids, notes, tone: { ...done, ...tone } } })
        const close = (id) => { notes[id] = nodes[id].ok ? 'yes' : 'no'; done[nodes[id].ok ? 'good' : 'gone'].push(id) }
        const range = (a, b) => upTo(b - a).map((k) => a + k)
        let last = 0
        for (const [id, node] of nodes.entries()) {
          last = id
          const { i, j, parent, stop } = node, key = `${i},${j}`, twin = first.get(key)
          if (twin === undefined) first.set(key, id); else again.push(twin, id)
          cells[id] = name.slice(i) || '–'
          const from = id ? `The star hides ${quoted(name.slice(nodes[parent].stop.i, i))}. ` : ''
          const same = twin === undefined ? '' : ' The marked call asked the same.', read = range(j, stop.j)
          const tone = { [stop.bad ? 'bad' : stop.j === m && stop.i < n ? 'bad' : 'now']: [id], ...(twin !== undefined && { pair: [twin] }) }
          const before = { gone: upTo(i) }, passed = { gone: upTo(j) }
          if (stop.bad || stop.j === m) {
            const ok = !stop.bad && stop.i === n
            close(id)
            // Calls above that end with this one are answered too
            let failed = false
            for (let up = id; nodes[up].parent >= 0;) {
              const above = nodes[up].parent
              if (!nodes[above].ok && i > nodes[above].stop.i && up === id) break
              if (nodes[above].kids.at(-1) !== up || (up !== id && !nodes[above].ok && nodes[up].i > nodes[above].stop.i)) break
              close(above)
              failed ||= !nodes[above].ok
              up = above
            }
            const why = stop.bad ? (stop.i === n ? `Then ${stop.j > j ? `${quoted(label.slice(j, stop.j))} fits ${quoted(name.slice(i))}, and ` : ''}no letter is left, but the label asks for ${label[stop.j] === '?' ? 'one more' : `one more, ${label[stop.j]}`}.` : `Then ${stop.j > j ? `${range(j, stop.j).map((k) => label[k]).join('')} fits, but ` : ''}the label says ${label[stop.j]} and the name ${name[stop.i]}.`)
              : ok ? `Then ${stop.j > j ? `${quoted(label.slice(j, stop.j))} fits ${quoted(name.slice(i))}, and both are at their end` : 'both are at their end'}.` : `Then the label is at its end, but ${quoted(name.slice(stop.i))} is left.`
            yield draw([stop.bad ? 'stop' : 'last', ...(failed ? ['none'] : [])], `${from}${why} ${ok ? 'Yes.' : `No.${same}`}${failed && id ? ' All lengths of this star were tried.' : ''}`, { ...before, good: range(i, stop.i), bad: stop.bad && stop.i < n ? [stop.i] : [] }, { ...passed, good: read, bad: stop.bad ? [stop.j] : [] }, ok ? { good: [...done.good] } : tone)
            if (ok) break
          } else yield draw(stop.j > j ? ['letter', 'star'] : 'star', `${from}${read.length ? `${id ? 'Then ' : ''}${quoted(label.slice(j, stop.j))} fits. ` : ''}Now comes a star, and ${quoted(name.slice(stop.i))} is left. Try all lengths, the longest first.${same}`, { ...before, good: range(i, stop.i) }, { ...passed, good: read, now: [stop.j] }, tone)
        }
        if (full && !answer) yield draw('none', 'There is no room for more calls in the drawing. They go on like this, and none of them finds a way.')
        else if (full) yield draw('star', 'There is no room for more calls in the drawing. One of the later ones finds a way.')
        yield draw('end', `${answer ? `The name fits. ${meaning(name, label)}` : 'No choice of lengths works, so the answer is false.'}${again.length ? ` ${calls} calls were made, and what the blue ones ask was asked more than once.` : ''}`, {}, {}, { pair: [...new Set(again)].filter((id) => id <= last) })
        return answer
      },
      code: {
        python: `
def could_be(name, label):
    def fits(i, j):
        while j < len(label) and label[j] != "*":
            if i == len(name) or label[j] not in ("?", name[i]):
                return False                             #@ stop
            i, j = i + 1, j + 1                          #@ letter
        if j == len(label):
            return i == len(name)                        #@ last
        for end in range(len(name), i - 1, -1):          #@ star
            if fits(end, j + 1):
                return True
        return False                                     #@ none

    return fits(0, 0)                                    #@ end
`,
        js: `
function couldBe(name, label) {
  function fits(i, j) {
    while (j < label.length && label[j] !== '*') {
      if (i === name.length || (label[j] !== '?' && label[j] !== name[i])) return false;   //@ stop
      i++;                                               //@ letter
      j++;
    }
    if (j === label.length) return i === name.length;    //@ last
    for (let end = name.length; end >= i; end--) {       //@ star
      if (fits(end, j + 1)) return true;
    }
    return false;                                        //@ none
  }
  return fits(0, 0);                                     //@ end
}
`,
        java: `
class Solution {
  static boolean couldBe(String name, String label) {
    return fits(name, label, 0, 0);                      //@ end
  }

  static boolean fits(String name, String label, int i, int j) {
    while (j < label.length() && label.charAt(j) != '*') {
      if (i == name.length()) return false;              //@ stop
      if (label.charAt(j) != '?' && label.charAt(j) != name.charAt(i)) return false;   //@ stop
      i++;                                               //@ letter
      j++;
    }
    if (j == label.length()) return i == name.length();  //@ last
    for (int end = name.length(); end >= i; end--) {     //@ star
      if (fits(name, label, end, j + 1)) return true;
    }
    return false;                                        //@ none
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool fits(const string& name, const string& label, int i, int j) {
  int n = name.size(), m = label.size();
  while (j < m && label[j] != '*') {
    if (i == n || (label[j] != '?' && label[j] != name[i])) return false;   //@ stop
    i++;                                                 //@ letter
    j++;
  }
  if (j == m) return i == n;                             //@ last
  for (int end = n; end >= i; end--) {                   //@ star
    if (fits(name, label, end, j + 1)) return true;
  }
  return false;                                          //@ none
}

bool couldBe(const string& name, const string& label) {
  return fits(name, label, 0, 0);                        //@ end
}
`,
      },
    },
    {
      id: 'beginnings-of-label-and-name',
      name: 'A table for beginnings of label and name',
      time: 'O(n · m)', space: 'O(n)', growth: false,
      cost: 'n is the length of the name and m that of the label. There is one entry for each pair of beginnings, and none of them looks at more than two others. The length of a star no longer matters. The code keeps only two rows at a time.',
      idea: [
        'One entry says yes or no: can this beginning of the label stand for this beginning of the name? The rows belong to the label, the columns to the name. The last entry is the answer.',
        'For a letter or a ? the last letter of the name has to fit, and everything before it has to fit as well. That is the entry diagonally above.',
        'A star has two possibilities. It hides nothing, then the label without it must fit already: the entry above. Or it hides at least the last letter, then it hid one letter less a column further left: the entry on the left.',
      ],
      right: 'A star that hides five letters is a star that hides four and then one more. So it is not necessary to look at all lengths, the entry on the left has them in it. Every other sign uses up exactly one letter, and therefore only the diagonal entry can lead to it.',
      use: 'When you want a time that never gets out of hand. If you keep all rows, they also say what each star hides.',
      views: { fits: { type: 'grid', label: 'can the label so far stand for the name so far' } },
      *steps({ name, label }) {
        const n = name.length, m = label.length, all = upTo(n + 1), full = tableOf(name, label), rows = upTo(m + 1).map(() => Array(n + 1).fill(''))
        const mark = (ok) => (ok ? YES : NO), draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, fits: { rows, left: ['–', ...label], top: ['–', ...name], tone, arrows } })
        const set = (r, cs) => cs.forEach((c) => { rows[r][c] = mark(full[r][c]) }), cell = (r) => (c) => [r, c], close = n < 7 && m < 6
        yield draw('begin', `An entry says if the label up to this row can stand for the name up to this column: ${YES} for yes, ${NO} for no.`, {})
        set(0, all)
        yield draw('begin', 'First row: a label without any sign only fits a name without any letter.', {}, { good: [[0, 0]], gone: all.slice(1).map(cell(0)) })
        for (let r = 1; r <= m; r++) {
          const sign = label[r - 1], before = label.slice(0, r - 1), yes = all.filter((c) => full[r][c])
          if (sign === '*') {
            const start = yes[0]
            if (start === undefined) { set(r, all); yield draw('star', `Row *: the label before it fits no beginning of the name. So the star has nothing to follow, and the whole row is no.`, { r }, { gone: all.map(cell(r)) }); continue }
            if (start) { set(r, upTo(start)); yield draw('star', `Row *: up to ${name[start - 1] && start > 1 ? quoted(name.slice(0, start - 1)) : 'the empty name'} there is a no above and a no on the left. The star has nothing to follow yet.`, { r }, { gone: upTo(start).map(cell(r)), pair: upTo(start).map(cell(r - 1)) }) }
            set(r, [start])
            yield draw('star', `Row *: ${before ? `${quoted(before)} fits` : 'the empty label fits'} ${start ? quoted(name.slice(0, start)) : 'the empty name'}, see the entry above. A star that hides nothing changes nothing, so yes.`, { r, c: start }, { good: [[r, start]], pair: [[r - 1, start]] }, [[[r - 1, start], [r, start]]])
            if (start < n) {
              if (close && r === label.indexOf('*') + 1 && start + 1 < n) {
                set(r, [start + 1])
                yield draw('star', `One letter further, ${name[start]}: the star fits up to the column on the left, so it can hide the ${name[start]} too. Yes.`, { r, c: start + 1 }, { good: [[r, start + 1]], pair: [[r, start]] }, [[[r, start], [r, start + 1]]])
              }
              set(r, all)
              const rest = all.filter((c) => c > start && !(close && r === label.indexOf('*') + 1 && start + 1 < n && c === start + 1))
              yield draw('star', `The star can hide each letter that follows as well. From here on every entry has a yes on its left.`, { r }, { good: rest.map(cell(r)), pair: [[r, rest[0] - 1]] }, rest.map((c) => [[r, c - 1], [r, c]]))
            }
            continue
          }
          const hit = all.filter((c) => c && agree(sign, name[c - 1]))
          if (sign === '?' || !close || !hit.length) {
            set(r, all)
            yield draw(hit.length ? ['letter', 'diagonal'] : 'letter', !hit.length ? `Row ${sign}: the name has no ${sign}, so no beginning of it can end here. Only no.`
              : `Row ${sign}: ${sign === '?' ? 'any letter fits, so only the entry diagonally above decides' : `an entry is yes if the column says ${sign} and the entry diagonally above is yes`}. ${yes.length ? `That gives ${letters(yes.length).replace('letter', 'yes')}.`.replace('yess', 'times yes') : 'That is never the case.'}`, { r }, { good: yes.map(cell(r)), pair: yes.map((c) => [r - 1, c - 1]), gone: all.filter((c) => !full[r][c]).map(cell(r)) }, yes.map((c) => [[r - 1, c - 1], [r, c]]))
            continue
          }
          const miss = all.filter((c) => !hit.includes(c))
          set(r, miss)
          yield draw('letter', `Row ${sign}: a label that ends with ${sign} fits no name that ends with another letter. These are all no.`, { r }, { gone: miss.map(cell(r)) })
          for (const c of hit) {
            set(r, [c])
            yield draw(['letter', 'diagonal'], `Row ${sign}, ${quoted(name.slice(0, c))}: ${sign} fits ${sign}. Before it ${before ? quoted(before) : 'the empty label'} has to fit ${c > 1 ? quoted(name.slice(0, c - 1)) : 'the empty name'}, and the entry diagonally above says ${full[r - 1][c - 1] ? 'yes' : 'no'}.`, { r, c }, { [full[r][c] ? 'good' : 'bad']: [[r, c]], pair: [[r - 1, c - 1]] }, [[[r - 1, c - 1], [r, c]]])
          }
        }
        const answer = full[m][n]
        yield draw('end', `The last entry is for the whole label and the whole name: ${answer ? 'yes, return true' : 'no, return false'}.`, {}, { [answer ? 'good' : 'bad']: [[m, n]] })
        if (answer) {
          const way = [[0, 0]], got = pieces(name, label)
          let c = 0
          got.forEach((p, r) => { if (label[r] === '*') for (const k of upTo(p.length + 1)) way.push([r + 1, c + k]); else way.push([r + 1, c + 1]); c += p.length })
          yield draw('end', `With all rows kept, the way back shows what the label said. ${meaning(name, label)}`, {}, { good: way })
        }
        return answer
      },
      code: {
        python: `
def could_be(name, label):
    n = len(name)
    above = [True] + [False] * n                         #@ begin
    for sign in label:
        row = [False] * (n + 1)
        for c in range(n + 1):
            if sign == "*":
                row[c] = above[c] or (c > 0 and row[c - 1])   #@ star
            elif c > 0 and (sign == "?" or sign == name[c - 1]):  #@ letter
                row[c] = above[c - 1]                    #@ diagonal
        above = row
    return above[n]                                      #@ end
`,
        js: `
function couldBe(name, label) {
  const n = name.length;
  let above = new Array(n + 1).fill(false);
  above[0] = true;                                       //@ begin
  for (const sign of label) {
    const row = new Array(n + 1).fill(false);
    for (let c = 0; c <= n; c++) {
      if (sign === '*') row[c] = above[c] || (c > 0 && row[c - 1]);   //@ star
      else if (c > 0 && (sign === '?' || sign === name[c - 1])) row[c] = above[c - 1];   //@ letter diagonal
    }
    above = row;
  }
  return above[n];                                       //@ end
}
`,
        java: `
class Solution {
  static boolean couldBe(String name, String label) {
    int n = name.length();
    boolean[] above = new boolean[n + 1];
    above[0] = true;                                     //@ begin
    for (char sign : label.toCharArray()) {
      boolean[] row = new boolean[n + 1];
      for (int c = 0; c <= n; c++) {
        if (sign == '*') row[c] = above[c] || (c > 0 && row[c - 1]);   //@ star
        else if (c == 0) continue;
        else if (sign == '?' || sign == name.charAt(c - 1)) row[c] = above[c - 1];   //@ letter diagonal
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

bool couldBe(const string& name, const string& label) {
  int n = name.size();
  vector<bool> above(n + 1, false);
  above[0] = true;                                       //@ begin
  for (char sign : label) {
    vector<bool> row(n + 1, false);
    for (int c = 0; c <= n; c++) {
      if (sign == '*') row[c] = above[c] || (c > 0 && row[c - 1]);   //@ star
      else if (c > 0 && (sign == '?' || sign == name[c - 1])) row[c] = above[c - 1];   //@ letter diagonal
    }
    above = row;
  }
  return above[n];                                       //@ end
}
`,
      },
    },
    {
      id: 'only-back-to-the-last-star',
      name: 'Go back only to the last star',
      time: 'O(n · m)', space: 'O(1)', growth: false,
      cost: 'n is the length of the name and m that of the label. Each time you go back, the last star gets one letter longer, so that happens at most n times. After it at most m signs are compared again. Mostly it is far less.',
      idea: [
        'Walk along both texts with one finger each. At a star first assume that it hides nothing, and remember the two places. Then go on comparing.',
        'If a letter does not fit, go back to the last star, let it hide one letter more, and compare again from there. If there was no star yet, the answer is no.',
        'When the name is at its end, only stars may be left on the label.',
      ],
      right: 'Why never go back to an earlier star? Up to the last star everything fits, and the last star was reached as early in the name as possible. If an earlier star hid more, the last one would begin further right. But every rest it could reach from there it can also reach from here, by hiding more itself.',
      use: 'The way it is really done, for file names for instance. It needs no table and is usually through after one walk.',
      views: { name: { type: 'row', label: 'name', index: false }, label: { type: 'row', label: 'label', index: false } },
      *steps({ name, label }) {
        const n = name.length, m = label.length, range = (a, b) => upTo(b - a).map((k) => a + k)
        let i = 0, j = 0, star = -1, mark = 0, base = 0
        const draw = (at, say, a = {}, b = {}) => ({ at, say, vars: { i, j, star, mark }, name: { cells: name, at: { i }, tone: { pair: star >= 0 ? range(base, mark) : [], ...a } }, label: { cells: label, at: { j }, tone: { pair: star >= 0 ? [star] : [], ...b } } })
        yield draw('begin', 'One finger on the name, one on the label. No star has been seen yet.')
        while (i < n) {
          if (label[j] === '*') {
            star = j; mark = i; base = i; j++
            yield draw('star', `A star. Assume that it hides nothing, and remember this place: here one can come back to.`)
          } else if (j < m && agree(label[j], name[i])) {
            const a = i, b = j
            i++; j++
            yield draw('letter', label[b] === '?' ? `The ? can be the ${name[a]}. Both fingers go on.` : `${label[b]} fits ${name[a]}. Both fingers go on.`, { good: [a] }, { good: [b] })
          } else if (star >= 0) {
            const why = j < m ? `The label says ${label[j]}, the name ${name[i]}` : `The label is at its end, the name is not`, a = i, b = j
            mark++; i = mark; j = star + 1
            yield draw('back', `${why}. Back to the last star: let it hide one letter more, ${quoted(name.slice(base, mark))}.`, { bad: a >= mark ? [a] : [] }, { bad: b < m ? [b] : [] })
          } else {
            yield draw('stuck', `${j < m ? `The label says ${label[j]}, the name ${name[i]}` : 'The label is at its end, the name is not'}. There is no star to go back to, so return false.`, { bad: [i] }, { bad: j < m ? [j] : [] })
            return false
          }
        }
        const from = j
        while (label[j] === '*') j++
        const answer = j === m
        if (j > from) yield draw('rest', `The name is at its end. ${j - from > 1 ? 'The stars that are left hide' : 'The star that is left hides'} nothing.`, {}, { good: range(from, j) })
        yield draw('end', answer ? `Both are at their end, so return true. ${meaning(name, label)}` : `The name is at its end, but the label still asks for ${label[j] === '?' ? 'a letter' : label[j]}. Return false.`, answer ? { good: upTo(n), pair: [] } : {}, answer ? { good: upTo(m), pair: [] } : { bad: [j] })
        return answer
      },
      code: {
        python: `
def could_be(name, label):
    i = j = mark = 0
    star = -1                                    #@ begin
    while i < len(name):
        if j < len(label) and label[j] == "*":
            star, mark = j, i                    #@ star
            j += 1
        elif j < len(label) and label[j] in ("?", name[i]):
            i, j = i + 1, j + 1                  #@ letter
        elif star >= 0:
            mark += 1                            #@ back
            i, j = mark, star + 1                #@ back
        else:
            return False                         #@ stuck
    while j < len(label) and label[j] == "*":
        j += 1                                   #@ rest
    return j == len(label)                       #@ end
`,
        js: `
function couldBe(name, label) {
  let i = 0, j = 0, mark = 0;
  let star = -1;                                 //@ begin
  while (i < name.length) {
    if (label[j] === '*') {
      star = j;                                  //@ star
      mark = i;                                  //@ star
      j++;
    } else if (label[j] === '?' || label[j] === name[i]) {
      i++;                                       //@ letter
      j++;
    } else if (star >= 0) {
      mark++;                                    //@ back
      i = mark;                                  //@ back
      j = star + 1;                              //@ back
    } else {
      return false;                              //@ stuck
    }
  }
  while (label[j] === '*') j++;                  //@ rest
  return j === label.length;                     //@ end
}
`,
        java: `
class Solution {
  static boolean couldBe(String name, String label) {
    int i = 0, j = 0, mark = 0, m = label.length();
    int star = -1;                               //@ begin
    while (i < name.length()) {
      if (j < m && label.charAt(j) == '*') {
        star = j;                                //@ star
        mark = i;                                //@ star
        j++;
      } else if (j < m && (label.charAt(j) == '?' || label.charAt(j) == name.charAt(i))) {
        i++;                                     //@ letter
        j++;
      } else if (star >= 0) {
        mark++;                                  //@ back
        i = mark;                                //@ back
        j = star + 1;                            //@ back
      } else {
        return false;                            //@ stuck
      }
    }
    while (j < m && label.charAt(j) == '*') j++;   //@ rest
    return j == m;                               //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool couldBe(const string& name, const string& label) {
  int n = name.size(), m = label.size();
  int i = 0, j = 0, mark = 0;
  int star = -1;                                 //@ begin
  while (i < n) {
    if (j < m && label[j] == '*') {
      star = j;                                  //@ star
      mark = i;                                  //@ star
      j++;
    } else if (j < m && (label[j] == '?' || label[j] == name[i])) {
      i++;                                       //@ letter
      j++;
    } else if (star >= 0) {
      mark++;                                    //@ back
      i = mark;                                  //@ back
      j = star + 1;                              //@ back
    } else {
      return false;                              //@ stuck
    }
  }
  while (j < m && label[j] == '*') j++;          //@ rest
  return j == m;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Ends each star at the first letter that fits, and never goes back',
      js: `
function couldBe(name, label) {
  let i = 0;
  for (let j = 0; j < label.length; j++) {
    if (label[j] === '*') {
      while (label[j + 1] === '*') j++;
      if (j + 1 === label.length) return true;
      while (i < name.length && label[j + 1] !== '?' && name[i] !== label[j + 1]) i++;
    } else if (i < name.length && (label[j] === '?' || label[j] === name[i])) i++;
    else return false;
  }
  return i === name.length;
}
`,
    },
    {
      name: 'Lets a star hide at least one letter',
      js: `
function couldBe(name, label) {
  const n = name.length;
  let above = new Array(n + 1).fill(false);
  above[0] = true;
  for (const sign of label) {
    const row = new Array(n + 1).fill(false);
    for (let c = 1; c <= n; c++) {
      if (sign === '*') row[c] = above[c - 1] || row[c - 1];
      else if (sign === '?' || sign === name[c - 1]) row[c] = above[c - 1];
    }
    above = row;
  }
  return above[n];
}
`,
    },
    {
      name: 'Is content if the label fits a part of the name',
      js: `
function couldBe(name, label) {
  const n = name.length;
  let above = new Array(n + 1).fill(false);
  above[0] = true;
  for (const sign of label) {
    const row = new Array(n + 1).fill(false);
    for (let c = 0; c <= n; c++) {
      if (sign === '*') row[c] = above[c] || (c > 0 && row[c - 1]);
      else if (c > 0 && (sign === '?' || sign === name[c - 1])) row[c] = above[c - 1];
    }
    above = row;
  }
  return above.includes(true);
}
`,
    },
    {
      name: 'Allows a question mark for no letter at all',
      js: `
function couldBe(name, label) {
  const n = name.length;
  let above = new Array(n + 1).fill(false);
  above[0] = true;
  for (const sign of label) {
    const row = new Array(n + 1).fill(false);
    for (let c = 0; c <= n; c++) {
      if (sign === '*') row[c] = above[c] || (c > 0 && row[c - 1]);
      else if (sign === '?') row[c] = above[c] || (c > 0 && above[c - 1]);
      else if (c > 0 && sign === name[c - 1]) row[c] = above[c - 1];
    }
    above = row;
  }
  return above[n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Never going back', text: 'The first place at which the letter after the star fits need not be the right one. If it goes wrong later on, the star has to get longer and the comparison begins again behind it.', wrong: 'Ends each star at the first letter that fits, and never goes back', shows: { name: 'anna', label: '*na' } },
    { title: 'A star that has to hide something', text: 'The torn piece can have been empty. In the table this is the entry above, and it is the one that gets forgotten.', wrong: 'Lets a star hide at least one letter', shows: { name: 'pea', label: 'pe*a' } },
    { title: 'Leaving letters over', text: 'The label has to stand for the whole name. If it is at its end and letters are left, this try has failed: go back to the last star and let it hide more. Without a star it is a no.', wrong: 'Is content if the label fits a part of the name', shows: { name: 'peas', label: 'pea' } },
    { title: 'Mixing up the two signs', text: 'A ? is one letter that cannot be read, not a letter that may be missing. Only the star can stand for nothing.', wrong: 'Allows a question mark for no letter at all', shows: { name: 'pea', label: 'pe?a' } },
  ],
  questions: [
    { q: 'Is this the same star as in “Match with repeated letters”?', a: 'No. Here a star stands alone and hides any letters, also different ones. There it belongs to the letter in front of it and says how often this one letter is repeated.' },
    { q: 'Why does the table not have to try all lengths of a star?', a: 'Because it uses what it knows already. If the star fits up to the letter before, it can also hide this one. All longer pieces are built step by step in this way, so two looks are enough for each entry.' },
    { q: 'What happens with several stars side by side?', a: 'Two stars in a row mean the same as one, any number of letters plus any number of letters. The programs here need no special case for it. You could also leave out the second star before you begin.' },
    { q: 'When does the last way need many steps?', a: 'When much fits each time before it goes wrong. For a name of only a and a label like `*aaaab` each length of the star compares all a again before it meets the b. Even then it is not more than n · m.' },
    { q: 'Where is this used?', a: 'In file names, when you write `photo*.jpg`, or in search fields. There the rules are often a bit different, for instance a star may not go beyond a slash.' },
  ],
  related: ['fewest-edits-between-two-words', 'find-a-word-in-a-text', 'longest-common-subsequence'],
}
