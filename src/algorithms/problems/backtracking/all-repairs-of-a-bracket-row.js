const some = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`
const list = (xs, word = 'and') => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`)
const name = (text) => text || 'nothing'
const without = (text, i) => text.slice(0, i) + text.slice(i + 1)
const isBracket = (c) => c === '(' || c === ')'

// Reads from the left. Where is one more closed than opened, and how many stay open at the end
function check(text) {
  let open = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') open++
    if (text[i] === ')' && --open < 0) return { at: i, open }
  }
  return { at: -1, open }
}
const isValid = (text) => { const { at, open } = check(text); return at < 0 && !open }
// The places of the brackets that stay open at the end
const stayOpen = (text, places) => { const open = []; [...text].forEach((c, i) => { if (c === '(') open.push(places[i]); else if (c === ')') open.pop() }); return open }
const verdict = (text, places) => { const { at, open } = check(text); return at > -1 ? `At place ${places ? places[at] : at} one more is closed than opened.` : open ? `${open} ${open === 1 ? 'stays' : 'stay'} open at the end.` : 'It is valid.' }
// How many must go: closing ones without a partner before them, opening ones without one behind them
function surplus(text) {
  let open = 0, close = 0
  for (const c of text) { if (c === '(') open++; if (c === ')') { if (open) open--; else close++ } }
  return { open, close }
}
// How many rows are finished if one only takes out the right numbers of each
function finished(text, from, close, open) {
  if (!close && !open) return 1
  let sum = 0
  for (let i = from; i < text.length; i++) {
    if (i > from && text[i] === text[i - 1]) continue
    if (text[i] === ')' && close) sum += finished(without(text, i), i, close - 1, open)
    if (text[i] === '(' && open) sum += finished(without(text, i), i, close, open - 1)
  }
  return sum
}

// The row with holes where signs were taken out, below it how many are open after each sign.
// From the right (back) it counts how many are closed and not opened yet. It stops at the place where that gets below 0.
function sheet(row, places, tone = {}, back = false, upTo = row.length) {
  const counts = Array(row.length).fill(''), order = back ? [...places].reverse() : places
  let count = 0
  for (const p of order.slice(0, upTo)) {
    if (isBracket(row[p])) count += (row[p] === '(') === back ? -1 : 1
    counts[p] = String(count).replace('-', '−')
    if (count < 0) break
  }
  const gone = [...row].map((_, p) => p).filter((p) => !places.includes(p))
  return { rows: [[...row].map((c, p) => (gone.includes(p) ? '' : c)), counts], top: [...row].map((_, p) => p), left: ['sign', back ? 'shut' : 'open'], tone: { ...Object.fromEntries(Object.entries(tone).map(([look, ps]) => [look, ps.map((p) => [0, p])])), gone: gone.map((p) => [0, p]) } }
}

// The signs taken out so far as a tree that grows. A red circle is one that is never tried.
function sprout() {
  const cells = [''], kids = [[]]
  const add = (under, text) => { const id = cells.push(String(text)) - 1; kids.push([]); kids[under].push(id); return id }
  // With more than nine ends only what hangs beside the way down stays open, or a phone is too narrow
  const draw = (way, tone) => {
    const top = way.length > 5 ? way.at(-5) : 0, leaves = (id) => (kids[id].length ? kids[id].reduce((sum, k) => sum + leaves(k), 0) : 1), fold = leaves(top) > 9
    const ids = [top], links = []
    for (let i = 0; i < ids.length; i++) links.push((fold && !way.includes(ids[i]) ? [] : kids[ids[i]]).map((k) => ids.push(k) - 1))
    return { cells: ids.map((id) => cells[id]), kids: links, tone: Object.fromEntries(Object.entries(tone).map(([look, some]) => [look, some.map((id) => ids.indexOf(id)).filter((i) => i > -1)])) }
  }
  return { add, draw }
}

