const A_TO_Z = 'abcdefghijklmnopqrstuvwxyz'
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const ROW = { type: 'row', label: 'all letters in order, erased ones pale', index: false }

/** The chain of all letters, for drawings and tests. Letter 0 is the beginning. */
function newText() {
  const t = { letter: { 0: '' }, behind: {}, order: [0] }
  t.name = (x) => (x > 0 ? `${t.letter[x]}${x}` : x ? 'end' : 'start')
  t.type = (number, after, letter) => {
    const from = t.order.indexOf(after) + 1
    let i = from
    while (t.order[i] > number) i++
    t.letter[number] = letter
    t.behind[number] = after
    const skipped = t.order.slice(from, i)
    t.order.splice(i, 0, number)
    return skipped
  }
  t.gone = new Set()
  t.seen = () => t.order.filter((x) => x && !t.gone.has(x))
  t.row = (tone = {}) => {
    const cells = t.order.filter((x) => x), pick = (list) => list.map((x) => cells.indexOf(x)).filter((i) => i >= 0)
    return { cells: cells.length ? cells.map(t.name) : ['–'], tone: cells.length ? { gone: pick([...t.gone]), ...Object.fromEntries(Object.entries(tone).map(([c, list]) => [c, pick(list)])) } : { gone: [0] } }
  }
  t.tree = (tone = {}) => {
    const all = [0, ...Object.keys(t.behind).map(Number)]
    const pick = (list) => list.map((x) => all.indexOf(x)).filter((i) => i >= 0)
    return { cells: all.map((x) => (x ? t.name(x) : 'start')), kids: all.map((x) => all.filter((y) => y && t.behind[y] === x).sort((a, b) => b - a).map((y) => all.indexOf(y))), root: 0, tone: { gone: pick([...t.gone]), ...Object.fromEntries(Object.entries(tone).map(([c, list]) => [c, pick(list)])) } }
  }
  return t
}

const LUCK = [0.5, 0.3, 0.7, 0.2, 0.9, 0.4, 0.6, 0.1, 0.8]
/** The balanced tree over the same chain. Its branches are remembered as [left, right] for each letter. */
function newBalanced(t) {
  const b = { left: { [-1]: 0 }, right: {}, up: { 0: -1 }, luck: { [-1]: 2, 0: 0 } }
  const kids = (x) => [b.left[x], b.right[x]].filter((y) => y !== undefined)
  b.low = (x) => Math.min(x, ...kids(x).map(b.low))
  b.seen = (x) => (x > 0 && !t.gone.has(x) ? 1 : 0) + kids(x).reduce((s, y) => s + b.seen(y), 0)
  b.hang = (number, next) => {
    let up = next
    if (b.left[next] === undefined) b.left[next] = number
    else {
      up = b.left[next]
      while (b.right[up] !== undefined) up = b.right[up]
      b.right[up] = number
    }
    b.up[number] = up
    b.luck[number] = LUCK[(Object.keys(b.up).length - 2) % LUCK.length]
    return up
  }
  b.turn = (x) => {
    const p = b.up[x], g = b.up[p], [mine, its] = b.left[p] === x ? [b.left, b.right] : [b.right, b.left], move = its[x]
    if (move === undefined) delete mine[p]
    else { mine[p] = move; b.up[move] = p }
    its[x] = p
    b.up[p] = x
    b.up[x] = g
    if (b.left[g] === p) b.left[g] = x
    else b.right[g] = x
  }
  b.way = (place) => {
    const way = []
    let x = -1
    for (;;) {
      way.push(x)
      const left = b.left[x] === undefined ? 0 : b.seen(b.left[x]), self = x > 0 && !t.gone.has(x) ? 1 : 0
      if (place < left) x = b.left[x]
      else if (place === left && self) return way
      else { place -= left + self; x = b.right[x] }
    }
  }
  b.draw = (tone = {}) => {
    const all = [-1, ...t.order.filter((x) => b.up[x] !== undefined)], at = (x) => (x === undefined ? null : all.indexOf(x))
    const pick = (list) => list.map((x) => all.indexOf(x)).filter((i) => i >= 0)
    return { cells: all.map(t.name), kids: all.map((x) => [at(b.left[x]), at(b.right[x])]), root: 0, notes: Object.fromEntries(all.map((x, i) => [i, `${b.low(x)}|${b.seen(x)}`])), tone: { gone: pick([...t.gone]), ...Object.fromEntries(Object.entries(tone).map(([c, list]) => [c, pick(list)])) } }
  }
  return b
}
const callName = ([verb, ...a]) => `\`${verb}(${a.join(', ')})\``
const atPlace = (place, x, t) => (x ? `place ${place} holds ${t.name(x)}` : `there is no place ${place}, so the answer is the empty text`)

const WRONG_CHAIN = ({ skip = 'next.get(at) > number', erase = "this.letter.set(number, '');", ask = "return this.all().filter(Boolean)[place] ?? '';" }) => `
class SharedText {
  constructor() { this.letter = new Map([[0, '']]); this.next = new Map([[0, -1]]); this.after = new Map(); this.count = 0; }
  type(number, after, letter) {
    const next = this.next;
    let at = next.has(after) ? after : 0;
    while (${skip}) at = next.get(at);
    next.set(number, next.get(at));
    next.set(at, number);
    this.letter.set(number, letter);
    this.after.set(number, after);
    this.count++;
  }
  erase(number) { this.count--; ${erase} }
  all() { const out = []; for (let at = this.next.get(0); at > 0; at = this.next.get(at)) out.push(this.letter.get(at)); return out; }
  letterAt(place) { ${ask} }
  text() { return this.all().join(''); }
}
`