export default {
  rank: 556,
  title: 'All shortest repairs of a bracket row',
  also: ['remove invalid parentheses', 'minimum removals for valid parentheses', 'all valid results'],
  level: 'hard',
  tags: ['backtracking', 'breadth-first search', 'counting', 'queue'],
  topics: ['stacks', 'graph-traversal', 'queues'],
  about: 'A few brackets too many were typed. Take out as few as possible and list every row that can come out.',

  task: [
    'Someone typed a row of letters and round brackets in a hurry, and a few brackets too many got in. In a valid row every bracket has its partner: each `(` is closed later, and no `)` comes before its `(`. Letters may stand anywhere.',
    'Take out as few brackets as possible so that the row is valid. The letters stay, and so does the order of all signs.',
    'Return every different row that can come out, each once and in any order. If all signs have to go, that is the empty text.',
  ],
  call: {
    name: 'allRepairs',
    takes: { row: { type: 'string', label: 'Row', least: 1, upTo: 20, most: 10, letters: 'a-z()', lettersSay: 'only small letters and the brackets ( and )' } },
    gives: 'string[]',
  },
  same: 'any order',
  examples: [
    { in: { row: '(a)b)(c()' }, out: ['(ab)(c)', '(ab)c()', '(a)b(c)', '(a)bc()'], why: 'One ) and one ( have to go. There are two choices for each, and all four rows are different.' },
    { in: { row: '(x))' }, out: ['(x)'], why: 'Taking out the first ) or the second gives the same row. It is listed once.' },
    { in: { row: 'b(a)' }, out: ['b(a)'], why: 'It is valid already. Nothing has to go.' },
    { in: { row: ')y(' }, out: ['y'], why: 'As many are opened as closed, but in the wrong order. Both have to go.' },
  ],
  limits: [
    { is: '1 to 20 signs', so: 'Twenty brackets can stay or go in more than a million ways.', met: ({ row }) => row.length === 20 },
    { is: 'Small letters and round brackets', so: 'With one kind of bracket a counter is enough, no stack is needed.', met: ({ row }) => /[a-z]/.test(row) && /[()]/.test(row) },
  ],
  hints: [
    'Read the row from the left and count how many brackets are open. When do you know for certain that one has to go?',
    'If the count gets below 0 at some ), it does not have to be this one that goes. Which others could go instead? Which could not?',
    'Reading from the left finds each ) without a partner. How do you find each ( without a partner by the same method?',
  ],
  asks: {
    views: { row: { type: 'grid', label: 'the row, and how many are open' } },
    *steps() {
      const row = '(a)b)(c()', all = [...row].map((_, i) => i), but = (...out) => all.filter((p) => !out.includes(p))
      yield { say: 'Nine signs, three of them opening and three closing brackets. Is everything in order?', row: sheet(row, all, {}, false, 0) }
      yield { say: 'No. At place 4 a bracket is closed that was never opened. The count gets below 0.', row: sheet(row, all, { bad: [4] }) }
      yield { say: 'Take out the one at 4, and the row is still not valid: one bracket stays open at the end.', row: sheet(row, but(4), { bad: [5] }) }
      yield { say: 'Take out 4 and 5. Now every bracket has its partner: (a)bc(). Two is the fewest possible.', row: sheet(row, but(4, 5), { good: but(4, 5) }) }
      yield { say: 'Without 2 and 7 it works too: (ab)(c). There are four such rows, and all are wanted.', row: sheet(row, but(2, 7), { good: but(2, 7) }) }
      yield { say: 'Taking out all six brackets would leave a valid row as well. But that is more than needed, so it does not count.', row: sheet(row, but(0, 2, 4, 5, 7, 8), { bad: [1, 3, 6] }) }
    },
  },
  hidden: [
    { name: 'No brackets at all', in: { row: 'abc' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Nothing is left', in: { row: '))((' }, breaks: 'Code that compares only how many are opened and closed.', catches: ['Compares only how many are opened and closed'] },
    { name: 'Only opening ones', in: { row: '((a(' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Equal neighbours', in: { row: '(()))())' }, breaks: 'Code that lists the same row several times.', catches: ['Lists the same row several times', 'Takes out only the bracket at which it breaks', 'Compares only how many are opened and closed', 'Also lists rows where more was taken out than needed'] },
    { name: 'Everything is wrong at the front', in: { row: '))a(b)' }, breaks: 'Code that also lists rows where more was taken out than needed.', catches: ['Compares only how many are opened and closed', 'Also lists rows where more was taken out than needed'] },
    { name: 'Everything is wrong at the end', in: { row: '(b)a((' }, breaks: 'Code that also lists rows where more was taken out than needed, or that compares only how many are opened and closed.', catches: ['Compares only how many are opened and closed', 'Also lists rows where more was taken out than needed'] },
    { name: 'Five must go', in: { row: '()())))((()()' }, breaks: 'Code that takes out only the bracket at which it breaks.', catches: ['Lists the same row several times', 'Takes out only the bracket at which it breaks', 'Compares only how many are opened and closed', 'Also lists rows where more was taken out than needed'] },
    { name: 'A single bracket', in: { row: '(' }, breaks: 'Code that says there is no repair when nothing is left. The empty row is one.' },
    { name: 'Random, size 20', size: 20, make: 'random', breaks: 'Code that lists the same row several times, or that takes out only the bracket at which it breaks.', catches: ['Lists the same row several times', 'Takes out only the bracket at which it breaks', 'Compares only how many are opened and closed', 'Also lists rows where more was taken out than needed'] },
    { name: 'Hardest, size 20', size: 20, make: 'worst', breaks: 'Code that lists the same row several times, or that takes out only the bracket at which it breaks.', catches: ['Lists the same row several times', 'Takes out only the bracket at which it breaks', 'Compares only how many are opened and closed', 'Also lists rows where more was taken out than needed'] },
  ],
  random: (r, n) => {
    const length = n ?? r.int(1, 9), tilt = r.pick([35, 50, 65])
    return { row: Array.from({ length }, (_, i) => (r.int(1, 100) <= (n ? 6 : 15) ? r.pick([...'abc']) : r.int(1, 100) <= (i < length / 2 ? 100 - tilt : tilt) ? '(' : ')')).join('') }
  },
  worst: (n) => ({ row: n > 14 ? '()()))())()((x(()(()' : '))())(()(()()(' }),

  approaches: [
    {
      id: 'one-less-each-time',
      name: 'Level by level, one bracket less each time',
      time: 'O(n² · 2ⁿ)', space: 'O(n · 2ⁿ)',
      cost: 'There are at most 2ⁿ different rows. From each one up to n shorter ones are made, with n signs to copy. For the 9 signs of the first example it checks 22 rows, for a row of 20 signs with 7 brackets too many 6,350.',
      idea: [
        'Begin with the row itself. If it is valid, that is the answer. If not, take out one bracket, in every possible place, and collect the different rows that come out. That is level 1.',
        'If no row on a level is valid, take one more bracket out of each. As soon as one is valid, stop: all valid rows on this level are the answer.',
      ],
      right: 'Level k holds every row that comes out when k brackets are taken out. The levels are checked in order, so the first one with a valid row needs the fewest removals. All shortest repairs are on this level, and equal ones fall together in the set.',
      use: 'When the fewest steps are asked for and few steps are enough. It is a search through a graph whose points are rows. With many brackets too many the levels get very wide.',
      views: { row: { type: 'grid', label: 'row that is being checked' }, level: { type: 'set', label: 'rows on this level' } },
      *steps({ row }) {
        let level = new Map([[row, [...row].map((_, i) => i)]]), checked = 0, k = 0
        const draw = (at, say, places, tone, look) => {
          const names = [...level.keys()].map(name), few = names.length > 24 ? [...names.slice(0, 23), `${names.length - 23} more`] : names
          return { at, say, vars: { level: k, checked }, row: sheet(row, places, tone), level: { cells: few, tone: Object.fromEntries(Object.entries(look).map(([l, xs]) => [l, xs.map(name).filter((x) => few.includes(x))])) } }
        }
        for (;;) {
          const good = [], bad = []
          let i = 0
          for (const [text, places] of level) {
            checked++; i++
            const fine = isValid(text), { at } = check(text)
            ;(fine ? good : bad).push(text)
            if (checked < 45 || fine) yield draw(fine ? 'valid' : at > -1 ? 'early' : 'valid', `${k ? `Level ${k}, row ${i} of ${level.size}` : 'The row as it is'}: ${name(text)}. ${verdict(text, places)}${fine ? ' Keep it.' : ''}`, places, fine ? { good: places } : { bad: at > -1 ? [places[at]] : stayOpen(text, places) }, { gone: bad, good, ...(fine ? {} : { now: [text] }) })
          }
          if (good.length) {
            yield draw('end', `${some(good.length, 'valid row')} on level ${k}, so ${k ? `${some(k, 'bracket')} must go` : 'nothing must go'}. ${some(checked, 'row')} ${checked === 1 ? 'was' : 'were'} checked. The next level is not needed.`, level.get(good[0]), { good: level.get(good[0]) }, { gone: bad, good })
            return good
          }
          const next = new Map()
          let made = 0
          for (const [text, places] of level) for (let j = 0; j < text.length; j++) {
            if (!isBracket(text[j])) continue
            made++
            const less = without(text, j)
            if (!next.has(less)) next.set(less, places.filter((_, x) => x !== j))
          }
          const old = k
          level = next; k++
          yield draw('next', `Nothing valid on level ${old}. Take one bracket out of each row, in every place. That is done ${some(made, 'time')} and gives ${some(next.size, 'different row')}.`, [...next.values()][0], {}, { pair: [...next.keys()] })
        }
      },
      code: {
        python: `
def all_repairs(row):
    def valid(text):
        open_now = 0
        for sign in text:
            open_now += (sign == "(") - (sign == ")")
            if open_now < 0:                    #@ early
                return False                    #@ early
        return open_now == 0                    #@ valid

    level = {row}
    while True:
        good = [text for text in level if valid(text)]
        if good:
            return good                         #@ end
        shorter = set()
        for text in level:
            for i, sign in enumerate(text):
                if sign in "()":
                    shorter.add(text[:i] + text[i + 1:])   #@ next
        level = shorter
`,
        js: `
function allRepairs(row) {
  function valid(text) {
    let open = 0;
    for (const sign of text) {
      if (sign === '(') open++;
      if (sign === ')') open--;
      if (open < 0) return false;               //@ early
    }
    return open === 0;                          //@ valid
  }

  let level = new Set([row]);
  while (true) {
    const good = [...level].filter(valid);
    if (good.length) return good;               //@ end
    const shorter = new Set();
    for (const text of level) {
      for (let i = 0; i < text.length; i++) {
        if (!'()'.includes(text[i])) continue;
        shorter.add(text.slice(0, i) + text.slice(i + 1));   //@ next
      }
    }
    level = shorter;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean valid(String text) {
    int open = 0;
    for (char sign : text.toCharArray()) {
      if (sign == '(') open++;
      if (sign == ')') open--;
      if (open < 0) return false;               //@ early
    }
    return open == 0;                           //@ valid
  }

  static List<String> allRepairs(String row) {
    Set<String> level = new HashSet<>(Set.of(row));
    while (true) {
      List<String> good = new ArrayList<>();
      for (String text : level) if (valid(text)) good.add(text);
      if (!good.isEmpty()) return good;         //@ end
      Set<String> shorter = new HashSet<>();
      for (String text : level) {
        for (int i = 0; i < text.length(); i++) {
          if ("()".indexOf(text.charAt(i)) < 0) continue;
          shorter.add(text.substring(0, i) + text.substring(i + 1));   //@ next
        }
      }
      level = shorter;
    }
  }
}
`,
        cpp: `
#include <set>
#include <string>
#include <vector>
using namespace std;

bool valid(const string& text) {
  int open = 0;
  for (char sign : text) {
    if (sign == '(') open++;
    if (sign == ')') open--;
    if (open < 0) return false;                 //@ early
  }
  return open == 0;                             //@ valid
}

vector<string> allRepairs(string row) {
  set<string> level = {row};
  while (true) {
    vector<string> good;
    for (auto& text : level) if (valid(text)) good.push_back(text);
    if (!good.empty()) return good;             //@ end
    set<string> shorter;
    for (auto& text : level) {
      for (size_t i = 0; i < text.size(); i++) {
        if (text[i] != '(' && text[i] != ')') continue;
        shorter.insert(text.substr(0, i) + text.substr(i + 1));   //@ next
      }
    }
    level = shorter;
  }
}
`,
      },
    },
    {
      id: 'count-then-choose',
      name: 'Count what must go, then choose',
      time: 'O(n · 2ⁿ)', space: 'O(n²)',
      cost: 'No set of rows is kept any more, only the present one and those above it. But a choice with the right numbers can still be wrong. In the first example 9 rows are finished and 4 are valid. For the row of 20 signs it is 2,573, and only 20 of them are valid.',
      idea: [
        'One look at the row tells how many must go. A ) that comes while nothing is open has no partner, and each ( still open at the end has none either.',
        'Now choose just so many ) and so many (, from left to right. Take one out, go on behind it, and put it back later to try the next one. When all are gone, check the row.',
        'Two equal brackets side by side give the same row, whichever one goes. So of a run only the first may be taken out, and after that the next one.',
      ],
      right: 'Fewer removals than counted are impossible, because each bracket without a partner needs one. All choices with these numbers are tried, except those that only swap equal neighbours. So every shortest repair is found, and because of that rule only once.',
      use: 'When the size of the answer can be worked out in advance. Then the search never goes too deep, and it needs hardly any memory.',
      views: { row: { type: 'grid', label: 'the row, and how many are open' }, tree: { type: 'tree', label: 'places taken out' }, found: { type: 'set', label: 'valid rows' } },
      *steps({ row }) {
        const all = [...row].map((_, i) => i), must = surplus(row), found = [], tree = sprout(), way = [0], good = [], gone = [], cut = []
        let told = 0, rows = 0
        const draw = (at, say, places, tone, left, look = 'now', fresh = []) => ({ at, say, vars: { 'left )': left.close, 'left (': left.open }, row: sheet(row, places, tone), tree: tree.draw(way, { kept: good, gone, bad: cut, [look]: way.slice(1) }), found: { cells: found.map(name), tone: { good: fresh.map(name) } } })
        yield draw('count', `Read once and count. ${must.close ? `${must.close} ) ${must.close === 1 ? 'comes' : 'come'} while nothing is open` : 'No ) comes too early'}, and ${must.open ? `${must.open} ( ${must.open === 1 ? 'stays' : 'stay'} open` : 'no ( stays open'}. ${must.close + must.open ? 'So many have to go.' : 'Nothing has to go.'}`, all, {}, must)
        function* choose(places, from, left, lead, took = null) {
          if (!left.close && !left.open) {
            const text = places.map((p) => row[p]).join(''), fine = isValid(text), { at } = check(text)
            rows++
            if (fine) found.push(text)
            if (told++ < 60 || fine) yield draw([...(took ? [took] : []), 'check', ...(fine ? ['note'] : [])], `${lead}Nothing more has to go. ${verdict(text, places)} ${fine ? `Note ${name(text)}.` : 'All for nothing.'}`, places, fine ? { good: places } : { bad: at > -1 ? [places[at]] : [] }, left, fine ? 'good' : 'now', fine ? [text] : [])
            return fine
          }
          const can = [], twins = []
          for (let i = from; i < places.length; i++) {
            const c = row[places[i]]
            if (!(c === ')' ? left.close : c === '(' && left.open)) continue
            if (i > from && c === row[places[i - 1]]) { cut.push(tree.add(way.at(-1), places[i])); twins.push(places[i]); continue }
            can.push(i)
          }
          if (lead || can.length) { if (told++ < 60) yield draw([lead ? took : 'loop', ...(twins.length ? ['skip'] : [])], `${lead}${can.length ? `${lead ? 'Then' : 'The first one to go can be'} ${list(can.map((i) => places[i]), 'or')}${lead ? ' can go' : ''}.${twins.length ? ` ${twins.length > 2 ? `${twins.length} equal neighbours` : list(twins)} would give the same rows.` : ''}` : `No ${left.close ? ')' : '('} is left behind it. All for nothing.`}`, places, { pair: can.map((i) => places[i]) }, left) }
          let any = false, back = ''
          for (const i of can) {
            const p = places[i], rest = places.filter((_, x) => x !== i), closing = row[p] === ')'
            way.push(tree.add(way.at(-1), p))
            const fine = yield* choose(rest, i, { close: left.close - (closing ? 1 : 0), open: left.open - (closing ? 0 : 1) }, `${back}Take out the ${row[p]} at ${p}. `, closing ? 'close' : 'open')
            ;(fine ? good : gone).push(way.pop())
            any ||= fine; back = `Put ${p} back. `
          }
          return any
        }
        yield* choose(all, 0, must, '')
        yield draw('end', `${some(rows, 'row')} finished, ${found.length} of them valid.${rows > found.length ? ` The other ${rows - found.length} had the right numbers in the wrong places.` : ''}`, all, {}, must, 'now', found)
        return found
      },
      code: {
        python: `
def all_repairs(row):
    found = []

    def valid(text):
        open_now = 0
        for sign in text:
            open_now += (sign == "(") - (sign == ")")
            if open_now < 0:
                return False
        return open_now == 0

    def choose(text, start, close, open_):
        if close == 0 and open_ == 0:
            if valid(text):                     #@ check
                found.append(text)              #@ note
            return
        for i in range(start, len(text)):       #@ loop
            if i > start and text[i] == text[i - 1]:
                continue                        #@ skip
            shorter = text[:i] + text[i + 1:]
            if text[i] == ")" and close > 0:
                choose(shorter, i, close - 1, open_)   #@ close
            if text[i] == "(" and open_ > 0:
                choose(shorter, i, close, open_ - 1)   //@ open

    close = open_ = 0
    for sign in row:                         //@ count
        if sign == "(":
            open_ += 1
        elif sign == ")" and open_ > 0:
            open_ -= 1
        elif sign == ")":                       #@ count
            close += 1                          #@ count
    choose(row, 0, close, open_)
    return found                                #@ end
`,
        js: `
function allRepairs(row) {
  const found = [];

  function valid(text) {
    let open = 0;
    for (const sign of text) {
      if (sign === '(') open++;
      if (sign === ')') open--;
      if (open < 0) return false;
    }
    return open === 0;
  }

  function choose(text, start, close, open) {
    if (close === 0 && open === 0) {
      if (valid(text)) {                        //@ check
        found.push(text);                       //@ note
      }
      return;
    }
    for (let i = start; i < text.length; i++) {   //@ loop
      if (i > start && text[i] === text[i - 1]) continue;   //@ skip
      const shorter = text.slice(0, i) + text.slice(i + 1);
      if (text[i] === ')' && close > 0) choose(shorter, i, close - 1, open);   //@ close
      if (text[i] === '(' && open > 0) choose(shorter, i, close, open - 1);   //@ open
    }
  }

  let close = 0, open = 0;
  for (const sign of row) {                     //@ count
    if (sign === '(') open++;
    else if (sign === ')' && open > 0) open--;
    else if (sign === ')') close++;             //@ count
  }
  choose(row, 0, close, open);
  return found;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> found;

  static List<String> allRepairs(String row) {
    found = new ArrayList<>();
    int close = 0, open = 0;
    for (char sign : row.toCharArray()) {       //@ count
      if (sign == '(') open++;
      else if (sign == ')' && open > 0) open--;
      else if (sign == ')') close++;            //@ count
    }
    choose(row, 0, close, open);
    return found;                               //@ end
  }

  static boolean valid(String text) {
    int open = 0;
    for (char sign : text.toCharArray()) {
      if (sign == '(') open++;
      if (sign == ')') open--;
      if (open < 0) return false;
    }
    return open == 0;
  }

  static void choose(String text, int start, int close, int open) {
    if (close == 0 && open == 0) {
      if (valid(text)) {                        //@ check
        found.add(text);                        //@ note
      }
      return;
    }
    for (int i = start; i < text.length(); i++) {   //@ loop
      char sign = text.charAt(i);
      if (i > start && sign == text.charAt(i - 1)) continue;   //@ skip
      String shorter = text.substring(0, i) + text.substring(i + 1);
      if (sign == ')' && close > 0) choose(shorter, i, close - 1, open);   //@ close
      if (sign == '(' && open > 0) choose(shorter, i, close, open - 1);   //@ open
    }
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool valid(const string& text) {
  int open = 0;
  for (char sign : text) {
    if (sign == '(') open++;
    if (sign == ')') open--;
    if (open < 0) return false;
  }
  return open == 0;
}

void choose(const string& text, size_t start, int close, int open, vector<string>& found) {
  if (close == 0 && open == 0) {
    if (valid(text)) {                          //@ check
      found.push_back(text);                    //@ note
    }
    return;
  }
  for (size_t i = start; i < text.size(); i++) {   //@ loop
    if (i > start && text[i] == text[i - 1]) continue;   //@ skip
    string shorter = text.substr(0, i) + text.substr(i + 1);
    if (text[i] == ')' && close > 0) choose(shorter, i, close - 1, open, found);   //@ close
    if (text[i] == '(' && open > 0) choose(shorter, i, close, open - 1, found);   //@ open
  }
}

vector<string> allRepairs(string row) {
  vector<string> found;
  int close = 0, open = 0;
  for (char sign : row) {                       //@ count
    if (sign == '(') open++;
    else if (sign == ')' && open > 0) open--;
    else if (sign == ')') close++;              //@ count
  }
  choose(row, 0, close, open, found);
  return found;                                 //@ end
}
`,
      },
    },
    {
      id: 'mend-where-it-breaks',
      name: 'Mend it where it breaks, from both sides',
      time: 'O(n² · R)', space: 'O(n²)',
      growth: false,
      cost: 'R is the number of repairs. Each branch ends in one of them, and on the way at most n brackets are taken out, with n signs to copy each time. For the row of 20 signs that makes 56 removals for 20 repairs, where the way before finishes 2,573 rows.',
      idea: [
        'Read from the left and count. When the count gets below 0, the row breaks at this place: one ) up to here has to go. Those behind it cannot help, they come too late. So branch only over the ) up to the break.',
        'After taking one out, the front part is in order again. Read on from the break. Only brackets from the last removal onwards may go next, so that no pair is chosen twice.',
        'When nothing breaks any more, no ) is left over, but there may still be a ( too many. Turn the row round and do the same from the other side, with the two brackets swapped.',
      ],
      right: 'At the break one more ) than ( has been read, so one of these ) must go in every repair. Whichever goes, the part up to there is in order and stays so. So each branch can be finished, and no removal is ever made that was not needed.',
      use: 'When a mistake can be pinned down: do not ask what could be changed anywhere, but what must be changed here. The same idea helps with crossing appointments or lists that are out of order.',
      views: { row: { type: 'grid', label: 'the row, read up to the break' }, tree: { type: 'tree', label: 'places to take out, red: no help' }, found: { type: 'set', label: 'repairs' } },
      *steps({ row }) {
        const found = [], tree = sprout(), way = [0], good = [], cut = [], open = [], must = surplus(row), usual = finished(row, 0, must.close, must.open)
        let taken = 0, told = 0
        const draw = (at, say, places, tone, back, look = 'now', fresh = []) => ({ at, say, vars: { taken }, row: sheet(row, places, tone, back), tree: tree.draw(way, { pair: open, kept: good, bad: cut, [look]: way.slice(1) }), found: { cells: found.map(name), tone: { good: fresh.map(name) } } })
        const marks = (lead) => [...(lead.includes('Take') ? ['take'] : []), ...(lead.includes('Turn') ? ['turn'] : [])]
        // text is a list of places, in the order in which they are read
        function* mend(text, start, first, back, lead) {
          const down = back ? '(' : ')', up = back ? ')' : '(', places = back ? [...text].reverse() : text
          let count = 0
          for (let i = start; i < text.length; i++) {
            count += (row[text[i]] === up ? 1 : 0) - (row[text[i]] === down ? 1 : 0)
            if (count >= 0) continue
            const can = [], twins = []
            for (let j = first; j <= i; j++) if (row[text[j]] === down) (j === first || row[text[j - 1]] !== down ? can : twins).push(j)
            const late = text.slice(i + 1).filter((p) => row[p] === down), at = can.map((j) => text[j])
            const some3 = (ps) => (ps.length > 2 ? `${ps.length} others` : list(ps)), help = late.length ? ` ${some3(late)} ${late.length === 1 ? 'comes' : 'come'} too late to help.` : ''
            const ids = at.map((p) => tree.add(way.at(-1), p)), no = [...twins.map((j) => text[j]), ...late]
            open.push(...ids)
            if (no.length) cut.push(tree.add(way.at(-1), no.length > 2 ? `${no.length}×` : no.join()))
            if (told++ < 60) yield draw([...marks(lead), ...(lead.includes('Turn') ? [] : ['read']), 'break'], `${lead}${back ? '' : lead ? 'Read on. ' : 'The count gets below 0. '}Place ${text[i]} has one ${down} too many. ${at.length === 1 ? (at[0] === text[i] ? 'It' : `The ${down} at ${at[0]}`) : list(at, 'or')} must go.${twins.length ? ` ${some3(twins.map((j) => text[j]))} would give the same row.` : ''}${help}`, places, { pair: at, bad: at.includes(text[i]) ? late : [text[i], ...late] }, back)
            let again = ''
            for (const [n, j] of can.entries()) {
              open.splice(open.indexOf(ids[n]), 1); way.push(ids[n]); taken++
              yield* mend(text.filter((_, x) => x !== j), i, j, back, `${again}Take out the ${down} at ${text[j]}. `)
              good.push(way.pop()); again = `Put ${text[j]} back. `
            }
            return
          }
          if (!back) { yield* mend([...text].reverse(), 0, 0, true, `${lead}Nothing breaks from the left any more. Turn round. `); return }
          const now = places.map((p) => row[p]).join('')
          found.push(now)
          yield draw([...marks(lead), 'note'], `${lead}Nothing breaks from the right either. Note ${name(now)}.`, places, { good: places }, true, 'good', [now])
        }
        const all = [...row].map((_, i) => i)
        yield draw('begin', 'Read from the left and count. At the first place where the count gets below 0, something has to go.', all, {}, false)
        yield* mend(all, 0, 0, false, '')
        yield draw('end', `${some(found.length, 'repair')}, and no row was finished for nothing.${usual > found.length ? ` Choosing by the numbers alone finishes ${usual.toLocaleString('en-US')}, so ${(usual - found.length).toLocaleString('en-US')} of them were never begun.` : ''}`, all, {}, false, 'now', found)
        return found
      },
      code: {
        python: `
def all_repairs(row):
    found = []

    def mend(text, start, first, up, down):
        count = 0
        for i in range(start, len(text)):
            count += (text[i] == up) - (text[i] == down)   #@ read
            if count < 0:
                for j in range(first, i + 1):   #@ break
                    if text[j] == down and (j == first or text[j - 1] != down):
                        mend(text[:j] + text[j + 1:], i, j, up, down)   #@ take
                return
        if up == "(":
            mend(text[::-1], 0, 0, ")", "(")    #@ turn
        else:
            found.append(text[::-1])            #@ note

    mend(row, 0, 0, "(", ")")                   #@ begin
    return found                                #@ end
`,
        js: `
function allRepairs(row) {
  const found = [];

  function mend(text, start, first, up, down) {
    let count = 0;
    for (let i = start; i < text.length; i++) {
      if (text[i] === up) count++;
      if (text[i] === down) count--;            //@ read
      if (count >= 0) continue;
      for (let j = first; j <= i; j++) {        //@ break
        if (text[j] !== down || (j > first && text[j - 1] === down)) continue;
        mend(text.slice(0, j) + text.slice(j + 1), i, j, up, down);   //@ take
      }
      return;
    }
    const back = [...text].reverse().join('');
    if (up === '(') mend(back, 0, 0, ')', '(');   //@ turn
    else found.push(back);                      //@ note
  }

  mend(row, 0, 0, '(', ')');                    //@ begin
  return found;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> found;

  static List<String> allRepairs(String row) {
    found = new ArrayList<>();
    mend(row, 0, 0, '(', ')');                  //@ begin
    return found;                               //@ end
  }

  static void mend(String text, int start, int first, char up, char down) {
    int count = 0;
    for (int i = start; i < text.length(); i++) {
      if (text.charAt(i) == up) count++;
      if (text.charAt(i) == down) count--;      //@ read
      if (count >= 0) continue;
      for (int j = first; j <= i; j++) {        //@ break
        if (text.charAt(j) != down || (j > first && text.charAt(j - 1) == down)) continue;
        mend(text.substring(0, j) + text.substring(j + 1), i, j, up, down);   //@ take
      }
      return;
    }
    String back = new StringBuilder(text).reverse().toString();
    if (up == '(') mend(back, 0, 0, ')', '(');  //@ turn
    else found.add(back);                       //@ note
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

void mend(string text, int start, int first, char up, char down, vector<string>& found) {
  int count = 0, n = text.size();
  for (int i = start; i < n; i++) {
    if (text[i] == up) count++;
    if (text[i] == down) count--;               //@ read
    if (count >= 0) continue;
    for (int j = first; j <= i; j++) {          //@ break
      if (text[j] != down || (j > first && text[j - 1] == down)) continue;
      mend(text.substr(0, j) + text.substr(j + 1), i, j, up, down, found);   //@ take
    }
    return;
  }
  string back(text.rbegin(), text.rend());
  if (up == '(') mend(back, 0, 0, ')', '(', found);   //@ turn
  else found.push_back(back);                   //@ note
}

vector<string> allRepairs(string row) {
  vector<string> found;
  mend(row, 0, 0, '(', ')', found);             //@ begin
  return found;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists the same row several times',
      js: `
function allRepairs(row) {
  const found = [];
  const valid = (t) => { let o = 0; for (const c of t) { if (c === '(') o++; if (c === ')' && --o < 0) return false; } return o === 0; };
  let close = 0, open = 0;
  for (const c of row) { if (c === '(') open++; if (c === ')') { if (open) open--; else close++; } }
  const choose = (t, from, cl, op) => {
    if (!cl && !op) { if (valid(t)) found.push(t); return; }
    for (let i = from; i < t.length; i++) {
      const less = t.slice(0, i) + t.slice(i + 1);
      if (t[i] === ')' && cl) choose(less, i, cl - 1, op);
      if (t[i] === '(' && op) choose(less, i, cl, op - 1);
    }
  };
  choose(row, 0, close, open);
  return found;
}
`,
    },
    {
      name: 'Takes out only the bracket at which it breaks',
      js: `
function allRepairs(row) {
  const mend = (t, up, down) => { let count = 0, out = ''; for (const c of t) { if (c === up) count++; if (c === down) { if (!count) continue; count--; } out += c; } return out; };
  const once = mend(row, '(', ')');
  return [[...mend([...once].reverse().join(''), ')', '(')].reverse().join('')];
}
`,
    },
    {
      name: 'Compares only how many are opened and closed',
      js: `
function allRepairs(row) {
  const even = (t) => t.split('(').length === t.split(')').length;
  let level = new Set([row]);
  for (;;) {
    const good = [...level].filter(even);
    if (good.length) return good;
    level = new Set([...level].flatMap((t) => [...t].flatMap((c, i) => ('()'.includes(c) ? [t.slice(0, i) + t.slice(i + 1)] : []))));
  }
}
`,
    },
    {
      name: 'Also lists rows where more was taken out than needed',
      js: `
function allRepairs(row) {
  const valid = (t) => { let o = 0; for (const c of t) { if (c === '(') o++; if (c === ')' && --o < 0) return false; } return o === 0; };
  let level = new Set([row]);
  const found = [];
  while (level.size) {
    found.push(...[...level].filter(valid));
    level = new Set([...level].flatMap((t) => [...t].flatMap((c, i) => ('()'.includes(c) ? [t.slice(0, i) + t.slice(i + 1)] : []))));
  }
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting without looking at the order', text: 'As many opened as closed is not enough. In )y( the numbers are equal, and still neither of the two has a partner. The count must never get below 0 on the way.', wrong: 'Compares only how many are opened and closed', shows: { row: ')y(' } },
    { title: 'Always taking out the bracket at the break', text: 'That gives one correct repair, but not all. Every ) before the break could go instead, and each gives another row if something stands between them.', wrong: 'Takes out only the bracket at which it breaks', shows: { row: '(a)b)(c()' } },
    { title: 'The same row twice', text: 'Of two equal brackets side by side it does not matter which one goes. Without the rule for neighbours the row is listed once for each.', wrong: 'Lists the same row several times', shows: { row: '(x))' } },
    { title: 'Not stopping at the right level', text: 'Shorter rows can be valid too, down to the letters alone. Only those with the fewest removals are wanted, so the search ends with the first level that has a valid row.', wrong: 'Also lists rows where more was taken out than needed', shows: { row: 'b(a)' } },
  ],
  questions: [
    { q: 'What if one repair is enough?', a: 'Then no search is needed. Read from the left and leave out each ) that comes while nothing is open. Then do the same from the right for the (. That takes time in proportion to the length, also for a very long row.' },
    { q: 'Why turn the row round and not look for the ( from the left as well?', a: 'From the left, a ( without a partner is only noticed at the end, and one cannot see which one it was. From the right it is noticed at once, in the same way as a ) from the left.' },
    { q: 'Can turning round bring back a mistake that was already mended?', a: 'No. After the first half no ) is left over. In the second half only ( are taken out, and just as many as have no partner. So each ) still has a ( before it at the end.' },
    { q: 'What about several kinds of brackets?', a: 'Then a counter is not enough, because ([)] has the right numbers for both kinds. The search level by level still works if the check uses a stack. The method with the break does not carry over, because it can be the opening bracket that is wrong there.' },
  ],
  related: ['all-valid-rows-of-brackets', 'are-the-brackets-closed-properly', 'longest-stretch-of-valid-brackets', 'selections-with-equal-values'],
}