export default {
  rank: 31025,
  title: 'Several people write on one text without a connection',
  known: ['RGA', 'Replicated growable array', 'Sequence CRDT'],
  also: ['crdt for text', 'collaborative editing', 'shared text that is merged later', 'causal tree'],
  level: 'very hard',
  sections: ['search-trees', 'linked-lists'],
  parts: { design: 'large-and-lasting' },
  tags: ['design', 'tree', 'randomness', 'linked list'],
  topics: ['trees', 'linked-lists'],
  about: 'Letters arrive late and in any order, and still everybody has to end with the same text. Say which letter stands at a place.',

  task: [
    'Several people write on one text, and mostly they have no connection. Their messages arrive later and in any order, only never before the letter they speak of. Write the class `SharedText()`.',
    '`type(number, after, letter)` brings a new letter. It has a number of its own and was typed directly behind the letter with the number `after`, or at the beginning if `after` is 0. It is always larger than `after`. `erase(number)` makes a letter invisible. Erasing it again changes nothing, and letters may still be typed behind it.',
    '**Order:** directly behind a letter stand those that were typed behind it, the largest number first. Each of them is followed at once by all that was typed behind it, by the same rule. The beginning counts as letter 0.',
    '`letterAt(place)` returns the visible letter at this place, counted from 0, or an empty text if there is none. `text()` returns all visible letters in order.',
  ],
  call: {
    kind: 'class',
    name: 'SharedText',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 12 } },
    does: {
      type: { takes: { number: 'int', after: 'int', letter: 'char' } },
      erase: { takes: { number: 'int' } },
      letterAt: { takes: { place: 'int' }, gives: 'string' },
      text: { takes: {}, gives: 'string' },
    },
    valid({ calls }) {
      const known = new Set([0])
      let texts = 0
      for (const [verb, number, after, letter] of calls) {
        if (verb === 'type') {
          if (known.has(number)) return `Number ${number} is used twice.`
          if (!known.has(after)) return `Letter ${number} arrives before letter ${after}, behind which it was typed.`
          if (number <= after) return 'A letter has a larger number than the one it was typed behind.'
          if (!A_TO_Z.includes(letter)) return 'Letters are a to z.'
          known.add(number)
        }
        if (verb === 'erase' && (!number || !known.has(number))) return `There is no letter ${number} to erase yet.`
        if (verb === 'text' && ++texts > 5) return 'The whole text is asked for at most 5 times.'
      }
    },
  },
  examples: [
    { in: { calls: [['type', 1, 0, 'c'], ['type', 2, 1, 'a'], ['type', 5, 2, 'r'], ['type', 3, 2, 't'], ['letterAt', 3], ['erase', 1], ['type', 6, 1, 'h'], ['type', 4, 3, 's'], ['letterAt', 1], ['type', 7, 6, 'e'], ['text']] }, out: [null, null, null, null, 't', null, null, null, 'a', null, 'hearts'], why: 'The r and the t were both typed behind the a. The r has the larger number, so the t goes behind it, although it arrives later: cart. Then the c is erased, and the h takes its place.' },
    { in: { calls: [['type', 1, 0, 'c'], ['type', 6, 1, 'h'], ['erase', 1], ['type', 7, 6, 'e'], ['type', 2, 1, 'a'], ['type', 3, 2, 't'], ['type', 5, 2, 'r'], ['letterAt', 5], ['erase', 1], ['type', 4, 3, 's'], ['letterAt', 5], ['text']] }, out: [null, null, null, null, null, null, null, '', null, null, 's', 'hearts'], why: 'The same letters in another order. The a was typed behind the c like the h, but has a smaller number. So it goes behind the h and the e. The text is the same in the end.' },
  ],
  limits: [
    { is: '1 to 200,000 calls', so: 'Going through the text for each call would be 100,000 letters for each of 100,000 calls, 10 billion steps.' },
    { is: '`text()` is called at most 5 times', so: 'So going through all letters is fine there, but not in the other calls.', met: ({ calls }) => calls.filter((c) => c[0] === 'text').length === 5 },
    { is: 'Numbers from 1 to 1,000,000,000, each one only once', so: 'There can be large gaps, and smaller numbers may still arrive at any time. Find a letter by its number in a map.' },
  ],
  hints: [
    'Draw a line from each letter to the one behind which it was typed. What shape is that, and in which order do you have to go through it to read the text?',
    'Think of all letters in one chain, the erased ones too. A new letter starts directly behind `after` and has to skip some. Compare only the numbers: where does it have to stop?',
    'It stops in front of the first letter to the right that has a smaller number. A balanced tree over the chain finds it quickly if each node knows the smallest number in its branch. What else does a node need for `letterAt`?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'the text, erased letters pale', index: false }, tree: { type: 'tree', label: 'which letter was typed behind which' } },
    *steps({ calls }) {
      const t = newText(), show = (say, tone) => ({ say, text: t.row(tone), tree: t.tree(tone) })
      const run = (list) => list.forEach(([verb, number, after, letter]) => { if (verb === 'type') t.type(number, after, letter); if (verb === 'erase') t.gone.add(number) })
      run(calls.slice(0, 2))
      yield show('Two letters have arrived: c with number 1, and a with number 2, typed behind the c.')
      run(calls.slice(2, 4))
      yield show('Two people went on behind the a, and did not know of each other. The larger number comes first: r, then t.', { now: [5, 3] })
      run(calls.slice(4, 6))
      yield show('The c is erased. Nobody sees it any more, but it keeps its place, because others may have typed behind it.', { bad: [1] })
      run(calls.slice(6, 7))
      yield show('That happens now. The h was typed behind the c, and 6 is larger than 2, so it stands before the a.', { now: [6] })
      run(calls.slice(7, 8))
      yield show('The s belongs to the t, so it stands directly behind it. Place 1 is the a now, since the c does not count.', { now: [4], good: [2] })
      run(calls.slice(8))
      yield show('An e behind the h, and the text is hearts. Any other order of the messages gives the same.', { good: t.seen() })
    },
  },
  hidden: [
    { name: 'Nothing but questions', in: { calls: [['letterAt', 0], ['text'], ['letterAt', 7]] }, breaks: 'Going into an empty tree. Nothing has been typed, so each answer is an empty text.' },
    { name: 'A single letter', in: { calls: [['type', 1, 0, 'a']] }, breaks: 'Expecting a second letter somewhere, or an answer from a call that has none.' },
    { name: 'Three behind the same one', in: { calls: [['type', 3, 0, 'o'], ['type', 10, 3, 'n'], ['type', 30, 3, 'p'], ['type', 20, 3, 'e'], ['text'], ['letterAt', 2]] }, breaks: 'Going by the order of arrival. The 20 arrives last and belongs between the 30 and the 10.', catches: ['Puts it directly behind its letter', 'Puts the smallest number first'] },
    { name: 'Past a whole branch', in: { calls: [['type', 4, 0, 'b'], ['type', 9, 4, 'u'], ['type', 11, 9, 's'], ['type', 12, 11, 'y'], ['type', 7, 4, 'x'], ['text'], ['letterAt', 4]] }, breaks: 'Skipping only the letters that were typed behind the same one. All that hangs on them has to be skipped as well.', catches: ['Skips only letters typed behind the same one'] },
    { name: 'Two words at the same place', in: { calls: [['type', 2, 0, 'y'], ['type', 4, 2, 'e'], ['type', 6, 4, 's'], ['type', 1, 0, 'n'], ['type', 3, 1, 'e'], ['type', 5, 3, 'w'], ['text']] }, breaks: 'Mixing the letters of two words. Both are typed at the beginning, and each one has to stay in one piece.', catches: ['Skips only letters typed behind the same one', 'Puts the smallest number first'] },
    { name: 'Typed behind an erased letter', in: { calls: [['type', 2, 0, 'm'], ['type', 5, 2, 'a'], ['type', 6, 5, 'p'], ['erase', 5], ['type', 8, 5, 'o'], ['text'], ['type', 7, 5, 'i'], ['text']] }, breaks: 'Throwing an erased letter away. The person who typed behind it did not know that it was gone.', catches: ['Takes erased letters out of the chain'] },
    { name: 'Erased twice', in: { calls: [['type', 1, 0, 'a'], ['type', 2, 1, 'b'], ['type', 3, 2, 'c'], ['erase', 2], ['erase', 2], ['letterAt', 1], ['letterAt', 2], ['text']] }, breaks: 'Counting a letter down twice. Two people may have erased the same one without knowing.', catches: ['Counts down at each erasing'] },
    { name: 'Everything erased, and a new start', in: { calls: [['type', 8, 0, 'u'], ['type', 9, 8, 'p'], ['erase', 9], ['erase', 8], ['letterAt', 0], ['text'], ['type', 10, 8, 'o'], ['type', 12, 9, 'k'], ['letterAt', 0], ['letterAt', 1], ['text']] }, breaks: 'Counting places with the erased letters. There are four letters at the end, and only two can be seen.', catches: ['Counts erased letters as well', 'Takes erased letters out of the chain'] },
    { name: 'Five times the whole text', in: { calls: [['text'], ['type', 1, 0, 'i'], ['text'], ['type', 1000000000, 0, 'h'], ['text'], ['type', 500, 1, 't'], ['text'], ['erase', 1], ['text']] }, breaks: 'Changing something while the text is read out. And the largest number there is must not count as the end.' },
    { name: 'A thousand calls, by chance', size: 1000, make: 'random', breaks: 'Any slip in a longer life. Here many letters arrive late, and a tenth of them are erased.', catches: ['Puts it directly behind its letter', 'Skips only letters typed behind the same one', 'Counts erased letters as well', 'Counts down at each erasing'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Counting through the text for each question. It grows to more than 100,000 letters.', catches: ['read-it-all-out', 'skip-along-the-chain'] },
    {
      name: 'Largest size, one place again and again', size: 200000,
      make: (r, n) => { const half = n >> 1; return { calls: range(0, n).map((i) => (i < half ? ['type', i + 1, i, r.pick([...A_TO_Z])] : i % 2 ? ['erase', i - half + 1] : ['letterAt', Math.max(0, half - 1 - (i - half) - r.int(0, 9))])) } },
      breaks: 'Being quick only if nothing changes. Before each question a letter at the front goes, so all places behind it move.',
      catches: ['read-it-all-out', 'skip-along-the-chain'],
    },
    {
      name: 'Largest size, a long word comes first', size: 200000,
      make: (r, n) => { const half = n >> 1, big = 500000000; return { calls: range(0, n).map((i) => (i < half ? ['type', big + i, i ? big + i - 1 : 0, r.pick([...A_TO_Z])] : i > n - 4 ? ['letterAt', half + r.int(0, Math.max(0, half - 5))] : ['type', i - half + 1, 0, r.pick([...A_TO_Z])])) } },
      breaks: 'Skipping letter by letter. Each of the 100,000 older letters has to pass a word of 100,000 letters.',
      catches: ['skip-along-the-chain'],
    },
  ],
  random(r, n = r.int(5, 12)) {
    const calls = [], known = [0], used = new Set([0]), small = n <= 12
    let top = 0, texts = 0
    for (let i = 0; i < n; i++) {
      const roll = r.int(1, 100)
      if (known.length < 3 || roll <= 62) {
        const after = r.chance(small ? 0.4 : 0.8) ? known[known.length - 1] : r.pick(known)
        let number = after + r.int(1, small ? 4 : 9)
        if (used.has(number)) number = top + r.int(1, 3)
        used.add(number)
        known.push(number)
        top = Math.max(top, number)
        calls.push(['type', number, after, r.pick([...A_TO_Z])])
      } else if (roll <= 75) calls.push(['erase', known[r.int(small ? Math.max(1, known.length - 3) : 1, known.length - 1)]])
      else if (roll > 92 && small && texts < 5) { texts++; calls.push(['text']) } else calls.push(['letterAt', small ? r.int(0, known.length - 1) : Math.max(0, Math.floor(known.length * 0.8) - r.int(0, 9))])
    }
    if (n <= 1000) calls[n - 1] = ['text']
    return { calls }
  },
  worst: (n) => { const half = n >> 1; return { calls: range(0, n).map((i) => (i < half ? ['type', n + i, i ? n + i - 1 : 0, 'a'] : i % 2 ? ['letterAt', half - 1] : ['type', i - half + 1, 0, 'b'])) } },

  approaches: [
    {
      id: 'read-it-all-out',
      name: 'Keep who follows whom, and read it all out',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. A new letter is hung in quickly. But each `letterAt` goes through the whole tree and writes out the text, and that can be n / 2 letters for n / 2 questions.',
      idea: [
        'Behind each letter there is a list of those that were typed behind it. That makes a tree with the beginning at the top, and the rule says in which order to walk through it: a letter, then its followers from the largest number to the smallest, each one with its whole branch.',
        'For each question walk once through the tree and write down all letters that are still visible. An erased one stays in the tree with an empty text, so that its followers are found.',
      ],
      right: 'The walk does word for word what the order demands. It uses only who was typed behind whom and the numbers, so it does not matter which letter arrived first.',
      use: 'If the text is only read out as a whole, a few times at the end. And as a check for the other approaches.',
      views: { text: ROW, tree: { type: 'tree', label: 'who follows whom, large numbers left' } },
      *steps({ calls }) {
        const t = newText(), out = [], show = (at, say, tone) => ({ at, say, vars: {}, text: t.row(tone), tree: t.tree(tone) })
        yield show('begin', 'Only the beginning is there. It counts as letter 0.')
        for (const c of calls) {
          const [verb, x, after, letter] = c, seen = t.seen()
          out.push(null)
          if (verb === 'type') { t.type(x, after, letter); yield show('hang', `${callName(c)}: hang ${t.name(x)} under ${t.name(after)}.`, { good: [x] }) } else if (verb === 'erase') { const again = t.gone.has(x); t.gone.add(x); yield show('erase', again ? `${callName(c)}: it is invisible already, nothing changes.` : `${callName(c)}: ${t.name(x)} becomes invisible and stays in the tree.`, { bad: [x] }) } else if (verb === 'letterAt') { out[out.length - 1] = seen[x] ? t.letter[seen[x]] : ''; yield show(['read', 'ask'], `${callName(c)}: read out all ${some(seen.length, 'visible letter')}. Here ${atPlace(x, seen[x], t)}.`, { now: seen.slice(0, x), good: seen.slice(x, x + 1) }) } else { out[out.length - 1] = seen.map((y) => t.letter[y]).join(''); yield show('read', `${callName(c)}: read out all visible letters. That is ${out.at(-1) ? `"${out.at(-1)}"` : 'an empty text'}.`, { good: seen }) }
        }
        return out
      },
      code: {
        python: `
from bisect import insort

class SharedText:
    def __init__(self):
        self.letters = {0: ''}                   #@ begin
        self.behind = {0: []}                    #@ begin

    def type(self, number, after, letter):
        self.letters[number] = letter            #@ hang
        self.behind[number] = []                 #@ hang
        insort(self.behind[after], number)       #@ hang

    def erase(self, number):
        self.letters[number] = ''                #@ erase

    def text(self):
        out, stack = [], [0]                     #@ read
        while stack:                             #@ read
            number = stack.pop()                 #@ read
            out.append(self.letters[number])     #@ read
            stack.extend(self.behind[number])    #@ read
        return ''.join(out)                      #@ read

    def letter_at(self, place):
        return self.text()[place:place + 1]      #@ ask
`,
        js: `
class SharedText {
  constructor() {
    this.letters = new Map([[0, '']]);           //@ begin
    this.behind = new Map([[0, []]]);            //@ begin
  }
  type(number, after, letter) {
    this.letters.set(number, letter);            //@ hang
    this.behind.set(number, []);                 //@ hang
    const row = this.behind.get(after);          //@ hang
    let i = row.length;                          //@ hang
    while (i > 0 && row[i - 1] > number) i--;    //@ hang
    row.splice(i, 0, number);                    //@ hang
  }
  erase(number) {
    this.letters.set(number, '');                //@ erase
  }
  text() {
    const out = [], stack = [0];                 //@ read
    while (stack.length) {                       //@ read
      const number = stack.pop();                //@ read
      out.push(this.letters.get(number));        //@ read
      for (const x of this.behind.get(number)) stack.push(x);   //@ read
    }
    return out.join('');                         //@ read
  }
  letterAt(place) {
    return this.text().slice(place, place + 1);  //@ ask
  }
}
`,
        java: `
import java.util.*;

class SharedText {
  private final Map<Integer, String> letters = new HashMap<>(Map.of(0, ""));   //@ begin
  private final Map<Integer, TreeSet<Integer>> behind = new HashMap<>();   //@ begin

  void type(int number, int after, char letter) {
    letters.put(number, String.valueOf(letter));   //@ hang
    behind.computeIfAbsent(after, x -> new TreeSet<>()).add(number);   //@ hang
  }

  void erase(int number) {
    letters.put(number, "");                     //@ erase
  }

  String text() {
    StringBuilder out = new StringBuilder();     //@ read
    Deque<Integer> stack = new ArrayDeque<>(List.of(0));   //@ read
    while (!stack.isEmpty()) {                   //@ read
      int number = stack.pop();                  //@ read
      out.append(letters.get(number));           //@ read
      if (behind.containsKey(number)) behind.get(number).forEach(stack::push);   //@ read
    }
    return out.toString();                       //@ read
  }

  String letterAt(int place) {
    String text = text();                        //@ ask
    return place < text.length() ? text.substring(place, place + 1) : "";   //@ ask
  }
}
`,
        cpp: `
#include <set>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

class SharedText {
  unordered_map<int, string> letters = {{0, ""}};   //@ begin
  unordered_map<int, set<int>> behind;           //@ begin

 public:
  void type(int number, int after, char letter) {
    letters[number] = string(1, letter);         //@ hang
    behind[after].insert(number);                //@ hang
  }

  void erase(int number) {
    letters[number] = "";                        //@ erase
  }

  string text() {
    string out;                                  //@ read
    vector<int> stack = {0};                     //@ read
    while (!stack.empty()) {                     //@ read
      int number = stack.back();                 //@ read
      stack.pop_back();                          //@ read
      out += letters[number];                    //@ read
      auto row = behind.find(number);            //@ read
      if (row == behind.end()) continue;
      stack.insert(stack.end(), row->second.begin(), row->second.end());   //@ read
    }
    return out;                                  //@ read
  }

  string letterAt(int place) {
    string all = text();                         //@ ask
    return place < (int)all.size() ? all.substr(place, 1) : "";   //@ ask
  }
};
`,
      },
    },
    {
      id: 'skip-along-the-chain',
      name: 'One chain, and skip the larger numbers',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. A new letter can have to skip all letters that are there, and `letterAt` counts along the chain from its beginning. Both are up to n steps for one call.',
      idea: [
        'The tree is not needed. Keep all letters in **one chain** in the right order, the erased ones too.',
        'A new letter starts directly behind `after` and goes on as long as the next letter has a **larger number**. There it is hung in. Nobody has to know what was typed behind what.',
        'For `letterAt` walk along the chain and count only the visible letters.',
      ],
      right: [
        'A letter has a larger number than the one it was typed behind. So in each branch of the tree the top letter has the smallest number. Between `after` and the right place stand only followers of `after` with larger numbers and their branches: all larger than the new one.',
        'And there it does stop. Next comes either a follower with a smaller number, or the first letter behind the branch of `after`. That one belongs to an earlier letter in the same way and lost against `after` or a letter above it. So its number is smaller than `after`, and than the new one.',
      ],
      use: 'For short texts, and if most letters arrive soon after they were typed. Then there is almost nothing to skip.',
      views: { text: ROW },
      *steps({ calls }) {
        const t = newText(), out = [], show = (at, say, tone) => ({ at, say, vars: {}, text: t.row(tone) })
        yield show('begin', 'The chain holds only the beginning, letter 0, and an end with the number -1.')
        for (const c of calls) {
          const [verb, x, after, letter] = c, seen = t.seen()
          out.push(null)
          if (verb === 'type') {
            const skipped = t.type(x, after, letter), next = t.order[t.order.indexOf(x) + 1]
            yield show(skipped.length ? ['skip', 'hang'] : 'hang', `${callName(c)}: ${after ? `begin behind ${t.name(after)}` : "begin at the front"}. ${skipped.length ? `Skip ${skipped.map(t.name).join(', ')}, larger than ${x}. ` : ''}${next ? `Next is ${t.name(next)}, smaller than ${x}` : 'Next is the end'}, so hang it in here.`, { good: [x], pair: skipped, now: after ? [after] : [] })
          } else if (verb === 'erase') { const again = t.gone.has(x); t.gone.add(x); yield show('erase', again ? `${callName(c)}: it is invisible already, nothing changes.` : `${callName(c)}: ${t.name(x)} becomes invisible and stays in the chain.`, { bad: [x] }) } else if (verb === 'letterAt') { out[out.length - 1] = seen[x] ? t.letter[seen[x]] : ''; yield show(seen[x] ? ['ask', 'found'] : ['ask', 'none'], `${callName(c)}: count ${some(Math.min(x, seen.length), 'visible letter')} from the left. Then ${atPlace(x, seen[x], t)}.`, { now: seen.slice(0, x), good: seen.slice(x, x + 1) }) } else { out[out.length - 1] = seen.map((y) => t.letter[y]).join(''); yield show('text', `${callName(c)}: go through the chain once. That is ${out.at(-1) ? `"${out.at(-1)}"` : 'an empty text'}.`, { good: seen }) }
        }
        return out
      },
      code: {
        python: `
class SharedText:
    def __init__(self):
        self.letters = {0: ''}                   #@ begin
        self.next = {0: -1}                      #@ begin

    def type(self, number, after, letter):
        following = self.next
        while following[after] > number:
            after = following[after]             #@ skip
        self.letters[number] = letter            #@ hang
        following[number] = following[after]     #@ hang
        following[after] = number                #@ hang

    def erase(self, number):
        self.letters[number] = ''                #@ erase

    def letter_at(self, place):
        at = self.next[0]                        #@ ask
        while at > 0:                            #@ ask
            if self.letters[at]:
                if place == 0:
                    return self.letters[at]      #@ found
                place -= 1
            at = self.next[at]
        return ''                                #@ none

    def text(self):
        out, at = [], 0                          #@ text
        while at >= 0:                           #@ text
            out.append(self.letters[at])         #@ text
            at = self.next[at]                   #@ text
        return ''.join(out)                      #@ text
`,
        js: `
class SharedText {
  constructor() {
    this.nodes = new Map();
    this.start = { number: 0, letter: '', next: { number: -1 } };   //@ begin
    this.nodes.set(0, this.start);               //@ begin
  }
  type(number, after, letter) {
    let at = this.nodes.get(after);
    while (at.next.number > number) {
      at = at.next;                              //@ skip
    }
    at.next = { number, letter, next: at.next };   //@ hang
    this.nodes.set(number, at.next);             //@ hang
  }
  erase(number) {
    this.nodes.get(number).letter = '';          //@ erase
  }
  letterAt(place) {
    let at = this.start.next;                    //@ ask
    for (; at.number > 0; at = at.next) {        //@ ask
      if (at.letter && place-- === 0) {
        return at.letter;                        //@ found
      }
    }
    return '';                                   //@ none
  }
  text() {
    const out = [];                              //@ text
    for (let at = this.start.next; at.number > 0; at = at.next) {   //@ text
      out.push(at.letter);                       //@ text
    }
    return out.join('');                         //@ text
  }
}
`,
        java: `
import java.util.*;

class SharedText {
  private static class Node {
    final int number;
    String letter;
    Node next;

    Node(int number, String letter, Node next) {
      this.number = number;
      this.letter = letter;
      this.next = next;
    }
  }

  private final Node start = new Node(0, "", new Node(-1, "", null));   //@ begin
  private final Map<Integer, Node> nodes = new HashMap<>(Map.of(0, start));   //@ begin

  void type(int number, int after, char letter) {
    Node at = nodes.get(after);
    while (at.next.number > number) {
      at = at.next;                              //@ skip
    }
    at.next = new Node(number, String.valueOf(letter), at.next);   //@ hang
    nodes.put(number, at.next);                  //@ hang
  }

  void erase(int number) {
    nodes.get(number).letter = "";               //@ erase
  }

  String letterAt(int place) {
    for (Node at = start.next; at.number > 0; at = at.next) {   //@ ask
      if (!at.letter.isEmpty() && place-- == 0) {
        return at.letter;                        //@ found
      }
    }
    return "";                                   //@ none
  }

  String text() {
    StringBuilder out = new StringBuilder();     //@ text
    for (Node at = start.next; at.number > 0; at = at.next) {   //@ text
      out.append(at.letter);                     //@ text
    }
    return out.toString();                       //@ text
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

class SharedText {
  struct Node {
    int number;
    char letter;
    Node* next;
  };
  Node* start = new Node{0, 0, new Node{-1, 0, nullptr}};   //@ begin
  unordered_map<int, Node*> nodes = {{0, start}};   //@ begin

 public:
  void type(int number, int after, char letter) {
    Node* at = nodes[after];
    while (at->next->number > number) {
      at = at->next;                             //@ skip
    }
    at->next = new Node{number, letter, at->next};   //@ hang
    nodes[number] = at->next;                    //@ hang
  }

  void erase(int number) {
    nodes[number]->letter = 0;                   //@ erase
  }

  string letterAt(int place) {
    for (Node* at = start->next; at->number > 0; at = at->next) {   //@ ask
      if (at->letter && place-- == 0) {
        return string(1, at->letter);            //@ found
      }
    }
    return "";                                   //@ none
  }

  string text() {
    string out;                                  //@ text
    for (Node* at = start->next; at->number > 0; at = at->next) {   //@ text
      if (at->letter) out += at->letter;         //@ text
    }
    return out;                                  //@ text
  }
};
`,
      },
    },
    {
      id: 'balanced-tree-over-the-chain',
      name: 'A balanced tree over the chain',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls. The tree is about 2 · ln n levels deep on average, 23 for 100,000 letters. A new letter, an erased one and a question each go up or down it a few times.',
      idea: [
        'Two things are slow in the chain: to find the next smaller number, and to count visible letters. Put a balanced search tree over the chain, in which everything left of a node stands before it. Each node keeps the **smallest number** and **how many visible letters** there are in its branch.',
        'From `after` go up until a branch on the right holds a smaller number, or a node passed on the way is smaller itself. Then go down in this branch, to the left whenever there is a smaller number on the left. So you find the letter in front of which the new one belongs.',
        'Hang it in as a leaf and count it in on the way up. Each node has a number drawn by chance, and no node may have a larger one than its parent. Turn the new node up until that is true. This keeps the tree flat.',
      ],
      right: [
        'The chain is the same as before, and the new letter stops at the same place: in front of the first smaller number to the right of `after`. The end has the number -1, so there always is one. What lies to the right is, in order: the right branch, then the first node above it to which the way comes from the left, then its right branch, and so on.',
        'A turn changes only who stands above whom, never the order. The chance numbers give the same shape as if the letters had come in random order, however they really arrive.',
      ],
      use: 'For long texts with many questions in between. Programs for writing together keep a word typed at once in one node, and the rest is the same.',
      views: { text: ROW, tree: { type: 'tree', label: 'below: smallest number | visible letters' } },
      *steps({ calls }) {
        const t = newText(), b = newBalanced(t), out = [], show = (at, say, tone) => ({ at, say, vars: {}, text: t.row(tone), tree: b.draw(tone) })
        yield show('begin', 'The beginning is letter 0, and the end has the number -1. All letters come between them.')
        for (const c of calls) {
          const [verb, x, after, letter] = c, seen = t.seen()
          out.push(null)
          if (verb === 'type') {
            const from = t.order.indexOf(after) + 1, next = t.order.slice(from).find((y) => y < x) ?? -1
            yield show('find', `${callName(c)}: to the right of ${t.name(after)}, the first number smaller than ${x} is ${next > 0 ? t.name(next) : 'the end'}.`, { now: [after], pair: [next] })
            t.type(x, after, letter)
            b.hang(x, next)
            let turns = 0
            const first = `Hang ${t.name(x)} in before ${next > 0 ? t.name(next) : 'the end'}, as a leaf, and count it on the way up.`
            if (b.luck[b.up[x]] >= b.luck[x]) { yield show('hang', first, { good: [x] }); continue }
            yield show('hang', first, { good: [x] })
            while (b.luck[b.up[x]] < b.luck[x]) { b.turn(x); turns++ }
            yield show('turn', `Its chance number is larger than the one above. ${turns === 1 ? 'One turn' : `${turns} turns`} up, and the order stays the same.`, { good: [x] })
          } else if (verb === 'erase') { const again = t.gone.has(x); t.gone.add(x); yield show('erase', again ? `${callName(c)}: it is invisible already, nothing changes.` : `${callName(c)}: ${t.name(x)} becomes invisible. All above it count one less.`, { bad: [x] }) } else if (verb === 'letterAt') {
            out[out.length - 1] = seen[x] ? t.letter[seen[x]] : ''
            const way = seen[x] ? b.way(x) : [-1]
            yield show(seen[x] ? ['ask', 'found'] : 'none', seen[x] ? `${callName(c)}: go down by the counts, ${way.slice(0, -1).map(t.name).join(', ')}. Then ${atPlace(x, seen[x], t)}.` : `${callName(c)}: only ${some(seen.length, 'letter')} can be seen, so ${atPlace(x, 0, t)}.`, { now: way.slice(0, -1), good: seen.slice(x, x + 1) })
          } else { out[out.length - 1] = seen.map((y) => t.letter[y]).join(''); yield show('text', `${callName(c)}: read the tree from left to right. That is ${out.at(-1) ? `"${out.at(-1)}"` : 'an empty text'}.`, { good: seen }) }
        }
        return out
      },
      code: {
        python: `
import random

EMPTY = None

class Node:
    def __init__(self, number, letter, luck):
        self.number = self.low = number
        self.letter, self.luck, self.seen = letter, luck, len(letter)
        self.left = self.right = self.up = EMPTY

EMPTY = Node(10 ** 10, '', -1)

class SharedText:
    def __init__(self):
        self.end = Node(-1, '', 2)               #@ begin
        start = self.end.left = Node(0, '', 0)   #@ begin
        start.up = self.end                      #@ begin
        self.nodes = {0: start}                  #@ begin

    def next_smaller(self, node, number):
        while node.right.low > number:           #@ find
            while node.up.right is node:
                node = node.up
            node = node.up
            if node.number < number:
                return node
        node = node.right
        while node.left.low < number or node.number > number:
            node = node.left if node.left.low < number else node.right
        return node

    def type(self, number, after, letter):
        up = self.next_smaller(self.nodes[after], number)   #@ find
        new = self.nodes[number] = Node(number, letter, random.random())   #@ hang
        if up.left is EMPTY:
            up.left = new
        else:
            up = up.left
            while up.right is not EMPTY:
                up = up.right
            up.right = new
        new.up = up                              #@ hang
        while up is not EMPTY:                   #@ hang
            up.low, up.seen = min(up.low, number), up.seen + 1   #@ hang
            up = up.up                           #@ hang
        while new.up.luck < new.luck:
            self.turn(new)                       #@ turn

    def turn(self, node):
        below, top = node.up, node.up.up         #@ turn
        if below.left is node:
            move = below.left = node.right
            node.right = below
        else:
            move = below.right = node.left
            node.left = below
        move.up, below.up, node.up = below, node, top   #@ turn
        if top.left is below:
            top.left = node
        else:
            top.right = node
        node.low, node.seen = below.low, below.seen   #@ turn
        below.low = min(below.number, below.left.low, below.right.low)   #@ turn
        below.seen = below.left.seen + len(below.letter) + below.right.seen   #@ turn

    def erase(self, number):
        node = self.nodes[number]                #@ erase
        gone, node.letter = len(node.letter), ''   #@ erase
        while node is not EMPTY:                 #@ erase
            node.seen -= gone                    #@ erase
            node = node.up                       #@ erase

    def letter_at(self, place):
        node = self.end
        if place >= node.seen:
            return ''                            #@ none
        while place != node.left.seen or not node.letter:   #@ ask
            if place < node.left.seen:
                node = node.left
            else:
                place -= node.left.seen + len(node.letter)
                node = node.right
        return node.letter                       #@ found

    def text(self, node=None):
        node = node or self.end                  #@ text
        before = '' if node.left is EMPTY else self.text(node.left)   #@ text
        behind = '' if node.right is EMPTY else self.text(node.right)   #@ text
        return before + node.letter + behind     #@ text
`,
        js: `
let EMPTY = null;
class Node {
  constructor(number, letter, luck) {
    this.number = this.low = number;
    this.letter = letter;
    this.luck = luck;
    this.seen = letter.length;
    this.left = this.right = this.up = EMPTY;
  }
}
EMPTY = new Node(Infinity, '', -1);

class SharedText {
  constructor() {
    this.end = new Node(-1, '', 2);              //@ begin
    const start = this.end.left = new Node(0, '', 0);   //@ begin
    start.up = this.end;                         //@ begin
    this.nodes = new Map([[0, start]]);          //@ begin
  }
  nextSmaller(node, number) {
    while (node.right.low > number) {            //@ find
      while (node.up.right === node) node = node.up;
      node = node.up;
      if (node.number < number) return node;
    }
    node = node.right;
    while (node.left.low < number || node.number > number) {
      node = node.left.low < number ? node.left : node.right;
    }
    return node;
  }
  type(number, after, letter) {
    let up = this.nextSmaller(this.nodes.get(after), number);   //@ find
    const fresh = new Node(number, letter, Math.random());   //@ hang
    this.nodes.set(number, fresh);               //@ hang
    if (up.left === EMPTY) up.left = fresh;
    else {
      for (up = up.left; up.right !== EMPTY;) up = up.right;
      up.right = fresh;
    }
    fresh.up = up;                               //@ hang
    for (; up !== EMPTY; up = up.up) {           //@ hang
      up.low = Math.min(up.low, number);         //@ hang
      up.seen++;                                 //@ hang
    }
    while (fresh.up.luck < fresh.luck) this.turn(fresh);   //@ turn
  }
  turn(node) {
    const below = node.up, top = below.up, left = below.left === node;   //@ turn
    const move = left ? node.right : node.left;  //@ turn
    if (left) below.left = move, node.right = below;
    else below.right = move, node.left = below;
    move.up = below;                             //@ turn
    below.up = node;                             //@ turn
    node.up = top;                               //@ turn
    if (top.left === below) top.left = node;
    else top.right = node;
    node.low = below.low;                        //@ turn
    node.seen = below.seen;                      //@ turn
    below.low = Math.min(below.number, below.left.low, below.right.low);   //@ turn
    below.seen = below.left.seen + below.letter.length + below.right.seen;   //@ turn
  }
  erase(number) {
    let node = this.nodes.get(number);           //@ erase
    const gone = node.letter.length;             //@ erase
    node.letter = '';                            //@ erase
    for (; node !== EMPTY; node = node.up) node.seen -= gone;   //@ erase
  }
  letterAt(place) {
    let node = this.end;
    if (place >= node.seen) return '';           //@ none
    while (place !== node.left.seen || !node.letter) {   //@ ask
      if (place < node.left.seen) node = node.left;
      else {
        place -= node.left.seen + node.letter.length;
        node = node.right;
      }
    }
    return node.letter;                          //@ found
  }
  text(node = this.end) {
    if (node === EMPTY) return '';
    return this.text(node.left) + node.letter + this.text(node.right);   //@ text
  }
}
`,
        java: `
import java.util.*;

class SharedText {
  private static class Node {
    final int number;
    final double luck;
    String letter;
    int low, seen;
    Node left = EMPTY, right = EMPTY, up = EMPTY;

    Node(int number, String letter, double luck) {
      this.number = low = number;
      this.letter = letter;
      this.luck = luck;
      seen = letter.length();
    }
  }
  private static final Node EMPTY = new Node(Integer.MAX_VALUE, "", -1);
  private final Node start = new Node(0, "", 0), end = new Node(-1, "", 2);   //@ begin
  private final Map<Integer, Node> nodes = new HashMap<>(Map.of(0, start));   //@ begin

  SharedText() { end.left = start; start.up = end; }   //@ begin

  private Node nextSmaller(Node node, int number) {
    while (node.right.low > number) {            //@ find
      while (node.up.right == node) node = node.up;
      node = node.up;
      if (node.number < number) return node;
    }
    node = node.right;
    while (node.left.low < number || node.number > number)
      node = node.left.low < number ? node.left : node.right;
    return node;
  }

  void type(int number, int after, char letter) {
    Node up = nextSmaller(nodes.get(after), number);   //@ find
    Node fresh = new Node(number, String.valueOf(letter), Math.random());   //@ hang
    nodes.put(number, fresh);                    //@ hang
    if (up.left == EMPTY) up.left = fresh;
    else {
      for (up = up.left; up.right != EMPTY;) up = up.right;
      up.right = fresh;
    }
    fresh.up = up;                               //@ hang
    for (; up != EMPTY; up = up.up) {            //@ hang
      up.low = Math.min(up.low, number);         //@ hang
      up.seen++;                                 //@ hang
    }
    while (fresh.up.luck < fresh.luck) turn(fresh);   //@ turn
  }

  private void turn(Node node) {
    Node below = node.up, top = below.up;        //@ turn
    boolean left = below.left == node;           //@ turn
    Node move = left ? node.right : node.left;   //@ turn
    if (left) { below.left = move; node.right = below; }
    else { below.right = move; node.left = below; }
    move.up = below; below.up = node; node.up = top;   //@ turn
    if (top.left == below) top.left = node;
    else top.right = node;
    node.low = below.low; node.seen = below.seen;   //@ turn
    below.low = Math.min(below.number, Math.min(below.left.low, below.right.low));   //@ turn
    below.seen = below.left.seen + below.letter.length() + below.right.seen;   //@ turn
  }

  void erase(int number) {
    Node node = nodes.get(number);               //@ erase
    int gone = node.letter.length();             //@ erase
    node.letter = "";                            //@ erase
    for (; node != EMPTY; node = node.up) node.seen -= gone;   //@ erase
  }

  String letterAt(int place) {
    Node node = end;
    if (place >= node.seen) return "";           //@ none
    while (place != node.left.seen || node.letter.isEmpty()) {   //@ ask
      boolean left = place < node.left.seen;
      if (!left) place -= node.left.seen + node.letter.length();
      node = left ? node.left : node.right;
    }
    return node.letter;                          //@ found
  }

  private String read(Node node) {
    return node == EMPTY ? "" : read(node.left) + node.letter + read(node.right);
  }

  String text() { return read(end); }            //@ text
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <random>
#include <string>
#include <unordered_map>
using namespace std;

struct Node {
  int number, low, seen;
  string letter;
  unsigned luck;
  Node *left, *right, *up;
};
Node nobody{2000000000, 2000000000, 0, "", 0, nullptr, nullptr, nullptr};
Node* const EMPTY = &nobody;

class SharedText {
  deque<Node> nodes;
  unordered_map<int, Node*> at;
  mt19937 random;
  Node *end = make(-1, "", ~0u), *start = make(0, "", 0);   //@ begin

  Node* make(int number, string text, unsigned luck) {
    nodes.push_back({number, number, (int)text.size(), text, luck, EMPTY, EMPTY, EMPTY});
    return at[number] = &nodes.back();
  }

  Node* nextSmaller(Node* node, int number) {
    while (node->right->low > number) {          //@ find
      while (node->up->right == node) node = node->up;
      node = node->up;
      if (node->number < number) return node;
    }
    node = node->right;
    while (node->left->low < number || node->number > number)
      node = node->left->low < number ? node->left : node->right;
    return node;
  }

  void turn(Node* node) {
    Node *below = node->up, *top = below->up;    //@ turn
    bool left = below->left == node;             //@ turn
    Node* move = left ? node->right : node->left;   //@ turn
    (left ? below->left : below->right) = move;  //@ turn
    (left ? node->right : node->left) = below;   //@ turn
    move->up = below, below->up = node, node->up = top;   //@ turn
    (top->left == below ? top->left : top->right) = node;   //@ turn
    node->low = below->low, node->seen = below->seen;   //@ turn
    below->low = min(below->number, min(below->left->low, below->right->low));   //@ turn
    below->seen = below->left->seen + below->letter.size() + below->right->seen;   //@ turn
  }

 public:
  SharedText() { end->left = start, start->up = end; }   //@ begin

  void type(int number, int after, char letter) {
    Node* up = nextSmaller(at[after], number);   //@ find
    Node* fresh = make(number, string(1, letter), random());   //@ hang
    bool first = up->left == EMPTY;              //@ hang
    if (!first) for (up = up->left; up->right != EMPTY;) up = up->right;
    (first ? up->left : up->right) = fresh;      //@ hang
    fresh->up = up;                              //@ hang
    for (; up != EMPTY; up = up->up) up->low = min(up->low, number), up->seen++;   //@ hang
    while (fresh->up->luck < fresh->luck) turn(fresh);   //@ turn
  }

  void erase(int number) {
    Node* node = at[number];                     //@ erase
    int gone = node->letter.size();              //@ erase
    node->letter = "";                           //@ erase
    for (; node != EMPTY; node = node->up) node->seen -= gone;   //@ erase
  }

  string letterAt(int place) {
    Node* node = end;
    if (place >= node->seen) return "";          //@ none
    while (place != node->left->seen || node->letter.empty()) {   //@ ask
      bool left = place < node->left->seen;
      if (!left) place -= node->left->seen + node->letter.size();
      node = left ? node->left : node->right;
    }
    return node->letter;                         //@ found
  }

  string text() { return read(end); }            //@ text

  string read(Node* node) {
    return node == EMPTY ? "" : read(node->left) + node->letter + read(node->right);
  }
};
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts it directly behind its letter',
      js: WRONG_CHAIN({ skip: 'false' }),
    },
    {
      name: 'Skips only letters typed behind the same one',
      js: WRONG_CHAIN({ skip: 'next.get(at) > number && this.after.get(next.get(at)) === after' }),
    },
    {
      name: 'Puts the smallest number first',
      js: `
class SharedText {
  constructor() { this.letter = new Map([[0, '']]); this.behind = new Map([[0, []]]); }
  type(number, after, letter) {
    this.letter.set(number, letter);
    this.behind.set(number, []);
    this.behind.get(after).push(number);
  }
  erase(number) { this.letter.set(number, ''); }
  text() {
    const out = [], stack = [0];
    while (stack.length) {
      const x = stack.pop();
      out.push(this.letter.get(x));
      stack.push(...this.behind.get(x).sort((a, b) => b - a));
    }
    return out.join('');
  }
  letterAt(place) { return this.text()[place] ?? ''; }
}
`,
    },
    {
      name: 'Takes erased letters out of the chain',
      js: WRONG_CHAIN({ erase: 'for (let at = 0; at >= 0; at = this.next.get(at)) if (this.next.get(at) === number) { this.next.set(at, this.next.get(number)); this.next.delete(number); return; }' }),
    },
    {
      name: 'Counts erased letters as well',
      js: WRONG_CHAIN({ ask: "return this.all()[place] ?? '';" }),
    },
    {
      name: 'Counts down at each erasing',
      js: WRONG_CHAIN({ ask: "return place < this.count ? this.all().filter(Boolean)[place] ?? '' : '';" }),
    },
  ],
  mistakes: [
    { title: 'Putting the new letter directly behind its letter', text: 'That is right only if it has the largest number of all behind this letter. If an older message comes late, newer letters stand there already and go first.', wrong: 'Puts it directly behind its letter', shows: { calls: [['type', 1, 0, 'n'], ['type', 5, 1, 'o'], ['type', 3, 1, 'w'], ['text']] } },
    { title: 'Skipping the brothers, but not what hangs on them', text: 'Behind a letter that is skipped may stand a whole word that was typed there. If you stop in it, the word is torn apart. Compare only the numbers, and the word is passed by itself.', wrong: 'Skips only letters typed behind the same one', shows: { calls: [['type', 1, 0, 'a'], ['type', 7, 1, 'b'], ['type', 8, 7, 'c'], ['type', 4, 1, 'd'], ['text']] } },
    { title: 'Throwing erased letters away', text: 'Somebody without a connection may still type behind a letter that is gone for all others. Without the erased one nobody knows where that belongs. Keep it, and only do not show it.', wrong: 'Takes erased letters out of the chain', shows: { calls: [['type', 2, 0, 'i'], ['type', 3, 2, 't'], ['erase', 3], ['type', 6, 3, 'f'], ['text']] } },
    { title: 'Counting places with erased letters', text: 'The chain is longer than the text. `letterAt` means the place in the text that people see, so each node needs the number of visible letters in its branch, not the number of nodes.', wrong: 'Counts erased letters as well', shows: { calls: [['type', 1, 0, 'x'], ['type', 2, 1, 'y'], ['erase', 1], ['letterAt', 0]] } },
    { title: 'Counting down twice', text: 'Two people erase the same letter without knowing of each other, and both messages arrive. Count down only if the letter was still visible.', wrong: 'Counts down at each erasing', shows: { calls: [['type', 4, 0, 'g'], ['type', 5, 4, 'o'], ['erase', 4], ['erase', 4], ['letterAt', 0]] } },
  ],
  questions: [
    { q: 'Why do all devices end with the same text?', a: 'The order depends only on who was typed behind whom and on the numbers. Both stand in the messages. The order of arrival decides only when a letter is hung in, never where. So two devices with the same messages show the same text.' },
    { q: 'Where do such numbers come from, if nobody has a connection?', a: 'Each device counts on from the largest number it has seen so far. So a new letter is always larger than the one it follows. To avoid equal numbers on two devices, take count times the number of devices, plus the number of the device.' },
    { q: 'What if all messages are known beforehand?', a: 'Then build the tree first, walk through it once and give each letter its fixed place in the chain. A Fenwick tree over these places counts the visible letters. Each call takes O(log n) again, with much less code.' },
    { q: 'Can two words still be mixed up?', a: 'Not if they are typed forwards, because then each letter hangs on the one before. But if two people type backwards, each new letter in front of the last one, all of them hang on the same letter. Then the numbers decide, and the words can mix.' },
    { q: 'When may an erased letter really go?', a: 'Only when every device has got the message that it is erased, and nothing typed behind it can still be on the way. Without a connection nobody knows that, so most programs keep a small mark for it.' },
  ],
  related: ['row-with-inserts-at-any-place', 'who-stands-in-front-while-people-join-the-line', 'line-that-is-open-at-both-ends-with-every-version'],
}
